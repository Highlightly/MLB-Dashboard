const CHART_COLORS = {
  primary: "#1d4ed8",
  secondary: "#dc2626",
  tertiary: "#059669",
  gridLine: "rgba(255,255,255,0.06)",
  text: "#94a3b8",
};

const BATTING_CHART_STATS = [
  { name: "Total Home Runs", label: "Home Runs" },
  { name: "Total Hits", label: "Hits" },
  { name: "Total Runs Batted In", label: "RBIs" },
  { name: "Batting Average", label: "AVG" },
];

const PITCHING_CHART_STATS = [
  { name: "Earned Run Average", label: "ERA" },
  { name: "Total Strikeouts", label: "Strikeouts" },
  { name: "Innings Pitched", label: "IP" },
];

let chartInstance = null;

function renderCareerChart(playerStats, container) {
  if (!playerStats || !playerStats.perSeason || playerStats.perSeason.length === 0) {
    container.innerHTML = `<div class="empty-state">No career data to chart.</div>`;
    return;
  }

  // Only use "Season" breakdown for cleaner charts
  const seasonData = playerStats.perSeason
    .filter((s) => s.seasonBreakdown === "Season" || s.seasonBreakdown === "Entire")
    .sort((a, b) => a.season - b.season);

  if (seasonData.length === 0) {
    container.innerHTML = `<div class="empty-state">No season-level data to chart.</div>`;
    return;
  }

  // Determine if player has batting, pitching, or both
  const hasBatting = seasonData.some((s) =>
    s.stats.some((st) => st.category === "Batting")
  );
  const hasPitching = seasonData.some((s) =>
    s.stats.some((st) => st.category === "Pitching")
  );

  const availableStats = [];
  if (hasBatting) availableStats.push(...BATTING_CHART_STATS);
  if (hasPitching) availableStats.push(...PITCHING_CHART_STATS);

  if (availableStats.length === 0) {
    container.innerHTML = `<div class="empty-state">No chartable statistics found.</div>`;
    return;
  }

  const options = availableStats
    .map((s, i) => `<option value="${i}">${s.label}</option>`)
    .join("");

  container.innerHTML = `
    <div class="chart-section">
      <div class="chart-controls">
        <label for="chart-stat-select">Metric</label>
        <select id="chart-stat-select">${options}</select>
      </div>
      <div class="chart-wrapper">
        <canvas id="career-chart"></canvas>
      </div>
    </div>
  `;

  const select = container.querySelector("#chart-stat-select");
  const canvas = container.querySelector("#career-chart");

  function draw(statIndex) {
    const chosen = availableStats[statIndex];

    const labels = seasonData.map((s) => `${s.season}`);
    const values = seasonData.map((s) => {
      const found = s.stats.find((st) => st.name === chosen.name);
      return found ? found.value : 0;
    });
    const teams = seasonData.map(
      (s) => s.teams?.[0]?.displayName || s.teams?.[0]?.name || "—"
    );

    if (chartInstance) chartInstance.destroy();

    chartInstance = new Chart(canvas, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: chosen.label,
            data: values,
            backgroundColor: CHART_COLORS.primary + "cc",
            borderColor: CHART_COLORS.primary,
            borderWidth: 1,
            borderRadius: 4,
            hoverBackgroundColor: CHART_COLORS.primary,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "#1e293b",
            titleColor: "#f8fafc",
            bodyColor: "#cbd5e1",
            borderColor: "#334155",
            borderWidth: 1,
            cornerRadius: 8,
            padding: 12,
            callbacks: {
              afterLabel: (ctx) => `Team: ${teams[ctx.dataIndex]}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: CHART_COLORS.text, font: { size: 11 } },
          },
          y: {
            grid: { color: CHART_COLORS.gridLine },
            ticks: { color: CHART_COLORS.text, font: { size: 11 } },
            beginAtZero: true,
          },
        },
      },
    });
  }

  select.addEventListener("change", () => draw(Number(select.value)));
  draw(0);
}

export { renderCareerChart };

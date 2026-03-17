const BATTING_PRIORITY = [
  "Total At-Bats",
  "Total Hits",
  "Total Runs Scored",
  "Total Home Runs",
  "Total Runs Batted In",
  "Total Walks",
  "Total Strikeouts",
  "Batting Average",
  "On-Base Percentage",
  "Slugging Percentage",
];

const PITCHING_PRIORITY = [
  "Innings Pitched",
  "Total Strikeouts",
  "Total Earned Runs",
  "Earned Run Average",
  "Hits Allowed",
  "Total Walks Allowed",
  "Home Runs Allowed",
  "Total Pitches Thrown",
];

function sortStats(stats, priority) {
  const indexed = {};
  priority.forEach((name, i) => (indexed[name] = i));
  return [...stats].sort((a, b) => {
    const ia = indexed[a.name] ?? 999;
    const ib = indexed[b.name] ?? 999;
    return ia - ib;
  });
}

function renderStatsTable(playerStats, container) {
  if (!playerStats || !playerStats.perSeason || playerStats.perSeason.length === 0) {
    container.innerHTML = `<div class="empty-state">No statistics available for this player.</div>`;
    return;
  }

  const seasons = playerStats.perSeason;

  // Build season selector
  const options = seasons
    .map(
      (s, i) =>
        `<option value="${i}">${s.season} ${s.league} (${s.seasonBreakdown})</option>`
    )
    .join("");

  container.innerHTML = `
    <div class="stats-section">
      <div class="stats-controls">
        <label for="season-select">Season</label>
        <select id="season-select">${options}</select>
      </div>
      <div id="stats-content"></div>
    </div>
  `;

  const select = container.querySelector("#season-select");
  const content = container.querySelector("#stats-content");

  function renderSeason(index) {
    const entry = seasons[index];
    const batting = sortStats(
      entry.stats.filter((s) => s.category === "Batting"),
      BATTING_PRIORITY
    );
    const pitching = sortStats(
      entry.stats.filter((s) => s.category === "Pitching"),
      PITCHING_PRIORITY
    );

    const teams = entry.teams
      ? entry.teams.map((t) => t.displayName || t.name).join(", ")
      : "";

    let html = "";

    if (teams) {
      html += `<p class="season-team-label">Team: ${teams}</p>`;
    }

    if (batting.length > 0) {
      html += `<h4 class="stat-category-title">Batting</h4>`;
      html += buildStatTable(batting);
    }

    if (pitching.length > 0) {
      html += `<h4 class="stat-category-title">Pitching</h4>`;
      html += buildStatTable(pitching);
    }

    if (batting.length === 0 && pitching.length === 0) {
      html = `<div class="empty-state">No stats recorded for this season.</div>`;
    }

    content.innerHTML = html;
  }

  select.addEventListener("change", () => renderSeason(Number(select.value)));
  renderSeason(0);
}

function buildStatTable(stats) {
  const rows = stats
    .map(
      (s) => `
    <tr>
      <td class="stat-name">${s.name}</td>
      <td class="stat-value">${formatStatValue(s)}</td>
    </tr>`
    )
    .join("");

  return `<table class="stat-table"><tbody>${rows}</tbody></table>`;
}

function formatStatValue(stat) {
  const val = stat.value;
  if (val === null || val === undefined) return "—";
  if (typeof val === "number") {
    // Rates and averages: show 3 decimal places
    if (
      stat.name.includes("Average") ||
      stat.name.includes("Percentage") ||
      stat.name.includes("ERA") ||
      stat.name === "Earned Run Average"
    ) {
      return val.toFixed(3);
    }
    if (Number.isInteger(val)) return val.toLocaleString();
    return val.toFixed(2);
  }
  return val;
}

export { renderStatsTable };

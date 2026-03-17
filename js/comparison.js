import { searchPlayers, getPlayerStats } from "./api.js";

const LOWER_IS_BETTER = [
  "Earned Run Average",
  "Hits Allowed",
  "Runs Allowed",
  "Total Earned Runs",
  "Total Walks Allowed",
  "Home Runs Allowed",
];

let debounceTimer = null;

function renderComparison(primaryStats, primaryProfile, container) {
  container.innerHTML = `
    <div class="comparison-section">
      <div class="compare-search-row">
        <div class="compare-search-wrapper">
          <input
            type="text"
            id="compare-search"
            class="search-input"
            placeholder="Search for a second player to compare..."
            autocomplete="off"
          />
          <div id="compare-results" class="search-dropdown hidden"></div>
        </div>
      </div>
      <div id="compare-content">
        <div class="empty-state">Search for a second player above to start comparing.</div>
      </div>
    </div>
  `;

  const input = container.querySelector("#compare-search");
  const dropdown = container.querySelector("#compare-results");
  const content = container.querySelector("#compare-content");

  input.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    const query = input.value.trim();
    if (query.length < 2) {
      dropdown.classList.add("hidden");
      return;
    }
    debounceTimer = setTimeout(async () => {
      const results = await searchPlayers(query);
      if (results.length === 0) {
        dropdown.innerHTML = `<div class="dropdown-empty">No players found</div>`;
      } else {
        dropdown.innerHTML = results
          .map(
            (p) =>
              `<button class="dropdown-item" data-id="${p.id}">${p.fullName}</button>`
          )
          .join("");
      }
      dropdown.classList.remove("hidden");
    }, 350);
  });

  dropdown.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-id]");
    if (!btn) return;
    const id = btn.dataset.id;
    input.value = btn.textContent;
    dropdown.classList.add("hidden");

    content.innerHTML = `<div class="loading">Loading comparison...</div>`;

    const opponentStats = await getPlayerStats(id);
    if (!opponentStats) {
      content.innerHTML = `<div class="empty-state">Could not load stats for this player.</div>`;
      return;
    }

    buildComparisonTable(primaryStats, opponentStats, primaryProfile, content);
  });

  document.addEventListener("click", (e) => {
    if (!dropdown.contains(e.target) && e.target !== input) {
      dropdown.classList.add("hidden");
    }
  });
}

function buildComparisonTable(statsA, statsB, profileA, container) {
  // Find common seasons
  const seasonsA = statsA.perSeason || [];
  const seasonsB = statsB.perSeason || [];

  const seasonYears = [
    ...new Set([
      ...seasonsA.map((s) => `${s.season}-${s.seasonBreakdown}`),
      ...seasonsB.map((s) => `${s.season}-${s.seasonBreakdown}`),
    ]),
  ].sort();

  if (seasonYears.length === 0) {
    container.innerHTML = `<div class="empty-state">No comparable seasons found.</div>`;
    return;
  }

  const options = seasonYears
    .map((key) => {
      const [yr, breakdown] = key.split("-");
      return `<option value="${key}">${yr} (${breakdown})</option>`;
    })
    .join("");

  const nameA = profileA?.fullName || statsA.fullName || "Player A";
  const nameB = statsB.fullName || "Player B";

  container.innerHTML = `
    <div class="compare-controls">
      <label for="compare-season">Season</label>
      <select id="compare-season">${options}</select>
    </div>
    <div class="compare-header-row">
      <span class="compare-player-name">${nameA}</span>
      <span class="compare-stat-label">Stat</span>
      <span class="compare-player-name">${nameB}</span>
    </div>
    <div id="compare-rows"></div>
  `;

  const select = container.querySelector("#compare-season");
  const rowsContainer = container.querySelector("#compare-rows");

  function render(key) {
    const [yr, breakdown] = key.split("-");
    const seasonA = seasonsA.find(
      (s) => `${s.season}` === yr && s.seasonBreakdown === breakdown
    );
    const seasonB = seasonsB.find(
      (s) => `${s.season}` === yr && s.seasonBreakdown === breakdown
    );

    const allNames = [
      ...new Set([
        ...(seasonA?.stats || []).map((s) => s.name),
        ...(seasonB?.stats || []).map((s) => s.name),
      ]),
    ];

    if (allNames.length === 0) {
      rowsContainer.innerHTML = `<div class="empty-state">No overlapping stats for this season.</div>`;
      return;
    }

    const rows = allNames.map((name) => {
      const sA = seasonA?.stats.find((s) => s.name === name);
      const sB = seasonB?.stats.find((s) => s.name === name);
      const valA = sA?.value ?? "—";
      const valB = sB?.value ?? "—";

      const category = sA?.category || sB?.category || "";
      const leader = getLeader(name, valA, valB, category);

      return `
        <div class="compare-row">
          <span class="compare-value ${leader === "A" ? "leader" : ""}">${formatVal(valA)}</span>
          <span class="compare-stat-name">${name}</span>
          <span class="compare-value ${leader === "B" ? "leader" : ""}">${formatVal(valB)}</span>
        </div>
      `;
    });

    rowsContainer.innerHTML = rows.join("");
  }

  select.addEventListener("change", () => render(select.value));
  render(seasonYears[seasonYears.length - 1]); // default to latest
}

function getLeader(statName, valA, valB, category) {
  if (valA === "—" || valB === "—") return null;
  const a = parseFloat(valA);
  const b = parseFloat(valB);
  if (isNaN(a) || isNaN(b)) return null;
  if (a === b) return null;

  const lowerBetter =
    LOWER_IS_BETTER.includes(statName) ||
    (statName === "Total Strikeouts" && category === "Batting");

  if (lowerBetter) return a < b ? "A" : "B";
  return a > b ? "A" : "B";
}

function formatVal(val) {
  if (val === "—") return "—";
  if (typeof val === "number") {
    return Number.isInteger(val) ? val.toLocaleString() : val.toFixed(3);
  }
  return val;
}

export { renderComparison };

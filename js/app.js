import {
  setApiKey,
  getApiKey,
  searchPlayers,
  getPlayerProfile,
  getPlayerStats,
} from "./api.js";
import { renderPlayerCard } from "./playerCard.js";
import { renderStatsTable } from "./statsTable.js";
import { renderCareerChart } from "./careerChart.js";
import { renderBoxScore } from "./boxScore.js";
import { renderComparison } from "./comparison.js";

let debounceTimer = null;
let currentPlayerId = null;
let currentProfile = null;
let currentStats = null;

// DOM references
const $ = (id) => document.getElementById(id);

function init() {
  const saved = localStorage.getItem("hlApiKey");
  if (saved) {
    setApiKey(saved);
    $("api-key-input").value = saved;
    showApp();
  }

  // API key handling
  $("save-key-btn").addEventListener("click", () => {
    const key = $("api-key-input").value.trim();
    if (!key) return;
    setApiKey(key);
    localStorage.setItem("hlApiKey", key);
    showApp();
  });

  // Search
  $("player-search").addEventListener("input", onSearchInput);

  // Dropdown click
  $("search-results").addEventListener("click", onResultClick);

  // Close dropdown on outside click
  document.addEventListener("click", (e) => {
    const dropdown = $("search-results");
    if (!dropdown.contains(e.target) && e.target !== $("player-search")) {
      dropdown.classList.add("hidden");
    }
  });

  // Tabs
  $("tabs").addEventListener("click", onTabClick);

  // Rate limit display
  document.addEventListener("ratelimit", (e) => {
    $("rate-limit").textContent = `Requests remaining: ${e.detail.remaining}`;
  });
}

function showApp() {
  $("key-gate").classList.add("hidden");
  $("main-app").classList.remove("hidden");
  $("player-search").focus();
}

function onSearchInput() {
  clearTimeout(debounceTimer);
  const query = $("player-search").value.trim();
  const dropdown = $("search-results");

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
            `<button class="dropdown-item" data-id="${p.id}">
              <span class="dropdown-name">${p.fullName}</span>
            </button>`
        )
        .join("");
    }
    dropdown.classList.remove("hidden");
  }, 350);
}

async function onResultClick(e) {
  const btn = e.target.closest("[data-id]");
  if (!btn) return;

  const playerId = btn.dataset.id;
  $("player-search").value = btn.querySelector(".dropdown-name").textContent;
  $("search-results").classList.add("hidden");

  await loadPlayer(playerId);
}

async function loadPlayer(playerId) {
  currentPlayerId = playerId;

  // Show loading states
  $("player-card-area").innerHTML = `<div class="loading">Loading player profile...</div>`;
  $("dashboard").classList.remove("hidden");
  $("tab-stats").innerHTML = `<div class="loading">Loading stats...</div>`;
  $("tab-chart").innerHTML = "";
  $("tab-boxscore").innerHTML = "";
  $("tab-compare").innerHTML = "";

  // Activate first tab
  activateTab("stats");

  // Fetch profile and stats in parallel
  const [profile, stats] = await Promise.all([
    getPlayerProfile(playerId),
    getPlayerStats(playerId),
  ]);

  currentProfile = profile;
  currentStats = stats;

  renderPlayerCard(profile, $("player-card-area"));
  renderStatsTable(stats, $("tab-stats"));
}

function onTabClick(e) {
  const btn = e.target.closest("[data-tab]");
  if (!btn) return;
  activateTab(btn.dataset.tab);
}

function activateTab(tabName) {
  // Update active button
  document.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tabName);
  });

  // Show/hide panels
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("hidden", panel.id !== `tab-${tabName}`);
  });

  // Lazy-load tab content
  const panel = $(`tab-${tabName}`);

  if (tabName === "chart" && panel.innerHTML === "") {
    renderCareerChart(currentStats, panel);
  }

  if (tabName === "boxscore" && panel.innerHTML === "") {
    renderBoxScore(currentPlayerId, currentProfile, panel);
  }

  if (tabName === "compare" && panel.innerHTML === "") {
    renderComparison(currentStats, currentProfile, panel);
  }
}

document.addEventListener("DOMContentLoaded", init);

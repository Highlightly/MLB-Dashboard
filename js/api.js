const API_BASE = "https://baseball.highlightly.net";
let API_KEY = "";

const cache = {};

function setApiKey(key) {
  API_KEY = key;
}

function getApiKey() {
  return API_KEY;
}

async function safeFetch(url) {
  if (cache[url]) return cache[url];

  try {
    const response = await fetch(url, {
      headers: { "x-rapidapi-key": API_KEY },
    });

    const remaining = response.headers.get("x-ratelimit-requests-remaining");
    if (remaining !== null) {
      document.dispatchEvent(
        new CustomEvent("ratelimit", { detail: { remaining } })
      );
    }

    if (!response.ok) {
      console.error(`API error: ${response.status}`);
      return null;
    }

    const data = await response.json();
    cache[url] = data;
    return data;
  } catch (error) {
    console.error("Network error:", error);
    return null;
  }
}

async function searchPlayers(name) {
  if (!name || name.length < 2) return [];
  const result = await safeFetch(
    `${API_BASE}/players?name=${encodeURIComponent(name)}&limit=10`
  );
  return result?.data || [];
}

async function getPlayerProfile(playerId) {
  const data = await safeFetch(`${API_BASE}/players/${playerId}`);
  return data ? data[0] : null;
}

async function getPlayerStats(playerId) {
  const data = await safeFetch(
    `${API_BASE}/players/${playerId}/statistics`
  );
  return data ? data[0] : null;
}

async function getBoxScore(matchId) {
  return await safeFetch(`${API_BASE}/box-scores/${matchId}`);
}

async function getMatchDetails(matchId) {
  const data = await safeFetch(`${API_BASE}/matches/${matchId}`);
  return data ? data[0] : null;
}

async function getRecentMatches(teamId) {
  const data = await safeFetch(
    `${API_BASE}/last-five-games?teamId=${teamId}`
  );
  return data || [];
}

export {
  setApiKey,
  getApiKey,
  searchPlayers,
  getPlayerProfile,
  getPlayerStats,
  getBoxScore,
  getMatchDetails,
  getRecentMatches,
};

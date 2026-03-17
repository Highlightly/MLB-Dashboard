import { getBoxScore, getMatchDetails, getRecentMatches } from "./api.js";

async function renderBoxScore(playerId, playerProfile, container) {
  if (!playerProfile?.profile?.team?.id) {
    container.innerHTML = `<div class="empty-state">No team info available to find recent games.</div>`;
    return;
  }

  container.innerHTML = `<div class="loading">Finding recent games...</div>`;

  const teamId = playerProfile.profile.team.id;
  const recentMatches = await getRecentMatches(teamId);

  if (!recentMatches || recentMatches.length === 0) {
    container.innerHTML = `<div class="empty-state">No recent finished games found for this team.</div>`;
    return;
  }

  // Build match selector
  const options = recentMatches
    .map((m) => {
      const date = new Date(m.date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
      const score = m.state?.score?.current || "—";
      return `<option value="${m.id}">${m.homeTeam.name} vs ${m.awayTeam.name} (${score}) — ${date}</option>`;
    })
    .join("");

  container.innerHTML = `
    <div class="boxscore-section">
      <div class="boxscore-controls">
        <label for="match-select">Recent Game</label>
        <select id="match-select">${options}</select>
      </div>
      <div id="boxscore-content"><div class="loading">Loading box score...</div></div>
    </div>
  `;

  const select = container.querySelector("#match-select");
  const content = container.querySelector("#boxscore-content");

  async function loadBoxScore(matchId) {
    content.innerHTML = `<div class="loading">Loading box score...</div>`;

    const [boxData, matchData] = await Promise.all([
      getBoxScore(matchId),
      getMatchDetails(matchId),
    ]);

    if (!boxData || boxData.length < 2) {
      content.innerHTML = `<div class="empty-state">Box score not available for this game.</div>`;
      return;
    }

    // Find the player in either team's box scores
    let playerBox = null;
    let playerTeamName = "";

    for (const teamEntry of boxData) {
      const team = teamEntry.team;
      const scores = teamEntry.boxScores || [];
      const found = scores.find(
        (p) => p.player && p.player.id === parseInt(playerId),
      );
      if (found) {
        playerBox = found;
        playerTeamName = team.name || "";
        break;
      }
    }

    // Match context
    const venue = matchData?.venue;
    const score = matchData?.state?.score?.current || "—";
    const matchDate = matchData
      ? new Date(matchData.date).toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : "";
    const homeTeam = matchData?.homeTeam?.name || "";
    const awayTeam = matchData?.awayTeam?.name || "";

    let html = `<div class="match-context">`;
    html += `<div class="match-context-score">
      <span class="match-team">${homeTeam}</span>
      <span class="match-final-score">${score}</span>
      <span class="match-team">${awayTeam}</span>
    </div>`;
    html += `<div class="match-context-details">`;
    if (matchDate) html += `<span>${matchDate}</span>`;
    if (venue) html += `<span>${venue.name || ""}, ${venue.city || ""}</span>`;
    html += `</div></div>`;

    if (!playerBox) {
      html += `<div class="empty-state">This player did not appear in the box score for this game.</div>`;
      content.innerHTML = html;
      return;
    }

    const batting = (playerBox.statistics || []).filter(
      (s) => s.group === "Batting",
    );
    const pitching = (playerBox.statistics || []).filter(
      (s) => s.group === "Pitching",
    );

    if (batting.length > 0) {
      html += `<h4 class="stat-category-title">Batting Line</h4>`;
      html += buildBoxTable(batting);
    }
    if (pitching.length > 0) {
      html += `<h4 class="stat-category-title">Pitching Line</h4>`;
      html += buildBoxTable(pitching);
    }
    if (batting.length === 0 && pitching.length === 0) {
      html += `<div class="empty-state">No individual stats recorded in this game.</div>`;
    }

    content.innerHTML = html;
  }

  select.addEventListener("change", () => loadBoxScore(select.value));
  loadBoxScore(recentMatches[0].id);
}

function buildBoxTable(stats) {
  const rows = stats
    .map(
      (s) => `
    <tr>
      <td class="stat-name">${s.name}</td>
      <td class="stat-value">${s.value ?? "—"}</td>
    </tr>`,
    )
    .join("");
  return `<table class="stat-table"><tbody>${rows}</tbody></table>`;
}

export { renderBoxScore };

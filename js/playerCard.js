function renderPlayerCard(player, container) {
  if (!player || !player.profile) {
    container.innerHTML = `<div class="empty-state">Player profile not available.</div>`;
    return;
  }

  const { profile } = player;
  const logoSrc = player.logo || "assets/placeholder.png";
  const teamLogo = profile.team?.logo || "";
  const league = profile.team?.league || "";

  container.innerHTML = `
    <div class="player-card">
      <div class="player-card-header">
        <img
          class="player-photo"
          src="${logoSrc}"
          alt="${player.fullName}"
          onerror="this.src='assets/placeholder.png'"
        />
        <div class="player-identity">
          <h2 class="player-name">${profile.fullName}</h2>
          <p class="player-position">
            ${profile.position?.main || "Unknown"}${
    profile.position?.abbreviation
      ? ` <span class="pos-abbr">(${profile.position.abbreviation})</span>`
      : ""
  }
          </p>
          ${
            profile.team
              ? `<div class="player-team">
                  ${teamLogo ? `<img class="team-badge" src="${teamLogo}" alt="" onerror="this.style.display='none'" />` : ""}
                  <span>${profile.team.displayName || profile.team.name || ""}</span>
                  ${league ? `<span class="league-badge">${league}</span>` : ""}
                </div>`
              : ""
          }
        </div>
      </div>
      <div class="player-meta-grid">
        ${metaItem("Born", profile.birthDate ? `${profile.birthDate}` : "—")}
        ${metaItem("Birthplace", profile.birthPlace || "—")}
        ${metaItem("Height", profile.height || "—")}
        ${metaItem("Weight", profile.weight || "—")}
        ${metaItem("Jersey", profile.jersey ? `#${profile.jersey}` : "—")}
        ${metaItem("Status", profile.isActive ? "Active" : "Inactive")}
      </div>
    </div>
  `;
}

function metaItem(label, value) {
  return `
    <div class="meta-item">
      <span class="meta-label">${label}</span>
      <span class="meta-value">${value}</span>
    </div>
  `;
}

export { renderPlayerCard };

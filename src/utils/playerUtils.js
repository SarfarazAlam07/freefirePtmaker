import { sanitizePlayerName } from "./security";

// Mode configuration
export const MODE_CONFIG = {
  solo: {
    label: "Solo",
    playersPerTeam: 1,
    maxTeams: 48,
    maxPlayers: 48,
    icon: "👤",
  },
  due: {
    label: "Due",
    playersPerTeam: 2,
    maxTeams: 24,
    maxPlayers: 48,
    icon: "👥",
  },
  squad: {
    label: "Squad",
    playersPerTeam: 4,
    maxTeams: 12,
    maxPlayers: 48,
    icon: "👨‍👩‍👧‍👦",
  },
};

// Get config by mode
export const getModeConfig = (mode) => {
  return MODE_CONFIG[mode] || MODE_CONFIG.squad;
};

// Parse player names from text
export const parsePlayerNames = (text) => {
  if (!text || typeof text !== "string") return [];

  return text
    .split("\n")
    .map((name) => sanitizePlayerName(name))
    .filter((name) => name.length > 0)
    .map((name, index) => ({
      id: index + 1,
      name: name,
    }));
};

// Group players into teams based on mode
export const groupIntoTeams = (players, mode) => {
  const config = getModeConfig(mode);
  const perTeam = config.playersPerTeam;
  const maxTeams = config.maxTeams;

  // Limit to max players
  const limitedPlayers = players.slice(0, config.maxPlayers);
  const teams = [];

  for (
    let i = 0;
    i < limitedPlayers.length && teams.length < maxTeams;
    i += perTeam
  ) {
    const teamPlayers = limitedPlayers.slice(i, i + perTeam);
    const slotNumber = Math.floor(i / perTeam) + 1;

    teams.push({
      id: `team_${slotNumber}`,
      name: `Team ${String.fromCharCode(64 + slotNumber)}`, // A, B, C, ...
      slot: slotNumber,
      players: teamPlayers.map((p) => p.name),
      playerIds: teamPlayers.map((p) => p.id),
      matches: [],
      totalPoints: 0,
      totalKills: 0,
    });
  }

  return teams;
};

// Parse match result
export const parseMatchResult = (text) => {
  if (!text || typeof text !== "string") return [];

  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => {
      const parts = line.split(/\s+/);
      if (parts.length < 2) return null;

      const position = parseInt(parts[0]);
      if (isNaN(position)) return null;

      let kills = 0;
      let playerName = "";

      // Check if last part is a number (kills)
      if (!isNaN(parseInt(parts[parts.length - 1]))) {
        kills = parseInt(parts.pop());
        playerName = sanitizePlayerName(parts.slice(1).join(" "));
      } else {
        playerName = sanitizePlayerName(parts.slice(1).join(" "));
      }

      return { position, playerName, kills };
    })
    .filter((item) => item !== null);
};

// Calculate points (Standard FF)
export const calculatePoints = (position, kills, customSettings = null) => {
  const settings = customSettings || {
    position: {
      1: 12,
      2: 9,
      3: 8,
      4: 7,
      5: 6,
      6: 5,
      7: 4,
      8: 3,
      9: 2,
      10: 1,
      11: 0,
      12: 0,
    },
    kill: 1,
  };
  const posPoints = settings.position[position] || 0;
  const killPoints = kills * (settings.kill || 1);
  return posPoints + killPoints;
};

// Simple .des encoder/decoder (Base64 + URI encoding)
export const encodeDES = (data) => {
  try {
    const json = JSON.stringify(data);
    // Encode to Base64
    return btoa(unescape(encodeURIComponent(json)));
  } catch (error) {
    console.error("Encode error:", error);
    return null;
  }
};

export const decodeDES = (text) => {
  try {
    // Decode from Base64
    const json = decodeURIComponent(escape(atob(text)));
    return JSON.parse(json);
  } catch (error) {
    console.error("Decode error:", error);
    return null;
  }
};

// Generate certificate data for top 3 teams
export const generateCertificateData = (tournament, rank, team) => {
  return {
    tournamentName: tournament.name,
    tournamentMode: tournament.mode,
    tournamentDate: new Date(tournament.createdAt).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }),
    rank: rank,
    teamName: team.name,
    players: team.players || [],
    totalPoints: team.totalPoints || 0,
    totalKills: team.totalKills || 0,
    booyahCount: team.booyahCount || 0,
    generatedAt: new Date().toISOString(),
  };
};

// Generate certificate .des file
export const generateCertificateDES = (tournament, rank, team) => {
  const data = generateCertificateData(tournament, rank, team);
  return encodeDES(data);
};

// Generate tournament data .des file
export const generateTournamentDES = (tournament) => {
  const data = {
    id: tournament.id,
    name: tournament.name,
    mode: tournament.mode,
    totalMatches: tournament.totalMatches,
    teams: tournament.teams,
    pointSettings: tournament.pointSettings,
    currentMatch: tournament.currentMatch,
    createdAt: tournament.createdAt,
  };
  return encodeDES(data);
};

// Parse tournament from .des
export const parseTournamentDES = (desText) => {
  return decodeDES(desText);
};

// Check if text is valid .des (base64 encoded JSON)
export const isValidDES = (text) => {
  try {
    const decoded = decodeDES(text);
    return decoded && typeof decoded === "object";
  } catch {
    return false;
  }
};

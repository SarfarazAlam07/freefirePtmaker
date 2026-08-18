import React, {
  createContext,
  useContext,
  useState,
  useMemo,
  useCallback,
} from "react";
import { useTournament } from "./TournamentContext";
import { useTheme } from "./ThemeContext";
import { useTournamentData } from "../hooks/useTournamentData";
import { useScoreboard } from "../hooks/useScoreboard";
import { useMatchResults } from "../hooks/useMatchResults";
import { useTeamsManagement } from "../hooks/useTeamsManagement";
import { generateTournamentDES } from "../utils/desUtils";

const AppContext = createContext();

export const AppProvider = ({ children, tournamentId }) => {
  const { theme, toggleTheme } = useTheme();
  const { updateTournament } = useTournament();

  // Tournament Data
  const {
    tournament,
    setTournament,
    loading,
    config,
    maxPlayersPerTeam,
    recalculateTeamTotals,
  } = useTournamentData(tournamentId);

  // State for modals
  const [showBgSettings, setShowBgSettings] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showCertificateModal, setShowCertificateModal] = useState(false);
  const [bgImageUrl, setBgImageUrl] = useState(
    tournament?.backgroundImage || "",
  );
  const [viewMode, setViewMode] = useState("scoreboard");

  // Point Settings
  const pointSettings = useMemo(
    () =>
      tournament?.pointSettings || {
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
      },
    [tournament],
  );

  // Scoreboard
  const { scoreboardData, topTeams } = useScoreboard(
    tournament?.teams || [],
    pointSettings,
  );

  // Match Results
  const matchResults = useMatchResults(
    tournament?.teams || [],
    pointSettings,
    tournament,
    updateTournament,
    recalculateTeamTotals,
    tournamentId,
  );

  // Teams Management
  const teamsManagement = useTeamsManagement(
    tournament?.teams || [],
    tournament,
    updateTournament,
    recalculateTeamTotals,
    tournament?.updatePlayerCache,
    maxPlayersPerTeam,
    config.maxTeams,
    config.maxPlayers,
  );

  // ============ .des EXPORT FUNCTIONS ============
  const downloadFile = (url, filename) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const exportTournamentDES = useCallback(() => {
    if (!tournament) return;
    const desData = generateTournamentDES(tournament);
    if (!desData) {
      alert("Failed to generate .des file.");
      return;
    }
    const blob = new Blob([desData], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    if (navigator.share) {
      navigator
        .share({
          title: tournament.name,
          text: `Tournament: ${tournament.name}\nMode: ${tournament.mode}\nMatches: ${tournament.totalMatches}`,
          files: [
            new File([blob], `${tournament.name}.des`, { type: "text/plain" }),
          ],
        })
        .catch(() => downloadFile(url, `${tournament.name}.des`));
    } else {
      downloadFile(url, `${tournament.name}.des`);
    }
  }, [tournament]);

  const exportFullTableDES = useCallback(() => {
    if (!tournament) return;
    const data = {
      type: "full_table",
      tournament: {
        id: tournament.id,
        name: tournament.name,
        mode: tournament.mode,
        totalMatches: tournament.totalMatches,
        createdAt: tournament.createdAt,
      },
      teams: scoreboardData.map((team) => ({
        rank: team.rank,
        name: team.name,
        players: team.players,
        kills: team.totalKills,
        positionPoints: team.positionPoints,
        booyahCount: team.booyahCount,
        bonus: team.bonus,
        totalPoints: team.totalPoints,
      })),
      generatedAt: new Date().toISOString(),
    };
    const desData = generateTournamentDES(data);
    if (!desData) {
      alert("Failed to generate .des file.");
      return;
    }
    const blob = new Blob([desData], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    downloadFile(url, `${tournament.name}_full_table.des`);
  }, [tournament, scoreboardData]);

  const exportFinalTableDES = useCallback(() => {
    if (!tournament) return;
    // Final table = only completed matches
    const finalTeams = tournament.teams.filter(
      (team) => team.matches?.length > 0,
    );
    const data = {
      type: "final_table",
      tournament: {
        id: tournament.id,
        name: tournament.name,
        mode: tournament.mode,
        totalMatches: tournament.totalMatches,
        createdAt: tournament.createdAt,
      },
      teams: finalTeams.map((team) => {
        const matches = team.matches || [];
        let kills = 0,
          positionPoints = 0,
          booyah = 0;
        matches.forEach((m) => {
          kills += m.kills || 0;
          positionPoints += pointSettings.position[m.position] || 0;
          if (m.position === 1) booyah++;
        });
        const bonus = team.bonus || 0;
        return {
          name: team.name,
          players: team.players,
          kills,
          positionPoints,
          booyahCount: booyah,
          bonus,
          totalPoints: positionPoints + kills * pointSettings.kill + bonus,
        };
      }),
      generatedAt: new Date().toISOString(),
    };
    const desData = generateTournamentDES(data);
    if (!desData) {
      alert("Failed to generate .des file.");
      return;
    }
    const blob = new Blob([desData], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    downloadFile(url, `${tournament.name}_final_table.des`);
  }, [tournament, pointSettings]);

  const exportCertificateDES = useCallback(
    (team, rank) => {
      if (!tournament) return;
      const data = {
        type: "certificate",
        rank,
        tournamentName: tournament.name,
        tournamentMode: tournament.mode,
        tournamentDate: new Date(tournament.createdAt).toLocaleDateString(
          "en-IN",
          {
            day: "2-digit",
            month: "long",
            year: "numeric",
          },
        ),
        teamName: team.name,
        players: team.players || [],
        totalPoints: team.totalPoints || 0,
        totalKills: team.totalKills || 0,
        booyahCount: team.booyahCount || 0,
        positionPoints: team.positionPoints || 0,
        generatedAt: new Date().toISOString(),
      };
      const desData = generateTournamentDES(data);
      if (!desData) {
        alert("Failed to generate .des file.");
        return;
      }
      const blob = new Blob([desData], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const rankMap = { 1: "1st", 2: "2nd", 3: "3rd" };
      downloadFile(url, `${team.name}_${rankMap[rank]}_certificate.des`);
    },
    [tournament],
  );

  // ============ JSON EXPORT ============
  const exportTournamentJSON = useCallback(() => {
    if (!tournament) return;
    const dataStr = JSON.stringify(tournament, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    if (navigator.share) {
      navigator
        .share({
          title: tournament.name,
          text: `Tournament: ${tournament.name}\nMode: ${tournament.mode}\nMatches: ${tournament.totalMatches}`,
          files: [
            new File([blob], `${tournament.name}.json`, {
              type: "application/json",
            }),
          ],
        })
        .catch(() => downloadFile(url, `${tournament.name}.json`));
    } else {
      downloadFile(url, `${tournament.name}.json`);
    }
  }, [tournament]);

  // ============ VALUE ============
  const value = {
    // Data
    tournament,
    setTournament,
    loading,
    config,
    maxPlayersPerTeam,
    pointSettings,
    scoreboardData,
    topTeams,
    bgImageUrl,
    setBgImageUrl,
    viewMode,
    setViewMode,
    theme,
    toggleTheme,

    // Modals
    showBgSettings,
    setShowBgSettings,
    showImportModal,
    setShowImportModal,
    showCertificateModal,
    setShowCertificateModal,

    // Functions
    updateTournament,
    recalculateTeamTotals,
    matchResults,
    teamsManagement,

    // Exports
    exportTournamentJSON,
    exportTournamentDES,
    exportFullTableDES,
    exportFinalTableDES,
    exportCertificateDES,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
};

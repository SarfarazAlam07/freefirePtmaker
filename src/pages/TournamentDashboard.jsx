import React, { useState, useMemo, useCallback } from "react";
import { useTournamentData } from "../hooks/useTournamentData";
import { useScoreboard } from "../hooks/useScoreboard";
import { useMatchResults } from "../hooks/useMatchResults";
import { useTeamsManagement } from "../hooks/useTeamsManagement";
import Layout from "../components/common/Layout";
import Scoreboard from "../components/dashboard/Scoreboard";
import MatchList from "../components/dashboard/MatchList";
import TeamsManager from "../components/dashboard/TeamsManager";
import Modals from "../components/dashboard/Modals";
import { generateTournamentDES } from "../utils/desUtils";

// Add function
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
const TournamentDashboard = ({ tournamentId, setPage }) => {
  const {
    tournament,
    setTournament,
    loading,
    config,
    maxPlayersPerTeam,
    updateTournament,
    recalculateTeamTotals,
  } = useTournamentData(tournamentId);

  // State for modals
  const [showBgSettings, setShowBgSettings] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [bgImageUrl, setBgImageUrl] = useState(
    tournament?.backgroundImage || "",
  );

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

  // Match Results – Pass tournamentId
  const matchResults = useMatchResults(
    tournament?.teams || [],
    pointSettings,
    tournament,
    updateTournament,
    recalculateTeamTotals,
    tournamentId, // <-- ADDED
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

  // Export handlers
  const exportTournament = useCallback(() => {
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

  const downloadFile = (url, filename) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (loading || !tournament) {
    return (
      <Layout
        title="Loading..."
        onBack={() => setPage("home")}
        showHome={false}
      >
        <div className="flex items-center justify-center min-h-[200px] text-muted text-sm">
          Loading...
        </div>
      </Layout>
    );
  }

  return (
    <Layout
      title={tournament.name}
      onBack={() => setPage("home")}
      showHome={false}
    >
      <div className="p-3 pb-4 space-y-4 text-sm">
        {/* Tournament Info */}
        <div className="bg-card rounded-2xl shadow-card border border-default p-3 text-center">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-left">
              <p className="text-xs uppercase tracking-wider text-accent">
                {tournament.mode} • {tournament.totalMatches} matches
              </p>
              <p className="text-sm font-bold text-primary mt-0.5">
                {tournament.teams?.length || 0} teams
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={exportTournament}
                className="text-xs bg-accent/10 text-accent px-3 py-1.5 rounded-full border border-accent/30 hover:bg-accent/20 transition flex items-center gap-1"
              >
                Share
              </button>
              <button
                onClick={() => setShowImportModal(true)}
                className="text-xs bg-blue-500/10 text-blue-500 px-3 py-1.5 rounded-full border border-blue-500/30 hover:bg-blue-500/20 transition flex items-center gap-1"
              >
                <button
                  onClick={exportTournamentDES}
                  className="text-xs bg-purple-500/10 text-purple-500 px-3 py-1.5 rounded-full border border-purple-500/30 hover:bg-purple-500/20 transition flex items-center gap-1"
                >
                  <FaFileAlt size={12} /> .des
                </button>
                Import
              </button>
              <button
                onClick={() => setShowBgSettings(true)}
                className="text-xs bg-purple-500/10 text-purple-500 px-3 py-1.5 rounded-full border border-purple-500/30 hover:bg-purple-500/20 transition flex items-center gap-1"
              >
                🖼️
              </button>
              <span className="text-xs px-3 py-1 rounded-full font-medium border border-accent bg-accent/10 text-accent">
                {tournament.currentMatch || 0}/{tournament.totalMatches} matches
              </span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-card rounded-2xl p-1 border border-default shadow-card">
          <button
            onClick={() => matchResults.setViewMode("scoreboard")}
            className={`flex-1 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition flex items-center justify-center gap-1 ${
              matchResults.viewMode === "scoreboard"
                ? "bg-accent text-white shadow-glow"
                : "text-secondary hover:text-primary hover:bg-hover"
            }`}
          >
            Scoreboard
          </button>
          <button
            onClick={() => matchResults.setViewMode("matches")}
            className={`flex-1 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition flex items-center justify-center gap-1 ${
              matchResults.viewMode === "matches"
                ? "bg-accent text-white shadow-glow"
                : "text-secondary hover:text-primary hover:bg-hover"
            }`}
          >
            Matches
          </button>
          <button
            onClick={() => matchResults.setViewMode("teams")}
            className={`flex-1 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition flex items-center justify-center gap-1 ${
              matchResults.viewMode === "teams"
                ? "bg-accent text-white shadow-glow"
                : "text-secondary hover:text-primary hover:bg-hover"
            }`}
          >
            Teams
          </button>
        </div>

        {/* Render Tabs */}
        {matchResults.viewMode === "scoreboard" && (
          <Scoreboard
            scoreboardData={scoreboardData}
            bgImageUrl={bgImageUrl}
            tournament={tournament}
            topTeams={topTeams}
            onBgSettings={() => setShowBgSettings(true)}
            onCertificate={() => setShowCertificateModal(true)}
          />
        )}

        {matchResults.viewMode === "matches" && (
          <MatchList
            totalMatches={tournament.totalMatches}
            activeMatch={matchResults.activeMatch}
            setActiveMatch={matchResults.setActiveMatch}
            getMatchStatus={matchResults.getMatchStatus}
            isMatchCompleted={matchResults.isMatchCompleted}
            bgImageUrl={bgImageUrl}
            matchResults={matchResults}
            teams={tournament.teams}
            openAddMatch={matchResults.openAddMatch}
            deleteMatchResult={matchResults.deleteMatchResult}
            getMatchData={matchResults.getMatchData}
          />
        )}

        {matchResults.viewMode === "teams" && (
          <TeamsManager
            teams={tournament.teams}
            maxTeams={config.maxTeams}
            maxPlayers={config.maxPlayers}
            totalPlayers={teamsManagement.totalPlayers}
            canAddMore={teamsManagement.canAddMore}
            maxPlayersPerTeam={maxPlayersPerTeam}
            tournament={tournament}
            teamsManagement={teamsManagement}
          />
        )}
      </div>

      {/* Modals */}
      <Modals
        tournament={tournament}
        showImportModal={showImportModal}
        setShowImportModal={setShowImportModal}
        showBgSettings={showBgSettings}
        setShowBgSettings={setShowBgSettings}
        bgImageUrl={bgImageUrl}
        setBgImageUrl={setBgImageUrl}
        updateTournament={updateTournament}
        tournamentId={tournamentId}
        teamsManagement={teamsManagement}
        topTeams={topTeams}
      />
    </Layout>
  );
};

export default TournamentDashboard;

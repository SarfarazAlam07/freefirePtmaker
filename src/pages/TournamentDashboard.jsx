import React from 'react';
import { AppProvider, useApp } from '../context';
import Layout from '../components/common/Layout';
import Scoreboard from '../components/dashboard/Scoreboard';
import MatchList from '../components/dashboard/MatchList';
import TeamsManager from '../components/dashboard/TeamsManager';
import Modals from '../components/dashboard/Modals';
import { FaFileAlt } from 'react-icons/fa';

const TournamentDashboardContent = ({ setPage }) => {
  const {
    tournament,
    loading,
    config,
    maxPlayersPerTeam,
    scoreboardData,
    topTeams,
    bgImageUrl,
    viewMode,
    setViewMode,
    setShowBgSettings,
    setShowImportModal,
    matchResults,
    teamsManagement,
    exportTournamentJSON,
    exportTournamentDES,
    exportFullTableDES,
    exportFinalTableDES,
    exportCertificateDES,
  } = useApp();

  if (loading || !tournament) {
    return (
      <Layout title="Loading..." onBack={() => setPage('home')} showHome={false}>
        <div className="flex items-center justify-center min-h-[200px] text-muted text-sm">Loading...</div>
      </Layout>
    );
  }

  return (
    <Layout title={tournament.name} onBack={() => setPage('home')} showHome={false}>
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
            <div className="flex items-center gap-2 flex-wrap">
              {/* .des Dropdown */}
              <div className="relative group">
                <button className="text-xs bg-purple-500/10 text-purple-500 px-3 py-1.5 rounded-full border border-purple-500/30 hover:bg-purple-500/20 transition flex items-center gap-1">
                  <FaFileAlt size={12} /> .des ▾
                </button>
                <div className="absolute right-0 mt-1 bg-card rounded-xl shadow-card border border-default overflow-hidden z-20 hidden group-hover:block min-w-[180px]">
                  <button
                    onClick={exportTournamentDES}
                    className="w-full text-left px-4 py-2 text-xs hover:bg-hover transition"
                  >
                    📦 Full Tournament
                  </button>
                  <button
                    onClick={exportFullTableDES}
                    className="w-full text-left px-4 py-2 text-xs hover:bg-hover transition"
                  >
                    📊 Point Table
                  </button>
                  <button
                    onClick={exportFinalTableDES}
                    className="w-full text-left px-4 py-2 text-xs hover:bg-hover transition"
                  >
                    🏆 Final Table
                  </button>
                  <div className="border-t border-default"></div>
                  <button
                    onClick={() => topTeams[0] && exportCertificateDES(topTeams[0].team, 1)}
                    className="w-full text-left px-4 py-2 text-xs hover:bg-hover transition"
                  >
                    🥇 1st Certificate
                  </button>
                  <button
                    onClick={() => topTeams[1] && exportCertificateDES(topTeams[1].team, 2)}
                    className="w-full text-left px-4 py-2 text-xs hover:bg-hover transition"
                  >
                    🥈 2nd Certificate
                  </button>
                  <button
                    onClick={() => topTeams[2] && exportCertificateDES(topTeams[2].team, 3)}
                    className="w-full text-left px-4 py-2 text-xs hover:bg-hover transition"
                  >
                    🥉 3rd Certificate
                  </button>
                </div>
              </div>

              <button
                onClick={exportTournamentJSON}
                className="text-xs bg-accent/10 text-accent px-3 py-1.5 rounded-full border border-accent/30 hover:bg-accent/20 transition flex items-center gap-1"
              >
                Share
              </button>
              <button
                onClick={() => setShowImportModal(true)}
                className="text-xs bg-blue-500/10 text-blue-500 px-3 py-1.5 rounded-full border border-blue-500/30 hover:bg-blue-500/20 transition flex items-center gap-1"
              >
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
          {['scoreboard', 'matches', 'teams'].map((tab) => (
            <button
              key={tab}
              onClick={() => setViewMode(tab)}
              className={`flex-1 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition flex items-center justify-center gap-1 ${
                viewMode === tab
                  ? 'bg-accent text-white shadow-glow'
                  : 'text-secondary hover:text-primary hover:bg-hover'
              }`}
            >
              {tab === 'scoreboard' ? '📊 Scoreboard' : tab === 'matches' ? '🎮 Matches' : '👥 Teams'}
            </button>
          ))}
        </div>

        {/* Render Tabs */}
        {viewMode === 'scoreboard' && (
          <Scoreboard
            scoreboardData={scoreboardData}
            bgImageUrl={bgImageUrl}
            topTeams={topTeams}
            onBgSettings={() => setShowBgSettings(true)}
          />
        )}

        {viewMode === 'matches' && (
          <MatchList
            totalMatches={tournament.totalMatches}
            bgImageUrl={bgImageUrl}
          />
        )}

        {viewMode === 'teams' && (
          <TeamsManager
            teams={tournament.teams}
            maxTeams={config.maxTeams}
            maxPlayers={config.maxPlayers}
            totalPlayers={teamsManagement.totalPlayers}
            canAddMore={teamsManagement.canAddMore}
            maxPlayersPerTeam={maxPlayersPerTeam}
            tournament={tournament}
          />
        )}
      </div>

      {/* Modals - No props needed, all use useApp() internally */}
      <Modals />
    </Layout>
  );
};

const TournamentDashboard = ({ tournamentId, setPage }) => {
  return (
    <AppProvider tournamentId={tournamentId}>
      <TournamentDashboardContent setPage={setPage} />
    </AppProvider>
  );
};

export default TournamentDashboard;
import React, { useState } from 'react';
import { FaList, FaSearch, FaUserCog, FaPlus, FaTrash, FaUserEdit, FaUsers, FaCheckCircle } from 'react-icons/fa';

const TeamsManager = ({ teams, maxTeams, maxPlayers, totalPlayers, canAddMore, maxPlayersPerTeam, tournament, teamsManagement }) => {
  const {
    bulkInput,
    setBulkInput,
    parsedBulkTeams,
    setParsedBulkTeams,
    singleTeamName,
    setSingleTeamName,
    singlePlayersText,
    setSinglePlayersText,
    openPlayerEditor,
    openBonusEditor,
    deleteTeam,
    handleBulkParse,
    handleSingleAdd,
    addBulkTeams,
  } = teamsManagement;

  const [showBulkAdd, setShowBulkAdd] = useState(true);

  return (
    <div className="space-y-3">
      {/* Progress */}
      <div className="bg-card rounded-2xl border border-default p-3 shadow-card text-center">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-left">
            <p className="text-xs uppercase tracking-wider text-accent">
              {tournament.mode} • {tournament.totalMatches} matches
            </p>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-sm font-semibold text-primary">
                {teams.length} / {maxTeams} teams
              </span>
              <span className="text-xs text-muted">|</span>
              <span className="text-sm font-semibold text-primary">
                {totalPlayers} / {maxPlayers} players
              </span>
            </div>
          </div>
          <span
            className={`text-xs px-3 py-1 rounded-full font-medium border ${
              teams.length === maxTeams || totalPlayers === maxPlayers
                ? 'bg-success/20 text-success border-success/30'
                : 'bg-warning/20 text-warning border-warning/30'
            }`}
          >
            {teams.length === maxTeams || totalPlayers === maxPlayers ? '✅ Full' : `${maxTeams - teams.length} slots left`}
          </span>
        </div>
        <div className="w-full bg-hover h-1.5 rounded-full mt-2 overflow-hidden">
          <div
            className="bg-accent h-1.5 rounded-full transition-all"
            style={{ width: `${(totalPlayers / maxPlayers) * 100}%` }}
          />
        </div>
        <p className="text-xs text-secondary mt-1.5">
          {tournament.mode}: up to {maxPlayersPerTeam} players per team • Max {maxTeams} teams
        </p>
      </div>

      {canAddMore ? (
        <>
          {/* Bulk Add */}
          <div className="bg-card rounded-2xl border border-default overflow-hidden shadow-card">
            <div className="bg-accent/5 px-4 py-2 border-b border-default flex items-center justify-between">
              <h3 className="font-bold flex items-center gap-2 text-sm text-primary">
                <FaList className="text-accent" /> Bulk Add (3-12 Teams)
              </h3>
              <span className="text-xs text-secondary">Paste multiple teams</span>
            </div>
            <div className="p-3">
              <div className="space-y-2">
                <div>
                  <label className="block text-xs font-medium text-secondary mb-1">
                    Paste Team List
                    <span className="ml-2 text-muted">(players optional, one per line)</span>
                  </label>
                  <textarea
                    value={bulkInput}
                    onChange={(e) => setBulkInput(e.target.value)}
                    placeholder={`TeamName\nP1\nP2\nP3\nP4\n\nTeamName\nP1\nP2\nP3\nP4\n\nTeamName\nP1\nP2\nP3\nP4\n\n`}
                    className="w-full h-32 px-3 py-2 bg-input border border-default rounded-lg text-sm font-mono text-primary placeholder-muted focus:ring-2 focus:ring-accent/50 focus:border-accent outline-none resize-none transition"
                  />
                  <p className="text-xs text-muted mt-1">
                    💡 Format: TeamName (1 line), then players (1 per line, optional), blank line between teams
                  </p>
                </div>

                <button
                  onClick={handleBulkParse}
                  className="w-full bg-accent text-white py-2 rounded-lg text-sm font-semibold hover:shadow-glow transition flex items-center justify-center gap-2"
                >
                  <FaSearch /> Parse Teams
                </button>

                {parsedBulkTeams.length > 0 && (
                  <div className="bg-success/10 rounded-lg p-2 space-y-2 border border-success/20">
                    <p className="text-xs font-medium text-success">✅ Parsed {parsedBulkTeams.length} teams</p>
                    {parsedBulkTeams.map((team, idx) => (
                      <div key={idx} className="bg-input rounded-lg p-2 text-sm border border-default">
                        <span className="font-medium text-primary">{team.name}</span>
                        <span className="text-xs text-muted ml-2">({team.players.length} players)</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {team.players.map((player, i) => (
                            <span key={i} className="bg-hover px-2 py-0.5 rounded text-xs text-secondary">
                              {player}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                    <button
                      onClick={addBulkTeams}
                      className="w-full bg-success text-white py-2 rounded-lg text-sm font-semibold hover:shadow-glow transition"
                    >
                      <FaCheckCircle className="inline mr-1" /> Add All {parsedBulkTeams.length} Teams
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Single Add */}
          <div className="bg-card rounded-2xl border border-default overflow-hidden shadow-card">
            <div className="bg-accent/5 px-4 py-2 border-b border-default flex items-center justify-between">
              <h3 className="font-bold flex items-center gap-2 text-sm text-primary">
                <FaUserCog className="text-accent" /> Add One Team
              </h3>
              <span className="text-xs text-secondary">Manual entry</span>
            </div>
            <div className="p-3">
              <div className="space-y-2">
                <div>
                  <label className="block text-xs font-medium text-secondary mb-1">Team Name</label>
                  <input
                    type="text"
                    value={singleTeamName}
                    onChange={(e) => setSingleTeamName(e.target.value)}
                    placeholder="e.g. Team Alpha"
                    className="w-full px-3 py-2 bg-input border border-default rounded-lg text-sm text-primary placeholder-muted focus:ring-2 focus:ring-accent/50 focus:border-accent outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-secondary mb-1">
                    Players <span className="text-muted font-normal">(optional, one per line)</span>
                  </label>
                  <textarea
                    value={singlePlayersText}
                    onChange={(e) => setSinglePlayersText(e.target.value)}
                    placeholder={`Player1\nPlayer2\n...`}
                    className="w-full h-16 px-3 py-2 bg-input border border-default rounded-lg text-sm font-mono text-primary placeholder-muted focus:ring-2 focus:ring-accent/50 focus:border-accent outline-none resize-none transition"
                  />
                </div>

                <button
                  onClick={handleSingleAdd}
                  className="w-full bg-accent text-white py-2 rounded-lg text-sm font-semibold hover:shadow-glow transition flex items-center justify-center gap-2"
                >
                  <FaPlus /> Add Team
                </button>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="bg-success/10 rounded-2xl p-4 text-center text-success font-medium flex items-center justify-center gap-2 border border-success/20">
          <FaCheckCircle /> All slots filled! Maximum teams reached.
        </div>
      )}

      {/* Teams List */}
      <div className="bg-card rounded-2xl border border-default overflow-hidden shadow-card">
        <div className="bg-accent/5 px-4 py-2 border-b border-default flex items-center justify-between">
          <h3 className="font-bold flex items-center gap-2 text-sm text-primary">
            <FaUsers className="text-accent" /> Registered Teams
          </h3>
          <span className="text-xs text-secondary">{teams.length} / {maxTeams}</span>
        </div>
        <div className="p-3">
          {teams.length === 0 ? (
            <div className="text-center py-8 text-muted">
              <div className="text-4xl mb-2">👥</div>
              <p className="text-sm">No teams yet</p>
              <p className="text-xs">Add teams using Bulk or Single add above</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {teams.map((team) => (
                <div
                  key={team.id}
                  className="bg-input rounded-lg p-2 border border-default hover:border-accent/50 transition-shadow hover:shadow-card flex items-start justify-between"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="bg-accent text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shadow-glow flex-shrink-0">
                        {team.slot}
                      </span>
                      <span className="font-semibold text-sm text-primary truncate max-w-[120px]">{team.name}</span>
                    </div>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {team.players.length > 0 ? (
                        team.players.map((player, i) => (
                          <span
                            key={i}
                            className="bg-hover px-2 py-0.5 rounded-full text-[10px] border border-default flex items-center gap-1 text-secondary"
                          >
                            <FaUser size={8} className="text-muted" />
                            {player}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-muted italic">No players</span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-0.5 flex-shrink-0 ml-2">
                    <div className="flex gap-1">
                      <button
                        onClick={() => openBonusEditor(team.id)}
                        className="text-green-400 hover:text-green-600 transition p-1 rounded-full hover:bg-green-50"
                        title="Edit Bonus/Penalty"
                      >
                        <span className="text-sm font-bold">±</span>
                      </button>
                      <button
                        onClick={() => openPlayerEditor(team.id)}
                        className="text-blue-400 hover:text-blue-600 transition p-1 rounded-full hover:bg-blue-50"
                        title="Edit Players"
                      >
                        <FaUserEdit size={12} />
                      </button>
                      <button
                        onClick={() => deleteTeam(team.id)}
                        className="text-danger/70 hover:text-danger transition p-1 rounded-full hover:bg-danger/10"
                      >
                        <FaTrash size={12} />
                      </button>
                    </div>
                    <div className="text-[10px] text-secondary">
                      Bonus: <strong className={team.bonus >= 0 ? 'text-green-400' : 'text-red-400'}>{team.bonus || 0}</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TeamsManager;
import React, { useState } from "react";
import MatchEntry from "./MatchEntry";
import { useApp } from "../../context";

const MatchList = ({ totalMatches, bgImageUrl }) => {
  const { matchResults, teams } = useApp();
  const {
    activeMatch,
    setActiveMatch,
    getMatchStatus,
    isMatchCompleted,
    openAddMatch,
    deleteMatchResult,
    getMatchData,
    showAddMatch,
    setShowAddMatch,
    editingMatchNumber,
    setEditingMatchNumber,
    handleAddMatchResult,
  } = matchResults;

  const [localShowAddMatch, setLocalShowAddMatch] = useState(false);
  const [localEditingMatchNumber, setLocalEditingMatchNumber] = useState(null);

  const handleOpenAddMatch = (matchNumber = null) => {
    setLocalEditingMatchNumber(matchNumber);
    setLocalShowAddMatch(true);
    openAddMatch(matchNumber);
  };

  const handleCloseAddMatch = () => {
    setLocalShowAddMatch(false);
    setLocalEditingMatchNumber(null);
    setShowAddMatch(false);
  };

  const handleSaveMatch = () => {
    handleAddMatchResult();
    setLocalShowAddMatch(false);
    setLocalEditingMatchNumber(null);
  };

  const currentMatchData = getMatchData(activeMatch + 1);
  const isCompleted = isMatchCompleted(activeMatch + 1);

  return (
    <div className="space-y-3">
      {/* Match Tabs */}
      <div className="relative bg-card rounded-2xl border border-default p-3 shadow-card overflow-hidden">
        {bgImageUrl && (
          <div
            className="absolute inset-0 bg-cover bg-center opacity-20 pointer-events-none"
            style={{ backgroundImage: `url(${bgImageUrl})` }}
          />
        )}
        <div className="relative z-10 flex flex-wrap gap-1 justify-center">
          {Array.from({ length: totalMatches }, (_, i) => {
            const matchNum = i + 1;
            const status = getMatchStatus(matchNum);
            const isActive = activeMatch === i;
            const isCompleted = isMatchCompleted(matchNum);
            return (
              <button
                key={matchNum}
                onClick={() => setActiveMatch(i)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  isActive
                    ? "bg-accent text-white shadow-glow"
                    : isCompleted
                      ? "bg-success/20 text-success border border-success/30"
                      : "bg-hover text-secondary hover:bg-hover/70"
                }`}
              >
                Match {matchNum} {status}
              </button>
            );
          })}
        </div>
      </div>

      {/* Match Details */}
      <div className="relative bg-card rounded-2xl border border-default p-3 shadow-card overflow-hidden">
        {bgImageUrl && (
          <div
            className="absolute inset-0 bg-cover bg-center opacity-20 pointer-events-none"
            style={{ backgroundImage: `url(${bgImageUrl})` }}
          />
        )}
        <div className="relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h4 className="font-bold text-primary text-sm text-center flex-1">
              Match {activeMatch + 1}
            </h4>
            <div className="flex gap-2">
              {!isCompleted && !localEditingMatchNumber && (
                <button
                  onClick={() => handleOpenAddMatch(null)}
                  className="bg-accent text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 hover:shadow-glow transition"
                >
                  <span>+</span> Add Result
                </button>
              )}
              {isCompleted && (
                <>
                  <button
                    onClick={() => handleOpenAddMatch(activeMatch + 1)}
                    className="bg-yellow-500/80 text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 hover:bg-yellow-600 transition"
                  >
                    ✏️ Edit
                  </button>
                  <button
                    onClick={() => deleteMatchResult(activeMatch + 1)}
                    className="bg-danger/80 text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 hover:bg-danger transition"
                  >
                    🗑️ Delete
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Match Entry Form */}
          {localShowAddMatch && (
            <MatchEntry
              teams={teams}
              editingMatchNumber={localEditingMatchNumber}
              onCancel={handleCloseAddMatch}
              onSave={handleSaveMatch}
            />
          )}

          {/* Completed Match Results */}
          {isCompleted && !localShowAddMatch && (
            <div>
              <table className="w-full text-xs text-center">
                <thead>
                  <tr className="border-b border-default">
                    <th className="py-1.5 px-1 font-medium text-muted">Pos</th>
                    <th className="py-1.5 px-1 font-medium text-muted text-left">
                      Team
                    </th>
                    <th className="py-1.5 px-1 font-medium text-muted">
                      Kills
                    </th>
                    <th className="py-1.5 px-1 font-medium text-muted">
                      Points
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {currentMatchData
                    .filter((m) => m.hasResult)
                    .sort((a, b) => (a.position || 999) - (b.position || 999))
                    .map((item) => (
                      <tr
                        key={item.teamId}
                        className="border-b border-default/50"
                      >
                        <td className="py-1.5 px-1 font-bold text-primary">
                          {item.position}
                        </td>
                        <td className="py-1.5 px-1 font-medium text-primary truncate max-w-[100px] text-left">
                          {item.teamName}
                        </td>
                        <td className="py-1.5 px-1 font-bold text-orange-400">
                          {item.kills}
                        </td>
                        <td className="py-1.5 px-1 font-bold text-accent">
                          {item.points}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}

          {!isCompleted && !localShowAddMatch && (
            <div className="text-center py-6 text-muted text-sm">
              No results yet. Click "Add Result" to enter.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MatchList;

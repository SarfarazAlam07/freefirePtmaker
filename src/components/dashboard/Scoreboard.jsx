import React, { useMemo } from 'react';
import { FaTrophy, FaImage } from 'react-icons/fa';

const Scoreboard = ({ scoreboardData, bgImageUrl, tournament, topTeams, onBgSettings, onCertificate }) => {
  const hasData = useMemo(() => scoreboardData.length > 0, [scoreboardData]);

  return (
    <div className="relative bg-card rounded-2xl border border-default shadow-card overflow-hidden py-4">
      {bgImageUrl && (
        <div
          className="absolute inset-0 bg-cover bg-center pointer-events-none"
          style={{ backgroundImage: `url(${bgImageUrl})` }}
        />
      )}
      <div className="relative z-10 p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-base flex items-center gap-2 text-primary drop-shadow-md">
              <FaTrophy className="text-yellow-400" /> Rankings
            </h3>
            {topTeams.length > 0 && (
              <button
                onClick={onCertificate}
                className="text-xs bg-yellow-500/20 text-yellow-500 px-2 py-1 rounded-full border border-yellow-500/30 hover:bg-yellow-500/30 transition"
              >
                🏆 Certificates
              </button>
            )}
          </div>
          <button
            onClick={onBgSettings}
            className="text-muted hover:text-accent transition p-1 rounded-lg hover:bg-accent/10"
            title="Set background image"
          >
            <FaImage size={14} />
          </button>
        </div>

        {!hasData ? (
          <div className="text-center py-8 text-muted text-sm">No teams yet.</div>
        ) : (
          <div className="overflow-hidden">
            <table className="w-full text-xs text-center">
              <thead>
                <tr className="border-b border-default">
                  <th className="text-shadow-lg text-gray-200 py-1.5 px-1 font-medium text-muted">#</th>
                  <th className="text-shadow-lg text-gray-200 py-1.5 px-1 font-medium text-muted text-left">Team</th>
                  <th className="text-shadow-lg text-gray-200 py-1.5 px-1 font-medium text-muted">Booyah</th>
                  <th className="text-shadow-lg text-gray-200 py-1.5 px-1 font-medium text-muted">Kills</th>
                  <th className="text-shadow-lg text-gray-200 py-1.5 px-1 font-medium text-muted">Pos. Pts</th>
                  <th className="text-shadow-lg text-gray-50 py-1.5 px-1 font-medium text-muted">Total</th>
                </tr>
              </thead>
              <tbody>
                {scoreboardData.map((item, idx) => {
                  const isTop = idx < 3;
                  const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}`;
                  return (
                    <tr key={item.id} className={`border-b border-default ${isTop ? 'bg-accent/5' : ''}`}>
                      <td className="py-1.5 px-1 font-bold text-white">{medal}</td>
                      <td className="py-1.5 px-1 font-medium text-white truncate max-w-[100px] text-left">
                        {item.name}
                      </td>
                      <td className="py-1.5 px-1 font-bold text-yellow-400">{item.booyahCount}</td>
                      <td className="py-1.5 px-1 font-bold text-orange-400">{item.totalKills}</td>
                      <td className="py-1.5 px-1 font-bold text-blue-400">{item.positionPoints}</td>
                      <td className="py-1.5 px-1 font-bold text-accent">{item.totalPoints}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Scoreboard;
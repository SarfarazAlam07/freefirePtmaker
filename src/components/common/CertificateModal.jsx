import React from 'react';
import { FaTimes, FaDownload } from 'react-icons/fa';
import { useApp } from '../../context';
import { generateCertificateDES } from '../../utils/desUtils';

const CertificateModal = ({ onClose }) => {
  const { tournament, topTeams } = useApp();

  const downloadCertificate = (team, rank) => {
    const desData = generateCertificateDES(tournament, rank, team);
    const blob = new Blob([desData], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${team.name}_certificate.des`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const medals = ['🥇', '🥈', '🥉'];
  const rankNames = ['1st', '2nd', '3rd'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-card rounded-2xl max-w-md w-full p-6 shadow-2xl border border-default relative max-h-[90vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-3 right-3 text-muted hover:text-primary transition p-1">
          <FaTimes size={20} />
        </button>

        <div className="text-center mb-4">
          <h2 className="text-xl font-bold text-primary">🏆 Certificates</h2>
          <p className="text-sm text-secondary">Top 3 teams</p>
        </div>

        {topTeams.length === 0 ? (
          <div className="text-center py-8 text-muted">No teams have points yet.</div>
        ) : (
          <div className="space-y-3">
            {topTeams.slice(0, 3).map((item, idx) => {
              const team = item.team;
              const rank = item.rank;
              return (
                <div key={team.id} className="bg-elevated rounded-xl p-4 border border-default hover:border-accent/50 transition">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{medals[idx]}</span>
                      <div>
                        <p className="font-bold text-primary">{team.name}</p>
                        <p className="text-xs text-secondary">
                          {rankNames[idx]} • {team.totalPoints || 0} pts
                        </p>
                        {team.players?.length > 0 && (
                          <p className="text-xs text-muted">Players: {team.players.join(', ')}</p>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => downloadCertificate(team, rank)}
                      className="bg-accent text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 hover:shadow-glow transition"
                    >
                      <FaDownload size={12} /> .des
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-4 pt-3 border-t border-default flex justify-center">
          <button onClick={onClose} className="bg-hover text-secondary px-6 py-2 rounded-xl text-sm font-medium hover:bg-hover/80 transition">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default CertificateModal;
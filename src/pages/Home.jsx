import React from 'react';
import { useTournament } from '../context/TournamentContext';
import Layout from '../components/common/Layout';
import { FaPlus, FaHistory, FaTrophy, FaUsers, FaCalendarAlt, FaChevronRight, FaGamepad } from 'react-icons/fa';

const Home = ({ setPage }) => {
  const { tournaments } = useTournament();
  const activeTournaments = tournaments.filter(t => 
    t.currentMatch < t.totalMatches
  );
  const completedTournaments = tournaments.filter(t => 
    t.currentMatch >= t.totalMatches && t.totalMatches > 0
  );

  const getModeEmoji = (mode) => {
    const map = {
      solo: '🎯',
      due: '👥',
      squad: '👨‍👩‍👧‍👦'
    };
    return map[mode] || '🏆';
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  return (
    <Layout title="🎮 FreeFire Arena" showHome={false}>
      {/* Added p-4 for internal padding */}
      <div className="p-4 pb-4 space-y-5">
        {/* Hero Section */}
        <div className="bg-gradient-to-r from-primary to-orange-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-xl font-bold">Welcome Back! 👋</h2>
              <p className="text-sm opacity-90 mt-1">Manage your tournaments easily</p>
            </div>
            <span className="bg-white/20 px-3 py-1 rounded-full text-xs font-medium">
              {tournaments.length} Total
            </span>
          </div>
          <div className="grid grid-cols-3 gap-3 mt-4">
            <div className="bg-white/10 rounded-xl p-3 text-center backdrop-blur-sm">
              <div className="text-2xl font-bold">{tournaments.length}</div>
              <div className="text-xs opacity-80">Total</div>
            </div>
            <div className="bg-white/10 rounded-xl p-3 text-center backdrop-blur-sm">
              <div className="text-2xl font-bold text-yellow-300">{activeTournaments.length}</div>
              <div className="text-xs opacity-80">Live</div>
            </div>
            <div className="bg-white/10 rounded-xl p-3 text-center backdrop-blur-sm">
              <div className="text-2xl font-bold text-green-300">{completedTournaments.length}</div>
              <div className="text-xs opacity-80">Completed</div>
            </div>
          </div>
        </div>

        {/* Create Tournament Button */}
        <button 
          onClick={() => setPage('create')}
          className="w-full bg-white p-4 rounded-xl shadow-sm border-2 border-dashed border-primary/30 hover:border-primary hover:shadow-md transition-all flex items-center justify-between group"
        >
          <div className="flex items-center gap-4">
            <div className="bg-primary/10 p-3 rounded-full group-hover:bg-primary/20 transition">
              <FaPlus className="text-primary text-xl" />
            </div>
            <div className="text-left">
              <p className="font-bold text-gray-800">Create New Tournament</p>
              <p className="text-xs text-gray-400">Solo • Due • Squad</p>
            </div>
          </div>
          <FaChevronRight className="text-gray-300 group-hover:text-primary transition" />
        </button>

        {/* Active Tournaments Section */}
        {activeTournaments.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                Live Tournaments
              </h3>
              <span className="text-xs text-gray-400">{activeTournaments.length} active</span>
            </div>
            <div className="space-y-3">
              {activeTournaments.slice(0, 3).map((t, idx) => {
                const progress = Math.round((t.currentMatch / t.totalMatches) * 100);
                return (
                  <div 
                    key={t.id} 
                    onClick={() => setPage('dashboard', t.id)}
                    className="bg-white p-4 rounded-xl shadow-sm hover:shadow-md transition-all cursor-pointer border-l-4 border-primary"
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{getModeEmoji(t.mode)}</span>
                        <div>
                          <p className="font-bold text-gray-800">{t.name}</p>
                          <div className="flex items-center gap-2 text-xs text-gray-400 mt-0.5">
                            <span className="capitalize">{t.mode}</span>
                            <span>•</span>
                            <FaCalendarAlt size={10} />
                            <span>{formatDate(t.createdAt)}</span>
                          </div>
                        </div>
                      </div>
                      <span className="bg-primary/10 text-primary text-xs px-2.5 py-1 rounded-full font-medium">
                        Match {t.currentMatch + 1}/{t.totalMatches}
                      </span>
                    </div>
                    <div className="mt-3">
                      <div className="flex justify-between text-xs text-gray-400 mb-0.5">
                        <span>Progress</span>
                        <span>{progress}%</span>
                      </div>
                      <div className="w-full bg-gray-200 h-1.5 rounded-full">
                        <div 
                          className="bg-gradient-to-r from-primary to-orange-500 h-1.5 rounded-full transition-all duration-500" 
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-2 text-xs text-gray-400">
                      <FaUsers size={10} />
                      <span>{t.teams?.length || 0} teams</span>
                    </div>
                  </div>
                );
              })}
              {activeTournaments.length > 3 && (
                <button 
                  onClick={() => setPage('history')}
                  className="w-full text-center text-sm text-primary font-medium py-2 hover:underline"
                >
                  + {activeTournaments.length - 3} more active tournaments
                </button>
              )}
            </div>
          </div>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white rounded-xl p-4 shadow-sm text-center hover:shadow-md transition">
            <div className="text-2xl mb-1">🏆</div>
            <div className="font-bold text-gray-800">{tournaments.length}</div>
            <div className="text-xs text-gray-400">Total Tournaments</div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm text-center hover:shadow-md transition">
            <div className="text-2xl mb-1">👥</div>
            <div className="font-bold text-gray-800">
              {tournaments.reduce((acc, t) => acc + (t.teams?.length || 0), 0)}
            </div>
            <div className="text-xs text-gray-400">Total Teams</div>
          </div>
        </div>

        {/* History Button */}
        <button 
          onClick={() => setPage('history')}
          className="w-full bg-white p-4 rounded-xl shadow-sm flex items-center justify-between hover:shadow-md transition"
        >
          <div className="flex items-center gap-3">
            <div className="bg-gray-100 p-2 rounded-full">
              <FaHistory className="text-gray-600" />
            </div>
            <div className="text-left">
              <p className="font-medium text-gray-800">Tournament History</p>
              <p className="text-xs text-gray-400">View all past tournaments</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400">{tournaments.length}</span>
            <FaChevronRight className="text-gray-300" />
          </div>
        </button>
      </div>
    </Layout>
  );
};

export default Home;
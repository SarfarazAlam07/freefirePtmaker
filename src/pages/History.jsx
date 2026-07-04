import React, { useState } from 'react';
import { useTournament } from '../context/TournamentContext';
import Layout from '../components/common/Layout';
import { 
  FaTrophy, FaCalendarAlt, FaClock, FaTrash, 
  FaUsers, FaSearch, FaChevronRight, FaEye,
  FaGamepad, FaTimes, FaFilter
} from 'react-icons/fa';

const History = ({ setPage }) => {
  const { tournaments, setTournaments } = useTournament();
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all'); // all | active | completed

  // Format date with time
  const formatDateTime = (dateString) => {
    const date = new Date(dateString);
    return {
      date: date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      }),
      time: date.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      })
    };
  };

  // Get mode emoji
  const getModeEmoji = (mode) => {
    const map = {
      solo: '🎯',
      due: '👥',
      squad: '👨‍👩‍👧‍👦'
    };
    return map[mode] || '🏆';
  };

  // Get mode label
  const getModeLabel = (mode) => {
    const map = {
      solo: 'Solo',
      due: 'Due',
      squad: 'Squad'
    };
    return map[mode] || mode;
  };

  // Delete tournament
  const deleteTournament = (id, name) => {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    const updated = tournaments.filter(t => t.id !== id);
    setTournaments(updated);
  };

  // Get status
  const getStatus = (t) => {
    if (t.currentMatch >= t.totalMatches && t.totalMatches > 0) {
      return { label: 'Completed', color: 'bg-green-100 text-green-700' };
    }
    if (t.currentMatch > 0) {
      return { label: `Match ${t.currentMatch + 1}/${t.totalMatches}`, color: 'bg-yellow-100 text-yellow-700' };
    }
    return { label: 'Not Started', color: 'bg-gray-100 text-gray-500' };
  };

  // Filter tournaments
  const filteredTournaments = tournaments.filter(t => {
    const matchesSearch = t.name.toLowerCase().includes(searchTerm.toLowerCase());
    if (!matchesSearch) return false;
    if (filter === 'active') return t.currentMatch < t.totalMatches;
    if (filter === 'completed') return t.currentMatch >= t.totalMatches;
    return true;
  });

  // Sort by newest first
  const sortedTournaments = [...filteredTournaments].sort((a, b) => 
    new Date(b.createdAt) - new Date(a.createdAt)
  );

  return (
    <Layout title="Tournament History" onBack={() => setPage('home')} showHome={false}>
      {/* Added p-4 for internal padding */}
      <div className="p-4 pb-4 space-y-4">
        {/* Search & Filter */}
        <div className="space-y-3">
          <div className="relative">
            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search tournaments..."
              className="w-full pl-10 pr-10 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none transition bg-white"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <FaTimes size={14} />
              </button>
            )}
          </div>

          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-1.5 rounded-full text-xs font-medium transition ${
                filter === 'all'
                  ? 'bg-primary text-white'
                  : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilter('active')}
              className={`px-4 py-1.5 rounded-full text-xs font-medium transition ${
                filter === 'active'
                  ? 'bg-yellow-500 text-white'
                  : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
              }`}
            >
              🔴 Active
            </button>
            <button
              onClick={() => setFilter('completed')}
              className={`px-4 py-1.5 rounded-full text-xs font-medium transition ${
                filter === 'completed'
                  ? 'bg-green-500 text-white'
                  : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
              }`}
            >
              ✅ Completed
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="flex justify-between items-center px-1">
          <span className="text-sm text-gray-500">
            {sortedTournaments.length} tournament{sortedTournaments.length !== 1 ? 's' : ''}
          </span>
          {sortedTournaments.length > 0 && (
            <button
              onClick={() => {
                if (!confirm('Delete all tournaments?')) return;
                setTournaments([]);
              }}
              className="text-xs text-red-500 hover:text-red-700 transition"
            >
              Clear All
            </button>
          )}
        </div>

        {/* Tournament List */}
        {sortedTournaments.length === 0 ? (
          <div className="bg-white rounded-xl p-10 text-center shadow-sm border border-gray-100">
            <div className="text-6xl mb-4">📭</div>
            <p className="text-gray-500 font-medium">
              {searchTerm ? 'No tournaments match your search' : 'No tournaments yet'}
            </p>
            <p className="text-sm text-gray-400 mt-1">
              {searchTerm ? 'Try a different search term' : 'Create your first tournament to get started!'}
            </p>
            {!searchTerm && (
              <button
                onClick={() => setPage('create')}
                className="mt-4 bg-primary text-white px-6 py-2 rounded-xl text-sm font-semibold hover:bg-orange-600 transition"
              >
                Create Tournament
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {sortedTournaments.map((t) => {
              const { date, time } = formatDateTime(t.createdAt);
              const status = getStatus(t);
              const teamCount = t.teams?.length || 0;
              const isCompleted = t.currentMatch >= t.totalMatches;
              
              return (
                <div 
                  key={t.id} 
                  className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-all border border-gray-100"
                >
                  <div className="flex items-start gap-3">
                    <span className="text-2xl flex-shrink-0 mt-0.5">{getModeEmoji(t.mode)}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-gray-800 truncate">{t.name}</p>
                        <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${status.color}`}>
                          {status.label}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-gray-400">
                        <span className="capitalize">{getModeLabel(t.mode)}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <FaGamepad size={10} />
                          {t.totalMatches} matches
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <FaUsers size={10} />
                          {teamCount} teams
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <FaCalendarAlt size={10} />
                          {date}
                        </span>
                        <span className="flex items-center gap-1">
                          <FaClock size={10} />
                          {time}
                        </span>
                      </div>
                      {/* Progress bar for incomplete tournaments */}
                      {!isCompleted && t.totalMatches > 0 && (
                        <div className="mt-2">
                          <div className="w-full bg-gray-200 h-1 rounded-full">
                            <div 
                              className="bg-primary h-1 rounded-full transition-all"
                              style={{ width: `${(t.currentMatch / t.totalMatches) * 100}%` }}
                            />
                          </div>
                          <p className="text-[10px] text-gray-400 mt-0.5">
                            {t.currentMatch} / {t.totalMatches} matches done
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex justify-end gap-1 mt-2 pt-2 border-t border-gray-100">
                    <button
                      onClick={() => setPage('dashboard', t.id)}
                      className="px-3 py-1.5 text-primary hover:bg-primary/10 rounded-lg text-xs font-medium transition flex items-center gap-1"
                    >
                      <FaEye size={12} /> View
                    </button>
                    <button
                      onClick={() => deleteTournament(t.id, t.name)}
                      className="px-3 py-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg text-xs font-medium transition flex items-center gap-1"
                    >
                      <FaTrash size={12} /> Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default History;
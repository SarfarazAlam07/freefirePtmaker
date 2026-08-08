import React, { useState } from 'react';
import { useTournament } from '../context/TournamentContext';
import Layout from '../components/common/Layout';
import { FaSearch, FaTimes, FaCalendarAlt, FaClock, FaUsers, FaGamepad, FaEye, FaTrash } from 'react-icons/fa';

const History = ({ setPage }) => {
  const { tournaments, setTournaments } = useTournament();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const filtered = tournaments
    .filter(t => t.name.toLowerCase().includes(search.toLowerCase()))
    .filter(t => {
      if (filter === 'active') return t.currentMatch < t.totalMatches;
      if (filter === 'completed') return t.currentMatch >= t.totalMatches;
      return true;
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const formatDateTime = (d) => {
    const date = new Date(d);
    return {
      date: date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      time: date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
    };
  };

  const getStatus = (t) => {
    if (t.currentMatch >= t.totalMatches && t.totalMatches > 0)
      return { label: 'Completed', color: 'text-success bg-success/20 border-success/30' };
    if (t.currentMatch > 0)
      return { label: `Match ${t.currentMatch + 1}/${t.totalMatches}`, color: 'text-warning bg-warning/20 border-warning/30' };
    return { label: 'Not Started', color: 'text-muted bg-hover border-default' };
  };

  const deleteTournament = (id, name) => {
    if (!confirm(`Delete "${name}"?`)) return;
    setTournaments(tournaments.filter(t => t.id !== id));
  };

  return (
    <Layout title="Tournament History" onBack={() => setPage('home')} showHome={false}>
      <div className="space-y-4">
        <div className="relative">
          <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tournaments..."
            className="w-full pl-10 pr-10 py-2.5 bg-input border border-default rounded-xl text-sm text-primary placeholder-muted  focus:ring-2 focus:ring-accent/50 focus:border-accent outline-none transition"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted hover:text-secondary">
              <FaTimes size={14} />
            </button>
          )}
        </div>
        <div className="flex gap-2 flex-wrap">
          {['all', 'active', 'completed'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium transition ${
                filter === f
                  ? 'bg-accent text-white'
                  : 'bg-hover text-secondary hover:bg-hover/80'
              }`}
            >
              {f === 'all' ? 'All' : f === 'active' ? '🔴 Active' : '✅ Completed'}
            </button>
          ))}
        </div>
        <div className="flex justify-between items-center px-1">
          <span className="text-sm text-muted">{filtered.length} tournament{filtered.length !== 1 ? 's' : ''}</span>
          {filtered.length > 0 && (
            <button onClick={() => { if (confirm('Delete all?')) setTournaments([]); }} className="text-xs text-danger hover:text-danger/80 transition">
              Clear All
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="bg-card rounded-2xl p-10 text-center shadow-card border border-default">
            <div className="text-6xl mb-4">📭</div>
            <p className="text-muted font-medium">{search ? 'No matches' : 'No tournaments yet'}</p>
            {!search && (
              <button onClick={() => setPage('create')} className="mt-4 bg-accent text-white px-6 py-2 rounded-xl text-sm font-semibold hover:shadow-glow transition">
                Create Tournament
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((t) => {
              const { date, time } = formatDateTime(t.createdAt);
              const status = getStatus(t);
              const isCompleted = t.currentMatch >= t.totalMatches;
              return (
                <div key={t.id} className="bg-card rounded-2xl p-4 shadow-card border border-default hover:shadow-glow transition">
                  <div className="flex items-start gap-3">
                    <span className="text-2xl flex-shrink-0 mt-0.5">
                      {t.mode === 'solo' ? '🎯' : t.mode === 'due' ? '👥' : '👨‍👩‍👧‍👦'}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-primary truncate">{t.name}</p>
                        <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium border ${status.color}`}>
                          {status.label}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-secondary">
                        <span className="capitalize">{t.mode}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1"><FaGamepad size={10} /> {t.totalMatches} matches</span>
                        <span>•</span>
                        <span className="flex items-center gap-1"><FaUsers size={10} /> {t.teams?.length || 0} teams</span>
                        <span>•</span>
                        <span className="flex items-center gap-1"><FaCalendarAlt size={10} /> {date}</span>
                        <span className="flex items-center gap-1"><FaClock size={10} /> {time}</span>
                      </div>
                      {!isCompleted && t.totalMatches > 0 && (
                        <div className="mt-2">
                          <div className="w-full bg-hover h-1 rounded-full">
                            <div className="bg-accent h-1 rounded-full" style={{ width: `${(t.currentMatch / t.totalMatches) * 100}%` }} />
                          </div>
                          <p className="text-[10px] text-muted mt-0.5">{t.currentMatch} / {t.totalMatches} matches done</p>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex justify-end gap-1 mt-2 pt-2 border-t border-default">
                    <button onClick={() => setPage('dashboard', t.id)} className="px-3 py-1.5 text-accent hover:bg-accent/10 rounded-lg text-xs font-medium transition flex items-center gap-1">
                      <FaEye size={12} /> View
                    </button>
                    <button onClick={() => deleteTournament(t.id, t.name)} className="px-3 py-1.5 text-danger hover:bg-danger/10 rounded-lg text-xs font-medium transition flex items-center gap-1">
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
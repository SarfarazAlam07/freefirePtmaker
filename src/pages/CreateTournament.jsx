import React, { useState } from 'react';
import { useTournament } from '../context/TournamentContext';
import Layout from '../components/common/Layout';
import { FaTrophy } from 'react-icons/fa';
import { sanitizeInput } from '../utils/security';

const CreateTournament = ({ setPage }) => {
  const { createTournament } = useTournament();
  const [formData, setFormData] = useState({
    name: '',
    mode: 'squad',
    totalMatches: 3,
  });

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      alert('Please enter tournament name!');
      return;
    }
    if (formData.totalMatches < 1) {
      alert('Please enter at least 1 match!');
      return;
    }
    const tournamentId = createTournament({
      name: sanitizeInput(formData.name),
      mode: formData.mode,
      totalMatches: parseInt(formData.totalMatches),
      teams: [],
      currentMatch: 0,
    });
    setPage('addTeams', tournamentId);
  };

  const getModeInfo = () => {
    const info = {
      solo: { icon: '👤', label: 'Solo', desc: '1 player per team (max 48 players)' },
      due: { icon: '👥', label: 'Due', desc: '2 players per team (max 48 players)' },
      squad: { icon: '👨‍👩‍👧‍👦', label: 'Squad', desc: '2–4 players per team (max 48 players)' },
    };
    return info[formData.mode];
  };

  const modeInfo = getModeInfo();

  return (
    <Layout title="Create Tournament" onBack={() => setPage('home')} showHome={false}>
      <form onSubmit={handleSubmit} className="p-4 pb-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h3 className="font-bold text-gray-800 flex items-center gap-2 mb-4">
            <FaTrophy className="text-primary" /> Tournament Details
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tournament Name</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleFormChange}
                placeholder="e.g. FF Showdown"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/50 focus:border-primary text-sm outline-none transition"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Mode</label>
              <div className="grid grid-cols-3 gap-2">
                {['solo', 'due', 'squad'].map((mode) => {
                  const info = {
                    solo: { icon: '👤', label: 'Solo' },
                    due: { icon: '👥', label: 'Due' },
                    squad: { icon: '👨‍👩‍👧‍👦', label: 'Squad' },
                  };
                  const isActive = formData.mode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, mode }))}
                      className={`py-2.5 px-3 rounded-lg border-2 text-sm font-medium transition ${
                        isActive
                          ? 'border-primary bg-primary/10 text-primary shadow-sm'
                          : 'border-gray-200 text-gray-500 hover:border-gray-300'
                      }`}
                    >
                      <span className="block text-xl">{info[mode].icon}</span>
                      <span className="text-xs">{info[mode].label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-gray-400 mt-1.5">{modeInfo.desc}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Total Matches</label>
              <input
                type="number"
                name="totalMatches"
                value={formData.totalMatches}
                placeholder='Input a total match'
                onChange={handleFormChange}
                min="1"
                max="20"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/50 focus:border-primary text-sm outline-none transition"
                required
              />
              <p className="text-xs text-gray-400 mt-1">Minimum 1, maximum 20</p>
            </div>

            <div className="bg-blue-50 rounded-lg p-3 text-xs text-blue-700 flex items-start gap-2">
              <span>💡</span>
              <span>
                After creating, you'll add teams and players.
                <br />
                <span className="font-medium">Mode:</span> {modeInfo.label} • 
                <span className="font-medium ml-1">Matches:</span> {formData.totalMatches}
              </span>
            </div>

            <button
              type="submit"
              className="w-full bg-gradient-to-r from-primary to-orange-600 text-white py-3 rounded-xl font-semibold hover:shadow-lg hover:scale-[1.02] transition"
            >
              🚀 Create Tournament & Add Teams
            </button>
          </div>
        </div>
      </form>
    </Layout>
  );
};

export default CreateTournament;
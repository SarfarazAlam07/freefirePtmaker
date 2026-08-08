import React, { useState, useEffect } from 'react';
import { useTournament } from '../context/TournamentContext';
import Layout from '../components/common/Layout';
import { FaTrophy, FaArrowRight, FaSave, FaUndo } from 'react-icons/fa';
import { sanitizeInput } from '../utils/security';

const POINTS_PRESETS = {
  official: {
    position: { 1: 12, 2: 9, 3: 8, 4: 7, 5: 6, 6: 5, 7: 4, 8: 3, 9: 2, 10: 1, 11: 0, 12: 0 },
    kill: 1,
  },
};

const CreateTournament = ({ setPage }) => {
  const { createTournament } = useTournament();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    mode: 'squad',
    totalMatches: 3,
  });
  const [pointSettings, setPointSettings] = useState({ ...POINTS_PRESETS.official });
  const [maxPositions, setMaxPositions] = useState(12);
  const [teamNamesInput, setTeamNamesInput] = useState('');

  // Load saved preset
  useEffect(() => {
    const saved = localStorage.getItem('ff-points-preset');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setPointSettings(parsed);
      } catch (e) {}
    }
  }, []);

  // Update max positions when mode changes
  useEffect(() => {
    const configs = { solo: 48, due: 24, squad: 12 };
    const max = configs[formData.mode] || 12;
    setMaxPositions(max);
    const newPos = { ...pointSettings.position };
    for (let i = 1; i <= max; i++) {
      if (!(i in newPos)) newPos[i] = 0;
    }
    setPointSettings(prev => ({ ...prev, position: newPos }));
  }, [formData.mode]);

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handlePositionChange = (pos, value) => {
    const num = parseInt(value) || 0;
    setPointSettings(prev => ({
      ...prev,
      position: { ...prev.position, [pos]: num },
    }));
  };

  const handleKillChange = (e) => {
    const val = parseInt(e.target.value) || 0;
    setPointSettings(prev => ({ ...prev, kill: val }));
  };

  const loadPreset = (preset) => setPointSettings(preset);
  const savePreset = () => {
    localStorage.setItem('ff-points-preset', JSON.stringify(pointSettings));
    alert('Points preset saved!');
  };
  const loadDefault = () => loadPreset(POINTS_PRESETS.official);

  // Parse team names with optional slot numbers
  const parseTeamLines = (text) => {
    const lines = text.split('\n').map(t => t.trim()).filter(t => t !== '');
    const teams = [];
    let nextSlot = 1;
    const usedSlots = new Set();

    for (const line of lines) {
      const match = line.match(/^\s*(\d+)\s*[\.\s\-]\s*(.+)$/);
      if (match) {
        const slot = parseInt(match[1]);
        const name = match[2].trim();
        if (!usedSlots.has(slot)) {
          usedSlots.add(slot);
          teams.push({ name, slot });
          if (slot >= nextSlot) nextSlot = slot + 1;
        } else {
          while (usedSlots.has(nextSlot)) nextSlot++;
          teams.push({ name, slot: nextSlot });
          usedSlots.add(nextSlot);
          nextSlot++;
        }
      } else {
        while (usedSlots.has(nextSlot)) nextSlot++;
        teams.push({ name: line, slot: nextSlot });
        usedSlots.add(nextSlot);
        nextSlot++;
      }
    }
    return teams;
  };

  const handleContinue = () => {
    if (step === 1) {
      if (!formData.name.trim()) {
        alert('Please enter tournament name!');
        return;
      }
      if (formData.totalMatches < 1) {
        alert('At least 1 match required.');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      setStep(3);
    } else if (step === 3) {
      const parsedTeams = parseTeamLines(teamNamesInput);
      if (parsedTeams.length === 0) {
        alert('Please enter at least one team name!');
        return;
      }
      const maxTeams = { solo: 48, due: 24, squad: 12 }[formData.mode];
      if (parsedTeams.length > maxTeams) {
        alert(`Maximum ${maxTeams} teams allowed for ${formData.mode} mode.`);
        return;
      }
      const invalidSlot = parsedTeams.find(t => t.slot > maxTeams);
      if (invalidSlot) {
        alert(`Slot number ${invalidSlot.slot} exceeds maximum ${maxTeams} for ${formData.mode} mode.`);
        return;
      }

      const teams = parsedTeams.map((team, idx) => ({
        id: `team_${Date.now()}_${idx}`,
        name: sanitizeInput(team.name),
        slot: team.slot,
        players: [],
        playerIds: [],
        matches: [],
        totalPoints: 0,
        totalKills: 0,
        adjustments: [],
      }));

      // Create tournament with teams array
      const tournamentId = createTournament({
        name: sanitizeInput(formData.name),
        mode: formData.mode,
        totalMatches: parseInt(formData.totalMatches),
        pointSettings: pointSettings,
        teams: teams,  // <-- this is the key
        currentMatch: 0,
      });

      setPage('dashboard', tournamentId);
    }
  };

  const goBack = () => {
    if (step > 1) setStep(step - 1);
  };

  // Step renderers (unchanged)
  const renderDetails = () => (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-secondary mb-1">Tournament Name</label>
        <input
          type="text"
          name="name"
          value={formData.name}
          onChange={handleFormChange}
          placeholder="e.g. FF Showdown 2024"
          className="w-full px-4 py-2.5 bg-input border border-default rounded-lg text-sm text-primary focus:ring-2 focus:ring-accent/50 focus:border-accent outline-none"
          required
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-secondary mb-2">Mode</label>
        <div className="grid grid-cols-3 gap-2">
          {['solo', 'due', 'squad'].map((mode) => {
            const info = { solo: '👤', due: '👥', squad: '👨‍👩‍👧‍👦' };
            const isActive = formData.mode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, mode }))}
                className={`py-2.5 px-3 rounded-lg border-2 text-sm font-medium transition capitalize ${
                  isActive
                    ? 'border-accent bg-accent/10 text-accent shadow-glow'
                    : 'border-default text-secondary hover:border-accent/50'
                }`}
              >
                <span className="block text-xl">{info[mode]}</span>
                <span className="text-xs">{mode}</span>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-muted mt-1.5">
          {formData.mode === 'solo' && '1 player per team (max 48 players)'}
          {formData.mode === 'due' && '2 players per team (max 48 players)'}
          {formData.mode === 'squad' && '2–4 players per team (max 48 players)'}
        </p>
      </div>
      <div>
        <label className="block text-sm font-medium text-secondary mb-1">Total Matches</label>
        <input
          type="number"
          name="totalMatches"
          value={formData.totalMatches}
          onChange={handleFormChange}
          min="1"
          max="20"
          className="w-full px-4 py-2.5 bg-input border border-default rounded-lg text-sm text-primary focus:ring-2 focus:ring-accent/50 focus:border-accent outline-none"
          required
        />
        <p className="text-xs text-muted mt-1">Minimum 1, maximum 20</p>
      </div>
      <button
        onClick={handleContinue}
        className="w-full bg-accent text-white py-3 rounded-xl font-semibold hover:shadow-glow transition flex items-center justify-center gap-2"
      >
        Next: Points System <FaArrowRight />
      </button>
    </div>
  );

  const renderPoints = () => {
    const positions = Array.from({ length: maxPositions }, (_, i) => i + 1);
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-primary">Points Configuration</h3>
          <div className="flex gap-2">
            <button
              onClick={loadDefault}
              className="text-xs bg-accent/10 text-accent px-3 py-1 rounded-full border border-accent/30 hover:bg-accent/20 transition"
            >
              <FaUndo className="inline mr-1" size={12} /> Default FF
            </button>
            <button
              onClick={savePreset}
              className="text-xs bg-green-500/10 text-green-500 px-3 py-1 rounded-full border border-green-500/30 hover:bg-green-500/20 transition"
            >
              <FaSave className="inline mr-1" size={12} /> Save Preset
            </button>
          </div>
        </div>
        <div className="bg-elevated rounded-xl p-3 border border-default">
          <div className="flex items-center gap-4 mb-2">
            <span className="text-sm font-medium text-secondary">Kill Points:</span>
            <input
              type="number"
              min="0"
              value={pointSettings.kill}
              onChange={handleKillChange}
              className="w-20 px-3 py-1 bg-input border border-default rounded-lg text-sm text-primary focus:ring-2 focus:ring-accent/50"
            />
          </div>
          <div className="overflow-x-auto">
            <div className="flex gap-3 pb-2 min-w-max">
              {positions.map((pos) => (
                <div key={pos} className="flex flex-col items-center">
                  <span className="text-xs text-muted mb-1">Pos {pos}</span>
                  <input
                    type="number"
                    min="0"
                    value={pointSettings.position[pos] || 0}
                    onChange={(e) => handlePositionChange(pos, e.target.value)}
                    className="w-14 px-2 py-1 bg-input border border-default rounded-lg text-sm text-center text-primary focus:ring-2 focus:ring-accent/50"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="bg-accent/5 rounded-xl p-3 text-xs text-secondary border border-accent/20">
          💡 Points are awarded based on position and kills. You can adjust each position's points.
        </div>
        <div className="flex gap-3">
          <button
            onClick={goBack}
            className="flex-1 bg-hover text-secondary py-2.5 rounded-xl font-semibold hover:bg-hover/80 transition"
          >
            Back
          </button>
          <button
            onClick={handleContinue}
            className="flex-1 bg-accent text-white py-2.5 rounded-xl font-semibold hover:shadow-glow transition flex items-center justify-center gap-2"
          >
            Next: Teams <FaArrowRight />
          </button>
        </div>
      </div>
    );
  };

  const renderTeams = () => {
    const maxTeams = { solo: 48, due: 24, squad: 12 }[formData.mode];
    return (
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-secondary mb-1">
            Enter Team Names (one per line)
            <span className="ml-2 text-muted text-xs">
              (Max {maxTeams} teams)
            </span>
          </label>
          <textarea
            value={teamNamesInput}
            onChange={(e) => setTeamNamesInput(e.target.value)}
            placeholder={`1. RK ESPORTS\n2. XPERT DEVIL\n3. UFM E-SPORTS\n4. BABLU GANG\n...`}
            className="w-full h-40 px-3 py-2 bg-input border border-default rounded-xl text-sm font-mono text-primary placeholder-muted focus:ring-2 focus:ring-accent/50 focus:border-accent outline-none resize-none transition"
          />
          <p className="text-xs text-muted mt-1">
            💡 Format: <span className="font-mono">[Slot Number]. [Team Name]</span> (e.g., <span className="font-mono">1. RK ESPORTS</span>)
            <br />
            Or just type team names without slot numbers – they will be assigned automatically.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={goBack}
            className="flex-1 bg-hover text-secondary py-2.5 rounded-xl font-semibold hover:bg-hover/80 transition"
          >
            Back
          </button>
          <button
            onClick={handleContinue}
            className="flex-1 bg-green-500 text-white py-2.5 rounded-xl font-semibold hover:shadow-glow transition flex items-center justify-center gap-2"
          >
            🚀 Create Tournament
          </button>
        </div>
      </div>
    );
  };

  const renderStep = () => {
    switch (step) {
      case 1: return renderDetails();
      case 2: return renderPoints();
      case 3: return renderTeams();
      default: return null;
    }
  };

  const stepTitles = ['Tournament Details', 'Points System', 'Team Names'];

  return (
    <Layout title="Create Tournament" onBack={() => setPage('home')} showHome={false}>
      <div className="bg-card rounded-2xl shadow-card border border-default p-5">
        <div className="flex items-center justify-between mb-6">
          {stepTitles.map((title, idx) => (
            <div key={idx} className="flex items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                  step > idx ? 'bg-accent text-white' :
                  step === idx + 1 ? 'bg-accent text-white shadow-glow' :
                  'bg-hover text-muted'
                }`}
              >
                {idx + 1}
              </div>
              {idx < stepTitles.length - 1 && (
                <div className={`flex-1 h-0.5 mx-2 ${step > idx ? 'bg-accent' : 'bg-hover'}`} />
              )}
            </div>
          ))}
        </div>
        <h2 className="text-lg font-bold text-primary mb-4">{stepTitles[step - 1]}</h2>
        {renderStep()}
      </div>
    </Layout>
  );
};

export default CreateTournament;
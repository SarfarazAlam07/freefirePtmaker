import React, { useRef } from "react";
import { useTournament } from "../context/TournamentContext";
import Layout from "../components/common/Layout";
import {
  FaPlus,
  FaHistory,
  FaTrophy,
  FaUsers,
  FaCalendarAlt,
  FaChevronRight,
  FaUpload,
  FaShare,
  FaFileAlt,
} from "react-icons/fa";
import { parseTournamentDES, isValidDES } from "../utils/desUtils";

const Home = ({ setPage }) => {
  const { tournaments, setTournaments } = useTournament();
  const fileInputRef = useRef(null);
  const desInputRef = useRef(null);

  const activeTournaments = tournaments.filter(
    (t) => t.currentMatch < t.totalMatches,
  );
  const completedTournaments = tournaments.filter(
    (t) => t.currentMatch >= t.totalMatches && t.totalMatches > 0,
  );

  // Validate tournament data structure
  const validateTournament = (data) => {
    if (!data.id || typeof data.id !== "string") {
      throw new Error('Missing or invalid "id" field');
    }
    if (!data.name || typeof data.name !== "string") {
      throw new Error('Missing or invalid "name" field');
    }
    if (!data.mode || !["solo", "due", "squad"].includes(data.mode)) {
      throw new Error(
        'Missing or invalid "mode" field (must be solo/due/squad)',
      );
    }
    if (typeof data.totalMatches !== "number" || data.totalMatches < 1) {
      throw new Error(
        'Missing or invalid "totalMatches" field (must be a number >= 1)',
      );
    }
    if (!Array.isArray(data.teams)) {
      throw new Error('Missing or invalid "teams" field (must be an array)');
    }
    data.teams.forEach((team, idx) => {
      if (!team.id) {
        throw new Error(`Team at index ${idx} is missing "id"`);
      }
      if (!team.name || typeof team.name !== "string") {
        throw new Error(`Team "${team.id}" is missing a valid "name"`);
      }
      if (typeof team.slot !== "number") {
        throw new Error(`Team "${team.name}" is missing a valid "slot"`);
      }
      if (!Array.isArray(team.players)) {
        throw new Error(
          `Team "${team.name}" has invalid "players" (must be an array)`,
        );
      }
      if (!Array.isArray(team.matches)) {
        team.matches = [];
      }
      team.totalPoints = team.totalPoints || 0;
      team.totalKills = team.totalKills || 0;
      team.bonus = team.bonus || 0;
    });
    data.currentMatch = data.currentMatch || 0;
    data.pointSettings = data.pointSettings || {
      position: {
        1: 12,
        2: 9,
        3: 8,
        4: 7,
        5: 6,
        6: 5,
        7: 4,
        8: 3,
        9: 2,
        10: 1,
        11: 0,
        12: 0,
      },
      kill: 1,
    };
    data.createdAt = data.createdAt || new Date().toISOString();
    return data;
  };

  // Import tournament from JSON file
  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const rawData = JSON.parse(event.target.result);
        const data = validateTournament(rawData);
        importTournamentData(data);
      } catch (err) {
        alert(`❌ Import failed: ${err.message}`);
        console.error("Import error:", err);
      }
    };
    reader.onerror = () => {
      alert("Failed to read file. Please try again.");
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  // Import tournament from .des file
  const handleDESImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const desText = event.target.result;
        if (!isValidDES(desText)) {
          alert("Invalid .des file format.");
          return;
        }
        const data = parseTournamentDES(desText);
        if (!data) {
          alert("Failed to parse .des file.");
          return;
        }
        // Validate the parsed data
        const validated = validateTournament(data);
        importTournamentData(validated);
      } catch (err) {
        alert(`❌ Import failed: ${err.message}`);
        console.error("DES Import error:", err);
      }
    };
    reader.onerror = () => {
      alert("Failed to read file. Please try again.");
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  // Common import function
  const importTournamentData = (data) => {
    const exists = tournaments.some((t) => t.id === data.id);
    if (exists) {
      if (!confirm(`Tournament "${data.name}" already exists. Replace it?`)) {
        return;
      }
      const updated = tournaments.map((t) => (t.id === data.id ? data : t));
      setTournaments(updated);
    } else {
      setTournaments([...tournaments, data]);
    }
    setPage("dashboard", data.id);
    alert(`✅ Tournament "${data.name}" imported successfully!`);
  };

  const triggerImport = () => {
    fileInputRef.current?.click();
  };

  const triggerDESImport = () => {
    desInputRef.current?.click();
  };

  const getModeEmoji = (mode) => {
    const map = {
      solo: "🎯",
      due: "👥",
      squad: "👨‍👩‍👧‍👦",
    };
    return map[mode] || "🏆";
  };

  const formatDate = (dateString) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch {
      return "Unknown date";
    }
  };

  return (
    <Layout title="🎮 FreeFire Arena" showHome={false}>
      {/* Hidden file inputs */}
      <input
        type="file"
        accept=".json"
        ref={fileInputRef}
        onChange={handleImport}
        className="hidden"
      />
      <input
        type="file"
        accept=".des"
        ref={desInputRef}
        onChange={handleDESImport}
        className="hidden"
      />

      <div className="p-4 pb-4 space-y-5">
        {/* Hero Section */}
        <div className="bg-gradient-to-r from-primary to-orange-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-xl font-bold">Welcome Back! 👋</h2>
              <p className="text-sm opacity-90 mt-1">
                Manage your tournaments easily
              </p>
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
              <div className="text-2xl font-bold text-yellow-300">
                {activeTournaments.length}
              </div>
              <div className="text-xs opacity-80">Live</div>
            </div>
            <div className="bg-white/10 rounded-xl p-3 text-center backdrop-blur-sm">
              <div className="text-2xl font-bold text-green-300">
                {completedTournaments.length}
              </div>
              <div className="text-xs opacity-80">Completed</div>
            </div>
          </div>
        </div>

        {/* Action Buttons - Create, Import JSON, Import .des */}
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => setPage("create")}
            className="bg-card p-3 rounded-xl shadow-card border border-default hover:border-primary hover:shadow-glow transition-all flex flex-col items-center justify-center gap-1 group"
          >
            <div className="bg-primary/10 p-2 rounded-full group-hover:bg-primary/20 transition">
              <FaPlus className="text-primary text-lg" />
            </div>
            <p className="font-bold text-primary text-xs">Create</p>
            <p className="text-[10px] text-muted">New</p>
          </button>

          <button
            onClick={triggerImport}
            className="bg-card p-3 rounded-xl shadow-card border border-default hover:border-green-500 hover:shadow-glow transition-all flex flex-col items-center justify-center gap-1 group"
          >
            <div className="bg-green-500/10 p-2 rounded-full group-hover:bg-green-500/20 transition">
              <FaUpload className="text-green-500 text-lg" />
            </div>
            <p className="font-bold text-green-500 text-xs">JSON</p>
            <p className="text-[10px] text-muted">Import</p>
          </button>

          <button
            onClick={triggerDESImport}
            className="bg-card p-3 rounded-xl shadow-card border border-default hover:border-purple-500 hover:shadow-glow transition-all flex flex-col items-center justify-center gap-1 group"
          >
            <div className="bg-purple-500/10 p-2 rounded-full group-hover:bg-purple-500/20 transition">
              <FaFileAlt className="text-purple-500 text-lg" />
            </div>
            <p className="font-bold text-purple-500 text-xs">.des</p>
            <p className="text-[10px] text-muted">Import</p>
          </button>
        </div>

        {/* Active Tournaments Section */}
        {activeTournaments.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-muted uppercase tracking-wider flex items-center gap-2">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                Live Tournaments
              </h3>
              <span className="text-xs text-muted">
                {activeTournaments.length} active
              </span>
            </div>
            <div className="space-y-3">
              {activeTournaments.slice(0, 3).map((t, idx) => {
                const progress =
                  t.totalMatches > 0
                    ? Math.round((t.currentMatch / t.totalMatches) * 100)
                    : 0;
                return (
                  <div
                    key={t.id}
                    onClick={() => setPage("dashboard", t.id)}
                    className="bg-card p-4 rounded-xl shadow-card hover:shadow-glow transition cursor-pointer border-l-4 border-primary"
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{getModeEmoji(t.mode)}</span>
                        <div>
                          <p className="font-bold text-primary">{t.name}</p>
                          <div className="flex items-center gap-2 text-xs text-muted mt-0.5">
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
                      <div className="flex justify-between text-xs text-muted mb-0.5">
                        <span>Progress</span>
                        <span>{progress}%</span>
                      </div>
                      <div className="w-full bg-hover h-1.5 rounded-full">
                        <div
                          className="bg-gradient-to-r from-primary to-orange-500 h-1.5 rounded-full transition-all duration-500"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-2 text-xs text-muted">
                      <FaUsers size={10} />
                      <span>{t.teams?.length || 0} teams</span>
                    </div>
                  </div>
                );
              })}
              {activeTournaments.length > 3 && (
                <button
                  onClick={() => setPage("history")}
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
          <div className="bg-card rounded-xl p-4 shadow-card text-center hover:shadow-glow transition">
            <div className="text-2xl mb-1">🏆</div>
            <div className="font-bold text-primary">{tournaments.length}</div>
            <div className="text-xs text-muted">Total Tournaments</div>
          </div>
          <div className="bg-card rounded-xl p-4 shadow-card text-center hover:shadow-glow transition">
            <div className="text-2xl mb-1">👥</div>
            <div className="font-bold text-primary">
              {tournaments.reduce((acc, t) => acc + (t.teams?.length || 0), 0)}
            </div>
            <div className="text-xs text-muted">Total Teams</div>
          </div>
        </div>

        {/* History Button */}
        <button
          onClick={() => setPage("history")}
          className="w-full bg-card p-4 rounded-xl shadow-card flex items-center justify-between hover:shadow-glow transition"
        >
          <div className="flex items-center gap-3">
            <div className="bg-hover p-2 rounded-full">
              <FaHistory className="text-secondary" />
            </div>
            <div className="text-left">
              <p className="font-medium text-primary">Tournament History</p>
              <p className="text-xs text-muted">View all past tournaments</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted">{tournaments.length}</span>
            <FaChevronRight className="text-muted" />
          </div>
        </button>

        {/* Share/Export Info */}
        <div className="bg-accent/5 rounded-xl p-3 border border-accent/20 text-center text-xs text-secondary">
          <FaShare className="inline mr-1 text-accent" />
          Share tournaments via JSON or .des export. Import them here to
          continue.
          <br />
          <span className="text-[10px] text-muted">
            .des files are Base64 encoded JSON
          </span>
        </div>
      </div>
    </Layout>
  );
};

export default Home;

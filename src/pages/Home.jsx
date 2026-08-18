import React, { useRef, useState, useEffect } from "react";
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
  FaDownload,
  FaFire,
  FaBolt,
  FaSkull,
  FaCrown,
} from "react-icons/fa";
import {
  parseTournamentDES,
  isValidDES,
  generateTournamentDES,
} from "../utils/desUtils";
import { saveTournamentData, loadTournamentData } from "../utils/storage";

// Gaming colors
const GAMING_COLORS = {
  primary: "#FF6B00",
  secondary: "#1A1A2E",
  accent: "#E94560",
  neon: "#00FF88",
  purple: "#7B2FBE",
};

const Home = ({ setPage }) => {
  const { tournaments, setTournaments } = useTournament();
  const fileInputRef = useRef(null);
  const desInputRef = useRef(null);
  const [desHistory, setDesHistory] = useState([]);
  const [showDesHistory, setShowDesHistory] = useState(false);

  // Load .des history from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("ff_des_history");
    if (saved) {
      try {
        setDesHistory(JSON.parse(saved));
      } catch (e) {}
    }
  }, []);

  // Save .des history to localStorage
  const saveDesHistory = (data) => {
    const newHistory = [data, ...desHistory.slice(0, 9)];
    setDesHistory(newHistory);
    localStorage.setItem("ff_des_history", JSON.stringify(newHistory));
  };

  const activeTournaments = tournaments.filter(
    (t) => t.currentMatch < t.totalMatches,
  );
  const completedTournaments = tournaments.filter(
    (t) => t.currentMatch >= t.totalMatches && t.totalMatches > 0,
  );

  const validateTournament = (data) => {
    if (!data.id || typeof data.id !== "string") {
      throw new Error('Missing or invalid "id" field');
    }
    if (!data.name || typeof data.name !== "string") {
      throw new Error('Missing or invalid "name" field');
    }
    if (!data.mode || !["solo", "due", "squad"].includes(data.mode)) {
      throw new Error('Missing or invalid "mode" field');
    }
    if (typeof data.totalMatches !== "number" || data.totalMatches < 1) {
      throw new Error('Missing or invalid "totalMatches" field');
    }
    if (!Array.isArray(data.teams)) {
      throw new Error('Missing or invalid "teams" field');
    }
    data.teams.forEach((team, idx) => {
      if (!team.id) throw new Error(`Team at index ${idx} is missing "id"`);
      if (!team.name || typeof team.name !== "string") {
        throw new Error(`Team "${team.id}" is missing a valid "name"`);
      }
      if (typeof team.slot !== "number") {
        throw new Error(`Team "${team.name}" is missing a valid "slot"`);
      }
      if (!Array.isArray(team.players)) {
        throw new Error(`Team "${team.name}" has invalid "players"`);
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
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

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
        const validated = validateTournament(data);
        // Save to history
        saveDesHistory({
          name: validated.name,
          id: validated.id,
          mode: validated.mode,
          date: new Date().toISOString(),
        });
        importTournamentData(validated);
      } catch (err) {
        alert(`❌ Import failed: ${err.message}`);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  // Generate .des for current tournament
  const generateAndDownloadDES = (tournament, type = "full") => {
    if (!tournament) return;
    let data;
    const scoreboardData = getScoreboardData(tournament);

    switch (type) {
      case "final":
        data = {
          type: "final_table",
          tournament: {
            id: tournament.id,
            name: tournament.name,
            mode: tournament.mode,
            totalMatches: tournament.totalMatches,
          },
          teams: tournament.teams
            .filter((t) => t.matches?.length > 0)
            .map((team) => {
              const matches = team.matches || [];
              let kills = 0,
                posPts = 0,
                booyah = 0;
              matches.forEach((m) => {
                kills += m.kills || 0;
                posPts += tournament.pointSettings?.position[m.position] || 0;
                if (m.position === 1) booyah++;
              });
              const bonus = team.bonus || 0;
              return {
                name: team.name,
                players: team.players,
                kills,
                positionPoints: posPts,
                booyahCount: booyah,
                bonus,
                totalPoints:
                  posPts +
                  kills * (tournament.pointSettings?.kill || 1) +
                  bonus,
              };
            }),
          generatedAt: new Date().toISOString(),
        };
        break;
      case "certificate_1":
      case "certificate_2":
      case "certificate_3": {
        const rank = parseInt(type.split("_")[1]);
        const team = scoreboardData[rank - 1];
        if (!team) {
          alert(`Team at rank ${rank} not found.`);
          return;
        }
        data = {
          type: "certificate",
          rank,
          tournamentName: tournament.name,
          tournamentMode: tournament.mode,
          tournamentDate: new Date(tournament.createdAt).toLocaleDateString(
            "en-IN",
            {
              day: "2-digit",
              month: "long",
              year: "numeric",
            },
          ),
          teamName: team.name,
          players: team.players || [],
          totalPoints: team.totalPoints || 0,
          totalKills: team.totalKills || 0,
          booyahCount: team.booyahCount || 0,
          positionPoints: team.positionPoints || 0,
          generatedAt: new Date().toISOString(),
        };
        break;
      }
      default: // full
        data = {
          type: "full",
          id: tournament.id,
          name: tournament.name,
          mode: tournament.mode,
          totalMatches: tournament.totalMatches,
          teams: tournament.teams,
          pointSettings: tournament.pointSettings,
          currentMatch: tournament.currentMatch,
          createdAt: tournament.createdAt,
        };
    }

    const desData = generateTournamentDES(data);
    if (!desData) {
      alert("Failed to generate .des file.");
      return;
    }
    const blob = new Blob([desData], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const rankMap = { 1: "1st", 2: "2nd", 3: "3rd" };
    const nameMap = {
      full: "full_tournament",
      final: "final_table",
      certificate_1: "1st_certificate",
      certificate_2: "2nd_certificate",
      certificate_3: "3rd_certificate",
    };
    a.download = `${tournament.name}_${nameMap[type]}.des`;
    document.body.appendChild(a);
    a.href = url;
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getScoreboardData = (tournament) => {
    if (!tournament || !tournament.teams) return [];
    const pts = tournament.pointSettings || {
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
    return tournament.teams
      .map((team) => {
        const matches = team.matches || [];
        let totalKills = 0,
          positionPoints = 0,
          booyahCount = 0;
        matches.forEach((m) => {
          totalKills += m.kills || 0;
          positionPoints += pts.position[m.position] || 0;
          if (m.position === 1) booyahCount++;
        });
        const bonus = team.bonus || 0;
        positionPoints += bonus;
        const totalPoints = positionPoints + totalKills * pts.kill;
        return {
          ...team,
          totalKills,
          positionPoints,
          booyahCount,
          bonus,
          totalPoints,
        };
      })
      .sort((a, b) => {
        if (b.totalPoints !== a.totalPoints)
          return b.totalPoints - a.totalPoints;
        if (b.booyahCount !== a.booyahCount)
          return b.booyahCount - a.booyahCount;
        if (b.totalKills !== a.totalKills) return b.totalKills - a.totalKills;
        return b.positionPoints - a.positionPoints;
      })
      .map((item, idx) => ({ ...item, rank: idx + 1 }));
  };

  const triggerImport = () => fileInputRef.current?.click();
  const triggerDESImport = () => desInputRef.current?.click();

  const getModeEmoji = (mode) =>
    ({ solo: "🎯", due: "👥", squad: "👨‍👩‍👧‍👦" })[mode] || "🏆";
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

  // Get top 3 teams for current tournament (for .des options)
  const getTop3 = () => {
    if (tournaments.length === 0) return [];
    // Use the first tournament as default, or let user select
    return getScoreboardData(tournaments[0]).slice(0, 3);
  };

  return (
    <Layout title="🔥 FreeFire Arena" showHome={false}>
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

      <div className="p-4 pb-4 space-y-5 bg-gradient-to-b from-gray-900 to-gray-800 min-h-screen">
        {/* Hero Section - Gaming Style */}
        <div className="relative overflow-hidden rounded-2xl p-6 text-white shadow-2xl bg-gradient-to-r from-orange-600 to-pink-600 border border-orange-400/30">
          <div className="absolute top-0 right-0 text-8xl opacity-10">🎮</div>
          <div className="absolute bottom-0 left-0 text-6xl opacity-10">⚡</div>
          <div className="relative z-10">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-2xl font-bold flex items-center gap-2">
                  <FaFire className="text-yellow-400 animate-pulse" /> Welcome
                  Back!
                </h2>
                <p className="text-sm opacity-90 mt-1">
                  Manage your tournaments like a pro
                </p>
              </div>
              <span className="bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-medium border border-white/30">
                {tournaments.length} Total
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3 mt-4">
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 text-center border border-white/20 hover:bg-white/20 transition">
                <div className="text-2xl font-bold">{tournaments.length}</div>
                <div className="text-xs opacity-80">Total</div>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 text-center border border-white/20 hover:bg-white/20 transition">
                <div className="text-2xl font-bold text-yellow-300">
                  {activeTournaments.length}
                </div>
                <div className="text-xs opacity-80">Live</div>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 text-center border border-white/20 hover:bg-white/20 transition">
                <div className="text-2xl font-bold text-green-300">
                  {completedTournaments.length}
                </div>
                <div className="text-xs opacity-80">Done</div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons - Gaming Style */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setPage("create")}
            className="bg-gradient-to-r from-orange-500 to-orange-600 p-4 rounded-xl shadow-glow border border-orange-400/30 hover:shadow-2xl hover:scale-105 transition-all flex items-center justify-center gap-3 group"
          >
            <div className="bg-white/20 p-2 rounded-full group-hover:bg-white/30 transition">
              <FaPlus className="text-white text-lg" />
            </div>
            <div className="text-left text-white">
              <p className="font-bold text-sm">Create</p>
              <p className="text-xs opacity-80">New Tournament</p>
            </div>
          </button>

          <button
            onClick={triggerImport}
            className="bg-gradient-to-r from-green-600 to-emerald-600 p-4 rounded-xl shadow-glow border border-green-400/30 hover:shadow-2xl hover:scale-105 transition-all flex items-center justify-center gap-3 group"
          >
            <div className="bg-white/20 p-2 rounded-full group-hover:bg-white/30 transition">
              <FaUpload className="text-white text-lg" />
            </div>
            <div className="text-left text-white">
              <p className="font-bold text-sm">Import</p>
              <p className="text-xs opacity-80">JSON / .des</p>
            </div>
          </button>
        </div>

        {/* .des Quick Actions - Gaming Style */}
        <div className="bg-gray-800/80 backdrop-blur-sm rounded-xl border border-purple-500/30 p-4 shadow-glow">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-purple-400 flex items-center gap-2">
              <FaFileAlt /> .des Actions
            </h3>
            <span className="text-xs text-gray-400">Quick Export</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => {
                if (tournaments.length === 0) {
                  alert("No tournament to export. Create one first!");
                  return;
                }
                generateAndDownloadDES(tournaments[0], "full");
              }}
              className="bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/30 rounded-lg p-2 text-xs text-purple-300 transition flex items-center justify-center gap-1"
            >
              📦 Full
            </button>
            <button
              onClick={() => {
                if (tournaments.length === 0) {
                  alert("No tournament to export. Create one first!");
                  return;
                }
                generateAndDownloadDES(tournaments[0], "final");
              }}
              className="bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/30 rounded-lg p-2 text-xs text-blue-300 transition flex items-center justify-center gap-1"
            >
              🏆 Final PT
            </button>
            <button
              onClick={() => {
                if (tournaments.length === 0) {
                  alert("No tournament to export. Create one first!");
                  return;
                }
                generateAndDownloadDES(tournaments[0], "certificate_1");
              }}
              className="bg-yellow-500/20 hover:bg-yellow-500/30 border border-yellow-500/30 rounded-lg p-2 text-xs text-yellow-300 transition flex items-center justify-center gap-1"
            >
              🥇 1st Cert
            </button>
            <button
              onClick={() => {
                if (tournaments.length === 0) {
                  alert("No tournament to export. Create one first!");
                  return;
                }
                generateAndDownloadDES(tournaments[0], "certificate_2");
              }}
              className="bg-gray-500/20 hover:bg-gray-500/30 border border-gray-500/30 rounded-lg p-2 text-xs text-gray-300 transition flex items-center justify-center gap-1"
            >
              🥈 2nd Cert
            </button>
            <button
              onClick={() => {
                if (tournaments.length === 0) {
                  alert("No tournament to export. Create one first!");
                  return;
                }
                generateAndDownloadDES(tournaments[0], "certificate_3");
              }}
              className="bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/30 rounded-lg p-2 text-xs text-amber-300 transition flex items-center justify-center gap-1"
            >
              🥉 3rd Cert
            </button>
            <button
              onClick={triggerDESImport}
              className="bg-green-500/20 hover:bg-green-500/30 border border-green-500/30 rounded-lg p-2 text-xs text-green-300 transition flex items-center justify-center gap-1"
            >
              📥 Import .des
            </button>
          </div>
        </div>

        {/* Active Tournaments */}
        {activeTournaments.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-2">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                Live Tournaments
              </h3>
              <span className="text-xs text-gray-500">
                {activeTournaments.length} active
              </span>
            </div>
            <div className="space-y-3">
              {activeTournaments.slice(0, 3).map((t) => {
                const progress =
                  t.totalMatches > 0
                    ? Math.round((t.currentMatch / t.totalMatches) * 100)
                    : 0;
                return (
                  <div
                    key={t.id}
                    onClick={() => setPage("dashboard", t.id)}
                    className="bg-gray-800/80 backdrop-blur-sm p-4 rounded-xl border border-gray-700 hover:border-orange-500/50 hover:shadow-glow transition cursor-pointer group"
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{getModeEmoji(t.mode)}</span>
                        <div>
                          <p className="font-bold text-white group-hover:text-orange-400 transition">
                            {t.name}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-gray-400 mt-0.5">
                            <span className="capitalize">{t.mode}</span>
                            <span>•</span>
                            <FaCalendarAlt size={10} />
                            <span>{formatDate(t.createdAt)}</span>
                          </div>
                        </div>
                      </div>
                      <span className="bg-orange-500/20 text-orange-400 text-xs px-2.5 py-1 rounded-full font-medium border border-orange-500/30">
                        Match {t.currentMatch + 1}/{t.totalMatches}
                      </span>
                    </div>
                    <div className="mt-3">
                      <div className="flex justify-between text-xs text-gray-500 mb-0.5">
                        <span>Progress</span>
                        <span>{progress}%</span>
                      </div>
                      <div className="w-full bg-gray-700 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-orange-500 to-pink-500 h-1.5 rounded-full transition-all duration-500"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-2 text-xs text-gray-500">
                      <FaUsers size={10} />
                      <span>{t.teams?.length || 0} teams</span>
                    </div>
                  </div>
                );
              })}
              {activeTournaments.length > 3 && (
                <button
                  onClick={() => setPage("history")}
                  className="w-full text-center text-sm text-orange-400 font-medium py-2 hover:text-orange-300 transition"
                >
                  + {activeTournaments.length - 3} more active tournaments
                </button>
              )}
            </div>
          </div>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-gray-800/80 backdrop-blur-sm rounded-xl p-4 text-center border border-gray-700 hover:border-orange-500/30 hover:shadow-glow transition">
            <div className="text-2xl mb-1">🏆</div>
            <div className="font-bold text-white">{tournaments.length}</div>
            <div className="text-xs text-gray-400">Total Tournaments</div>
          </div>
          <div className="bg-gray-800/80 backdrop-blur-sm rounded-xl p-4 text-center border border-gray-700 hover:border-orange-500/30 hover:shadow-glow transition">
            <div className="text-2xl mb-1">👥</div>
            <div className="font-bold text-white">
              {tournaments.reduce((acc, t) => acc + (t.teams?.length || 0), 0)}
            </div>
            <div className="text-xs text-gray-400">Total Teams</div>
          </div>
        </div>

        {/* History Button */}
        <button
          onClick={() => setPage("history")}
          className="w-full bg-gray-800/80 backdrop-blur-sm p-4 rounded-xl border border-gray-700 flex items-center justify-between hover:border-orange-500/30 hover:shadow-glow transition group"
        >
          <div className="flex items-center gap-3">
            <div className="bg-gray-700 p-2 rounded-full group-hover:bg-orange-500/20 transition">
              <FaHistory className="text-gray-400 group-hover:text-orange-400 transition" />
            </div>
            <div className="text-left">
              <p className="font-medium text-white group-hover:text-orange-400 transition">
                Tournament History
              </p>
              <p className="text-xs text-gray-500">View all past tournaments</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500">{tournaments.length}</span>
            <FaChevronRight className="text-gray-500 group-hover:text-orange-400 transition" />
          </div>
        </button>

        {/* .des History */}
        {desHistory.length > 0 && (
          <div className="bg-gray-800/80 backdrop-blur-sm rounded-xl border border-gray-700 p-3">
            <button
              onClick={() => setShowDesHistory(!showDesHistory)}
              className="w-full flex items-center justify-between text-xs text-gray-400 hover:text-white transition"
            >
              <span className="flex items-center gap-2">
                <FaFileAlt size={12} /> Recent .des Imports
              </span>
              <span>{showDesHistory ? "▲" : "▼"}</span>
            </button>
            {showDesHistory && (
              <div className="mt-2 space-y-1 max-h-32 overflow-y-auto">
                {desHistory.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between text-xs text-gray-500 py-1 border-b border-gray-700/50"
                  >
                    <span>{item.name}</span>
                    <span className="text-gray-600">
                      {new Date(item.date).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Home;

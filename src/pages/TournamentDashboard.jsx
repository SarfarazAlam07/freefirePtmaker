import React, { useState, useEffect, useRef } from "react";
import { useTournament } from "../context/TournamentContext";
import { useTheme } from "../context/ThemeContext";
import Layout from "../components/common/Layout";
import {
  FaTrophy,
  FaPlus,
  FaTrash,
  FaChartLine,
  FaUsers,
  FaGamepad,
  FaCheck,
  FaTimes,
  FaUserPlus,
  FaUser,
  FaCheckCircle,
  FaSearch,
  FaList,
  FaUserCog,
  FaFire,
  FaEdit,
  FaUserEdit,
  FaImage,
  FaShare,
  FaDownload,
  FaUpload,
} from "react-icons/fa";
import {
  calculatePoints,
  getModeConfig,
  parseMatchResult,
} from "../utils/playerUtils";
import { sanitizeTeamName, sanitizePlayerName } from "../utils/security";

const TournamentDashboard = ({ tournamentId, setPage }) => {
  const { tournaments, updateTournament, updatePlayerCache } = useTournament();
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [tournament, setTournament] = useState(null);
  const [activeMatch, setActiveMatch] = useState(0);
  const [showAddMatch, setShowAddMatch] = useState(false);
  const [viewMode, setViewMode] = useState("scoreboard");
  const [editingMatchNumber, setEditingMatchNumber] = useState(null);

  // State for editing players
  const [editingTeamId, setEditingTeamId] = useState(null);
  const [playerInputText, setPlayerInputText] = useState("");

  // State for editing bonus/penalty
  const [editingBonusTeamId, setEditingBonusTeamId] = useState(null);
  const [bonusInputValue, setBonusInputValue] = useState("");

  // State for background image
  const [showBgSettings, setShowBgSettings] = useState(false);
  const [bgImageUrl, setBgImageUrl] = useState("");
  const fileInputRef = useRef(null);

  // State for import/export
  const [showImportModal, setShowImportModal] = useState(false);
  const fileInputRefImport = useRef(null);

  // Team management state
  const [bulkInput, setBulkInput] = useState("");
  const [parsedBulkTeams, setParsedBulkTeams] = useState([]);
  const [singleTeamName, setSingleTeamName] = useState("");
  const [singlePlayersText, setSinglePlayersText] = useState("");

  // Match result state
  const [resultRows, setResultRows] = useState([]);
  const [pasteText, setPasteText] = useState("");
  const [showPasteArea, setShowPasteArea] = useState(false);
  // Autocomplete state
  const [activeAutocompleteIndex, setActiveAutocompleteIndex] = useState(-1);
  const [showAutocomplete, setShowAutocomplete] = useState(false);
  const [filteredSuggestions, setFilteredSuggestions] = useState([]);
  const [currentRowIndex, setCurrentRowIndex] = useState(-1);

  // ============= CONSTANTS =============
  const config = getModeConfig(tournament?.mode || "squad");
  const maxTeams = config.maxTeams;
  const maxPlayers = config.maxPlayers;
  const maxPlayersPerTeam =
    tournament?.mode === "squad" ? 4 : tournament?.mode === "due" ? 2 : 1;

  // Recalculate totals (bonus added to position points)
  const recalculateTeamTotals = (tournamentData) => {
    if (!tournamentData || !tournamentData.teams) return tournamentData;
    const updatedTeams = tournamentData.teams.map((team) => {
      const matches = team.matches || [];
      let totalPoints = 0,
        totalKills = 0;
      matches.forEach((m) => {
        totalPoints += m.points || 0;
        totalKills += m.kills || 0;
      });
      const bonus = team.bonus || 0;
      return { ...team, totalPoints, totalKills, bonus };
    });
    return { ...tournamentData, teams: updatedTeams };
  };

  useEffect(() => {
    const found = tournaments.find((t) => t.id === tournamentId);
    if (found) {
      const recalculated = recalculateTeamTotals(found);
      setTournament(recalculated);
      const nextMatch = recalculated.currentMatch || 0;
      setActiveMatch(nextMatch);
      if (recalculated.backgroundImage) {
        setBgImageUrl(recalculated.backgroundImage);
      }
    }
  }, [tournamentId, tournaments]);

  if (!tournament) {
    return (
      <Layout
        title="Loading..."
        onBack={() => setPage("home")}
        showHome={false}
      >
        <div className="flex items-center justify-center min-h-[200px] text-muted text-sm">
          Loading...
        </div>
      </Layout>
    );
  }

  const totalMatches = tournament.totalMatches;
  const teams = tournament.teams || [];
  const currentMatchIndex = tournament.currentMatch || 0;
  const totalPlayers = teams.reduce((acc, t) => acc + t.players.length, 0);
  const canAddMore = teams.length < maxTeams && totalPlayers < maxPlayers;

  const pointSettings = tournament.pointSettings || {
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

  // Helper validation
  const getAllExistingPlayerNames = () => {
    const allPlayers = [];
    teams.forEach((team) => {
      team.players.forEach((p) => allPlayers.push(p.toLowerCase()));
    });
    return allPlayers;
  };
  const getAllExistingTeamNames = () => {
    return teams.map((t) => t.name.toLowerCase());
  };
  const validateTeam = (teamName, players) => {
    const errors = [];
    const existingTeams = getAllExistingTeamNames();
    const existingPlayers = getAllExistingPlayerNames();
    if (existingTeams.includes(teamName.toLowerCase())) {
      errors.push(`Team "${teamName}" already exists.`);
    }
    const playerNames = players.map((p) => p.toLowerCase());
    const dup = playerNames.filter((p, idx) => playerNames.indexOf(p) !== idx);
    if (dup.length) {
      errors.push(
        `Team "${teamName}" has duplicate players: ${dup.join(", ")}.`,
      );
    }
    const conflict = players.filter((p) =>
      existingPlayers.includes(p.toLowerCase()),
    );
    if (conflict.length) {
      errors.push(`Players already in other teams: ${conflict.join(", ")}.`);
    }
    return errors;
  };

  // ============ BULK ADD ============
  const parseBulkText = (text) => {
    const blocks = text.split(/\n\s*\n/).filter((b) => b.trim() !== "");
    const parsed = [];
    for (const block of blocks) {
      const lines = block
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l);
      if (lines.length < 1) continue;
      const teamName = lines[0];
      const players = lines.slice(1);
      parsed.push({ name: teamName, players });
    }
    return parsed;
  };
  const handleBulkParse = () => {
    if (!bulkInput.trim()) {
      alert("Please paste team list!");
      return;
    }
    const parsed = parseBulkText(bulkInput);
    if (parsed.length === 0) {
      alert(
        "No valid teams found. Format:\nTeamName\nPlayer1\nPlayer2\n...\n\n(blank line between teams)",
      );
      return;
    }
    if (parsed.length < 3) {
      alert("Minimum 3 teams required.");
      return;
    }
    if (parsed.length > 12) {
      alert("Maximum 12 teams allowed.");
      return;
    }
    let hasError = false;
    const validTeams = [];
    for (const team of parsed) {
      const count = team.players.length;
      if (count > maxPlayersPerTeam) {
        alert(
          `Team "${team.name}" has ${count} players. Maximum ${maxPlayersPerTeam} allowed.`,
        );
        hasError = true;
        break;
      }
      const allPlayersSoFar = [...getAllExistingPlayerNames()];
      validTeams.forEach((t) =>
        t.players.forEach((p) => allPlayersSoFar.push(p.toLowerCase())),
      );
      const allTeamNamesSoFar = [
        ...getAllExistingTeamNames(),
        ...validTeams.map((t) => t.name.toLowerCase()),
      ];
      if (allTeamNamesSoFar.includes(team.name.toLowerCase())) {
        alert(`Team "${team.name}" already exists.`);
        hasError = true;
        break;
      }
      const dupPlayers = team.players.filter((p) =>
        allPlayersSoFar.includes(p.toLowerCase()),
      );
      if (dupPlayers.length) {
        alert(`Players already exist: ${dupPlayers.join(", ")}.`);
        hasError = true;
        break;
      }
      const within = team.players.filter(
        (p, idx) => team.players.indexOf(p) !== idx,
      );
      if (within.length) {
        alert(
          `Team "${team.name}" has duplicate players: ${within.join(", ")}.`,
        );
        hasError = true;
        break;
      }
      validTeams.push(team);
    }
    if (hasError) return;
    const totalNew = validTeams.reduce((a, t) => a + t.players.length, 0);
    if (totalPlayers + totalNew > maxPlayers) {
      alert(`Max ${maxPlayers} players allowed. Currently ${totalPlayers}.`);
      return;
    }
    if (teams.length + validTeams.length > maxTeams) {
      alert(`Max ${maxTeams} teams allowed. Currently ${teams.length}.`);
      return;
    }
    setParsedBulkTeams(validTeams);
  };

  const addBulkTeams = () => {
    if (!parsedBulkTeams.length) return;
    const updatedTeams = [...teams];
    const offset = teams.length;
    parsedBulkTeams.forEach((teamData, idx) => {
      const newTeam = {
        id: `team_${Date.now()}_${idx}`,
        name: sanitizeTeamName(teamData.name),
        slot: offset + idx + 1,
        players: teamData.players.map((p) => p.trim()),
        playerIds: teamData.players.map((_, i) => `${Date.now()}_${idx}_${i}`),
        matches: [],
        totalPoints: 0,
        totalKills: 0,
        bonus: 0,
        adjustments: [],
      };
      updatedTeams.push(newTeam);
      newTeam.players.forEach((p) => {
        updatePlayerCache(p, {
          teamId: newTeam.id,
          teamName: newTeam.name,
          slot: newTeam.slot,
        });
      });
    });
    updateTournament(tournamentId, { teams: updatedTeams });
    const updatedT = { ...tournament, teams: updatedTeams };
    setTournament(recalculateTeamTotals(updatedT));
    setBulkInput("");
    setParsedBulkTeams([]);
    alert(`${parsedBulkTeams.length} teams added!`);
  };

  // ============ SINGLE ADD ============
  const handleSingleAdd = () => {
    const name = singleTeamName.trim();
    if (!name) {
      alert("Please enter a team name.");
      return;
    }
    const players = singlePlayersText
      .split("\n")
      .map((p) => sanitizePlayerName(p.trim()))
      .filter((p) => p !== "");
    if (players.length > maxPlayersPerTeam) {
      alert(`Maximum ${maxPlayersPerTeam} players allowed.`);
      return;
    }
    const errors = validateTeam(name, players);
    if (errors.length) {
      alert("Validation errors:\n" + errors.join("\n"));
      return;
    }
    if (totalPlayers + players.length > maxPlayers) {
      alert(`Max ${maxPlayers} players allowed. Currently ${totalPlayers}.`);
      return;
    }
    if (teams.length >= maxTeams) {
      alert(`Max ${maxTeams} teams allowed.`);
      return;
    }
    const newTeam = {
      id: `team_${Date.now()}`,
      name: sanitizeTeamName(name),
      slot: teams.length + 1,
      players,
      playerIds: players.map((_, i) => `${Date.now()}_${i}`),
      matches: [],
      totalPoints: 0,
      totalKills: 0,
      bonus: 0,
      adjustments: [],
    };
    const updatedTeams = [...teams, newTeam];
    updateTournament(tournamentId, { teams: updatedTeams });
    const updatedT = { ...tournament, teams: updatedTeams };
    setTournament(recalculateTeamTotals(updatedT));
    newTeam.players.forEach((p) => {
      updatePlayerCache(p, {
        teamId: newTeam.id,
        teamName: newTeam.name,
        slot: newTeam.slot,
      });
    });
    setSingleTeamName("");
    setSinglePlayersText("");
    alert("Team added!");
  };

  const deleteTeam = (teamId) => {
    if (!confirm("Delete this team?")) return;
    const updatedTeams = teams.filter((t) => t.id !== teamId);
    const reindexed = updatedTeams.map((t, idx) => ({ ...t, slot: idx + 1 }));
    updateTournament(tournamentId, { teams: reindexed });
    const updatedT = { ...tournament, teams: reindexed };
    setTournament(recalculateTeamTotals(updatedT));
  };

  // ============ PLAYER MANAGEMENT ============
  const openPlayerEditor = (teamId) => {
    const team = teams.find((t) => t.id === teamId);
    if (!team) return;
    setEditingTeamId(teamId);
    setPlayerInputText(team.players.join("\n"));
  };

  const savePlayers = () => {
    const team = teams.find((t) => t.id === editingTeamId);
    if (!team) return;
    const newPlayers = playerInputText
      .split("\n")
      .map((p) => sanitizePlayerName(p.trim()))
      .filter((p) => p !== "");
    if (newPlayers.length > maxPlayersPerTeam) {
      alert(`Maximum ${maxPlayersPerTeam} players allowed.`);
      return;
    }
    const otherTeamPlayers = teams
      .filter((t) => t.id !== editingTeamId)
      .flatMap((t) => t.players)
      .map((p) => p.toLowerCase());
    const conflict = newPlayers.filter((p) =>
      otherTeamPlayers.includes(p.toLowerCase()),
    );
    if (conflict.length) {
      alert(`These players are already in other teams: ${conflict.join(", ")}`);
      return;
    }
    const dupWithin = newPlayers.filter(
      (p, idx) => newPlayers.indexOf(p) !== idx,
    );
    if (dupWithin.length) {
      alert(`Duplicate players within team: ${dupWithin.join(", ")}`);
      return;
    }
    const updatedTeams = teams.map((t) => {
      if (t.id === editingTeamId) {
        newPlayers.forEach((p) => {
          updatePlayerCache(p, {
            teamId: t.id,
            teamName: t.name,
            slot: t.slot,
          });
        });
        return {
          ...t,
          players: newPlayers,
          playerIds: newPlayers.map((_, i) => `${Date.now()}_${i}`),
        };
      }
      return t;
    });
    updateTournament(tournamentId, { teams: updatedTeams });
    const updatedT = { ...tournament, teams: updatedTeams };
    setTournament(recalculateTeamTotals(updatedT));
    setEditingTeamId(null);
    setPlayerInputText("");
  };

  // ============ BONUS MANAGEMENT ============
  const openBonusEditor = (teamId) => {
    const team = teams.find((t) => t.id === teamId);
    if (!team) return;
    setEditingBonusTeamId(teamId);
    setBonusInputValue((team.bonus || 0).toString());
  };

  const saveBonus = () => {
    const team = teams.find((t) => t.id === editingBonusTeamId);
    if (!team) return;
    const val = parseInt(bonusInputValue);
    if (isNaN(val)) {
      alert(
        "Please enter a valid number (positive for bonus, negative for penalty).",
      );
      return;
    }
    const updatedTeams = teams.map((t) => {
      if (t.id === editingBonusTeamId) {
        const adjustments = t.adjustments || [];
        adjustments.push({
          amount: val - (t.bonus || 0),
          reason: "Bonus adjustment",
          date: new Date().toISOString(),
        });
        return { ...t, bonus: val, adjustments };
      }
      return t;
    });
    updateTournament(tournamentId, { teams: updatedTeams });
    const updatedT = { ...tournament, teams: updatedTeams };
    setTournament(recalculateTeamTotals(updatedT));
    setEditingBonusTeamId(null);
    setBonusInputValue("");
  };

  // ============ BACKGROUND IMAGE ============
  const handleBgImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target.result;
      setBgImageUrl(dataUrl);
      const updatedTournament = { ...tournament, backgroundImage: dataUrl };
      updateTournament(tournamentId, { backgroundImage: dataUrl });
      setTournament(updatedTournament);
      setShowBgSettings(false);
    };
    reader.readAsDataURL(file);
  };

  const removeBgImage = () => {
    setBgImageUrl("");
    const updatedTournament = { ...tournament, backgroundImage: "" };
    updateTournament(tournamentId, { backgroundImage: "" });
    setTournament(updatedTournament);
    setShowBgSettings(false);
  };

  // ============ IMPORT / EXPORT ============
  const exportTournament = () => {
    if (!tournament) return;
    const dataStr = JSON.stringify(tournament, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    // Try to use Web Share API (for mobile/WhatsApp)
    if (navigator.share) {
      navigator
        .share({
          title: tournament.name,
          text: `Tournament: ${tournament.name}\nMode: ${tournament.mode}\nMatches: ${tournament.totalMatches}`,
          files: [
            new File([blob], `${tournament.name}.json`, {
              type: "application/json",
            }),
          ],
        })
        .catch((err) => {
          console.log("Share canceled or failed");
          // Fallback: download
          downloadFile(url, `${tournament.name}.json`);
        });
    } else {
      // Fallback: download
      downloadFile(url, `${tournament.name}.json`);
    }
  };

  const downloadFile = (url, filename) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target.result);
        // Validate minimal structure
        if (!data.id || !data.name || !data.teams) {
          alert("Invalid tournament file.");
          return;
        }
        // Import tournament (replace current)
        const importedTournament = {
          ...data,
          id: tournamentId, // Keep current ID to avoid conflicts
        };
        updateTournament(tournamentId, importedTournament);
        setTournament(recalculateTeamTotals(importedTournament));
        setShowImportModal(false);
        alert("Tournament imported successfully!");
      } catch (err) {
        alert("Failed to parse file. Please make sure it's a valid JSON file.");
      }
    };
    reader.readAsText(file);
  };

  // ============ MATCH RESULT FUNCTIONS ============
  const getMatchData = (matchNumber) => {
    return teams.map((team) => {
      const match = team.matches?.find((m) => m.matchNumber === matchNumber);
      return {
        teamId: team.id,
        teamName: team.name,
        players: team.players,
        slot: team.slot,
        position: match?.position || null,
        kills: match?.kills || 0,
        points: match?.points || 0,
        hasResult: !!match,
      };
    });
  };

  const isMatchCompleted = (matchNumber) => {
    // A match is considered completed if at least one team has a result
    // (allows partial entries)
    const matchData = getMatchData(matchNumber);
    return matchData.some((m) => m.hasResult);
  };

  // Compute scoreboard data
  const getScoreboardData = () => {
    return teams.map((team) => {
      const matches = team.matches || [];
      let totalKills = 0;
      let positionPoints = 0;
      let booyahCount = 0;
      matches.forEach((m) => {
        totalKills += m.kills || 0;
        const posPoints = pointSettings.position[m.position] || 0;
        positionPoints += posPoints;
        if (m.position === 1) booyahCount++;
      });
      const bonus = team.bonus || 0;
      positionPoints += bonus;
      const killPoints = totalKills * pointSettings.kill;
      const totalPoints = positionPoints + killPoints;
      return {
        ...team,
        totalKills,
        positionPoints,
        booyahCount,
        bonus,
        totalPoints,
      };
    });
  };

  // Ranking: Total Points → Booyah → Kills → Position Points
  const scoreboardData = getScoreboardData()
    .sort((a, b) => {
      if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
      if (b.booyahCount !== a.booyahCount) return b.booyahCount - a.booyahCount;
      if (b.totalKills !== a.totalKills) return b.totalKills - a.totalKills;
      return b.positionPoints - a.positionPoints;
    })
    .map((item, idx) => ({ ...item, rank: idx + 1 }));

  // ---- MATCH ENTRY LOGIC ----
  const openAddMatch = (matchNumber = null) => {
    setEditingMatchNumber(matchNumber);
    setShowAddMatch(true);
    setShowPasteArea(false);
    setPasteText("");

    let rows;
    if (matchNumber !== null) {
      const matchData = getMatchData(matchNumber);
      rows = matchData.map((item) => ({
        teamId: item.teamId,
        teamName: item.teamName,
        position: item.position || 0,
        kills: item.kills || 0,
        hasResult: true,
      }));
      rows.sort((a, b) => (a.position || 0) - (b.position || 0));
    } else {
      // Create 12 empty slots (max positions)
      rows = Array.from({ length: 12 }, (_, idx) => ({
        teamId: "",
        teamName: "",
        position: idx + 1,
        kills: 0,
        hasResult: false,
      }));
    }
    setResultRows(rows);
  };

  // Autocomplete logic – now returns ALL teams, not just unused ones
  const getSuggestions = (input, currentRowIndex) => {
    if (!input.trim()) return [];
    const lower = input.toLowerCase();
    const suggestions = [];
    const seen = new Set();

    // Get already assigned teams (for this match entry)
    const assignedTeamIds = resultRows
      .filter((r, idx) => idx !== currentRowIndex && r.teamId)
      .map((r) => r.teamId);

    teams.forEach((team) => {
      // Still filter out already assigned teams to prevent duplicates
      if (assignedTeamIds.includes(team.id)) return;
      if (team.name.toLowerCase().includes(lower)) {
        const key = `team-${team.id}`;
        if (!seen.has(key)) {
          seen.add(key);
          suggestions.push({
            type: "team",
            label: team.name,
            teamId: team.id,
            teamName: team.name,
          });
        }
      }
      team.players.forEach((player) => {
        if (player.toLowerCase().includes(lower)) {
          const key = `player-${player}-${team.id}`;
          if (!seen.has(key)) {
            seen.add(key);
            suggestions.push({
              type: "player",
              label: player,
              teamId: team.id,
              teamName: team.name,
            });
          }
        }
      });
    });
    return suggestions;
  };

  const handleTeamNameChange = (index, value) => {
    const newRows = [...resultRows];
    newRows[index].teamName = value;
    if (!value.trim()) {
      newRows[index].teamId = "";
    } else {
      const matchedTeam = teams.find(
        (t) => t.name.toLowerCase() === value.toLowerCase(),
      );
      if (matchedTeam) {
        newRows[index].teamId = matchedTeam.id;
      }
    }
    setResultRows(newRows);
    setCurrentRowIndex(index);
    const suggestions = getSuggestions(value, index);
    setFilteredSuggestions(suggestions);
    setShowAutocomplete(true);
    setActiveAutocompleteIndex(-1);
  };

  const handleSelectSuggestion = (rowIndex, suggestion) => {
    const newRows = [...resultRows];
    newRows[rowIndex].teamName = suggestion.teamName;
    newRows[rowIndex].teamId = suggestion.teamId;
    setResultRows(newRows);
    setShowAutocomplete(false);
    setFilteredSuggestions([]);
    setCurrentRowIndex(-1);
  };

  const handleKeyDown = (e, rowIndex) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveAutocompleteIndex((prev) =>
        prev < filteredSuggestions.length - 1 ? prev + 1 : prev,
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveAutocompleteIndex((prev) => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (
        activeAutocompleteIndex >= 0 &&
        activeAutocompleteIndex < filteredSuggestions.length
      ) {
        handleSelectSuggestion(
          rowIndex,
          filteredSuggestions[activeAutocompleteIndex],
        );
      } else if (filteredSuggestions.length === 1) {
        handleSelectSuggestion(rowIndex, filteredSuggestions[0]);
      }
    } else if (e.key === "Escape") {
      setShowAutocomplete(false);
      setFilteredSuggestions([]);
    }
  };

  const updateKills = (index, value) => {
    let val = value;
    if (val.length > 1 && val.startsWith("0")) {
      val = val.replace(/^0+/, "");
    }
    const newRows = [...resultRows];
    newRows[index].kills = parseInt(val) || 0;
    setResultRows(newRows);
  };

  const handleAddMatchResult = () => {
    // Allow partial entries – only validate rows that have teamId filled
    const validRows = resultRows.filter((row) => row.teamId);
    if (validRows.length === 0) {
      alert("Please assign at least one team to a position.");
      return;
    }

    const matchNumber =
      editingMatchNumber !== null ? editingMatchNumber : activeMatch + 1;
    const newMatchData = {};
    validRows.forEach((row) => {
      const team = teams.find((t) => t.id === row.teamId);
      if (!team) {
        alert(`Team "${row.teamName}" not found!`);
        return;
      }
      const kills = row.kills || 0;
      const position = row.position;
      const points = calculatePoints(position, kills, pointSettings);
      newMatchData[team.id] = { position, kills, points };
    });

    // Update only teams that have data in this match
    const updatedTeams = teams.map((team) => {
      const matchResult = newMatchData[team.id];
      if (!matchResult) {
        // Remove this match from team if it existed (to allow clearing)
        const existingMatches = team.matches || [];
        const existingIndex = existingMatches.findIndex(
          (m) => m.matchNumber === matchNumber,
        );
        if (existingIndex !== -1) {
          const newMatches = existingMatches.filter(
            (m) => m.matchNumber !== matchNumber,
          );
          let totalPoints = 0,
            totalKills = 0;
          newMatches.forEach((m) => {
            totalPoints += m.points || 0;
            totalKills += m.kills || 0;
          });
          return { ...team, matches: newMatches, totalPoints, totalKills };
        }
        return team;
      }
      const existingMatches = team.matches || [];
      const existingIndex = existingMatches.findIndex(
        (m) => m.matchNumber === matchNumber,
      );
      let newMatches;
      if (existingIndex !== -1) {
        newMatches = [...existingMatches];
        newMatches[existingIndex] = { matchNumber, ...matchResult };
      } else {
        newMatches = [...existingMatches, { matchNumber, ...matchResult }];
      }
      let totalPoints = 0,
        totalKills = 0;
      newMatches.forEach((m) => {
        totalPoints += m.points || 0;
        totalKills += m.kills || 0;
      });
      return { ...team, matches: newMatches, totalPoints, totalKills };
    });

    const newCurrentMatch = Math.max(currentMatchIndex, matchNumber);
    updateTournament(tournamentId, {
      teams: updatedTeams,
      currentMatch: newCurrentMatch,
    });
    const updatedTournament = {
      ...tournament,
      teams: updatedTeams,
      currentMatch: newCurrentMatch,
    };
    setTournament(recalculateTeamTotals(updatedTournament));

    setResultRows([]);
    setPasteText("");
    setShowAddMatch(false);
    setEditingMatchNumber(null);
    alert(`Match ${matchNumber} results saved!`);
  };

  const handlePasteText = () => {
    if (!pasteText.trim()) {
      alert("Paste text in format: position teamName kills (one per line)");
      return;
    }
    const parsed = parseMatchResult(pasteText);
    if (parsed.length === 0) {
      alert('Invalid format. Use: "1 TeamName 10"');
      return;
    }
    const newRows = resultRows.map((row) => ({ ...row }));
    parsed.forEach((item) => {
      const team = teams.find(
        (t) => t.name.toLowerCase() === item.playerName.toLowerCase(),
      );
      if (team) {
        const idx = newRows.findIndex((r) => r.position === item.position);
        if (idx !== -1) {
          newRows[idx].teamId = team.id;
          newRows[idx].teamName = team.name;
          newRows[idx].kills = item.kills || 0;
        }
      }
    });
    setResultRows(newRows);
    setPasteText("");
    setShowPasteArea(false);
  };

  const deleteMatchResult = (matchNumber) => {
    if (!confirm(`Delete Match ${matchNumber}?`)) return;
    const updatedTeams = teams.map((team) => {
      const newMatches = (team.matches || []).filter(
        (m) => m.matchNumber !== matchNumber,
      );
      let totalPoints = 0,
        totalKills = 0;
      newMatches.forEach((m) => {
        totalPoints += m.points || 0;
        totalKills += m.kills || 0;
      });
      return { ...team, matches: newMatches, totalPoints, totalKills };
    });
    updateTournament(tournamentId, { teams: updatedTeams });
    const updatedTournament = { ...tournament, teams: updatedTeams };
    setTournament(recalculateTeamTotals(updatedTournament));
  };

  const getMatchStatus = (matchNumber) => {
    const completed = isMatchCompleted(matchNumber);
    if (completed) return "✅";
    if (matchNumber <= currentMatchIndex) return "⏳";
    return "🔒";
  };

  // ---------- RENDER ----------
  return (
    <Layout
      title={tournament.name}
      onBack={() => setPage("home")}
      showHome={false}
    >
      <div className="p-3 pb-4 space-y-4 text-sm">
        {/* Tournament Info Card */}
        <div className="bg-card rounded-2xl shadow-card border border-default p-3 text-center">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-left">
              <p className="text-xs uppercase tracking-wider text-accent">
                {tournament.mode} • {totalMatches} matches
              </p>
              <p className="text-sm font-bold text-primary mt-0.5">
                {teams.length} teams
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={exportTournament}
                className="text-xs bg-accent/10 text-accent px-3 py-1.5 rounded-full border border-accent/30 hover:bg-accent/20 transition flex items-center gap-1"
                title="Share/Export Tournament"
              >
                <FaShare size={12} /> Share
              </button>
              <button
                onClick={() => setShowImportModal(true)}
                className="text-xs bg-blue-500/10 text-blue-500 px-3 py-1.5 rounded-full border border-blue-500/30 hover:bg-blue-500/20 transition flex items-center gap-1"
                title="Import Tournament"
              >
                <FaUpload size={12} /> Import
              </button>
              <span className="text-xs px-3 py-1 rounded-full font-medium border border-accent bg-accent/10 text-accent">
                {currentMatchIndex}/{totalMatches} matches
              </span>
              <FaFire className="text-orange-400 animate-pulse" />
            </div>
          </div>
        </div>

        {/* View Tabs */}
        <div className="flex gap-1 bg-card rounded-2xl p-1 border border-default shadow-card">
          <button
            onClick={() => setViewMode("scoreboard")}
            className={`flex-1 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1 ${
              viewMode === "scoreboard"
                ? "bg-accent text-white shadow-glow"
                : "text-secondary hover:text-primary hover:bg-hover"
            }`}
          >
            <FaChartLine size={14} /> Scoreboard
          </button>
          <button
            onClick={() => setViewMode("matches")}
            className={`flex-1 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1 ${
              viewMode === "matches"
                ? "bg-accent text-white shadow-glow"
                : "text-secondary hover:text-primary hover:bg-hover"
            }`}
          >
            <FaGamepad size={14} /> Matches
          </button>
          <button
            onClick={() => setViewMode("teams")}
            className={`flex-1 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1 ${
              viewMode === "teams"
                ? "bg-accent text-white shadow-glow"
                : "text-secondary hover:text-primary hover:bg-hover"
            }`}
          >
            <FaUsers size={14} /> Teams
          </button>
        </div>

        {/* ============ SCOREBOARD ============ */}
        {viewMode === "scoreboard" && (
          <div className="relative bg-card rounded-2xl border border-default shadow-card overflow-hidden py-4">
            {bgImageUrl && (
              <div
                className="absolute inset-0 bg-cover bg-center pointer-events-none "
                style={{ backgroundImage: `url(${bgImageUrl})` }}
              />
            )}
            {/* Content with text-shadow for readability */}
            <div className="relative z-10 p-3">
              <div className="flex items-center justify-between mb-2">
                {/* <h3 className="font-bold text-base flex items-center gap-2 text-primary drop-shadow-md">
                  <FaTrophy className="text-yellow-400" /> Rankings
                </h3> */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowBgSettings(true)}
                    className="text-muted hover:text-accent transition p-1 rounded-lg hover:bg-accent/10"
                    title="Set background image"
                  >
                    <FaImage size={14} />
                  </button>
                  {/* <span className="text-xs px-3 py-1 rounded-full border border-accent bg-accent/10 text-accent">
                    {teams.filter((t) => (t.totalPoints || 0) > 0).length}{" "}
                    scored
                  </span> */}
                </div>
              </div>
              {scoreboardData.length === 0 ? (
                <div className="text-center py-8 text-muted text-sm">
                  No teams yet.
                </div>
              ) : (
                <div className="overflow-hidden">
                  <table className="w-full text-xs text-center">
                    <thead>
                      <tr className="border-b border-default">
                        <th className="text-shadow-lg text-gray-200 py-1.5 px-1 font-medium text-muted">
                          #
                        </th>
                        <th className="text-shadow-lg text-gray-200 py-1.5 px-1 font-medium text-muted text-left">
                          Team
                        </th>
                        <th className="text-shadow-lg text-gray-200 py-1.5 px-1 font-medium text-muted">
                          Booyah
                        </th>
                        <th className="text-shadow-lg text-gray-200 py-1.5 px-1 font-medium text-muted">
                          Kills
                        </th>
                        <th className="text-shadow-lg text-gray-200 py-1.5 px-1 font-medium text-muted">
                          Pos. Pts
                        </th>
                        <th className="text-shadow-lg text-gray-50 py-1.5 px-1 font-medium text-muted">
                          Total
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {scoreboardData.map((item, idx) => {
                        const isTop = idx < 3;
                        const medal =
                          idx === 0
                            ? "🥇"
                            : idx === 1
                              ? "🥈"
                              : idx === 2
                                ? "🥉"
                                : `${idx + 1}`;
                        return (
                          <tr
                            key={item.id}
                            className={`border-b border-default ${isTop ? "bg-accent/5" : ""}`}
                          >
                            <td className="py-1.5 px-1 font-bold text-white">
                              {medal}
                            </td>
                            <td className="py-1.5 px-1 font-medium text-white truncate max-w-[100px] text-left  ">
                              {item.name}
                            </td>
                            <td className="py-1.5 px-1 font-bold text-yellow-400">
                              {item.booyahCount}
                            </td>
                            <td className="py-1.5 px-1 font-bold text-orange-400">
                              {item.totalKills}
                            </td>
                            <td className="py-1.5 px-1 font-bold text-blue-400">
                              {item.positionPoints}
                            </td>
                            <td className="py-1.5 px-1 font-bold text-accent">
                              {item.totalPoints}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============ MATCHES ============ */}
        {viewMode === "matches" && (
          <div className="space-y-3">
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
                    {!isMatchCompleted(activeMatch + 1) &&
                      !editingMatchNumber && (
                        <button
                          onClick={() => openAddMatch(null)}
                          className="bg-accent text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 hover:shadow-glow transition"
                        >
                          <FaPlus size={10} /> Add Result
                        </button>
                      )}
                    {isMatchCompleted(activeMatch + 1) && (
                      <>
                        <button
                          onClick={() => openAddMatch(activeMatch + 1)}
                          className="bg-yellow-500/80 text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 hover:bg-yellow-600 transition"
                        >
                          <FaEdit size={10} /> Edit
                        </button>
                        <button
                          onClick={() => deleteMatchResult(activeMatch + 1)}
                          className="bg-danger/80 text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 hover:bg-danger transition"
                        >
                          <FaTrash size={10} /> Delete
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Add Result Form */}
                {showAddMatch && (
                  <div className="bg-elevated rounded-xl p-2 space-y-2 border border-default">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs text-secondary">
                        {editingMatchNumber !== null ? "Edit" : "Enter"} results
                        (leave fields empty to skip)
                      </p>
                    </div>

                    <div className="space-y-1 max-h-60 overflow-y-auto">
                      {resultRows.map((row, index) => {
                        const suggestions = getSuggestions(row.teamName, index);
                        const showDropdown =
                          showAutocomplete &&
                          row.teamName.trim() !== "" &&
                          suggestions.length > 0 &&
                          currentRowIndex === index;
                        return (
                          <div
                            key={index}
                            className="flex items-center gap-2 bg-card p-1.5 rounded-lg border border-default"
                          >
                            <span className="w-5 text-center font-bold text-primary text-xs">
                              {row.position}
                            </span>
                            <div className="flex-1 relative">
                              <input
                                type="text"
                                value={row.teamName}
                                onChange={(e) =>
                                  handleTeamNameChange(index, e.target.value)
                                }
                                onKeyDown={(e) => handleKeyDown(e, index)}
                                onFocus={() => {
                                  setCurrentRowIndex(index);
                                  if (row.teamName.trim() !== "") {
                                    const suggestions = getSuggestions(
                                      row.teamName,
                                      index,
                                    );
                                    setFilteredSuggestions(suggestions);
                                    setShowAutocomplete(true);
                                  }
                                }}
                                onBlur={() => {
                                  setTimeout(() => {
                                    setShowAutocomplete(false);
                                    setFilteredSuggestions([]);
                                    setCurrentRowIndex(-1);
                                  }, 200);
                                }}
                                className="w-full px-2 py-1 bg-input border border-default rounded text-xs text-primary placeholder-muted focus:ring-2 focus:ring-accent/50"
                                placeholder="Team or Player name..."
                                autoComplete="off"
                              />
                              {showDropdown && suggestions.length > 0 && (
                                <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-default rounded-lg shadow-card z-50 max-h-32 overflow-y-auto">
                                  {suggestions.map((sug, idx) => (
                                    <button
                                      key={`${sug.type}-${sug.teamId}-${sug.label}`}
                                      onClick={() =>
                                        handleSelectSuggestion(index, sug)
                                      }
                                      className={`w-full text-left px-3 py-1.5 text-xs hover:bg-hover transition ${
                                        idx === activeAutocompleteIndex
                                          ? "bg-hover"
                                          : ""
                                      }`}
                                    >
                                      {sug.type === "team" ? (
                                        <span className="font-medium text-primary">
                                          {sug.label}
                                        </span>
                                      ) : (
                                        <>
                                          <span className="text-primary">
                                            {sug.label}
                                          </span>
                                          <span className="text-[10px] text-accent ml-2">
                                            → {sug.teamName}
                                          </span>
                                        </>
                                      )}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                            <input
                              type="number"
                              min="0"
                              value={row.kills}
                              onChange={(e) =>
                                updateKills(index, e.target.value)
                              }
                              className="w-12 px-1 py-1 bg-input border border-default rounded text-xs text-center text-primary focus:ring-2 focus:ring-accent/50"
                              placeholder="Kills"
                              onFocus={(e) => e.target.select()}
                            />
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex gap-2 mt-2">
                      <button
                        onClick={handleAddMatchResult}
                        className="flex-1 bg-green-500 text-white py-1.5 rounded-lg text-xs font-semibold hover:shadow-glow transition"
                      >
                        <FaCheck className="inline mr-1" />{" "}
                        {editingMatchNumber !== null ? "Update" : "Save"}
                      </button>
                      <button
                        onClick={() => {
                          setShowAddMatch(false);
                          setResultRows([]);
                          setPasteText("");
                          setShowPasteArea(false);
                          setEditingMatchNumber(null);
                        }}
                        className="flex-1 bg-hover text-secondary py-1.5 rounded-lg text-xs font-semibold hover:bg-hover/80 transition"
                      >
                        <FaTimes className="inline mr-1" /> Cancel
                      </button>
                    </div>
                  </div>
                )}

                {isMatchCompleted(activeMatch + 1) && !showAddMatch && (
                  <div>
                    <table className="w-full text-xs text-center">
                      <thead>
                        <tr className="border-b border-default">
                          <th className="py-1.5 px-1 font-medium text-muted">
                            Pos
                          </th>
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
                        {getMatchData(activeMatch + 1)
                          .filter((m) => m.hasResult)
                          .sort(
                            (a, b) => (a.position || 999) - (b.position || 999),
                          )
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

                {!isMatchCompleted(activeMatch + 1) && !showAddMatch && (
                  <div className="text-center py-6 text-muted text-sm">
                    No results yet. Click "Add Result" to enter.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ============ TEAMS ============ */}
        {viewMode === "teams" && (
          <div className="space-y-3">
            {/* Progress */}
            <div className="bg-card rounded-2xl border border-default p-3 shadow-card text-center">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-left">
                  <p className="text-xs uppercase tracking-wider text-accent">
                    {tournament.mode} • {tournament.totalMatches} matches
                  </p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-sm font-semibold text-primary">
                      {teams.length} / {maxTeams} teams
                    </span>
                    <span className="text-xs text-muted">|</span>
                    <span className="text-sm font-semibold text-primary">
                      {totalPlayers} / {maxPlayers} players
                    </span>
                  </div>
                </div>
                <span
                  className={`text-xs px-3 py-1 rounded-full font-medium border ${
                    teams.length === maxTeams || totalPlayers === maxPlayers
                      ? "bg-success/20 text-success border-success/30"
                      : "bg-warning/20 text-warning border-warning/30"
                  }`}
                >
                  {teams.length === maxTeams || totalPlayers === maxPlayers
                    ? "✅ Full"
                    : `${maxTeams - teams.length} slots left`}
                </span>
              </div>
              <div className="w-full bg-hover h-1.5 rounded-full mt-2 overflow-hidden">
                <div
                  className="bg-accent h-1.5 rounded-full transition-all"
                  style={{ width: `${(totalPlayers / maxPlayers) * 100}%` }}
                />
              </div>
              <p className="text-xs text-secondary mt-1.5">
                {tournament.mode}: up to {maxPlayersPerTeam} players per team •
                Max {maxTeams} teams
              </p>
            </div>

            {canAddMore ? (
              <>
                {/* BULK ADD */}
                <div className="bg-card rounded-2xl border border-default overflow-hidden shadow-card">
                  <div className="bg-accent/5 px-4 py-2 border-b border-default flex items-center justify-between">
                    <h3 className="font-bold flex items-center gap-2 text-sm text-primary">
                      <FaList className="text-accent" /> Bulk Add (3-12 Teams)
                    </h3>
                    <span className="text-xs text-secondary">
                      Paste multiple teams
                    </span>
                  </div>
                  <div className="p-3">
                    <div className="space-y-2">
                      <div>
                        <label className="block text-xs font-medium text-secondary mb-1">
                          Paste Team List
                          <span className="ml-2 text-muted">
                            (players optional, one per line)
                          </span>
                        </label>
                        <textarea
                          value={bulkInput}
                          onChange={(e) => setBulkInput(e.target.value)}
                          placeholder={`TeamName\nP1\nP2\nP3\nP4\n\nTeamName\nP1\nP2\nP3\nP4\n\nTeamName\nP1\nP2\nP3\nP4\n\n`}
                          className="w-full h-32 px-3 py-2 bg-input border border-default rounded-lg text-sm font-mono text-primary placeholder-muted focus:ring-2 focus:ring-accent/50 focus:border-accent outline-none resize-none transition"
                        />
                        <p className="text-xs text-muted mt-1">
                          💡 Format: TeamName (1 line), then players (1 per
                          line, optional), blank line between teams
                        </p>
                      </div>

                      <button
                        onClick={handleBulkParse}
                        className="w-full bg-accent text-white py-2 rounded-lg text-sm font-semibold hover:shadow-glow transition flex items-center justify-center gap-2"
                      >
                        <FaSearch /> Parse Teams
                      </button>

                      {parsedBulkTeams.length > 0 && (
                        <div className="bg-success/10 rounded-lg p-2 space-y-2 border border-success/20">
                          <p className="text-xs font-medium text-success">
                            ✅ Parsed {parsedBulkTeams.length} teams
                          </p>
                          {parsedBulkTeams.map((team, idx) => (
                            <div
                              key={idx}
                              className="bg-input rounded-lg p-2 text-sm border border-default"
                            >
                              <span className="font-medium text-primary">
                                {team.name}
                              </span>
                              <span className="text-xs text-muted ml-2">
                                ({team.players.length} players)
                              </span>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {team.players.map((player, i) => (
                                  <span
                                    key={i}
                                    className="bg-hover px-2 py-0.5 rounded text-xs text-secondary"
                                  >
                                    {player}
                                  </span>
                                ))}
                              </div>
                            </div>
                          ))}
                          <button
                            onClick={addBulkTeams}
                            className="w-full bg-success text-white py-2 rounded-lg text-sm font-semibold hover:shadow-glow transition"
                          >
                            <FaCheckCircle className="inline mr-1" /> Add All{" "}
                            {parsedBulkTeams.length} Teams
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* SINGLE ADD */}
                <div className="bg-card rounded-2xl border border-default overflow-hidden shadow-card">
                  <div className="bg-accent/5 px-4 py-2 border-b border-default flex items-center justify-between">
                    <h3 className="font-bold flex items-center gap-2 text-sm text-primary">
                      <FaUserCog className="text-accent" /> Add One Team
                    </h3>
                    <span className="text-xs text-secondary">Manual entry</span>
                  </div>
                  <div className="p-3">
                    <div className="space-y-2">
                      <div>
                        <label className="block text-xs font-medium text-secondary mb-1">
                          Team Name
                        </label>
                        <input
                          type="text"
                          value={singleTeamName}
                          onChange={(e) => setSingleTeamName(e.target.value)}
                          placeholder="e.g. Team Alpha"
                          className="w-full px-3 py-2 bg-input border border-default rounded-lg text-sm text-primary placeholder-muted focus:ring-2 focus:ring-accent/50 focus:border-accent outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-secondary mb-1">
                          Players{" "}
                          <span className="text-muted font-normal">
                            (optional, one per line)
                          </span>
                        </label>
                        <textarea
                          value={singlePlayersText}
                          onChange={(e) => setSinglePlayersText(e.target.value)}
                          placeholder={`Player1\nPlayer2\n...`}
                          className="w-full h-16 px-3 py-2 bg-input border border-default rounded-lg text-sm font-mono text-primary placeholder-muted focus:ring-2 focus:ring-accent/50 focus:border-accent outline-none resize-none transition"
                        />
                      </div>

                      <button
                        onClick={handleSingleAdd}
                        className="w-full bg-accent text-white py-2 rounded-lg text-sm font-semibold hover:shadow-glow transition flex items-center justify-center gap-2"
                      >
                        <FaPlus /> Add Team
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="bg-success/10 rounded-2xl p-4 text-center text-success font-medium flex items-center justify-center gap-2 border border-success/20">
                <FaCheckCircle /> All slots filled! Maximum teams reached.
              </div>
            )}

            {/* Teams List */}
            <div className="bg-card rounded-2xl border border-default overflow-hidden shadow-card">
              <div className="bg-accent/5 px-4 py-2 border-b border-default flex items-center justify-between">
                <h3 className="font-bold flex items-center gap-2 text-sm text-primary">
                  <FaUsers className="text-accent" /> Registered Teams
                </h3>
                <span className="text-xs text-secondary">
                  {teams.length} / {maxTeams}
                </span>
              </div>
              <div className="p-3">
                {teams.length === 0 ? (
                  <div className="text-center py-8 text-muted">
                    <div className="text-4xl mb-2">👥</div>
                    <p className="text-sm">No teams yet</p>
                    <p className="text-xs">
                      Add teams using Bulk or Single add above
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {teams.map((team) => (
                      <div
                        key={team.id}
                        className="bg-input rounded-lg p-2 border border-default hover:border-accent/50 transition-shadow hover:shadow-card flex items-start justify-between"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="bg-accent text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shadow-glow flex-shrink-0">
                              {team.slot}
                            </span>
                            <span className="font-semibold text-sm text-primary truncate max-w-[120px]">
                              {team.name}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {team.players.length > 0 ? (
                              team.players.map((player, i) => (
                                <span
                                  key={i}
                                  className="bg-hover px-2 py-0.5 rounded-full text-[10px] border border-default flex items-center gap-1 text-secondary"
                                >
                                  <FaUser size={8} className="text-muted" />
                                  {player}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-muted italic">
                                No players
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-0.5 flex-shrink-0 ml-2">
                          <div className="flex gap-1">
                            <button
                              onClick={() => openBonusEditor(team.id)}
                              className="text-green-400 hover:text-green-600 transition p-1 rounded-full hover:bg-green-50"
                              title="Edit Bonus/Penalty"
                            >
                              <span className="text-sm font-bold">±</span>
                            </button>
                            <button
                              onClick={() => openPlayerEditor(team.id)}
                              className="text-blue-400 hover:text-blue-600 transition p-1 rounded-full hover:bg-blue-50"
                              title="Edit Players"
                            >
                              <FaUserEdit size={12} />
                            </button>
                            <button
                              onClick={() => deleteTeam(team.id)}
                              className="text-danger/70 hover:text-danger transition p-1 rounded-full hover:bg-danger/10"
                            >
                              <FaTrash size={12} />
                            </button>
                          </div>
                          <div className="text-[10px] text-secondary">
                            Bonus:{" "}
                            <strong
                              className={
                                team.bonus >= 0
                                  ? "text-green-400"
                                  : "text-red-400"
                              }
                            >
                              {team.bonus || 0}
                            </strong>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Edit Players Modal */}
      {editingTeamId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card rounded-2xl max-w-sm w-full mx-4 p-6 shadow-2xl border border-default relative">
            <button
              onClick={() => setEditingTeamId(null)}
              className="absolute top-2 right-2 text-muted hover:text-primary transition p-1"
            >
              <FaTimes size={20} />
            </button>
            <h3 className="text-lg font-bold text-primary mb-1">
              Edit Players – {teams.find((t) => t.id === editingTeamId)?.name}
            </h3>
            <p className="text-xs text-secondary mb-4">
              Enter player names, one per line (optional).
            </p>
            <textarea
              value={playerInputText}
              onChange={(e) => setPlayerInputText(e.target.value)}
              placeholder={`Player1\nPlayer2\nPlayer3\nPlayer4`}
              className="w-full h-32 px-3 py-2 bg-input border border-default rounded-xl text-sm font-mono text-primary placeholder-muted focus:ring-2 focus:ring-accent/50 focus:border-accent outline-none resize-none transition"
            />
            <div className="flex gap-3 mt-4">
              <button
                onClick={() => setEditingTeamId(null)}
                className="flex-1 bg-hover text-secondary py-2 rounded-xl font-semibold hover:bg-hover/80 transition"
              >
                Cancel
              </button>
              <button
                onClick={savePlayers}
                className="flex-1 bg-accent text-white py-2 rounded-xl font-semibold hover:shadow-glow transition"
              >
                Save Players
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Bonus Modal */}
      {editingBonusTeamId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card rounded-2xl max-w-sm w-full mx-4 p-6 shadow-2xl border border-default relative">
            <button
              onClick={() => setEditingBonusTeamId(null)}
              className="absolute top-2 right-2 text-muted hover:text-primary transition p-1"
            >
              <FaTimes size={20} />
            </button>
            <h3 className="text-lg font-bold text-primary mb-1">
              Bonus/Penalty –{" "}
              {teams.find((t) => t.id === editingBonusTeamId)?.name}
            </h3>
            <p className="text-xs text-secondary mb-4">
              Positive = Bonus, Negative = Penalty
            </p>
            <input
              type="number"
              value={bonusInputValue}
              onChange={(e) => setBonusInputValue(e.target.value)}
              placeholder="e.g. 5 or -3"
              className="w-full px-3 py-2 bg-input border border-default rounded-xl text-sm font-mono text-primary focus:ring-2 focus:ring-accent/50 focus:border-accent outline-none"
            />
            <div className="flex gap-3 mt-4">
              <button
                onClick={() => setEditingBonusTeamId(null)}
                className="flex-1 bg-hover text-secondary py-2 rounded-xl font-semibold hover:bg-hover/80 transition"
              >
                Cancel
              </button>
              <button
                onClick={saveBonus}
                className="flex-1 bg-accent text-white py-2 rounded-xl font-semibold hover:shadow-glow transition"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Background Image Settings Modal */}
      {showBgSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card rounded-2xl max-w-sm w-full mx-4 p-6 shadow-2xl border border-default relative">
            <button
              onClick={() => setShowBgSettings(false)}
              className="absolute top-2 right-2 text-muted hover:text-primary transition p-1"
            >
              <FaTimes size={20} />
            </button>
            <h3 className="text-lg font-bold text-primary mb-1">
              Background Image
            </h3>
            <p className="text-xs text-secondary mb-4">
              Upload an image to set as background for Scoreboard & Matches.
            </p>
            <input
              type="file"
              accept="image/*"
              ref={fileInputRef}
              onChange={handleBgImageUpload}
              className="w-full text-sm text-muted file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-accent file:text-white file:cursor-pointer hover:file:bg-accent-hover"
            />
            {bgImageUrl && (
              <div className="mt-3">
                <button
                  onClick={removeBgImage}
                  className="text-sm text-danger hover:text-danger/80 transition"
                >
                  Remove Background
                </button>
              </div>
            )}
            <div className="flex gap-3 mt-4">
              <button
                onClick={() => setShowBgSettings(false)}
                className="flex-1 bg-hover text-secondary py-2 rounded-xl font-semibold hover:bg-hover/80 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card rounded-2xl max-w-sm w-full mx-4 p-6 shadow-2xl border border-default relative">
            <button
              onClick={() => setShowImportModal(false)}
              className="absolute top-2 right-2 text-muted hover:text-primary transition p-1"
            >
              <FaTimes size={20} />
            </button>
            <h3 className="text-lg font-bold text-primary mb-1">
              Import Tournament
            </h3>
            <p className="text-xs text-secondary mb-4">
              Select a JSON file exported from this app to continue a
              tournament.
            </p>
            <input
              type="file"
              accept=".json"
              ref={fileInputRefImport}
              onChange={handleImport}
              className="w-full text-sm text-muted file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-accent file:text-white file:cursor-pointer hover:file:bg-accent-hover"
            />
            <div className="flex gap-3 mt-4">
              <button
                onClick={() => setShowImportModal(false)}
                className="flex-1 bg-hover text-secondary py-2 rounded-xl font-semibold hover:bg-hover/80 transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default TournamentDashboard;

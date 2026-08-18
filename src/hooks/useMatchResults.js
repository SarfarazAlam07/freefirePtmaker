import { useState, useCallback } from "react";
import { calculatePoints } from "../utils/playerUtils";
import { parseMatchResult } from "../utils/playerUtils";

export const useMatchResults = (
  teams,
  pointSettings,
  tournament,
  updateTournament,
  recalculateTeamTotals,
  tournamentId,
) => {
  const [activeMatch, setActiveMatch] = useState(0);
  const [showAddMatch, setShowAddMatch] = useState(false);
  const [editingMatchNumber, setEditingMatchNumber] = useState(null);
  const [resultRows, setResultRows] = useState([]);
  const [pasteText, setPasteText] = useState("");
  const [showPasteArea, setShowPasteArea] = useState(false);
  const [viewMode, setViewMode] = useState("scoreboard");
  const [showAutocomplete, setShowAutocomplete] = useState(false);
  const [filteredSuggestions, setFilteredSuggestions] = useState([]);
  const [activeAutocompleteIndex, setActiveAutocompleteIndex] = useState(-1);
  const [currentRowIndex, setCurrentRowIndex] = useState(-1);

  const totalMatches = tournament?.totalMatches || 0;
  const currentMatchIndex = tournament?.currentMatch || 0;

  const getMatchData = useCallback(
    (matchNumber) => {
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
    },
    [teams],
  );

  const isMatchCompleted = useCallback(
    (matchNumber) => {
      const matchData = getMatchData(matchNumber);
      return matchData.some((m) => m.hasResult);
    },
    [getMatchData],
  );

  const getMatchStatus = useCallback(
    (matchNumber) => {
      const completed = isMatchCompleted(matchNumber);
      if (completed) return "✅";
      if (matchNumber <= currentMatchIndex) return "⏳";
      return "🔒";
    },
    [isMatchCompleted, currentMatchIndex],
  );

  const getSuggestions = useCallback(
    (input, currentRowIndex, resultRows) => {
      if (!input.trim()) return [];
      const lower = input.toLowerCase();
      const suggestions = [];
      const seen = new Set();

      const assignedTeamIds = (resultRows || [])
        .filter((r, idx) => idx !== currentRowIndex && r.teamId)
        .map((r) => r.teamId);

      teams.forEach((team) => {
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
    },
    [teams],
  );

  const openAddMatch = useCallback(
    (matchNumber = null) => {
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
        rows = Array.from({ length: 12 }, (_, idx) => ({
          teamId: "",
          teamName: "",
          position: idx + 1,
          kills: 0,
          hasResult: false,
        }));
      }
      setResultRows(rows);
    },
    [getMatchData],
  );

  const handleAddMatchResult = useCallback(() => {
    const validRows = resultRows.filter((row) => row.teamId);
    if (validRows.length === 0) {
      alert("Please assign at least one team to a position.");
      return;
    }

    const matchNumber =
      editingMatchNumber !== null ? editingMatchNumber : activeMatch + 1;
    const newMatchData = {};
    let hasError = false;

    validRows.forEach((row) => {
      const team = teams.find((t) => t.id === row.teamId);
      if (!team) {
        alert(`Team "${row.teamName}" not found!`);
        hasError = true;
        return;
      }
      const kills = row.kills || 0;
      const position = row.position;
      const points = calculatePoints(position, kills, pointSettings);
      newMatchData[team.id] = { position, kills, points };
    });

    if (hasError) return;

    const updatedTeams = teams.map((team) => {
      const matchResult = newMatchData[team.id];
      if (!matchResult) {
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
    recalculateTeamTotals(updatedTournament);

    setResultRows([]);
    setPasteText("");
    setShowAddMatch(false);
    setEditingMatchNumber(null);
    alert(`Match ${matchNumber} results saved!`);
  }, [
    resultRows,
    editingMatchNumber,
    activeMatch,
    teams,
    pointSettings,
    tournament,
    updateTournament,
    recalculateTeamTotals,
    currentMatchIndex,
    tournamentId,
  ]);

  const handlePasteText = useCallback(() => {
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
  }, [pasteText, resultRows, teams]);

  const deleteMatchResult = useCallback(
    (matchNumber) => {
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
      recalculateTeamTotals(updatedTournament);
    },
    [teams, tournament, updateTournament, recalculateTeamTotals, tournamentId],
  );

  return {
    activeMatch,
    setActiveMatch,
    showAddMatch,
    setShowAddMatch,
    editingMatchNumber,
    setEditingMatchNumber,
    resultRows,
    setResultRows,
    pasteText,
    setPasteText,
    showPasteArea,
    setShowPasteArea,
    viewMode,
    setViewMode,
    showAutocomplete,
    setShowAutocomplete,
    filteredSuggestions,
    setFilteredSuggestions,
    activeAutocompleteIndex,
    setActiveAutocompleteIndex,
    currentRowIndex,
    setCurrentRowIndex,
    getMatchData,
    isMatchCompleted,
    getMatchStatus,
    getSuggestions,
    openAddMatch,
    handleAddMatchResult,
    handlePasteText,
    deleteMatchResult,
    totalMatches,
    currentMatchIndex,
  };
};

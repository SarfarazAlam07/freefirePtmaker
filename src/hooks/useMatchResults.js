import { useState, useCallback, useMemo } from 'react';

export const useMatchResults = (teams, pointSettings, tournament, updateTournament, recalculateTeamTotals) => {
  const [activeMatch, setActiveMatch] = useState(0);
  const [showAddMatch, setShowAddMatch] = useState(false);
  const [editingMatchNumber, setEditingMatchNumber] = useState(null);
  const [resultRows, setResultRows] = useState([]);
  const [pasteText, setPasteText] = useState('');
  const [showPasteArea, setShowPasteArea] = useState(false);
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
    [teams]
  );

  const isMatchCompleted = useCallback(
    (matchNumber) => {
      const matchData = getMatchData(matchNumber);
      return matchData.some((m) => m.hasResult);
    },
    [getMatchData]
  );

  const getMatchStatus = useCallback(
    (matchNumber) => {
      const completed = isMatchCompleted(matchNumber);
      if (completed) return '✅';
      if (matchNumber <= currentMatchIndex) return '⏳';
      return '🔒';
    },
    [isMatchCompleted, currentMatchIndex]
  );

  const getSuggestions = useCallback(
    (input, currentRowIndex, resultRows) => {
      if (!input.trim()) return [];
      const lower = input.toLowerCase();
      const suggestions = [];
      const seen = new Set();

      const assignedTeamIds = resultRows
        .filter((r, idx) => idx !== currentRowIndex && r.teamId)
        .map((r) => r.teamId);

      teams.forEach((team) => {
        if (assignedTeamIds.includes(team.id)) return;
        if (team.name.toLowerCase().includes(lower)) {
          const key = `team-${team.id}`;
          if (!seen.has(key)) {
            seen.add(key);
            suggestions.push({
              type: 'team',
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
                type: 'player',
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
    [teams]
  );

  const handleAddMatchResult = useCallback(() => {
    const validRows = resultRows.filter((row) => row.teamId);
    if (validRows.length === 0) {
      alert('Please assign at least one team to a position.');
      return;
    }

    const matchNumber = editingMatchNumber !== null ? editingMatchNumber : activeMatch + 1;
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

    const updatedTeams = teams.map((team) => {
      const matchResult = newMatchData[team.id];
      if (!matchResult) {
        const existingMatches = team.matches || [];
        const existingIndex = existingMatches.findIndex((m) => m.matchNumber === matchNumber);
        if (existingIndex !== -1) {
          const newMatches = existingMatches.filter((m) => m.matchNumber !== matchNumber);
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
      const existingIndex = existingMatches.findIndex((m) => m.matchNumber === matchNumber);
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
    const updatedTournament = { ...tournament, teams: updatedTeams, currentMatch: newCurrentMatch };
    recalculateTeamTotals(updatedTournament);

    setResultRows([]);
    setPasteText('');
    setShowAddMatch(false);
    setEditingMatchNumber(null);
    alert(`Match ${matchNumber} results saved!`);
  }, [resultRows, editingMatchNumber, activeMatch, teams, pointSettings, tournament, updateTournament, recalculateTeamTotals, currentMatchIndex, tournamentId]);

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
    handleAddMatchResult,
    totalMatches,
    currentMatchIndex,
  };
};
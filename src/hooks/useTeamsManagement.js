import { useState, useCallback, useMemo } from 'react';

export const useTeamsManagement = (teams, tournament, updateTournament, recalculateTeamTotals, updatePlayerCache, maxPlayersPerTeam, maxTeams, maxPlayers) => {
  const [bulkInput, setBulkInput] = useState('');
  const [parsedBulkTeams, setParsedBulkTeams] = useState([]);
  const [singleTeamName, setSingleTeamName] = useState('');
  const [singlePlayersText, setSinglePlayersText] = useState('');
  const [editingTeamId, setEditingTeamId] = useState(null);
  const [playerInputText, setPlayerInputText] = useState('');
  const [editingBonusTeamId, setEditingBonusTeamId] = useState(null);
  const [bonusInputValue, setBonusInputValue] = useState('');

  const totalPlayers = useMemo(() => teams.reduce((acc, t) => acc + t.players.length, 0), [teams]);
  const canAddMore = useMemo(() => teams.length < maxTeams && totalPlayers < maxPlayers, [teams.length, totalPlayers, maxTeams, maxPlayers]);

  const getAllExistingPlayerNames = useCallback(() => {
    const allPlayers = [];
    teams.forEach((team) => {
      team.players.forEach((p) => allPlayers.push(p.toLowerCase()));
    });
    return allPlayers;
  }, [teams]);

  const getAllExistingTeamNames = useCallback(() => {
    return teams.map((t) => t.name.toLowerCase());
  }, [teams]);

  const validateTeam = useCallback(
    (teamName, players) => {
      const errors = [];
      const existingTeams = getAllExistingTeamNames();
      const existingPlayers = getAllExistingPlayerNames();
      if (existingTeams.includes(teamName.toLowerCase())) {
        errors.push(`Team "${teamName}" already exists.`);
      }
      const playerNames = players.map((p) => p.toLowerCase());
      const dup = playerNames.filter((p, idx) => playerNames.indexOf(p) !== idx);
      if (dup.length) {
        errors.push(`Team "${teamName}" has duplicate players: ${dup.join(', ')}.`);
      }
      const conflict = players.filter((p) => existingPlayers.includes(p.toLowerCase()));
      if (conflict.length) {
        errors.push(`Players already in other teams: ${conflict.join(', ')}.`);
      }
      return errors;
    },
    [getAllExistingTeamNames, getAllExistingPlayerNames]
  );

  const addBulkTeams = useCallback(() => {
    // Implementation from original
  }, []);

  const handleSingleAdd = useCallback(() => {
    // Implementation from original
  }, []);

  const deleteTeam = useCallback((teamId) => {
    // Implementation from original
  }, []);

  const openPlayerEditor = useCallback((teamId) => {
    const team = teams.find((t) => t.id === teamId);
    if (!team) return;
    setEditingTeamId(teamId);
    setPlayerInputText(team.players.join('\n'));
  }, [teams]);

  const savePlayers = useCallback(() => {
    // Implementation from original
  }, []);

  const openBonusEditor = useCallback((teamId) => {
    const team = teams.find((t) => t.id === teamId);
    if (!team) return;
    setEditingBonusTeamId(teamId);
    setBonusInputValue((team.bonus || 0).toString());
  }, [teams]);

  const saveBonus = useCallback(() => {
    // Implementation from original
  }, []);

  return {
    bulkInput,
    setBulkInput,
    parsedBulkTeams,
    setParsedBulkTeams,
    singleTeamName,
    setSingleTeamName,
    singlePlayersText,
    setSinglePlayersText,
    editingTeamId,
    setEditingTeamId,
    playerInputText,
    setPlayerInputText,
    editingBonusTeamId,
    setEditingBonusTeamId,
    bonusInputValue,
    setBonusInputValue,
    totalPlayers,
    canAddMore,
    validateTeam,
    addBulkTeams,
    handleSingleAdd,
    deleteTeam,
    openPlayerEditor,
    savePlayers,
    openBonusEditor,
    saveBonus,
  };
};
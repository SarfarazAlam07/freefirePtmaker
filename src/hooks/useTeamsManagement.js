import { useState, useCallback, useMemo } from 'react';
import { sanitizeTeamName } from '../utils/security';

export const useTeamsManagement = (
  teams,
  tournament,
  updateTournament,
  recalculateTeamTotals,
  updatePlayerCache,
  maxPlayersPerTeam,
  maxTeams,
  maxPlayers
) => {
  const [bulkInput, setBulkInput] = useState('');
  const [parsedBulkTeams, setParsedBulkTeams] = useState([]);
  const [singleTeamName, setSingleTeamName] = useState('');
  const [singlePlayersText, setSinglePlayersText] = useState('');
  const [editingTeamId, setEditingTeamId] = useState(null);
  const [playerInputText, setPlayerInputText] = useState('');
  const [editingBonusTeamId, setEditingBonusTeamId] = useState(null);
  const [bonusInputValue, setBonusInputValue] = useState('');

  const totalPlayers = useMemo(() => teams.reduce((acc, t) => acc + t.players.length, 0), [teams]);
  const canAddMore = useMemo(
    () => teams.length < maxTeams && totalPlayers < maxPlayers,
    [teams.length, totalPlayers, maxTeams, maxPlayers]
  );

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

  const parseBulkText = useCallback((text) => {
    const blocks = text.split(/\n\s*\n/).filter((b) => b.trim() !== '');
    const parsed = [];
    for (const block of blocks) {
      const lines = block
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l);
      if (lines.length < 1) continue;
      const teamName = lines[0];
      const players = lines.slice(1);
      parsed.push({ name: teamName, players });
    }
    return parsed;
  }, []);

  const handleBulkParse = useCallback(() => {
    if (!bulkInput.trim()) {
      alert('Please paste team list!');
      return;
    }
    const parsed = parseBulkText(bulkInput);
    if (parsed.length === 0) {
      alert('No valid teams found. Format:\nTeamName\nPlayer1\nPlayer2...\n\n(blank line between teams)');
      return;
    }
    if (parsed.length < 3) {
      alert('Minimum 3 teams required.');
      return;
    }
    if (parsed.length > 12) {
      alert('Maximum 12 teams allowed.');
      return;
    }
    let hasError = false;
    const validTeams = [];
    for (const team of parsed) {
      const count = team.players.length;
      if (count > maxPlayersPerTeam) {
        alert(`Team "${team.name}" has ${count} players. Maximum ${maxPlayersPerTeam} allowed.`);
        hasError = true;
        break;
      }
      const allPlayersSoFar = [...getAllExistingPlayerNames()];
      validTeams.forEach((t) => t.players.forEach((p) => allPlayersSoFar.push(p.toLowerCase())));
      const allTeamNamesSoFar = [
        ...getAllExistingTeamNames(),
        ...validTeams.map((t) => t.name.toLowerCase()),
      ];
      if (allTeamNamesSoFar.includes(team.name.toLowerCase())) {
        alert(`Team "${team.name}" already exists.`);
        hasError = true;
        break;
      }
      const dupPlayers = team.players.filter((p) => allPlayersSoFar.includes(p.toLowerCase()));
      if (dupPlayers.length) {
        alert(`Players already exist: ${dupPlayers.join(', ')}.`);
        hasError = true;
        break;
      }
      const within = team.players.filter((p, idx) => team.players.indexOf(p) !== idx);
      if (within.length) {
        alert(`Team "${team.name}" has duplicate players: ${within.join(', ')}.`);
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
  }, [bulkInput, parseBulkText, maxPlayersPerTeam, getAllExistingPlayerNames, getAllExistingTeamNames, totalPlayers, maxPlayers, teams.length, maxTeams]);

  const addBulkTeams = useCallback(() => {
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
    updateTournament(tournament.id, { teams: updatedTeams });
    const updatedT = { ...tournament, teams: updatedTeams };
    recalculateTeamTotals(updatedT);
    setBulkInput('');
    setParsedBulkTeams([]);
    alert(`${parsedBulkTeams.length} teams added!`);
  }, [parsedBulkTeams, teams, tournament, updateTournament, recalculateTeamTotals, updatePlayerCache]);

  const handleSingleAdd = useCallback(() => {
    const name = singleTeamName.trim();
    if (!name) {
      alert('Please enter a team name.');
      return;
    }
    const players = singlePlayersText
      .split('\n')
      .map((p) => p.trim())
      .filter((p) => p !== '');
    if (players.length > maxPlayersPerTeam) {
      alert(`Maximum ${maxPlayersPerTeam} players allowed.`);
      return;
    }
    const errors = validateTeam(name, players);
    if (errors.length) {
      alert('Validation errors:\n' + errors.join('\n'));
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
    updateTournament(tournament.id, { teams: updatedTeams });
    const updatedT = { ...tournament, teams: updatedTeams };
    recalculateTeamTotals(updatedT);
    newTeam.players.forEach((p) => {
      updatePlayerCache(p, {
        teamId: newTeam.id,
        teamName: newTeam.name,
        slot: newTeam.slot,
      });
    });
    setSingleTeamName('');
    setSinglePlayersText('');
    alert('Team added!');
  }, [singleTeamName, singlePlayersText, maxPlayersPerTeam, validateTeam, totalPlayers, maxPlayers, teams, maxTeams, tournament, updateTournament, recalculateTeamTotals, updatePlayerCache]);

  const deleteTeam = useCallback(
    (teamId) => {
      if (!confirm('Delete this team?')) return;
      const updatedTeams = teams.filter((t) => t.id !== teamId);
      const reindexed = updatedTeams.map((t, idx) => ({ ...t, slot: idx + 1 }));
      updateTournament(tournament.id, { teams: reindexed });
      const updatedT = { ...tournament, teams: reindexed };
      recalculateTeamTotals(updatedT);
    },
    [teams, tournament, updateTournament, recalculateTeamTotals]
  );

  const openPlayerEditor = useCallback(
    (teamId) => {
      const team = teams.find((t) => t.id === teamId);
      if (!team) return;
      setEditingTeamId(teamId);
      setPlayerInputText(team.players.join('\n'));
    },
    [teams]
  );

  const savePlayers = useCallback(() => {
    const team = teams.find((t) => t.id === editingTeamId);
    if (!team) return;
    const newPlayers = playerInputText
      .split('\n')
      .map((p) => p.trim())
      .filter((p) => p !== '');
    if (newPlayers.length > maxPlayersPerTeam) {
      alert(`Maximum ${maxPlayersPerTeam} players allowed.`);
      return;
    }
    const otherTeamPlayers = teams
      .filter((t) => t.id !== editingTeamId)
      .flatMap((t) => t.players)
      .map((p) => p.toLowerCase());
    const conflict = newPlayers.filter((p) => otherTeamPlayers.includes(p.toLowerCase()));
    if (conflict.length) {
      alert(`These players are already in other teams: ${conflict.join(', ')}`);
      return;
    }
    const dupWithin = newPlayers.filter((p, idx) => newPlayers.indexOf(p) !== idx);
    if (dupWithin.length) {
      alert(`Duplicate players within team: ${dupWithin.join(', ')}`);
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
    updateTournament(tournament.id, { teams: updatedTeams });
    const updatedT = { ...tournament, teams: updatedTeams };
    recalculateTeamTotals(updatedT);
    setEditingTeamId(null);
    setPlayerInputText('');
  }, [editingTeamId, teams, playerInputText, maxPlayersPerTeam, tournament, updateTournament, recalculateTeamTotals, updatePlayerCache]);

  const openBonusEditor = useCallback(
    (teamId) => {
      const team = teams.find((t) => t.id === teamId);
      if (!team) return;
      setEditingBonusTeamId(teamId);
      setBonusInputValue((team.bonus || 0).toString());
    },
    [teams]
  );

  const saveBonus = useCallback(() => {
    const team = teams.find((t) => t.id === editingBonusTeamId);
    if (!team) return;
    const val = parseInt(bonusInputValue);
    if (isNaN(val)) {
      alert('Please enter a valid number (positive for bonus, negative for penalty).');
      return;
    }
    const updatedTeams = teams.map((t) => {
      if (t.id === editingBonusTeamId) {
        const adjustments = t.adjustments || [];
        adjustments.push({
          amount: val - (t.bonus || 0),
          reason: 'Bonus adjustment',
          date: new Date().toISOString(),
        });
        return { ...t, bonus: val, adjustments };
      }
      return t;
    });
    updateTournament(tournament.id, { teams: updatedTeams });
    const updatedT = { ...tournament, teams: updatedTeams };
    recalculateTeamTotals(updatedT);
    setEditingBonusTeamId(null);
    setBonusInputValue('');
  }, [editingBonusTeamId, teams, bonusInputValue, tournament, updateTournament, recalculateTeamTotals]);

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
    handleBulkParse,
    addBulkTeams,
    handleSingleAdd,
    deleteTeam,
    openPlayerEditor,
    savePlayers,
    openBonusEditor,
    saveBonus,
  };
};
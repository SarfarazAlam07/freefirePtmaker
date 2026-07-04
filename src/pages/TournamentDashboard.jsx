import React, { useState, useEffect, useRef } from 'react';
import { useTournament } from '../context/TournamentContext';
import Layout from '../components/common/Layout';
import { 
  FaTrophy, FaPlus, FaTrash, FaChartLine, FaUsers, FaGamepad, 
  FaCopy, FaCheck, FaTimes, FaUserPlus, FaUser,
  FaUsers as FaUsersIcon, FaCheckCircle
} from 'react-icons/fa';
import { calculatePoints, getModeConfig, parseMatchResult, parsePlayerNames, groupIntoTeams } from '../utils/playerUtils';
import { sanitizeTeamName } from '../utils/security';

const TournamentDashboard = ({ tournamentId, setPage }) => {
  const { tournaments, updateTournament, updatePlayerCache } = useTournament();
  const [tournament, setTournament] = useState(null);
  const [activeMatch, setActiveMatch] = useState(0);
  const [showAddMatch, setShowAddMatch] = useState(false);
  const [viewMode, setViewMode] = useState('scoreboard');
  
  const [teamName, setTeamName] = useState('');
  const [playerText, setPlayerText] = useState('');
  const [resultRows, setResultRows] = useState([]);
  const [pasteText, setPasteText] = useState('');
  const [showPasteArea, setShowPasteArea] = useState(false);
  const [activeAutocompleteIndex, setActiveAutocompleteIndex] = useState(-1);
  const [showAutocomplete, setShowAutocomplete] = useState(false);
  const [filteredTeams, setFilteredTeams] = useState([]);
  const [currentRowIndex, setCurrentRowIndex] = useState(-1);

  useEffect(() => {
    const found = tournaments.find(t => t.id === tournamentId);
    if (found) {
      // IMPORTANT: Recalculate totals before setting
      const recalculated = recalculateTeamTotals(found);
      setTournament(recalculated);
      const nextMatch = recalculated.currentMatch || 0;
      setActiveMatch(nextMatch);
    }
  }, [tournamentId, tournaments]);

  // ============ RECALCULATE TEAM TOTALS ============
  const recalculateTeamTotals = (tournamentData) => {
    if (!tournamentData || !tournamentData.teams) return tournamentData;
    
    const updatedTeams = tournamentData.teams.map(team => {
      const matches = team.matches || [];
      let totalPoints = 0;
      let totalKills = 0;
      
      matches.forEach(m => {
        totalPoints += (m.points || 0);
        totalKills += (m.kills || 0);
      });
      
      return {
        ...team,
        totalPoints,
        totalKills,
      };
    });
    
    return {
      ...tournamentData,
      teams: updatedTeams,
    };
  };

  if (!tournament) {
    return (
      <Layout title="Loading..." onBack={() => setPage('home')} showHome={false}>
        <div className="flex items-center justify-center min-h-[200px] text-gray-400 text-sm">Loading...</div>
      </Layout>
    );
  }

  // Use recalculated tournament data
  const teams = tournament.teams || [];
  
  // Recalculate totals again to ensure accuracy
  const recalculatedTeams = teams.map(team => {
    const matches = team.matches || [];
    let totalPoints = 0;
    let totalKills = 0;
    matches.forEach(m => {
      totalPoints += (m.points || 0);
      totalKills += (m.kills || 0);
    });
    return { ...team, totalPoints, totalKills };
  });

  const config = getModeConfig(tournament.mode);
  const totalMatches = tournament.totalMatches;
  const currentMatchIndex = tournament.currentMatch || 0;
  const perTeam = config.playersPerTeam;
  const maxTeams = config.maxTeams;
  const maxPlayers = config.maxPlayers;
  const totalPlayers = recalculatedTeams.reduce((acc, t) => acc + t.players.length, 0);
  const canAddMore = recalculatedTeams.length < maxTeams && totalPlayers < maxPlayers;

  // ============ GET RANKED TEAMS ============
  const getRankedTeams = () => {
    return [...recalculatedTeams]
      .map(team => ({
        ...team,
        totalPoints: team.totalPoints || 0,
        totalKills: team.totalKills || 0,
      }))
      .sort((a, b) => {
        // Sort by points descending, then kills descending
        if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
        return b.totalKills - a.totalKills;
      })
      .map((team, index) => ({ ...team, rank: index + 1 }));
  };

  const rankedTeams = getRankedTeams();

  // ============ GET SELECTED TEAM NAMES ============
  const getSelectedTeamNames = (excludeIndex) => {
    return resultRows
      .filter((_, idx) => idx !== excludeIndex)
      .map(row => row.teamName.toLowerCase())
      .filter(name => name !== '');
  };

  // ============ OPEN ADD MATCH ============
  const openAddMatch = () => {
    setShowAddMatch(true);
    setShowPasteArea(false);
    setPasteText('');
    const emptyRows = recalculatedTeams.map((team, index) => ({
      position: index + 1,
      teamName: '',
      kills: 0,
      teamId: '',
    }));
    setResultRows(emptyRows);
    setActiveAutocompleteIndex(-1);
    setShowAutocomplete(false);
    setFilteredTeams([]);
  };

  // ============ GET MATCH DATA ============
  const getMatchData = (matchNumber) => {
    return recalculatedTeams.map(team => {
      const match = team.matches?.find(m => m.matchNumber === matchNumber);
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

  // ============ CHECK IF MATCH IS COMPLETED ============
  const isMatchCompleted = (matchNumber) => {
    const matchData = getMatchData(matchNumber);
    return matchData.every(m => m.hasResult);
  };

  // ============ HANDLE MATCH RESULT SUBMISSION ============
  const handleAddMatchResult = () => {
    const validRows = resultRows.filter(row => row.teamName.trim() !== '' && row.position > 0);
    if (validRows.length === 0) {
      alert('Please select at least one team!');
      return;
    }

    const teamNames = validRows.map(row => row.teamName.toLowerCase());
    const duplicates = teamNames.filter((name, index) => teamNames.indexOf(name) !== index);
    if (duplicates.length > 0) {
      alert(`Duplicate team names found: ${duplicates.join(', ')}. Each team can only appear once.`);
      return;
    }

    const matchNumber = activeMatch + 1;
    const newMatchData = {};

    let hasError = false;
    validRows.forEach(row => {
      const team = recalculatedTeams.find(t => t.name.toLowerCase() === row.teamName.trim().toLowerCase());
      if (!team) {
        alert(`Team "${row.teamName}" not found!`);
        hasError = true;
        return;
      }
      const kills = parseInt(row.kills) || 0;
      const points = calculatePoints(row.position, kills);
      newMatchData[team.id] = { position: row.position, kills, points };
    });

    if (hasError) return;

    // Update each team with new match data
    const updatedTeams = recalculatedTeams.map(team => {
      const matchResult = newMatchData[team.id];
      if (!matchResult) return team;
      
      const existingMatches = team.matches || [];
      const existingIndex = existingMatches.findIndex(m => m.matchNumber === matchNumber);
      let newMatches;
      if (existingIndex !== -1) {
        newMatches = [...existingMatches];
        newMatches[existingIndex] = { matchNumber, ...matchResult };
      } else {
        newMatches = [...existingMatches, { matchNumber, ...matchResult }];
      }
      
      // Recalculate totals
      let totalPoints = 0;
      let totalKills = 0;
      newMatches.forEach(m => {
        totalPoints += m.points || 0;
        totalKills += m.kills || 0;
      });
      
      return {
        ...team,
        matches: newMatches,
        totalPoints,
        totalKills,
      };
    });

    const newCurrentMatch = Math.max(currentMatchIndex, matchNumber);
    
    // Save to context
    updateTournament(tournamentId, {
      teams: updatedTeams,
      currentMatch: newCurrentMatch,
    });

    // Update local state
    const updatedTournament = {
      ...tournament,
      teams: updatedTeams,
      currentMatch: newCurrentMatch,
    };
    setTournament(updatedTournament);

    setResultRows([]);
    setPasteText('');
    setShowAddMatch(false);
    setShowAutocomplete(false);
    alert(`Match ${matchNumber} results added successfully!`);
  };

  // ============ HANDLE PASTE FROM TEXT ============
  const handlePasteText = () => {
    if (!pasteText.trim()) {
      alert('Please paste text in the format: position teamName kills (one per line)');
      return;
    }
    const parsed = parseMatchResult(pasteText);
    if (parsed.length === 0) {
      alert('Invalid format. Use: "1 TeamName 10" (one per line)');
      return;
    }
    const newRows = [...resultRows];
    parsed.forEach((item, idx) => {
      if (idx < newRows.length) {
        newRows[idx] = {
          ...newRows[idx],
          position: item.position,
          teamName: item.playerName,
          kills: item.kills,
        };
        const team = recalculatedTeams.find(t => t.name.toLowerCase() === item.playerName.toLowerCase());
        if (team) newRows[idx].teamId = team.id;
      }
    });
    setResultRows(newRows);
    setPasteText('');
    setShowPasteArea(false);
  };

  // ============ ROW MANAGEMENT ============
  const addRow = () => {
    if (resultRows.length >= recalculatedTeams.length) {
      alert(`Maximum ${recalculatedTeams.length} teams allowed!`);
      return;
    }
    const nextPos = resultRows.length > 0 ? Math.max(...resultRows.map(r => r.position)) + 1 : 1;
    setResultRows([...resultRows, { position: nextPos, teamName: '', kills: 0, teamId: '' }]);
  };

  const removeRow = (index) => {
    if (resultRows.length <= 1) {
      alert('At least one row is required.');
      return;
    }
    const newRows = resultRows.filter((_, i) => i !== index);
    setResultRows(newRows);
  };

  const updateRow = (index, field, value) => {
    const newRows = [...resultRows];
    newRows[index][field] = value;
    setResultRows(newRows);
  };

  // ============ AUTOCOMPLETE LOGIC ============
  const handleTeamNameChange = (index, value) => {
    updateRow(index, 'teamName', value);
    setCurrentRowIndex(index);
    const selectedNames = getSelectedTeamNames(index);
    const filtered = recalculatedTeams.filter(t => 
      t.name.toLowerCase().includes(value.toLowerCase()) &&
      !selectedNames.includes(t.name.toLowerCase())
    );
    setFilteredTeams(filtered);
    setShowAutocomplete(true);
    setActiveAutocompleteIndex(-1);
  };

  const handleSelectTeam = (index, teamName) => {
    updateRow(index, 'teamName', teamName);
    const team = recalculatedTeams.find(t => t.name === teamName);
    if (team) {
      updateRow(index, 'teamId', team.id);
    }
    setShowAutocomplete(false);
    setFilteredTeams([]);
    setCurrentRowIndex(-1);
  };

  const handleKeyDown = (e, rowIndex) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveAutocompleteIndex(prev => 
        prev < filteredTeams.length - 1 ? prev + 1 : prev
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveAutocompleteIndex(prev => prev > 0 ? prev - 1 : -1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeAutocompleteIndex >= 0 && activeAutocompleteIndex < filteredTeams.length) {
        handleSelectTeam(rowIndex, filteredTeams[activeAutocompleteIndex].name);
      } else if (filteredTeams.length === 1) {
        handleSelectTeam(rowIndex, filteredTeams[0].name);
      }
    } else if (e.key === 'Escape') {
      setShowAutocomplete(false);
      setFilteredTeams([]);
    }
  };

  // ============ DELETE MATCH RESULT ============
  const deleteMatchResult = (matchNumber) => {
    if (!confirm(`Delete Match ${matchNumber} results?`)) return;
    
    const updatedTeams = recalculatedTeams.map(team => {
      const newMatches = (team.matches || []).filter(m => m.matchNumber !== matchNumber);
      let totalPoints = 0;
      let totalKills = 0;
      newMatches.forEach(m => {
        totalPoints += m.points || 0;
        totalKills += m.kills || 0;
      });
      return {
        ...team,
        matches: newMatches,
        totalPoints,
        totalKills,
      };
    });

    updateTournament(tournamentId, { teams: updatedTeams });
    
    const updatedTournament = {
      ...tournament,
      teams: updatedTeams,
    };
    setTournament(updatedTournament);
  };

  // ============ GET MATCH STATUS ============
  const getMatchStatus = (matchNumber) => {
    const completed = isMatchCompleted(matchNumber);
    if (completed) return '✅';
    if (matchNumber <= currentMatchIndex) return '⏳';
    return '🔒';
  };

  // ============ TEAM MANAGEMENT ============
  const addTeamManually = () => {
    if (!teamName.trim()) {
      alert('Please enter team name!');
      return;
    }
    const players = parsePlayerNames(playerText);
    if (players.length === 0) {
      alert('Please enter at least one player name!');
      return;
    }
    if (players.length !== perTeam) {
      alert(`${tournament.mode} mode requires exactly ${perTeam} players per team!`);
      return;
    }
    if (totalPlayers + players.length > maxPlayers) {
      alert(`Maximum ${maxPlayers} players allowed! Currently ${totalPlayers} players added.`);
      return;
    }
    if (recalculatedTeams.length >= maxTeams) {
      alert(`Maximum ${maxTeams} teams allowed!`);
      return;
    }
    const newTeam = {
      id: `team_${Date.now()}`,
      name: sanitizeTeamName(teamName),
      slot: recalculatedTeams.length + 1,
      players: players.map(p => p.name),
      playerIds: players.map(p => p.id),
      matches: [],
      totalPoints: 0,
      totalKills: 0,
    };
    const updatedTeams = [...recalculatedTeams, newTeam];
    updateTournament(tournamentId, { teams: updatedTeams });
    
    const updatedTournament = {
      ...tournament,
      teams: updatedTeams,
    };
    setTournament(updatedTournament);
    
    newTeam.players.forEach(playerName => {
      updatePlayerCache(playerName, {
        teamId: newTeam.id,
        teamName: newTeam.name,
        slot: newTeam.slot,
      });
    });
    setTeamName('');
    setPlayerText('');
    alert('Team added successfully!');
  };

  const quickAddBulk = () => {
    if (!playerText.trim()) {
      alert('Paste player names first!');
      return;
    }
    const players = parsePlayerNames(playerText);
    if (players.length % perTeam !== 0) {
      alert(`Players must be multiple of ${perTeam} for ${tournament.mode} mode!`);
      return;
    }
    const totalAfterAdd = totalPlayers + players.length;
    if (totalAfterAdd > maxPlayers) {
      alert(`Maximum ${maxPlayers} players allowed! Currently ${totalPlayers} players added.`);
      return;
    }
    const maxTeamsToAdd = Math.floor((maxPlayers - totalPlayers) / perTeam);
    const availableSlots = maxTeams - recalculatedTeams.length;
    const canAdd = Math.min(maxTeamsToAdd, availableSlots);
    const playersToAdd = players.slice(0, canAdd * perTeam);
    if (playersToAdd.length === 0) {
      alert('No more slots available!');
      return;
    }
    const groupedTeams = groupIntoTeams(playersToAdd, tournament.mode);
    const teamsWithSlots = groupedTeams.map((team, index) => ({
      ...team,
      slot: recalculatedTeams.length + index + 1,
      name: `Team ${String.fromCharCode(65 + recalculatedTeams.length + index)}`,
    }));
    const updatedTeams = [...recalculatedTeams, ...teamsWithSlots];
    updateTournament(tournamentId, { teams: updatedTeams });
    
    const updatedTournament = {
      ...tournament,
      teams: updatedTeams,
    };
    setTournament(updatedTournament);
    
    teamsWithSlots.forEach(team => {
      team.players.forEach(playerName => {
        updatePlayerCache(playerName, {
          teamId: team.id,
          teamName: team.name,
          slot: team.slot,
        });
      });
    });
    setPlayerText('');
    alert(`${teamsWithSlots.length} teams added successfully!`);
  };

  const deleteTeam = (teamId) => {
    if (!confirm('Delete this team?')) return;
    const updatedTeams = recalculatedTeams.filter(t => t.id !== teamId);
    const reindexedTeams = updatedTeams.map((team, index) => ({
      ...team,
      slot: index + 1,
    }));
    updateTournament(tournamentId, { teams: reindexedTeams });
    
    const updatedTournament = {
      ...tournament,
      teams: reindexedTeams,
    };
    setTournament(updatedTournament);
  };

  // ============ RENDER ============
  return (
    <Layout 
      title={tournament.name} 
      onBack={() => setPage('home')} 
      showHome={false}
    >
      <div className="p-4 pb-4 space-y-4">
        {/* Tournament Info */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs text-gray-400 capitalize">{tournament.mode} • {totalMatches} matches</p>
              <p className="text-sm font-semibold text-gray-700 mt-0.5">{recalculatedTeams.length} teams</p>
            </div>
            <span className="text-xs px-3 py-1 rounded-full bg-green-100 text-green-700 font-medium">
              {currentMatchIndex}/{totalMatches} matches
            </span>
          </div>
        </div>

        {/* View Tabs */}
        <div className="flex gap-1 bg-white rounded-xl shadow-sm border border-gray-100 p-1">
          <button
            onClick={() => setViewMode('scoreboard')}
            className={`flex-1 py-2 rounded-lg text-xs font-medium transition ${
              viewMode === 'scoreboard'
                ? 'bg-primary text-white'
                : 'text-gray-500 hover:bg-gray-100'
            }`}
          >
            <FaChartLine className="inline mr-1" /> Scoreboard
          </button>
          <button
            onClick={() => setViewMode('matches')}
            className={`flex-1 py-2 rounded-lg text-xs font-medium transition ${
              viewMode === 'matches'
                ? 'bg-primary text-white'
                : 'text-gray-500 hover:bg-gray-100'
            }`}
          >
            <FaGamepad className="inline mr-1" /> Matches
          </button>
          <button
            onClick={() => setViewMode('teams')}
            className={`flex-1 py-2 rounded-lg text-xs font-medium transition ${
              viewMode === 'teams'
                ? 'bg-primary text-white'
                : 'text-gray-500 hover:bg-gray-100'
            }`}
          >
            <FaUsers className="inline mr-1" /> Teams
          </button>
        </div>

        {/* ============ SCOREBOARD ============ */}
        {viewMode === 'scoreboard' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-gray-800 text-base">🏆 Rankings</h3>
              <span className="text-xs text-gray-400 bg-gray-50 px-2 py-0.5 rounded-full">
                {recalculatedTeams.filter(t => (t.totalPoints || 0) > 0).length} scored
              </span>
            </div>
            {rankedTeams.length === 0 ? (
              <div className="text-center py-8 text-gray-400 text-sm">No teams yet. Add teams in the Teams tab.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-2 px-2 text-xs font-medium text-gray-400">#</th>
                      <th className="text-left py-2 px-2 text-xs font-medium text-gray-400">Team</th>
                      <th className="text-left py-2 px-2 text-xs font-medium text-gray-400">Players</th>
                      <th className="text-right py-2 px-2 text-xs font-medium text-gray-400">Kills</th>
                      <th className="text-right py-2 px-2 text-xs font-medium text-gray-400">Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rankedTeams.map((team, idx) => {
                      const isTop = idx < 3;
                      const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}`;
                      return (
                        <tr key={team.id} className={`border-b border-gray-100 ${isTop ? 'bg-yellow-50' : ''}`}>
                          <td className="py-2 px-2 text-center font-bold text-gray-700">{medal}</td>
                          <td className="py-2 px-2 font-medium text-gray-800">{team.name}</td>
                          <td className="py-2 px-2 text-gray-500 text-xs">{team.players.join(', ')}</td>
                          <td className="py-2 px-2 text-right font-bold text-blue-600">{team.totalKills || 0}</td>
                          <td className="py-2 px-2 text-right font-bold text-primary">{team.totalPoints || 0}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {/* Match-wise breakdown */}
                {rankedTeams.some(t => t.matches && t.matches.length > 0) && (
                  <div className="mt-4 pt-3 border-t border-gray-200">
                    <p className="text-xs text-gray-400 mb-2">Match-wise Points</p>
                    <div className="space-y-1.5">
                      {rankedTeams.map((team) => {
                        const matchPoints = (team.matches || [])
                          .sort((a, b) => a.matchNumber - b.matchNumber)
                          .map(m => m.points || 0);
                        if (matchPoints.length === 0) return null;
                        return (
                          <div key={team.id} className="flex items-center gap-2 text-xs">
                            <span className="font-medium text-gray-700 w-16 truncate">{team.name}</span>
                            {matchPoints.map((pts, idx) => (
                              <span 
                                key={idx} 
                                className={`px-1.5 py-0.5 rounded ${
                                  pts > 0 ? 'bg-primary/10 text-primary' : 'bg-gray-100 text-gray-400'
                                }`}
                              >
                                M{idx + 1}: {pts}
                              </span>
                            ))}
                            <span className="font-bold text-primary ml-auto">Total: {team.totalPoints || 0}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ============ MATCHES ============ */}
        {viewMode === 'matches' && (
          <div className="space-y-3">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-3">
              <div className="flex flex-wrap gap-1">
                {Array.from({ length: totalMatches }, (_, i) => {
                  const matchNum = i + 1;
                  const status = getMatchStatus(matchNum);
                  const isActive = activeMatch === i;
                  const isCompleted = isMatchCompleted(matchNum);
                  return (
                    <button
                      key={matchNum}
                      onClick={() => setActiveMatch(i)}
                      className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                        isActive
                          ? 'bg-primary text-white'
                          : isCompleted
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      Match {matchNum} {status}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h4 className="font-bold text-gray-800">Match {activeMatch + 1}</h4>
                <div className="flex gap-2">
                  {!isMatchCompleted(activeMatch + 1) && (
                    <button
                      onClick={openAddMatch}
                      className="bg-primary text-white px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 hover:bg-orange-600 transition"
                    >
                      <FaPlus size={10} /> Add Result
                    </button>
                  )}
                  {isMatchCompleted(activeMatch + 1) && (
                    <button
                      onClick={() => deleteMatchResult(activeMatch + 1)}
                      className="bg-red-500 text-white px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 hover:bg-red-600 transition"
                    >
                      <FaTrash size={10} /> Delete
                    </button>
                  )}
                </div>
              </div>

              {showAddMatch && !isMatchCompleted(activeMatch + 1) && (
                <div className="bg-gray-50 rounded-lg p-3 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-gray-500">
                      Enter results: <strong>Position, Team Name, Kills</strong>
                      <span className="ml-2 text-primary text-xs">
                        ({resultRows.filter(r => r.teamName.trim() !== '').length} / {recalculatedTeams.length} teams)
                      </span>
                    </p>
                    <button
                      onClick={() => setShowPasteArea(!showPasteArea)}
                      className="text-xs text-primary hover:underline flex items-center gap-1"
                    >
                      <FaCopy size={10} /> {showPasteArea ? 'Hide Paste' : 'Paste'}
                    </button>
                  </div>

                  {showPasteArea && (
                    <div className="space-y-2 bg-white rounded-lg p-2 border border-gray-200">
                      <textarea
                        value={pasteText}
                        onChange={(e) => setPasteText(e.target.value)}
                        placeholder="1 TeamAlpha 10&#10;2 TeamBeta 8"
                        className="w-full h-16 px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-primary/50"
                      />
                      <button
                        onClick={handlePasteText}
                        className="bg-blue-500 text-white px-4 py-1 rounded-lg text-xs font-semibold hover:bg-blue-600 transition"
                      >
                        <FaCheck className="inline mr-1" /> Apply
                      </button>
                    </div>
                  )}

                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {resultRows.map((row, index) => {
                      const selectedNames = getSelectedTeamNames(index);
                      const filtered = recalculatedTeams.filter(t => 
                        t.name.toLowerCase().includes(row.teamName.toLowerCase()) &&
                        !selectedNames.includes(t.name.toLowerCase())
                      );
                      const showDropdown = showAutocomplete && 
                        row.teamName.trim() !== '' && 
                        filtered.length > 0 &&
                        currentRowIndex === index;

                      return (
                        <div key={index} className="flex gap-2 items-start relative">
                          <input
                            type="number"
                            min="1"
                            max="99"
                            value={row.position}
                            onChange={(e) => updateRow(index, 'position', parseInt(e.target.value) || 0)}
                            className="w-12 px-2 py-1.5 border border-gray-300 rounded-lg text-sm text-center focus:ring-2 focus:ring-primary/50 flex-shrink-0"
                            placeholder="Pos"
                          />
                          <div className="flex-1 relative">
                            <input
                              id={`teamInput_${index}`}
                              type="text"
                              value={row.teamName}
                              onChange={(e) => handleTeamNameChange(index, e.target.value)}
                              onKeyDown={(e) => handleKeyDown(e, index)}
                              onFocus={() => {
                                setCurrentRowIndex(index);
                                if (row.teamName.trim() !== '') {
                                  const selectedNames = getSelectedTeamNames(index);
                                  const filtered = recalculatedTeams.filter(t => 
                                    t.name.toLowerCase().includes(row.teamName.toLowerCase()) &&
                                    !selectedNames.includes(t.name.toLowerCase())
                                  );
                                  setFilteredTeams(filtered);
                                  setShowAutocomplete(true);
                                }
                              }}
                              onBlur={() => {
                                setTimeout(() => {
                                  setShowAutocomplete(false);
                                  setCurrentRowIndex(-1);
                                }, 200);
                              }}
                              className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary/50"
                              placeholder="Team name..."
                              autoComplete="off"
                            />
                            {showDropdown && filtered.length > 0 && (
                              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-32 overflow-y-auto">
                                {filtered.map((team, idx) => {
                                  const isSelected = selectedNames.includes(team.name.toLowerCase());
                                  if (isSelected) return null;
                                  return (
                                    <button
                                      key={team.id}
                                      onClick={() => handleSelectTeam(index, team.name)}
                                      className={`w-full text-left px-3 py-1.5 text-sm hover:bg-gray-100 transition ${
                                        idx === activeAutocompleteIndex ? 'bg-gray-100' : ''
                                      }`}
                                    >
                                      {team.name}
                                      <span className="text-xs text-gray-400 ml-2">
                                        {team.players.join(', ')}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                          <input
                            type="number"
                            min="0"
                            value={row.kills}
                            onChange={(e) => updateRow(index, 'kills', parseInt(e.target.value) || 0)}
                            className="w-12 px-2 py-1.5 border border-gray-300 rounded-lg text-sm text-center focus:ring-2 focus:ring-primary/50 flex-shrink-0"
                            placeholder="Kills"
                          />
                          <button
                            onClick={() => removeRow(index)}
                            className="text-red-500 hover:text-red-700 flex-shrink-0 mt-1"
                          >
                            <FaTrash size={14} />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <button
                    onClick={addRow}
                    disabled={resultRows.length >= recalculatedTeams.length}
                    className={`text-sm flex items-center gap-1 transition ${
                      resultRows.length >= recalculatedTeams.length
                        ? 'text-gray-400 cursor-not-allowed'
                        : 'text-primary hover:underline'
                    }`}
                  >
                    <FaPlus size={12} /> 
                    {resultRows.length >= recalculatedTeams.length 
                      ? `All ${recalculatedTeams.length} teams added` 
                      : 'Add Row'}
                  </button>

                  <div className="flex gap-2 mt-2">
                    <button
                      onClick={handleAddMatchResult}
                      className="flex-1 bg-green-500 text-white py-2 rounded-lg text-sm font-semibold hover:bg-green-600 transition"
                    >
                      <FaCheck className="inline mr-1" /> Save
                    </button>
                    <button
                      onClick={() => {
                        setShowAddMatch(false);
                        setResultRows([]);
                        setPasteText('');
                        setShowPasteArea(false);
                        setShowAutocomplete(false);
                        setCurrentRowIndex(-1);
                      }}
                      className="flex-1 bg-gray-300 text-gray-700 py-2 rounded-lg text-sm font-semibold hover:bg-gray-400 transition"
                    >
                      <FaTimes className="inline mr-1" /> Cancel
                    </button>
                  </div>
                </div>
              )}

              {isMatchCompleted(activeMatch + 1) && (
                <div>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-2 px-2 text-xs font-medium text-gray-400">Pos</th>
                        <th className="text-left py-2 px-2 text-xs font-medium text-gray-400">Team</th>
                        <th className="text-left py-2 px-2 text-xs font-medium text-gray-400">Players</th>
                        <th className="text-right py-2 px-2 text-xs font-medium text-gray-400">Kills</th>
                        <th className="text-right py-2 px-2 text-xs font-medium text-gray-400">Points</th>
                      </tr>
                    </thead>
                    <tbody>
                      {getMatchData(activeMatch + 1)
                        .filter(m => m.hasResult)
                        .sort((a, b) => (a.position || 999) - (b.position || 999))
                        .map((item) => (
                          <tr key={item.teamId} className="border-b border-gray-100">
                            <td className="py-2 px-2 font-bold text-gray-700">{item.position}</td>
                            <td className="py-2 px-2 font-medium text-gray-800">{item.teamName}</td>
                            <td className="py-2 px-2 text-gray-500 text-xs">{item.players.join(', ')}</td>
                            <td className="py-2 px-2 text-right font-bold text-blue-600">{item.kills}</td>
                            <td className="py-2 px-2 text-right font-bold text-primary">{item.points}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}

              {!isMatchCompleted(activeMatch + 1) && !showAddMatch && (
                <div className="text-center py-6 text-gray-400 text-sm">
                  No results yet. Click "Add Result" to enter.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============ TEAMS ============ */}
        {viewMode === 'teams' && (
          <div className="space-y-3">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="bg-gradient-to-r from-primary/5 to-orange-50 px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                <h3 className="font-bold text-gray-800 flex items-center gap-2">
                  <FaUserPlus className="text-primary" /> Add New Team
                </h3>
                <span className="text-xs text-gray-400">{recalculatedTeams.length} / {maxTeams}</span>
              </div>
              <div className="p-4">
                {canAddMore ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Team Name</label>
                        <input
                          type="text"
                          value={teamName}
                          onChange={(e) => setTeamName(e.target.value)}
                          placeholder={`e.g. Team Alpha (${perTeam} players)`}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none transition"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Players <span className="text-gray-400 font-normal">({perTeam} required)</span>
                        </label>
                        <textarea
                          value={playerText}
                          onChange={(e) => setPlayerText(e.target.value)}
                          placeholder={`sarfaraz\nsadab\nsahazad\nayush`}
                          className="w-full h-16 px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none resize-none transition"
                        />
                        <p className="text-xs text-gray-400 mt-0.5">
                          {playerText.split('\n').filter(p => p.trim()).length} / {perTeam} players
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={addTeamManually}
                        className="flex-1 bg-primary text-white py-2 rounded-lg text-sm font-semibold hover:bg-orange-600 transition flex items-center justify-center gap-1"
                      >
                        <FaPlus size={12} /> Add Team
                      </button>
                      <button
                        onClick={quickAddBulk}
                        className="flex-1 bg-blue-500 text-white py-2 rounded-lg text-sm font-semibold hover:bg-blue-600 transition flex items-center justify-center gap-1"
                      >
                        <FaUsersIcon size={12} /> Bulk Add
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-4 text-green-600 font-medium flex items-center justify-center gap-2">
                    <FaCheckCircle /> All {maxTeams} slots filled!
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                <h3 className="font-bold text-gray-800 flex items-center gap-2">
                  <FaUsers className="text-primary" /> Registered Teams
                </h3>
                <span className="text-xs text-gray-400">{recalculatedTeams.length} / {maxTeams}</span>
              </div>
              <div className="p-4">
                {recalculatedTeams.length === 0 ? (
                  <div className="text-center py-8 text-gray-400">
                    <div className="text-4xl mb-2">👥</div>
                    <p className="text-sm">No teams yet</p>
                    <p className="text-xs">Add your first team using the form above</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {recalculatedTeams.map((team) => (
                      <div key={team.id} className="bg-gray-50 rounded-xl p-3 border border-gray-200 hover:shadow-md transition-shadow">
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-2">
                            <span className="bg-primary text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold">
                              {team.slot}
                            </span>
                            <span className="font-semibold text-gray-800 text-sm">{team.name}</span>
                          </div>
                          <button
                            onClick={() => deleteTeam(team.id)}
                            className="text-red-400 hover:text-red-600 transition p-1 rounded-full hover:bg-red-50"
                          >
                            <FaTrash size={14} />
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {team.players.map((player, i) => (
                            <span key={i} className="bg-white px-2.5 py-0.5 rounded-full text-xs border border-gray-200 flex items-center gap-1">
                              <FaUser size={10} className="text-gray-400" />
                              {player}
                            </span>
                          ))}
                        </div>
                        {/* Show points if any */}
                        {(team.totalPoints > 0 || team.totalKills > 0) && (
                          <div className="mt-2 text-xs text-gray-400 flex gap-3">
                            <span>🏆 {team.totalPoints || 0} pts</span>
                            <span>💀 {team.totalKills || 0} kills</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
              <div className="flex justify-between text-sm text-gray-600 mb-1">
                <span className="font-medium">Progress</span>
                <span>{totalPlayers} / {maxPlayers} players</span>
              </div>
              <div className="w-full bg-gray-200 h-2.5 rounded-full overflow-hidden">
                <div className="bg-gradient-to-r from-primary to-orange-400 h-2.5 rounded-full transition-all duration-500" style={{ width: `${(totalPlayers / maxPlayers) * 100}%` }} />
              </div>
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>Used: {totalPlayers}</span>
                <span>Available: {maxPlayers - totalPlayers}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default TournamentDashboard;
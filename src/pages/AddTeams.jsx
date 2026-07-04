import React, { useState, useEffect } from 'react';
import { useTournament } from '../context/TournamentContext';
import Layout from '../components/common/Layout';
import { FaPlus, FaTrash, FaUserPlus, FaUsers, FaUser, FaCheckCircle } from 'react-icons/fa';
import { parsePlayerNames, groupIntoTeams, getModeConfig } from '../utils/playerUtils';
import { sanitizeTeamName } from '../utils/security';

const AddTeams = ({ tournamentId, setPage }) => {
  const { tournaments, updateTournament, updatePlayerCache } = useTournament();
  const [tournament, setTournament] = useState(null);
  const [teams, setTeams] = useState([]);
  const [teamName, setTeamName] = useState('');
  const [playerText, setPlayerText] = useState('');

  useEffect(() => {
    const found = tournaments.find(t => t.id === tournamentId);
    if (found) {
      setTournament(found);
      setTeams(found.teams || []);
    }
  }, [tournamentId, tournaments]);

  if (!tournament) {
    return (
      <Layout title="Loading..." onBack={() => setPage('home')} showHome={false}>
        <div className="flex items-center justify-center min-h-[200px] text-gray-400 text-sm">Loading...</div>
      </Layout>
    );
  }

  const config = getModeConfig(tournament.mode);
  const getPerTeamRange = () => {
    if (tournament.mode === 'squad') return { min: 2, max: 4 };
    return { min: config.playersPerTeam, max: config.playersPerTeam };
  };
  const perTeamRange = getPerTeamRange();
  const maxTeams = config.maxTeams;
  const maxPlayers = config.maxPlayers;
  const totalPlayers = teams.reduce((acc, t) => acc + t.players.length, 0);
  const canAddMore = teams.length < maxTeams && totalPlayers < maxPlayers;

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

    const { min, max } = perTeamRange;
    if (players.length < min || players.length > max) {
      alert(`${tournament.mode} mode requires ${min} to ${max} players per team!`);
      return;
    }

    if (totalPlayers + players.length > maxPlayers) {
      alert(`Maximum ${maxPlayers} players allowed! Currently ${totalPlayers} players added.`);
      return;
    }

    if (teams.length >= maxTeams) {
      alert(`Maximum ${maxTeams} teams allowed!`);
      return;
    }

    const newTeam = {
      id: `team_${Date.now()}`,
      name: sanitizeTeamName(teamName),
      slot: teams.length + 1,
      players: players.map(p => p.name),
      playerIds: players.map(p => p.id),
      matches: [],
      totalPoints: 0,
      totalKills: 0,
    };

    const updatedTeams = [...teams, newTeam];
    setTeams(updatedTeams);
    updateTournament(tournamentId, { teams: updatedTeams });

    newTeam.players.forEach(playerName => {
      updatePlayerCache(playerName, {
        teamId: newTeam.id,
        teamName: newTeam.name,
        slot: newTeam.slot,
      });
    });

    setTeamName('');
    setPlayerText('');
  };

  const quickAddBulk = () => {
    if (!playerText.trim()) {
      alert('Paste player names first!');
      return;
    }

    const players = parsePlayerNames(playerText);
    const perTeam = config.playersPerTeam;
    if (players.length % perTeam !== 0) {
      alert(`Players must be multiple of ${perTeam} for bulk add in ${tournament.mode} mode!`);
      return;
    }

    const totalAfterAdd = totalPlayers + players.length;
    if (totalAfterAdd > maxPlayers) {
      alert(`Maximum ${maxPlayers} players allowed! Currently ${totalPlayers} players added.`);
      return;
    }

    const maxTeamsToAdd = Math.floor((maxPlayers - totalPlayers) / perTeam);
    const availableSlots = maxTeams - teams.length;
    const canAdd = Math.min(maxTeamsToAdd, availableSlots);
    const playersToAdd = players.slice(0, canAdd * perTeam);

    if (playersToAdd.length === 0) {
      alert('No more slots available!');
      return;
    }

    const groupedTeams = groupIntoTeams(playersToAdd, tournament.mode);
    const teamsWithSlots = groupedTeams.map((team, index) => ({
      ...team,
      slot: teams.length + index + 1,
      name: `Team ${String.fromCharCode(65 + teams.length + index)}`,
    }));

    const updatedTeams = [...teams, ...teamsWithSlots];
    setTeams(updatedTeams);
    updateTournament(tournamentId, { teams: updatedTeams });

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
    const updatedTeams = teams.filter(t => t.id !== teamId);
    const reindexedTeams = updatedTeams.map((team, index) => ({
      ...team,
      slot: index + 1,
    }));
    setTeams(reindexedTeams);
    updateTournament(tournamentId, { teams: reindexedTeams });
  };

  const getPlayerCountLabel = () => {
    const { min, max } = perTeamRange;
    return min === max ? `${min} players` : `${min}–${max} players`;
  };

  return (
    <Layout 
      title={`${tournament.name} – Add Teams`} 
      onBack={() => setPage('dashboard', tournamentId)} 
      showHome={false}
    >
      <div className="p-4 pb-4 space-y-4">
        {/* Progress Card */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs text-gray-400 capitalize">{tournament.mode} • {tournament.totalMatches} matches</p>
              <div className="flex items-center gap-3 mt-1">
                <span className="text-sm font-semibold text-gray-700">{teams.length} / {maxTeams} teams</span>
                <span className="text-xs text-gray-300">|</span>
                <span className="text-sm font-semibold text-gray-700">{totalPlayers} / {maxPlayers} players</span>
              </div>
            </div>
            <span className={`text-xs px-3 py-1 rounded-full font-medium ${
              teams.length === maxTeams || totalPlayers === maxPlayers 
                ? 'bg-green-100 text-green-700' 
                : 'bg-yellow-100 text-yellow-700'
            }`}>
              {teams.length === maxTeams || totalPlayers === maxPlayers ? '✅ Full' : `${maxTeams - teams.length} slots left`}
            </span>
          </div>
          <div className="w-full bg-gray-200 h-1.5 rounded-full mt-2">
            <div className="bg-gradient-to-r from-primary to-orange-400 h-1.5 rounded-full transition-all" style={{ width: `${(totalPlayers / maxPlayers) * 100}%` }} />
          </div>
          <p className="text-xs text-gray-400 mt-1.5">{config.label}: {getPlayerCountLabel()} per team • Max {maxTeams} teams</p>
        </div>

        {/* Add Team Form */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="bg-gradient-to-r from-primary/5 to-orange-50 px-4 py-3 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              <FaUserPlus className="text-primary" /> Add New Team
            </h3>
            <span className="text-xs text-gray-400">{canAddMore ? `${teams.length}/${maxTeams}` : 'Full'}</span>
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
                      placeholder={`e.g. Team Alpha `}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      Players <span className="text-gray-400 font-normal">(`{getPlayerCountLabel()} min-max`)</span>
                    </label>
                    <textarea
                      value={playerText}
                      onChange={(e) => setPlayerText(e.target.value)}
                      placeholder={`Player1\nPlayer2\nPlayer3\nPlayer2\n(one per line)`}
                      className="w-full h-16 px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none resize-none transition"
                    />
                    <p className="text-xs text-gray-400 mt-0.5">
                      {playerText.split('\n').filter(p => p.trim()).length} / {perTeamRange.max} players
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
                    <FaUsers size={12} /> Bulk Add
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-4 text-green-600 font-medium flex items-center justify-center gap-2">
                <FaCheckCircle /> All {maxTeams} slots filled! Maximum teams reached.
              </div>
            )}
          </div>
        </div>

        {/* Teams List */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-4 py-3 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              <FaUsers className="text-primary" /> Registered Teams
            </h3>
            <span className="text-xs text-gray-400">{teams.length} / {maxTeams}</span>
          </div>
          <div className="p-4">
            {teams.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <div className="text-4xl mb-2">👥</div>
                <p className="text-sm">No teams yet</p>
                <p className="text-xs">Add your first team using the form above</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {teams.map((team) => (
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
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Proceed Button */}
        <button
          onClick={() => setPage('dashboard', tournamentId)}
          disabled={teams.length === 0}
          className={`w-full py-3 rounded-xl font-semibold text-base transition ${
            teams.length > 0
              ? 'bg-gradient-to-r from-green-500 to-green-600 text-white hover:shadow-lg hover:scale-[1.02]'
              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
          }`}
        >
          {teams.length === 0 
            ? 'Add at least 1 team to proceed' 
            : teams.length === maxTeams 
              ? '✅ Tournament Ready! Go to Dashboard'
              : `✅ ${teams.length} Teams Added • Go to Dashboard`}
        </button>
      </div>
    </Layout>
  );
};

export default AddTeams;
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useTournament } from '../context/TournamentContext';

const getModeConfig = (mode) => {
  const configs = {
    solo: { maxTeams: 48, maxPlayers: 48 },
    due: { maxTeams: 24, maxPlayers: 48 },
    squad: { maxTeams: 12, maxPlayers: 48 },
  };
  return configs[mode] || configs.squad;
};

export const useTournamentData = (tournamentId) => {
  const { tournaments, updateTournament, updatePlayerCache } = useTournament();
  const [tournament, setTournament] = useState(null);
  const [loading, setLoading] = useState(true);

  const recalculateTeamTotals = useCallback((data) => {
    if (!data || !data.teams) return data;
    const updatedTeams = data.teams.map((team) => {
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
    return { ...data, teams: updatedTeams };
  }, []);

  useEffect(() => {
    const found = tournaments.find((t) => t.id === tournamentId);
    if (found) {
      const recalculated = recalculateTeamTotals(found);
      setTournament(recalculated);
      setLoading(false);
    } else {
      setLoading(false);
    }
  }, [tournamentId, tournaments, recalculateTeamTotals]);

  const config = useMemo(() => getModeConfig(tournament?.mode || 'squad'), [tournament?.mode]);
  const maxPlayersPerTeam = useMemo(
    () => (tournament?.mode === 'squad' ? 4 : tournament?.mode === 'due' ? 2 : 1),
    [tournament?.mode]
  );

  return {
    tournament,
    setTournament,
    loading,
    config,
    maxPlayersPerTeam,
    updateTournament,
    updatePlayerCache,
    recalculateTeamTotals,
  };
};
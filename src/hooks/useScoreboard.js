import { useMemo } from 'react';

export const useScoreboard = (teams, pointSettings) => {
  const scoreboardData = useMemo(() => {
    if (!teams || teams.length === 0) return [];

    const data = teams.map((team) => {
      const matches = team.matches || [];
      let totalKills = 0,
        positionPoints = 0,
        booyahCount = 0;

      matches.forEach((m) => {
        totalKills += m.kills || 0;
        const posPoints = pointSettings.position[m.position] || 0;
        positionPoints += posPoints;
        if (m.position === 1) booyahCount++;
      });

      const bonus = team.bonus || 0;
      positionPoints += bonus;
      const totalPoints = positionPoints + totalKills * pointSettings.kill;

      return {
        ...team,
        totalKills,
        positionPoints,
        booyahCount,
        bonus,
        totalPoints,
      };
    });

    // Sort: Total Points → Booyah → Kills → Position Points
    return data
      .sort((a, b) => {
        if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
        if (b.booyahCount !== a.booyahCount) return b.booyahCount - a.booyahCount;
        if (b.totalKills !== a.totalKills) return b.totalKills - a.totalKills;
        return b.positionPoints - a.positionPoints;
      })
      .map((item, idx) => ({ ...item, rank: idx + 1 }));
  }, [teams, pointSettings]);

  const topTeams = useMemo(() => scoreboardData.slice(0, 3), [scoreboardData]);

  return { scoreboardData, topTeams };
};
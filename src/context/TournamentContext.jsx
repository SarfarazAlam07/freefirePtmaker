import React, { createContext, useContext, useState, useEffect } from 'react';
import { loadTournamentData, saveTournamentData, generateId } from '../utils/storage';
import { sanitizeInput } from '../utils/security';

const TournamentContext = createContext();

export const TournamentProvider = ({ children }) => {
  const [tournaments, setTournaments] = useState([]);
  const [playerCache, setPlayerCache] = useState({});
  const [loading, setLoading] = useState(true);

  // Load from localStorage on mount
  useEffect(() => {
    const data = loadTournamentData();
    setTournaments(data.tournaments || []);
    setPlayerCache(data.playerCache || {});
    setLoading(false);
  }, []);

  // Save to localStorage whenever data changes
  useEffect(() => {
    if (!loading) {
      saveTournamentData({ tournaments, playerCache });
    }
  }, [tournaments, playerCache, loading]);

  // Create new tournament
  const createTournament = (tournamentData) => {
    const newTournament = {
      id: generateId(),
      ...tournamentData,
      createdAt: new Date().toISOString(),
      teams: [],
      currentMatch: 0,
    };
    setTournaments(prev => [...prev, newTournament]);
    return newTournament.id;
  };

  // Update tournament
  const updateTournament = (id, data) => {
    setTournaments(prev => 
      prev.map(t => t.id === id ? { ...t, ...data } : t)
    );
  };

  // Update player cache
  const updatePlayerCache = (playerName, teamData) => {
    const sanitizedName = sanitizeInput(playerName);
    setPlayerCache(prev => ({
      ...prev,
      [sanitizedName]: teamData
    }));
  };

  return (
    <TournamentContext.Provider value={{
      tournaments,
      setTournaments,
      playerCache,
      setPlayerCache,
      createTournament,
      updateTournament,
      updatePlayerCache,
      loading
    }}>
      {children}
    </TournamentContext.Provider>
  );
};

export const useTournament = () => {
  const context = useContext(TournamentContext);
  if (!context) {
    throw new Error('useTournament must be used within a TournamentProvider');
  }
  return context;
};
import React, { createContext, useContext, useState, useEffect } from "react";
import {
  loadTournamentData,
  saveTournamentData,
  generateId,
} from "../utils/storage";
import { sanitizeInput } from "../utils/security";

const TournamentContext = createContext();

export const TournamentProvider = ({ children }) => {
  const [tournaments, setTournaments] = useState([]);
  const [playerCache, setPlayerCache] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const data = loadTournamentData();
    setTournaments(data.tournaments || []);
    setPlayerCache(data.playerCache || {});
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!loading) {
      saveTournamentData({ tournaments, playerCache });
    }
  }, [tournaments, playerCache, loading]);

  // CREATE TOURNAMENT – FIXED: ensure teams are saved
  const createTournament = (tournamentData) => {
    const newTournament = {
      id: generateId(),
      ...tournamentData,
      createdAt: new Date().toISOString(),
      // Ensure teams is an array, even if empty
      teams: tournamentData.teams || [],
    };
    setTournaments((prev) => [...prev, newTournament]);
    return newTournament.id;
  };

  const updateTournament = (id, data) => {
    setTournaments((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...data } : t)),
    );
  };

  const updatePlayerCache = (playerName, teamData) => {
    const sanitizedName = sanitizeInput(playerName);
    setPlayerCache((prev) => ({
      ...prev,
      [sanitizedName]: teamData,
    }));
  };

  return (
    <TournamentContext.Provider
      value={{
        tournaments,
        setTournaments,
        playerCache,
        setPlayerCache,
        createTournament,
        updateTournament,
        updatePlayerCache,
        loading,
      }}
    >
      {children}
    </TournamentContext.Provider>
  );
};

export const useTournament = () => {
  const context = useContext(TournamentContext);
  if (!context) {
    throw new Error("useTournament must be used within a TournamentProvider");
  }
  return context;
};

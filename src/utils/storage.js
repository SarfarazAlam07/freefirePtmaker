import { validateTournamentData } from './security';

const STORAGE_KEY = 'ff_tournament_data';

// Safe LocalStorage Save
export const saveTournamentData = (data) => {
  try {
    const jsonData = JSON.stringify(data);
    localStorage.setItem(STORAGE_KEY, jsonData);
    return true;
  } catch (error) {
    console.error('Save error:', error);
    return false;
  }
};

// Safe LocalStorage Load
export const loadTournamentData = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { tournaments: [], playerCache: {} };
    
    const parsed = JSON.parse(raw);
    const validated = validateTournamentData(parsed);
    if (!validated) return { tournaments: [], playerCache: {} };
    
    return validated;
  } catch (error) {
    console.error('Load error:', error);
    return { tournaments: [], playerCache: {} };
  }
};

// Generate Unique ID
export const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
};
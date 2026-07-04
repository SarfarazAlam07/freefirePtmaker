import DOMPurify from 'dompurify';

// Har user input ko sanitize karna zaroori hai
export const sanitizeInput = (input) => {
  if (typeof input !== 'string') return input;
  return DOMPurify.sanitize(input.trim());
};

// Player names ko safe format mein convert karein
export const sanitizePlayerName = (name) => {
  // Sirf alphabets, numbers, spaces aur . - allow karein
  return name.replace(/[^a-zA-Z0-9\s\.\-]/g, '').trim();
};

// Team name sanitization
export const sanitizeTeamName = (name) => {
  return name.replace(/[^a-zA-Z0-9\s\-]/g, '').trim();
};

// LocalStorage se data read karte waqt validation
export const validateTournamentData = (data) => {
  if (!data || typeof data !== 'object') return null;
  // Basic structure check
  if (!Array.isArray(data.tournaments)) return null;
  return data;
};
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class', // we'll use data-theme instead
  theme: {
    extend: {
      colors: {
        // These are fallbacks; main colors come from CSS variables
        primary: '#FF6B00',
        secondary: '#1A1A2E',
        dark: '#16213E',
        accent: '#3b82f6',
        'neon-blue': '#60a5fa',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [require("daisyui")],
}
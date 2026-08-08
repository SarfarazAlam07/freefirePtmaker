import React, { useState } from "react";
import { FaArrowLeft, FaSun, FaMoon } from "react-icons/fa";
import { useTheme } from "../../context/ThemeContext";
import AdBanner from "./AdBanner";
import InterstitialAd from "./InterstitialAd";

const Layout = ({ children, title, onBack, showHome = true }) => {
  const { theme, toggleTheme } = useTheme();
  const [showInterstitial, setShowInterstitial] = useState(false);

  // You can trigger interstitial from anywhere, e.g., after a match is saved.
  // For demo, we expose a function via context or just keep it internal.

  return (
    <div className="min-h-screen w-full max-w-md mx-auto shadow-card relative flex flex-col bg-surface text-primary">
      <header className="bg-accent text-white px-4 py-3 sticky top-0 z-10 shadow-md flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            {onBack && (
              <button
                onClick={onBack}
                className="hover:bg-white/20 p-1 rounded-lg transition"
              >
                <FaArrowLeft size={18} />
              </button>
            )}
            <h1 className="text-base font-bold truncate">
              {title || "FF Manager"}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="text-white hover:bg-white/20 p-1.5 rounded-lg transition"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <FaSun size={16} /> : <FaMoon size={16} />}
            </button>
            {showHome && (
              <button
                onClick={onBack}
                className="text-xs bg-white/20 px-3 py-1 rounded-full hover:bg-white/30 transition"
              >
                Home
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto bg-surface p-4 pb-4">
        {children}
      </main>

      {/* Banner Ad */}
      <AdBanner type="banner" />

      {/* Interstitial Ad (popup) */}
      <InterstitialAd
        show={showInterstitial}
        onClose={() => setShowInterstitial(false)}
        onSkip={() => setShowInterstitial(false)}
      />
    </div>
  );
};

export default Layout;

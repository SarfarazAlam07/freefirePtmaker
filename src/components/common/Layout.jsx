import React from 'react';
import { FaArrowLeft } from 'react-icons/fa';

const Layout = ({ children, title, onBack, showHome = true }) => {
  return (
    <div className="min-h-screen bg-gray-100 w-full max-w-md mx-auto shadow-xl relative flex flex-col">
      {/* Header */}
      <header className="bg-gradient-to-r from-primary to-orange-600 text-white px-4 py-3 sticky top-0 z-10 shadow-md flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            {onBack && (
              <button onClick={onBack} className="hover:bg-white/20 p-1 rounded-lg transition">
                <FaArrowLeft size={18} />
              </button>
            )}
            <h1 className="text-base font-bold truncate">{title || 'FF Manager'}</h1>
          </div>
          {showHome && (
            <button 
              onClick={onBack}
              className="text-xs bg-white/20 px-3 py-1 rounded-full hover:bg-white/30 transition"
            >
              Home
            </button>
          )}
        </div>
      </header>

      {/* Main Content - NO px-4, FULL WIDTH */}
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>

      {/* Bottom Ad Banner */}
      <div className="flex-shrink-0 bg-gray-800 text-white text-center py-2 text-xs">
        📢 Ad Space
      </div>
    </div>
  );
};

export default Layout;
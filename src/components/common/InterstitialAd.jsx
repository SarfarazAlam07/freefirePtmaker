import React, { useState, useEffect } from "react";
import { FaTimes } from "react-icons/fa";

const InterstitialAd = ({ show, onClose, onSkip }) => {
  const [countdown, setCountdown] = useState(5);
  const [canSkip, setCanSkip] = useState(false);

  useEffect(() => {
    if (!show) {
      setCountdown(5);
      setCanSkip(false);
      return;
    }

    // Simulate ad loading and skip after 5 seconds
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setCanSkip(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [show]);

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="bg-card rounded-2xl max-w-sm w-full mx-4 p-6 shadow-2xl border border-default relative">
        {/* Close button (only after canSkip) */}
        {canSkip && (
          <button
            onClick={onSkip || onClose}
            className="absolute top-2 right-2 text-muted hover:text-primary transition p-1"
          >
            <FaTimes size={20} />
          </button>
        )}

        <div className="text-center py-8">
          <div className="text-6xl mb-4">🎮</div>
          <h3 className="text-xl font-bold text-primary">Sponsored Ad</h3>
          <p className="text-sm text-secondary mt-2">
            {canSkip ? (
              <span className="text-success">Tap ✕ to skip</span>
            ) : (
              <span>
                Ad loading... <span className="font-mono">{countdown}s</span>
              </span>
            )}
          </p>
          <div className="mt-4 bg-hover rounded-xl p-4 border border-default">
            <p className="text-xs text-muted">[Your Ad Content Here]</p>
            <div className="w-full h-20 bg-accent/10 rounded-lg mt-2 flex items-center justify-center text-accent font-bold">
              BUY NOW – 50% OFF
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InterstitialAd;

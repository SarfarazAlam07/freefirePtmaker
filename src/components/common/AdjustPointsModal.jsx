import React, { useState } from "react";
import { FaTimes } from "react-icons/fa";

const AdjustPointsModal = ({ team, onClose, onAdjust }) => {
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    const num = parseInt(amount);
    if (isNaN(num) || num === 0) {
      alert(
        "Please enter a valid number (positive for bonus, negative for penalty).",
      );
      return;
    }
    onAdjust(team.id, num, reason || "Manual adjustment");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-card rounded-2xl max-w-sm w-full mx-4 p-6 shadow-2xl border border-default relative">
        <button
          onClick={onClose}
          className="absolute top-2 right-2 text-muted hover:text-primary transition p-1"
        >
          <FaTimes size={20} />
        </button>

        <h3 className="text-lg font-bold text-primary mb-1">
          Adjust Points – {team.name}
        </h3>
        <p className="text-xs text-secondary mb-4">
          Current:{" "}
          <span className="font-semibold text-accent">
            {team.totalPoints || 0}
          </span>{" "}
          pts
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-secondary mb-1">
              Amount{" "}
              <span className="text-xs text-muted">
                (positive = bonus, negative = penalty)
              </span>
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 5 or -3"
              className="w-full px-4 py-2 bg-input border border-default rounded-lg text-sm text-primary placeholder-muted focus:ring-2 focus:ring-accent/50 focus:border-accent outline-none"
              autoFocus
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-secondary mb-1">
              Reason <span className="text-xs text-muted">(optional)</span>
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Extra kill bonus, Team penalty, etc."
              className="w-full px-4 py-2 bg-input border border-default rounded-lg text-sm text-primary placeholder-muted focus:ring-2 focus:ring-accent/50 focus:border-accent outline-none"
            />
          </div>
          <button
            type="submit"
            className="w-full bg-accent text-white py-2.5 rounded-xl font-semibold hover:shadow-glow transition"
          >
            Apply Adjustment
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdjustPointsModal;

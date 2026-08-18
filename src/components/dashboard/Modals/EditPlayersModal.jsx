import React from "react";
import { FaTimes } from "react-icons/fa";
import { useApp } from "../../../context";

const EditPlayersModal = () => {
  const { teamsManagement, tournament } = useApp();
  const {
    editingTeamId,
    setEditingTeamId,
    playerInputText,
    setPlayerInputText,
    savePlayers,
  } = teamsManagement;

  if (!editingTeamId) return null;

  const team = tournament?.teams?.find((t) => t.id === editingTeamId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-card rounded-2xl max-w-sm w-full mx-4 p-6 shadow-2xl border border-default relative">
        <button
          onClick={() => setEditingTeamId(null)}
          className="absolute top-2 right-2 text-muted hover:text-primary transition p-1"
        >
          <FaTimes size={20} />
        </button>
        <h3 className="text-lg font-bold text-primary mb-1">
          Edit Players – {team?.name}
        </h3>
        <p className="text-xs text-secondary mb-4">
          Enter player names, one per line (optional).
        </p>
        <textarea
          value={playerInputText}
          onChange={(e) => setPlayerInputText(e.target.value)}
          placeholder={`Player1\nPlayer2\nPlayer3\nPlayer4`}
          className="w-full h-32 px-3 py-2 bg-input border border-default rounded-xl text-sm font-mono text-primary placeholder-muted focus:ring-2 focus:ring-accent/50 focus:border-accent outline-none resize-none transition"
        />
        <div className="flex gap-3 mt-4">
          <button
            onClick={() => setEditingTeamId(null)}
            className="flex-1 bg-hover text-secondary py-2 rounded-xl font-semibold hover:bg-hover/80 transition"
          >
            Cancel
          </button>
          <button
            onClick={savePlayers}
            className="flex-1 bg-accent text-white py-2 rounded-xl font-semibold hover:shadow-glow transition"
          >
            Save Players
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditPlayersModal;

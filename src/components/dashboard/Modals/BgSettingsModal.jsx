import React, { useRef } from "react";
import { FaTimes } from "react-icons/fa";
import { useApp } from "../../../context";

const BgSettingsModal = ({ onClose }) => {
  const {
    bgImageUrl,
    setBgImageUrl,
    tournament,
    updateTournament,
    tournamentId,
  } = useApp();
  const fileInputRef = useRef(null);

  const handleBgImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target.result;
      setBgImageUrl(dataUrl);
      const updatedTournament = { ...tournament, backgroundImage: dataUrl };
      updateTournament(tournamentId, { backgroundImage: dataUrl });
      onClose();
    };
    reader.readAsDataURL(file);
  };

  const removeBgImage = () => {
    setBgImageUrl("");
    updateTournament(tournamentId, { backgroundImage: "" });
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
          Background Image
        </h3>
        <p className="text-xs text-secondary mb-4">
          Upload an image to set as background for Scoreboard & Matches.
        </p>
        <input
          type="file"
          accept="image/*"
          ref={fileInputRef}
          onChange={handleBgImageUpload}
          className="w-full text-sm text-muted file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-accent file:text-white file:cursor-pointer hover:file:bg-accent-hover"
        />
        {bgImageUrl && (
          <div className="mt-3">
            <button
              onClick={removeBgImage}
              className="text-sm text-danger hover:text-danger/80 transition"
            >
              Remove Background
            </button>
          </div>
        )}
        <div className="flex gap-3 mt-4">
          <button
            onClick={onClose}
            className="flex-1 bg-hover text-secondary py-2 rounded-xl font-semibold hover:bg-hover/80 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default BgSettingsModal;

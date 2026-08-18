import React, { useRef } from 'react';
import { FaTimes } from 'react-icons/fa';
import { useTournament } from '../../../context/TournamentContext';

const ImportModal = ({ onClose }) => {
  const { setTournaments } = useTournament();
  const fileInputRef = useRef(null);

  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target.result);
        if (!data.id || !data.name || !data.teams) {
          alert('Invalid tournament file.');
          return;
        }
        // Check if tournament already exists
        const exists = setTournaments((prev) => {
          const existing = prev.some((t) => t.id === data.id);
          if (existing) {
            if (!confirm(`Tournament "${data.name}" already exists. Replace it?`)) {
              return prev;
            }
            return prev.map((t) => (t.id === data.id ? data : t));
          }
          return [...prev, data];
        });
        alert('Tournament imported successfully!');
        onClose();
      } catch (err) {
        alert('Failed to parse file. Please make sure it\'s a valid JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-card rounded-2xl max-w-sm w-full mx-4 p-6 shadow-2xl border border-default relative">
        <button onClick={onClose} className="absolute top-2 right-2 text-muted hover:text-primary transition p-1">
          <FaTimes size={20} />
        </button>
        <h3 className="text-lg font-bold text-primary mb-1">Import Tournament</h3>
        <p className="text-xs text-secondary mb-4">Select a JSON file exported from this app to continue a tournament.</p>
        <input
          type="file"
          accept=".json"
          ref={fileInputRef}
          onChange={handleImport}
          className="w-full text-sm text-muted file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-accent file:text-white file:cursor-pointer hover:file:bg-accent-hover"
        />
        <div className="flex gap-3 mt-4">
          <button onClick={onClose} className="flex-1 bg-hover text-secondary py-2 rounded-xl font-semibold hover:bg-hover/80 transition">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImportModal;
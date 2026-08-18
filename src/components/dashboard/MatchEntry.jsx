import React, { useState, useMemo, useCallback } from 'react';
import { FaCheck, FaTimes } from 'react-icons/fa';

const MatchEntry = ({ matchResults, teams, editingMatchNumber, onCancel, onSave }) => {
  const {
    resultRows,
    setResultRows,
    pasteText,
    setPasteText,
    showPasteArea,
    setShowPasteArea,
    showAutocomplete,
    setShowAutocomplete,
    filteredSuggestions,
    setFilteredSuggestions,
    activeAutocompleteIndex,
    setActiveAutocompleteIndex,
    currentRowIndex,
    setCurrentRowIndex,
    getSuggestions,
    handlePasteText,
    handleAddMatchResult,
  } = matchResults;

  const [localRows, setLocalRows] = useState(resultRows);

  const handleTeamNameChange = useCallback(
    (index, value) => {
      const newRows = [...localRows];
      newRows[index].teamName = value;
      if (!value.trim()) {
        newRows[index].teamId = '';
      } else {
        const matchedTeam = teams.find((t) => t.name.toLowerCase() === value.toLowerCase());
        if (matchedTeam) {
          newRows[index].teamId = matchedTeam.id;
        }
      }
      setLocalRows(newRows);
    },
    [localRows, teams]
  );

  const handleSelectSuggestion = useCallback(
    (rowIndex, suggestion) => {
      const newRows = [...localRows];
      newRows[rowIndex].teamName = suggestion.teamName;
      newRows[rowIndex].teamId = suggestion.teamId;
      setLocalRows(newRows);
      setShowAutocomplete(false);
      setFilteredSuggestions([]);
      setCurrentRowIndex(-1);
    },
    [localRows]
  );

  const updateKills = useCallback(
    (index, value) => {
      let val = value;
      if (val.length > 1 && val.startsWith('0')) {
        val = val.replace(/^0+/, '');
      }
      const newRows = [...localRows];
      newRows[index].kills = parseInt(val) || 0;
      setLocalRows(newRows);
    },
    [localRows]
  );

  const handleKeyDown = useCallback(
    (e, rowIndex) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveAutocompleteIndex((prev) => (prev < filteredSuggestions.length - 1 ? prev + 1 : prev));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveAutocompleteIndex((prev) => (prev > 0 ? prev - 1 : -1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (activeAutocompleteIndex >= 0 && activeAutocompleteIndex < filteredSuggestions.length) {
          handleSelectSuggestion(rowIndex, filteredSuggestions[activeAutocompleteIndex]);
        } else if (filteredSuggestions.length === 1) {
          handleSelectSuggestion(rowIndex, filteredSuggestions[0]);
        }
      } else if (e.key === 'Escape') {
        setShowAutocomplete(false);
        setFilteredSuggestions([]);
      }
    },
    [filteredSuggestions, activeAutocompleteIndex]
  );

  const suggestions = useMemo(() => {
    if (currentRowIndex >= 0 && localRows[currentRowIndex]?.teamName) {
      return getSuggestions(localRows[currentRowIndex].teamName, currentRowIndex);
    }
    return [];
  }, [localRows, currentRowIndex]);

  const handleSave = () => {
    // Update matchResults state before saving
    setResultRows(localRows);
    onSave();
  };

  return (
    <div className="bg-elevated rounded-xl p-2 space-y-2 border border-default">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-secondary">
          {editingMatchNumber !== null ? 'Edit' : 'Enter'} results (leave fields empty to skip)
        </p>
      </div>

      <div className="space-y-1 max-h-60 overflow-y-auto">
        {localRows.map((row, index) => {
          const showDropdown =
            showAutocomplete && row.teamName.trim() !== '' && suggestions.length > 0 && currentRowIndex === index;
          return (
            <div key={index} className="flex items-center gap-2 bg-card p-1.5 rounded-lg border border-default">
              <span className="w-5 text-center font-bold text-primary text-xs">{row.position}</span>
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={row.teamName}
                  onChange={(e) => handleTeamNameChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                  onFocus={() => {
                    setCurrentRowIndex(index);
                    if (row.teamName.trim() !== '') {
                      const suggestions = getSuggestions(row.teamName, index);
                      setFilteredSuggestions(suggestions);
                      setShowAutocomplete(true);
                    }
                  }}
                  onBlur={() => {
                    setTimeout(() => {
                      setShowAutocomplete(false);
                      setFilteredSuggestions([]);
                      setCurrentRowIndex(-1);
                    }, 200);
                  }}
                  className="w-full px-2 py-1 bg-input border border-default rounded text-xs text-primary placeholder-muted focus:ring-2 focus:ring-accent/50"
                  placeholder="Team or Player name..."
                  autoComplete="off"
                />
                {showDropdown && suggestions.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-default rounded-lg shadow-card z-50 max-h-32 overflow-y-auto">
                    {suggestions.map((sug, idx) => (
                      <button
                        key={`${sug.type}-${sug.teamId}-${sug.label}`}
                        onClick={() => handleSelectSuggestion(index, sug)}
                        className={`w-full text-left px-3 py-1.5 text-xs hover:bg-hover transition ${
                          idx === activeAutocompleteIndex ? 'bg-hover' : ''
                        }`}
                      >
                        {sug.type === 'team' ? (
                          <span className="font-medium text-primary">{sug.label}</span>
                        ) : (
                          <>
                            <span className="text-primary">{sug.label}</span>
                            <span className="text-[10px] text-accent ml-2">→ {sug.teamName}</span>
                          </>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <input
                type="number"
                min="0"
                value={row.kills}
                onChange={(e) => updateKills(index, e.target.value)}
                className="w-12 px-1 py-1 bg-input border border-default rounded text-xs text-center text-primary focus:ring-2 focus:ring-accent/50"
                placeholder="Kills"
                onFocus={(e) => e.target.select()}
              />
            </div>
          );
        })}
      </div>

      <div className="flex gap-2 mt-2">
        <button
          onClick={handleSave}
          className="flex-1 bg-green-500 text-white py-1.5 rounded-lg text-xs font-semibold hover:shadow-glow transition"
        >
          <FaCheck className="inline mr-1" /> {editingMatchNumber !== null ? 'Update' : 'Save'}
        </button>
        <button
          onClick={onCancel}
          className="flex-1 bg-hover text-secondary py-1.5 rounded-lg text-xs font-semibold hover:bg-hover/80 transition"
        >
          <FaTimes className="inline mr-1" /> Cancel
        </button>
      </div>
    </div>
  );
};

export default MatchEntry;
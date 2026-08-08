import React, { useState, useEffect } from "react";
import { useTournament } from "../context/TournamentContext";
import Layout from "../components/common/Layout";
import {
  FaPlus,
  FaTrash,
  FaUserPlus,
  FaUsers,
  FaUser,
  FaCheckCircle,
  FaSearch,
  FaList,
  FaUserCog,
} from "react-icons/fa";
import {
  parsePlayerNames,
  groupIntoTeams,
  getModeConfig,
} from "../utils/playerUtils";
import { sanitizeTeamName } from "../utils/security";

const AddTeams = ({ tournamentId, setPage }) => {
  const { tournaments, updateTournament, updatePlayerCache } = useTournament();
  const [tournament, setTournament] = useState(null);
  const [teams, setTeams] = useState([]);
  const [bulkInput, setBulkInput] = useState("");
  const [parsedBulkTeams, setParsedBulkTeams] = useState([]);
  const [singleInput, setSingleInput] = useState("");

  useEffect(() => {
    const found = tournaments.find((t) => t.id === tournamentId);
    if (found) {
      setTournament(found);
      setTeams(found.teams || []);
    }
  }, [tournamentId, tournaments]);

  if (!tournament) {
    return (
      <Layout
        title="Loading..."
        onBack={() => setPage("home")}
        showHome={false}
      >
        <div className="flex items-center justify-center min-h-[200px] text-muted text-sm">
          Loading...
        </div>
      </Layout>
    );
  }

  const config = getModeConfig(tournament.mode);
  const maxTeams = config.maxTeams;
  const maxPlayers = config.maxPlayers;
  const totalPlayers = teams.reduce((acc, t) => acc + t.players.length, 0);
  const canAddMore = teams.length < maxTeams && totalPlayers < maxPlayers;
  const perTeam = config.playersPerTeam;
  const minPlayers = tournament.mode === "solo" ? 1 : 2;
  const maxPlayersPerTeam =
    tournament.mode === "squad" ? 4 : tournament.mode === "due" ? 2 : 1;

  const getAllExistingPlayerNames = () => {
    const all = [];
    teams.forEach((t) => t.players.forEach((p) => all.push(p.toLowerCase())));
    return all;
  };
  const getAllExistingTeamNames = () => teams.map((t) => t.name.toLowerCase());

  const validateTeam = (teamName, players) => {
    const errors = [];
    const existingTeams = getAllExistingTeamNames();
    const existingPlayers = getAllExistingPlayerNames();
    if (existingTeams.includes(teamName.toLowerCase()))
      errors.push(`Team "${teamName}" already exists.`);
    const playerNames = players.map((p) => p.toLowerCase());
    const dup = playerNames.filter((p, idx) => playerNames.indexOf(p) !== idx);
    if (dup.length) errors.push(`Duplicate players: ${dup.join(", ")}.`);
    const conflict = players.filter((p) =>
      existingPlayers.includes(p.toLowerCase()),
    );
    if (conflict.length)
      errors.push(`Players already in other teams: ${conflict.join(", ")}.`);
    return errors;
  };

  const parseBulkText = (text) => {
    const blocks = text.split(/\n\s*\n/).filter((b) => b.trim() !== "");
    const parsed = [];
    for (const block of blocks) {
      const lines = block
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l);
      if (lines.length < 2) continue;
      parsed.push({ name: lines[0], players: lines.slice(1) });
    }
    return parsed;
  };

  const handleBulkParse = () => {
    if (!bulkInput.trim()) {
      alert("Please paste team list!");
      return;
    }
    const parsed = parseBulkText(bulkInput);
    if (parsed.length === 0) {
      alert(
        "No valid teams. Format: TeamName\nPlayer1\nPlayer2...\n\n(blank line)",
      );
      return;
    }
    if (parsed.length < 3) {
      alert("Minimum 3 teams required.");
      return;
    }
    if (parsed.length > 12) {
      alert("Maximum 12 teams allowed.");
      return;
    }
    let hasError = false;
    const valid = [];
    for (const team of parsed) {
      if (
        team.players.length < minPlayers ||
        team.players.length > maxPlayersPerTeam
      ) {
        alert(
          `Team "${team.name}" has ${team.players.length} players. Requires ${minPlayers}-${maxPlayersPerTeam}.`,
        );
        hasError = true;
        break;
      }
      const allPlayersSoFar = [...getAllExistingPlayerNames()];
      valid.forEach((t) =>
        t.players.forEach((p) => allPlayersSoFar.push(p.toLowerCase())),
      );
      const allTeamNames = [
        ...getAllExistingTeamNames(),
        ...valid.map((t) => t.name.toLowerCase()),
      ];
      if (allTeamNames.includes(team.name.toLowerCase())) {
        alert(`Team "${team.name}" already exists.`);
        hasError = true;
        break;
      }
      const dup = team.players.filter((p) =>
        allPlayersSoFar.includes(p.toLowerCase()),
      );
      if (dup.length) {
        alert(`Players already exist: ${dup.join(", ")}.`);
        hasError = true;
        break;
      }
      const within = team.players.filter(
        (p, idx) => team.players.indexOf(p) !== idx,
      );
      if (within.length) {
        alert(
          `Team "${team.name}" has duplicate players: ${within.join(", ")}.`,
        );
        hasError = true;
        break;
      }
      valid.push(team);
    }
    if (hasError) return;
    const totalNew = valid.reduce((a, t) => a + t.players.length, 0);
    if (totalPlayers + totalNew > maxPlayers) {
      alert(`Max ${maxPlayers} players. Currently ${totalPlayers}.`);
      return;
    }
    if (teams.length + valid.length > maxTeams) {
      alert(`Max ${maxTeams} teams. Currently ${teams.length}.`);
      return;
    }
    setParsedBulkTeams(valid);
  };

  const addBulkTeams = () => {
    if (!parsedBulkTeams.length) return;
    const updatedTeams = [...teams];
    const offset = teams.length;
    parsedBulkTeams.forEach((teamData, idx) => {
      const newTeam = {
        id: `team_${Date.now()}_${idx}`,
        name: sanitizeTeamName(teamData.name),
        slot: offset + idx + 1,
        players: teamData.players.map((p) => p.trim()),
        playerIds: teamData.players.map((_, i) => `${Date.now()}_${idx}_${i}`),
        matches: [],
        totalPoints: 0,
        totalKills: 0,
      };
      updatedTeams.push(newTeam);
      newTeam.players.forEach((p) =>
        updatePlayerCache(p, {
          teamId: newTeam.id,
          teamName: newTeam.name,
          slot: newTeam.slot,
        }),
      );
    });
    updateTournament(tournamentId, { teams: updatedTeams });
    setTournament({ ...tournament, teams: updatedTeams });
    setBulkInput("");
    setParsedBulkTeams([]);
    alert(`${parsedBulkTeams.length} teams added!`);
  };

  const parseSingleTeam = (text) => {
    const lines = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l);
    if (lines.length < 2) return null;
    return { name: lines[0], players: lines.slice(1) };
  };

  const handleSingleAdd = () => {
    if (!singleInput.trim()) {
      alert("Enter details:\nTeamName\nPlayer1\nPlayer2...");
      return;
    }
    const parsed = parseSingleTeam(singleInput);
    if (!parsed) {
      alert("Invalid format. Use:\nTeamName\nPlayer1\nPlayer2...");
      return;
    }
    const { name: teamName, players } = parsed;
    if (players.length < minPlayers || players.length > maxPlayersPerTeam) {
      alert(
        `Need ${minPlayers}-${maxPlayersPerTeam} players for ${tournament.mode}.`,
      );
      return;
    }
    const errors = validateTeam(teamName, players);
    if (errors.length) {
      alert("Validation errors:\n" + errors.join("\n"));
      return;
    }
    if (totalPlayers + players.length > maxPlayers) {
      alert(`Max ${maxPlayers} players.`);
      return;
    }
    if (teams.length >= maxTeams) {
      alert(`Max ${maxTeams} teams.`);
      return;
    }
    const newTeam = {
      id: `team_${Date.now()}`,
      name: sanitizeTeamName(teamName),
      slot: teams.length + 1,
      players,
      playerIds: players.map((_, i) => `${Date.now()}_${i}`),
      matches: [],
      totalPoints: 0,
      totalKills: 0,
    };
    const updatedTeams = [...teams, newTeam];
    updateTournament(tournamentId, { teams: updatedTeams });
    setTournament({ ...tournament, teams: updatedTeams });
    newTeam.players.forEach((p) =>
      updatePlayerCache(p, {
        teamId: newTeam.id,
        teamName: newTeam.name,
        slot: newTeam.slot,
      }),
    );
    setSingleInput("");
    alert("Team added!");
  };

  const deleteTeam = (teamId) => {
    if (!confirm("Delete this team?")) return;
    const updated = teams
      .filter((t) => t.id !== teamId)
      .map((t, idx) => ({ ...t, slot: idx + 1 }));
    updateTournament(tournamentId, { teams: updated });
    setTournament({ ...tournament, teams: updated });
  };

  return (
    <Layout
      title={`Add Teams - ${tournament.name}`}
      onBack={() => setPage("dashboard", tournamentId)}
      showHome={false}
    >
      <div className="space-y-4">
        {/* Progress */}
        <div className="bg-card rounded-2xl border border-default p-4 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs uppercase tracking-wider text-accent">
                {tournament.mode} • {tournament.totalMatches} matches
              </p>
              <div className="flex items-center gap-3 mt-1">
                <span className="text-sm font-semibold text-primary">
                  {teams.length} / {maxTeams} teams
                </span>
                <span className="text-xs text-muted">|</span>
                <span className="text-sm font-semibold text-primary">
                  {totalPlayers} / {maxPlayers} players
                </span>
              </div>
            </div>
            <span
              className={`text-xs px-3 py-1 rounded-full font-medium border ${teams.length === maxTeams || totalPlayers === maxPlayers ? "bg-success/20 text-success border-success/30" : "bg-warning/20 text-warning border-warning/30"}`}
            >
              {teams.length === maxTeams || totalPlayers === maxPlayers
                ? "✅ Full"
                : `${maxTeams - teams.length} slots left`}
            </span>
          </div>
          <div className="w-full bg-hover h-1.5 rounded-full mt-2">
            <div
              className="bg-accent h-1.5 rounded-full"
              style={{ width: `${(totalPlayers / maxPlayers) * 100}%` }}
            />
          </div>
          <p className="text-xs text-secondary mt-1.5">
            {tournament.mode}: {minPlayers}-{maxPlayersPerTeam} players per team
            • Max {maxTeams} teams
          </p>
        </div>

        {canAddMore ? (
          <>
            {/* Bulk */}
            <div className="bg-card rounded-2xl border border-default overflow-hidden shadow-card">
              <div className="bg-accent/5 px-4 py-3 border-b border-default flex items-center justify-between">
                <h3 className="font-bold flex items-center gap-2 text-primary">
                  <FaList className="text-accent" /> Bulk Add (3-12 Teams)
                </h3>
                <span className="text-xs text-secondary">
                  Paste multiple teams
                </span>
              </div>
              <div className="p-4">
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-secondary mb-1">
                      Paste Team List{" "}
                      <span className="ml-2 text-muted">
                        ({minPlayers}-{maxPlayersPerTeam} players)
                      </span>
                    </label>
                    <textarea
                      value={bulkInput}
                      onChange={(e) => setBulkInput(e.target.value)}
                      placeholder={`YTS LEGEND\nAE-FIR3\nTUF4X DAAMX!\nAPR KRISH\nFEVISTIK\n\nSB.ROXXX18~\nSB.ANIKET09~\nSB.MIRZAA07~\nAjayCanSolo1`}
                      className="w-full h-40 px-3 py-2 bg-input border border-default rounded-xl text-sm font-mono text-primary placeholder-muted  focus:ring-2 focus:ring-accent/50 focus:border-accent outline-none resize-none transition"
                    />
                    <p className="text-xs text-muted mt-1">
                      💡 Format: TeamName (1 line), players (1 per line), blank
                      line between teams
                    </p>
                  </div>
                  <button
                    onClick={handleBulkParse}
                    className="w-full bg-accent text-white py-2.5 rounded-xl text-sm font-semibold hover:shadow-glow transition flex items-center justify-center gap-2"
                  >
                    <FaSearch /> Parse Teams
                  </button>
                  {parsedBulkTeams.length > 0 && (
                    <div className="bg-success/10 rounded-xl p-3 space-y-2 border border-success/20">
                      <p className="text-xs font-medium text-success">
                        ✅ Parsed {parsedBulkTeams.length} teams
                      </p>
                      {parsedBulkTeams.map((team, idx) => (
                        <div
                          key={idx}
                          className="bg-input rounded-lg p-2 text-sm border border-default"
                        >
                          <span className="font-medium text-primary">
                            {team.name}
                          </span>
                          <span className="text-xs text-muted ml-2">
                            ({team.players.length} players)
                          </span>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {team.players.map((p, i) => (
                              <span
                                key={i}
                                className="bg-hover px-2 py-0.5 rounded text-xs text-secondary"
                              >
                                {p}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                      <button
                        onClick={addBulkTeams}
                        className="w-full bg-success text-white py-2 rounded-xl text-sm font-semibold hover:shadow-glow transition"
                      >
                        <FaCheckCircle className="inline mr-1" /> Add All
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Single */}
            <div className="bg-card rounded-2xl border border-default overflow-hidden shadow-card">
              <div className="bg-accent/5 px-4 py-3 border-b border-default flex items-center justify-between">
                <h3 className="font-bold flex items-center gap-2 text-primary">
                  <FaUserCog className="text-accent" /> Add One Team
                </h3>
                <span className="text-xs text-secondary">Manual entry</span>
              </div>
              <div className="p-4">
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-secondary mb-1">
                      Enter Team Details{" "}
                      <span className="ml-2 text-muted">
                        ({minPlayers}-{maxPlayersPerTeam} players)
                      </span>
                    </label>
                    <textarea
                      value={singleInput}
                      onChange={(e) => setSingleInput(e.target.value)}
                      placeholder={`YTS LEGEND\nAE-FIR3\nTUF4X DAAMX!\nAPR KRISH\nFEVISTIK`}
                      className="w-full h-28 px-3 py-2 bg-input border border-default rounded-xl text-sm font-mono text-primary placeholder-secondary focus:ring-2 focus:ring-accent/50 focus:border-accent outline-none resize-none transition"
                    />
                    <p className="text-xs text-muted mt-1">
                      💡 Format: TeamName (1 line), players (1 per line)
                    </p>
                  </div>
                  <button
                    onClick={handleSingleAdd}
                    className="w-full bg-accent text-white py-2.5 rounded-xl text-sm font-semibold hover:shadow-glow transition flex items-center justify-center gap-2"
                  >
                    <FaPlus /> Add Team
                  </button>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="bg-success/10 rounded-2xl p-4 text-center text-success font-medium flex items-center justify-center gap-2 border border-success/20">
            <FaCheckCircle /> All slots filled! Maximum teams reached.
          </div>
        )}

        {/* Teams List */}
        <div className="bg-card rounded-2xl border border-default overflow-hidden shadow-card">
          <div className="bg-accent/5 px-4 py-3 border-b border-default flex items-center justify-between">
            <h3 className="font-bold flex items-center gap-2 text-primary">
              <FaUsers className="text-accent" /> Registered Teams
            </h3>
            <span className="text-xs text-secondary">
              {teams.length} / {maxTeams}
            </span>
          </div>
          <div className="p-4">
            {teams.length === 0 ? (
              <div className="text-center py-8 text-muted">
                <div className="text-4xl mb-2">👥</div>
                <p className="text-sm">No teams yet</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {teams.map((team) => (
                  <div
                    key={team.id}
                    className="bg-input rounded-xl p-3 border border-default hover:border-accent/50 transition-shadow hover:shadow-card"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="bg-accent text-white w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shadow-glow">
                          {team.slot}
                        </span>
                        <span className="font-semibold text-sm text-primary">
                          {team.name}
                        </span>
                      </div>
                      <button
                        onClick={() => deleteTeam(team.id)}
                        className="text-danger/70 hover:text-danger transition p-1 rounded-full hover:bg-danger/10"
                      >
                        <FaTrash size={14} />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {team.players.map((p, i) => (
                        <span
                          key={i}
                          className="bg-hover px-2.5 py-0.5 rounded-full text-xs border border-default flex items-center gap-1 text-secondary"
                        >
                          <FaUser size={10} className="text-muted" /> {p}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <button
          onClick={() => setPage("dashboard", tournamentId)}
          disabled={teams.length === 0}
          className={`w-full py-3 rounded-xl font-semibold text-base transition ${teams.length > 0 ? "bg-accent text-white hover:shadow-glow" : "bg-hover text-muted cursor-not-allowed"}`}
        >
          {teams.length === 0
            ? "Add at least 1 team"
            : teams.length === maxTeams
              ? "✅ Tournament Ready! Go to Dashboard"
              : `✅ ${teams.length} Teams Added • Go to Dashboard`}
        </button>
      </div>
    </Layout>
  );
};

export default AddTeams;

import React, { useState } from "react";
import { TournamentProvider } from "./context/TournamentContext";
import { ThemeProvider } from "./context/ThemeContext";
import Home from "./pages/Home";
import CreateTournament from "./pages/CreateTournament";
import AddTeams from "./pages/AddTeams";
import TournamentDashboard from "./pages/TournamentDashboard";
import History from "./pages/History";

function App() {
  const [page, setPage] = useState("home");
  const [selectedTournamentId, setSelectedTournamentId] = useState(null);

  const navigateTo = (pageName, id = null) => {
    setPage(pageName);
    if (id) setSelectedTournamentId(id);
  };

  return (
    <ThemeProvider>
      <TournamentProvider>
        <div className="bg-gray-100 min-h-screen flex items-center justify-center">
          {page === "home" && <Home setPage={navigateTo} />}
          {page === "create" && <CreateTournament setPage={navigateTo} />}
          {page === "addTeams" && (
            <AddTeams
              tournamentId={selectedTournamentId}
              setPage={navigateTo}
            />
          )}
          {page === "dashboard" && (
            <TournamentDashboard
              tournamentId={selectedTournamentId}
              setPage={navigateTo}
            />
          )}
          {page === "history" && <History setPage={navigateTo} />}
        </div>
      </TournamentProvider>
    </ThemeProvider>
  );
}

export default App;

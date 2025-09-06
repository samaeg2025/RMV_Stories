// rmv-stories/App.tsx
import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import { DataProvider } from "./contexts/DataContext";
import TopNav from "./components/common/TopNav";

import CharactersPage from "./pages/characters/CharactersPage";
import CharacterDetailsPage from "./pages/characters/CharacterDetailsPage";
import CharacterEditPage from "./pages/characters/CharacterEditPage";

import WrestlingHomePage from "./pages/wrestling/WrestlingHomePage";
import CreateMatchPage from "./pages/wrestling/CreateMatchPage";
import MatchViewPage from "./pages/wrestling/MatchViewPage";

import MovesPage from "./pages/moves/MovesPage"; // ✅ added

import NotFoundPage from "./pages/common/NotFoundPage";

const App: React.FC = () => {
  return (
    <DataProvider>
      <TopNav />
      <Routes>
        {/* landing */}
        <Route path="/" element={<Navigate to="/characters" replace />} />

        {/* characters */}
        <Route path="/characters" element={<CharactersPage />} />
        <Route path="/characters/:id" element={<CharacterDetailsPage />} />
        <Route path="/characters/new" element={<CharacterEditPage />} />
        <Route path="/characters/:id/edit" element={<CharacterEditPage />} />

        {/* wrestling */}
        <Route path="/wrestling" element={<WrestlingHomePage />} />
        <Route path="/wrestling/create" element={<CreateMatchPage />} />
        <Route path="/wrestling/matches/:id" element={<MatchViewPage />} />

        {/* moves */}
        <Route path="/moves" element={<MovesPage />} /> {/* ✅ new route */}

        {/* 404 */}
        <Route path="*" element={<NotFoundPage message="Page not found." />} />
      </Routes>
    </DataProvider>
  );
};

export default App;

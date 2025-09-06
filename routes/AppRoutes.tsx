import React from 'react';
import { Routes, Route } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import HomePage from '../pages/home/HomePage';
import StoryFormPage from '../pages/stories/StoryFormPage';
import StoryDetailPage from '../pages/stories/StoryDetailPage';
import CharactersPage from '../pages/characters/CharactersPage';
import CharacterFormPage from '../pages/characters/CharacterFormPage';
import CharacterDetailPage from '../pages/characters/CharacterDetailPage';
import WrestlingHub from '../pages/wrestling/WrestlingHub';
import MatchListPage from '../pages/wrestling/MatchListPage';
import TournamentListPage from '../pages/wrestling/TournamentListPage';
import MatchFormPage from '../pages/wrestling/MatchFormPage';
import MatchViewPage from '../pages/wrestling/MatchViewPage';
import TournamentFormPage from '../pages/wrestling/TournamentFormPage';
import SettingsPage from '../pages/settings/SettingsPage';
import NotFoundPage from '../pages/common/NotFoundPage';

const AppRoutes: React.FC = () => (
    <Routes>
        <Route element={<MainLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/stories/new" element={<StoryFormPage />} />
            <Route path="/stories/edit/:id" element={<StoryFormPage />} />
            <Route path="/stories/:id" element={<StoryDetailPage />} />
            <Route path="/characters" element={<CharactersPage />} />
            <Route path="/characters/new" element={<CharacterFormPage />} />
            <Route path="/characters/edit/:id" element={<CharacterFormPage />} />
            <Route path="/characters/:id" element={<CharacterDetailPage />} />
            
            <Route path="/wrestling" element={<WrestlingHub />}>
                <Route index element={<MatchListPage />} />
                <Route path="tournaments" element={<TournamentListPage />} />
                <Route path="match/new" element={<MatchFormPage />} />
                <Route path="match/:id" element={<MatchViewPage />} />
                <Route path="tournament/new" element={<TournamentFormPage />} />
            </Route>

            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFoundPage />} />
        </Route>
    </Routes>
);

export default AppRoutes;
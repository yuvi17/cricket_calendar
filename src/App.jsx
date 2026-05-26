import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import HomePage from './pages/HomePage';
import CalendarPage from './pages/CalendarPage';
import MatchDetailPage from './pages/MatchDetailPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Landing page with team ID search */}
        <Route path="/" element={<HomePage />} />
        {/* Any team's calendar by ID */}
        <Route path="/team/:teamId" element={<CalendarPage />} />
        {/* Match detail */}
        <Route path="/match/:matchId" element={<MatchDetailPage />} />
      </Routes>
    </BrowserRouter>
  );
}

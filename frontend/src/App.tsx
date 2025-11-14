import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { CssBaseline } from '@mui/material';
import { DocAssistThemeProvider } from './theme/ThemeProvider';

// Pages
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { Dashboard } from './pages/Dashboard';
import { ChatPage } from './pages/ChatPage';
import { DocumentViewer } from './pages/DocumentViewer';
import { SummaryPage } from './pages/SummaryPage';
import { SettingsPage } from './pages/SettingsPage';

// Placeholder pages (to be implemented)
const Collections = () => <div>Collections Page - Coming Soon</div>;
const Flashcards = () => <div>Flashcards Page - Coming Soon</div>;
const Mindmap = () => <div>Mindmap Page - Coming Soon</div>;
const PresentationPreview = () => <div>Presentation Page - Coming Soon</div>;
const AudioPlayer = () => <div>Audio Player Page - Coming Soon</div>;

function App() {
  return (
    <DocAssistThemeProvider>
      <CssBaseline />
      <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<AuthPage />} />

          {/* Protected routes - Authentication handled in components */}
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/chat/:chatId" element={<ChatPage />} />
          <Route path="/viewer/:documentId" element={<DocumentViewer />} />
          <Route path="/summary" element={<SummaryPage />} />
          <Route path="/collections" element={<Collections />} />
          <Route path="/flashcards" element={<Flashcards />} />
          <Route path="/mindmap" element={<Mindmap />} />
          <Route path="/presentation" element={<PresentationPreview />} />
          <Route path="/audio" element={<AudioPlayer />} />
          <Route path="/settings" element={<SettingsPage />} />

          {/* Redirect unknown routes to landing page */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </DocAssistThemeProvider>
  );
}

export default App;

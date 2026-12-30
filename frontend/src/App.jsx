import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import ResumeAnalyzerPage from './pages/ResumeAnalyzerPage';
import SkillGapPage from './pages/SkillGapPage';
import LearnSkillsPage from './pages/LearnSkillsPage';
import PracticePage from './pages/PracticePage';
import CareerRoadmapPage from './pages/CareerRoadmapPage';
import SkillQuizPage from './pages/SkillQuizPage';
import ProjectsPage from './pages/ProjectsPage';
import SimulatorPage from './pages/SimulatorPage';
import ProfilePage from './pages/ProfilePage';

function ProtectedShell({ children }) {
  const { isAuthenticated, initializing } = useAuth();

  if (initializing) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        <p className="text-sm font-medium text-slate-600">Loading Skill Nova workspace...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }

  return <Layout>{children}</Layout>;
}

function PublicOnlyAuth() {
  const { isAuthenticated, initializing } = useAuth();
  if (initializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }
  return <AuthPage />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/auth" element={<PublicOnlyAuth />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedShell>
                <DashboardPage />
              </ProtectedShell>
            }
          />
          <Route
            path="/resume"
            element={
              <ProtectedShell>
                <ResumeAnalyzerPage />
              </ProtectedShell>
            }
          />
          <Route
            path="/skill-gaps"
            element={
              <ProtectedShell>
                <SkillGapPage />
              </ProtectedShell>
            }
          />
          <Route
            path="/learn"
            element={
              <ProtectedShell>
                <LearnSkillsPage />
              </ProtectedShell>
            }
          />
          <Route
            path="/practice"
            element={
              <ProtectedShell>
                <PracticePage />
              </ProtectedShell>
            }
          />
          <Route
            path="/roadmap"
            element={
              <ProtectedShell>
                <CareerRoadmapPage />
              </ProtectedShell>
            }
          />
          <Route
            path="/quiz"
            element={
              <ProtectedShell>
                <SkillQuizPage />
              </ProtectedShell>
            }
          />
          <Route
            path="/projects"
            element={
              <ProtectedShell>
                <ProjectsPage />
              </ProtectedShell>
            }
          />
          <Route
            path="/simulator"
            element={
              <ProtectedShell>
                <SimulatorPage />
              </ProtectedShell>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedShell>
                <ProfilePage />
              </ProtectedShell>
            }
          />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

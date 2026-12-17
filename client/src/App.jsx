import { useState } from 'react';
import './App.css';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './hooks/useAuth';
import { Navbar } from './components/Navbar';
import { LoginCard } from './components/LoginCard';
import { Dashboard } from './components/Dashboard';
import { Leaderboard } from './components/Leaderboard';

function AppContent() {
  const { user, loading } = useAuth();
  const [activePage, setActivePage] = useState('arena');

  return (
    <div className="min-h-screen flex flex-col bg-base-200 text-base-content">
      <Navbar activePage={activePage} onNavigate={setActivePage} />

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        {activePage === 'leaderboard' ? (
          <Leaderboard />
        ) : loading ? (
          <div className="flex flex-col items-center gap-3 text-base-content/70">
            <span className="loading loading-spinner loading-lg text-primary" />
            <p className="text-sm">Checking your Codeforces session...</p>
          </div>
        ) : user ? (
          <Dashboard />
        ) : (
          <LoginCard />
        )}
      </main>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;

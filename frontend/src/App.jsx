import { Loader2, Sparkles } from 'lucide-react';
import AuthView from './components/AuthView';
import Dashboard from './components/Dashboard';
import { AuthProvider, useAuth } from './context/AuthContext';

function AppContent() {
  const { isAuthenticated, isCheckingSession } = useAuth();

  if (isCheckingSession) {
    return (
      <div className="session-loader">
        <div className="brand-badge">
          <Sparkles size={20} />
        </div>
        <div className="session-loader-row">
          <Loader2 size={18} className="spin" />
          <span>Verifying your session...</span>
        </div>
      </div>
    );
  }

  return isAuthenticated ? <Dashboard /> : <AuthView />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

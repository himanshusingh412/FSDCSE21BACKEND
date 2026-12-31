import { useEffect, useState } from 'react';
import { clearSession, getSession, saveSession, SIGNED_OUT_EVENT } from './api.js';
import AuthScreen from './AuthScreen.jsx';
import Home from './Home.jsx';

export default function App() {
  const [session, setSession] = useState(getSession);

  function signOut() {
    clearSession();
    setSession(null);
  }

  useEffect(() => {
    window.addEventListener(SIGNED_OUT_EVENT, signOut);
    return () => window.removeEventListener(SIGNED_OUT_EVENT, signOut);
  }, []);

  if (session) return <Home session={session} onSignOut={signOut} />;
  return (
    <AuthScreen
      invited={window.location.pathname.startsWith('/c/')}
      onSession={(next) => { saveSession(next); setSession(next); }}
    />
  );
}

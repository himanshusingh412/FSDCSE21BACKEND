import { useCallback, useEffect, useState } from 'react';
import { api, clearSession, getSession, saveSession, SESSION_ENDED_EVENT } from './api.js';
import Home from './Home.jsx';

// There is no login: the first visit creates a guest that this browser remembers
export default function App() {
  const [session, setSession] = useState(getSession);
  const [error, setError] = useState('');

  const update = useCallback((next) => {
    if (next) saveSession(next);
    else clearSession();
    setSession(next);
  }, []);

  const start = useCallback(() => {
    setError('');
    api('/guest', { method: 'POST' }).then(update, (err) => setError(err.message));
  }, [update]);

  useEffect(() => { if (!session) start(); }, [session, start]);
  useEffect(() => {
    const end = () => update(null);
    window.addEventListener(SESSION_ENDED_EVENT, end);
    return () => window.removeEventListener(SESSION_ENDED_EVENT, end);
  }, [update]);

  if (session) {
    return (
      <Home
        key={session.token} session={session} onEnd={() => update(null)}
        onRename={(user) => update({ ...session, user })}
      />
    );
  }
  return (
    <main className="grid min-h-dvh place-content-center gap-4 p-6 text-center">
      <h1 className="text-3xl">Then &amp; There</h1>
      {error
        ? <><p role="alert">{error}</p><button className="btn" onClick={start}>Try again</button></>
        : <p className="text-ink-soft">Opening the map</p>}
    </main>
  );
}

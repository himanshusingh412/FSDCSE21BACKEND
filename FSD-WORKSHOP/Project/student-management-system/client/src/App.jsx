import { useState } from 'react';
import { clearToken, getToken, setToken } from './api.js';
import Login from './Login.jsx';
import Students from './Students.jsx';

export default function App() {
  const [loggedIn, setLoggedIn] = useState(Boolean(getToken()));

  function handleLogin(token) {
    setToken(token);
    setLoggedIn(true);
  }

  function handleLogout() {
    clearToken();
    setLoggedIn(false);
  }

  return loggedIn ? <Students onLogout={handleLogout} /> : <Login onLogin={handleLogin} />;
}

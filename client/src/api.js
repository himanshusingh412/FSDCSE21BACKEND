import { useEffect, useState } from 'react';

const SESSION_KEY = 'then-and-there-session';
export const SIGNED_OUT_EVENT = 'signed-out';

// Kept in localStorage so a shared capsule link opened in a new tab stays logged in
export const getSession = () => JSON.parse(localStorage.getItem(SESSION_KEY));
export const saveSession = (session) => localStorage.setItem(SESSION_KEY, JSON.stringify(session));
export const clearSession = () => localStorage.removeItem(SESSION_KEY);

export async function api(path, { method = 'GET', body } = {}) {
  const token = getSession()?.token;
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error('Could not reach the server. Check your connection and try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
    throw new Error(data.message || 'Something went wrong. Try again.');
  }
  return data;
}

// Loads `path`, and again whenever `revision` changes. Old data stays while loading.
export function useApi(path, revision) {
  const [state, setState] = useState({ data: null, error: null });
  useEffect(() => {
    let current = true;
    api(path).then(
      (data) => current && setState({ data, error: null }),
      (error) => current && setState((old) => ({ ...old, error }))
    );
    return () => { current = false; };
  }, [path, revision]);
  return state;
}

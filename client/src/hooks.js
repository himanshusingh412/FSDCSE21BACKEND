import { useCallback, useEffect, useState } from 'react';

export const DEFAULT_SPOT = { lat: 28.6129, lng: 77.2295 }; // India Gate, New Delhi
const SIMULATE_KEY = 'then-and-there-simulate';

// The page address doubles as app state: /, /new, /vault and /c/<capsule id>
export function usePath() {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    const update = () => setPath(window.location.pathname);
    window.addEventListener('popstate', update);
    return () => window.removeEventListener('popstate', update);
  }, []);
  const go = useCallback((to) => {
    if (to !== window.location.pathname) window.history.pushState(null, '', to);
    setPath(to);
  }, []);
  return [path, go];
}

export function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

const GPS_ERRORS = {
  1: 'Location is blocked. Allow it in your browser settings, or simulate one.',
  2: 'Your location is not available right now. Try again outdoors, or simulate one.',
  3: 'Finding your location took too long. Still trying.',
};

// The browser's GPS position, or one the user picks when simulating
export function useMyLocation() {
  const [simulating, setSimulating] = useState(() => localStorage.getItem(SIMULATE_KEY) === '1');
  const [gps, setGps] = useState({ position: null, error: null });
  const [simulated, setSimulated] = useState(null);

  useEffect(() => {
    if (simulating) return undefined;
    if (!navigator.geolocation) {
      setGps({ position: null, error: 'This browser cannot share a location. Simulate one instead.' });
      return undefined;
    }
    const id = navigator.geolocation.watchPosition(
      ({ coords }) => setGps({
        position: { lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy },
        error: null,
      }),
      ({ code }) => setGps((old) => ({ ...old, error: GPS_ERRORS[code] })),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 }
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [simulating]);

  const toggleSimulating = () => {
    localStorage.setItem(SIMULATE_KEY, simulating ? '0' : '1');
    if (!simulating) setSimulated((old) => old ?? gps.position ?? DEFAULT_SPOT);
    setSimulating(!simulating);
  };

  return {
    simulating,
    position: simulating ? simulated ?? DEFAULT_SPOT : gps.position,
    error: simulating ? null : gps.error,
    toggleSimulating,
    moveTo: ({ lat, lng }) => setSimulated({ lat, lng }),
  };
}

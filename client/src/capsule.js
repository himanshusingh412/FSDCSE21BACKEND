export const UNLOCK_RADIUS_M = 50; // the server makes the final check

// The two locks on a capsule, plus whether this person can already read it
export function lockState(capsule, now) {
  const inPlace = capsule.distance !== null && capsule.distance <= UNLOCK_RADIUS_M;
  const due = new Date(capsule.unlockAt) <= now;
  const readable = Boolean(capsule.message);
  return { inPlace, due, readable, opened: Boolean(capsule.openedAt), ready: inPlace && due && !readable };
}

export function statusText(capsule, state) {
  if (state.opened) return 'Opened';
  if (state.ready) return 'Ready to open';
  if (!state.due) return `Sealed until ${formatDay(capsule.unlockAt)}`;
  if (capsule.isMine) return 'Can be opened';
  return capsule.distance === null ? 'Needs your location' : 'Go there to open';
}

export const FILTERS = {
  All: () => true,
  'Ready to open': (capsule, state) => state.ready,
  Sealed: (capsule, state) => !state.due,
  'Only for you': (capsule) => capsule.isPrivate && !capsule.isMine,
};

export function filterCapsules(capsules, { filter, search }, now) {
  const words = search.trim().toLowerCase();
  return capsules.filter((capsule) =>
    FILTERS[filter](capsule, lockState(capsule, now)) &&
    `${capsule.title} ${capsule.placeName} ${capsule.creatorName}`.toLowerCase().includes(words));
}

export function formatDistance(metres) {
  if (Math.round(metres) < 1000) return `${Math.round(metres)} m`;
  const km = metres / 1000;
  return `${km.toLocaleString(undefined, { maximumFractionDigits: km < 10 ? 1 : 0 })} km`;
}

export const formatDay = (date) =>
  new Date(date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

export const formatMoment = (date) =>
  new Date(date).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' });

const UNITS = [['year', 31_536_000], ['month', 2_592_000], ['day', 86_400], ['hour', 3600], ['minute', 60], ['second', 1]];
const relative = new Intl.RelativeTimeFormat(undefined, { numeric: 'always' });

export function timeUntil(date, now) {
  const seconds = Math.max(1, Math.ceil((new Date(date) - now) / 1000));
  const [unit, size] = UNITS.find(([, s]) => seconds >= s);
  return relative.format(Math.floor(seconds / size), unit);
}

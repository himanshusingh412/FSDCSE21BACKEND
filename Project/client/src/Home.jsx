import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useApi } from './api.js';
import CapsuleDetail from './CapsuleDetail.jsx';
import Compose from './Compose.jsx';
import { DEFAULT_SPOT, useMyLocation, useNow, usePath } from './hooks.js';
import MapView from './MapView.jsx';
import Nearby from './Nearby.jsx';
import Vault from './Vault.jsx';
import You from './You.jsx';

const TITLES = { '/': 'Nearby', '/vault': 'My vault', '/new': 'Drop a capsule', '/you': 'You' };

const announce = {
  'capsule:new': ({ title, creatorName }) => `${creatorName} dropped “${title}”`,
  'capsule:opened': ({ title, openedBy }) => `${openedBy} opened “${title}”`,
};

export default function Home({ session, onRename, onEnd }) {
  const [path, go] = usePath();
  const now = useNow();
  const me = useMyLocation();
  const { position } = me;
  const [revision, setRevision] = useState(0);
  const [offline, setOffline] = useState(false);
  const [notice, setNotice] = useState('');
  const [pin, setPin] = useState(null);
  const [focus, setFocus] = useState(null);
  const panel = useRef(null);
  const refresh = useCallback(() => setRevision((n) => n + 1), []);

  // Four decimals is about 11 m, so small GPS jitter does not reload the list
  const near = position ? `?lat=${position.lat.toFixed(4)}&lng=${position.lng.toFixed(4)}` : '';
  const { data: capsules, error } = useApi(`/capsules${near}`, revision);

  const composing = path === '/new';
  const [, openId, editing] = path.match(/^\/c\/(\w+)(\/edit)?$/) ?? [];
  const spot = pin ?? position ?? DEFAULT_SPOT;

  useEffect(() => {
    const socket = io({ auth: { token: session.token } });
    socket.on('connect', () => { setOffline(false); refresh(); }); // catches up after a lost connection
    socket.on('disconnect', () => setOffline(true));
    socket.on('connect_error', () => setOffline(true));
    socket.onAny((event, data) => {
      refresh();
      if (announce[event] && data.creatorId !== session.user.id) setNotice(announce[event](data));
    });
    return () => socket.close();
  }, [session.token, session.user.id, refresh]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(''), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    panel.current?.scrollTo(0, 0);
    document.title = `${TITLES[path] ?? 'Capsule'} | Then & There`;
  }, [path]);

  // Show the first known position once, unless a capsule is already in view
  const centred = useRef(false);
  useEffect(() => {
    if (!position || centred.current) return;
    centred.current = true;
    if (!openId) setFocus({ ...position });
  }, [position, openId]);

  // The form starts with the pin at your position, which may be off the visible map.
  // Leaves out position on purpose: moving around should not pull the map back.
  const unplaced = composing && !pin;
  useEffect(() => {
    if (unplaced) setFocus({ ...(position ?? DEFAULT_SPOT) });
  }, [unplaced]);

  const select = useCallback((id) => go(`/c/${id}`), [go]);
  const pickSpot = useCallback((point) => { setPin(point); go('/new'); }, [go]);
  const leaveCompose = (to) => { setPin(null); go(to); };

  const tab = (to, label, active) => (
    <a
      href={to} aria-current={active ? 'page' : undefined}
      onClick={(e) => { e.preventDefault(); leaveCompose(to); }}
      className={`border-b-4 pb-2 font-semibold ${active ? 'border-post' : 'border-transparent text-ink-soft hover:text-ink'}`}
    >
      {label}
    </a>
  );

  return (
    <div className="flex h-dvh flex-col lg:flex-row-reverse">
      <section className="relative isolate h-[42dvh] shrink-0 lg:h-auto lg:flex-1" aria-label="Map">
        <MapView
          capsules={capsules ?? []} now={now} me={me} focus={focus} selectedId={openId}
          pin={composing ? spot : null} onPick={pickSpot} onSelect={select}
        />
        <LocationBar me={me} onCentre={() => setFocus({ ...position })} />
        <p role="status" className="absolute bottom-4 left-4 z-[1000] max-w-[70%] bg-ink px-4 py-2 font-semibold text-white empty:hidden">
          {offline ? 'Connection lost. Live updates are paused while we reconnect.' : notice}
        </p>
      </section>

      <div className="flex min-h-0 flex-1 flex-col border-crease lg:w-[26rem] lg:flex-none lg:border-r">
        <header className="px-5 pt-4">
          <div className="flex items-baseline justify-between gap-4">
            <h1 className="text-xl">Then &amp; There</h1>
            <p className="min-w-0 truncate text-ink-soft">
              <a href="/you" className="link text-ink" onClick={(e) => { e.preventDefault(); leaveCompose('/you'); }}>{session.user.name}</a>
            </p>
          </div>
          <nav className="mt-4 flex gap-6 border-b border-crease" aria-label="Main">
            {tab('/', 'Nearby', path === '/' || Boolean(openId))}
            {tab('/vault', 'My vault', path === '/vault')}
            {tab('/new', 'Drop a capsule', composing)}
          </nav>
        </header>

        <main ref={panel} className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          {composing && (
            <Compose
              spot={{ lat: spot.lat, lng: spot.lng }} user={session.user} onRename={onRename}
              onCancel={() => leaveCompose('/')} onSaved={({ id }) => leaveCompose(`/c/${id}`)} />
          )}
          {openId && (
            <CapsuleDetail
              key={openId} id={openId} near={near} revision={revision} now={now} me={me}
              editing={Boolean(editing)}
              onBack={() => go('/')} onEdit={(on) => go(`/c/${openId}${on ? '/edit' : ''}`)} onChanged={refresh} onLocate={setFocus}
            />
          )}
          {path === '/vault' && <Vault revision={revision} now={now} onSelect={select} />}
          {path === '/you' && <You user={session.user} onRename={onRename} onEnd={() => { go('/'); onEnd(); }} />}
          {path === '/' && (
            <Nearby capsules={capsules} error={error} now={now} onSelect={select} />
          )}
        </main>
      </div>
    </div>
  );
}

function LocationBar({ me, onCentre }) {
  const { simulating, position, error, toggleSimulating } = me;
  let text = 'Finding your location';
  if (error && !position) text = error;
  else if (simulating) text = 'Simulated location. Drag the “You” marker to move.';
  else if (position) text = `Using your location, accurate to ${Math.round(position.accuracy)} m`;

  return (
    <div className="absolute right-3 top-3 z-[1000] max-w-[calc(100%-1.5rem)] border border-crease bg-sheet px-4 py-3 text-sm sm:max-w-sm">
      <p>{text}</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1">
        <label className="flex cursor-pointer items-center gap-2 font-semibold">
          <input type="checkbox" className="size-4 accent-post" checked={simulating} onChange={toggleSimulating} />
          Simulate location
        </label>
        {position && <button className="link" onClick={onCentre}>Show me on the map</button>}
      </div>
    </div>
  );
}

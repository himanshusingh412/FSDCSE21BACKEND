import { useEffect, useState } from 'react';
import { api, useApi } from './api.js';
import Compose from './Compose.jsx';
import { formatDistance, formatMoment, lockState, timeUntil, UNLOCK_RADIUS_M } from './capsule.js';
import Postmark from './Postmark.jsx';

export default function CapsuleDetail({ id, near, revision, now, me, editing, onBack, onEdit, onChanged, onLocate }) {
  const { data: capsule, error: loadError } = useApi(`/capsules/${id}${near}`, revision);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { lat, lng } = capsule ?? {};
  useEffect(() => {
    if (lat !== undefined) onLocate({ lat, lng });
  }, [lat, lng, onLocate]);

  const back = <button className="link" onClick={onBack}>Back to nearby capsules</button>;
  if (loadError) {
    return <>{back}<p role="alert" className="mt-6">{loadError.message}. It may have been deleted, or sent to a different email address.</p></>;
  }
  if (!capsule) return <p className="text-ink-soft">Loading capsule</p>;

  const state = lockState(capsule, now);
  const canEdit = capsule.isMine && capsule.openCount === 0;

  if (editing && canEdit) {
    return <Compose capsule={capsule} onCancel={() => onEdit(false)} onSaved={() => { onChanged(); onEdit(false); }} />;
  }

  async function run(action, done) {
    setBusy(true);
    setError('');
    try {
      await action();
      done();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const open = () => run(() => api(`/capsules/${id}/open`, { method: 'POST', body: { lat: me.position.lat, lng: me.position.lng } }), onChanged);
  const remove = () => run(() => api(`/capsules/${id}`, { method: 'DELETE' }), () => { onBack(); onChanged(); });
  const share = () => run(
    // Closing the share sheet is not an error
    () => navigator.share({ title: capsule.title, url: window.location.href }).catch((err) => { if (err.name !== 'AbortError') throw err; }),
    () => {}
  );
  const copyLink = () => run(() => navigator.clipboard.writeText(window.location.href), () => setCopied(true));

  return (
    <article>
      {back}
      <Postmark
        className="mt-5 w-80 max-w-full"
        place={capsule.placeName || 'Pinned spot'}
        distance={capsule.distance === null ? '' : `${formatDistance(capsule.distance)} away`}
        date={capsule.unlockAt}
        state={state}
      />
      <h2 className="mt-5 text-2xl break-words">{capsule.title}</h2>
      <p className="mt-1 text-ink-soft break-words">
        {capsule.isMine ? 'From you' : `From ${capsule.creatorName}`}, {capsule.isPrivate
          ? (capsule.isMine ? `for ${capsule.recipientEmail} only` : 'for you only')
          : 'for anyone who gets there'}
      </p>

      {capsule.message && (
        <p className="letter mt-5 min-h-48 whitespace-pre-wrap border border-crease p-5 text-lg leading-relaxed break-words">{capsule.message}</p>
      )}

      {!state.opened && (
        <dl className="mt-5 space-y-3">
          <div>
            <dt className="font-semibold">Place</dt>
            <dd>{placeText(capsule, state)}</dd>
          </div>
          <div>
            <dt className="font-semibold">Date</dt>
            <dd>
              {state.due ? `Open since ${formatMoment(capsule.unlockAt)}` : `Opens ${formatMoment(capsule.unlockAt)}, ${timeUntil(capsule.unlockAt, now)}`}
            </dd>
          </div>
        </dl>
      )}

      {!state.readable && (
        <button className="btn btn-post mt-5 w-full" disabled={!state.ready || busy} onClick={open}>Open capsule</button>
      )}
      <p role="alert" className="mt-3 font-semibold text-post empty:hidden">{error}</p>

      <div className="mt-5 flex flex-wrap gap-3">
        {!state.inPlace && !state.opened && (
          <a className="btn" href={directionsUrl(capsule, me)} target="_blank" rel="noreferrer">Get directions</a>
        )}
        {navigator.share && <button className="btn" onClick={share}>Share</button>}
        <button className="btn" onClick={copyLink}>{copied ? 'Link copied' : 'Copy link'}</button>
        {me.simulating && !state.inPlace && <button className="btn" onClick={() => me.moveTo(capsule)}>Move me here</button>}
        {canEdit && <button className="btn" onClick={() => onEdit(true)}>Edit</button>}
        {capsule.isMine && !deleting && <button className="btn" onClick={() => setDeleting(true)}>Delete</button>}
      </div>

      {capsule.isMine && (
        capsule.openCount === 0
          ? <p className="mt-4 text-ink-soft">Nobody has opened it yet.</p>
          : <Openings id={id} count={capsule.openCount} />
      )}
      {deleting && (
        <div className="mt-4 border border-post bg-sheet p-4">
          <p>Delete this capsule for everyone, including people who have opened it? This cannot be undone.</p>
          <div className="mt-3 flex gap-3">
            <button className="btn btn-post" disabled={busy} onClick={remove}>Delete capsule</button>
            <button className="btn" onClick={() => setDeleting(false)}>Keep it</button>
          </div>
        </div>
      )}
    </article>
  );
}

function Openings({ id, count }) {
  const { data } = useApi(`/capsules/${id}/openings`, count);
  return (
    <section className="mt-6">
      <h3 className="text-lg">Opened by {count} {count === 1 ? 'person' : 'people'}</h3>
      <ul className="mt-1">
        {data?.map((opening) => (
          <li key={opening.id} className="flex justify-between gap-4 py-1">
            <span className="truncate">{opening.name}</span>
            <span className="shrink-0 text-ink-soft">{formatMoment(opening.openedAt)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// Starts from a real GPS position only; a simulated one would give a useless route
function directionsUrl({ lat, lng }, { position, simulating }) {
  const from = position && !simulating ? `${position.lat},${position.lng}` : '';
  return `https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route=${encodeURIComponent(`${from};${lat},${lng}`)}`;
}

function placeText(capsule, state) {
  if (capsule.distance === null) return 'Turn on your location to see how far away it is.';
  if (state.inPlace) return 'You are close enough.';
  return `You are ${formatDistance(capsule.distance)} away. Get within ${UNLOCK_RADIUS_M} m.`;
}

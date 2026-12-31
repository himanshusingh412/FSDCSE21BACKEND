import { useState } from 'react';
import { api } from './api.js';

const HOUR = 3_600_000;
const PRESETS = [['Now', 0], ['In 1 hour', HOUR], ['Tomorrow', 24 * HOUR], ['In 1 year', 365 * 24 * HOUR]];

// datetime-local inputs need local time as YYYY-MM-DDTHH:mm
function toInputValue(date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

// Drops a new capsule at `spot`, or edits `capsule` when one is given
export default function Compose({ spot, user, onRename, capsule, onCancel, onSaved }) {
  const [unlockAt, setUnlockAt] = useState(() => toInputValue(capsule ? new Date(capsule.unlockAt) : new Date(Date.now() + 24 * HOUR)));
  const [isPrivate, setIsPrivate] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const { creatorName, ...form } = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      if (!capsule && creatorName !== user.name) onRename(await api('/me', { method: 'PUT', body: { name: creatorName } }));
      const body = { ...form, isPrivate, unlockAt: new Date(unlockAt).toISOString(), ...spot };
      onSaved(await (capsule
        ? api(`/capsules/${capsule.id}`, { method: 'PUT', body })
        : api('/capsules', { method: 'POST', body })));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <h2 className="text-2xl">{capsule ? 'Edit capsule' : 'Drop a capsule'}</h2>
        <p className="mt-1 text-ink-soft">
          {capsule ? 'You can change it until someone opens it. Its place stays the same.' : 'Click the map or drag the red pin to choose the exact spot.'}
        </p>
      </div>
      <label className="block font-semibold">Title
        <input className="field font-normal" name="title" defaultValue={capsule?.title} maxLength={80} required placeholder="Visible to people before they open it" />
      </label>
      <label className="block font-semibold">Message
        <textarea className="field min-h-32 font-normal" name="message" defaultValue={capsule?.message} maxLength={2000} required placeholder="Stays sealed until it is opened" />
      </label>
      {!capsule && (
        <label className="block font-semibold">Your name
          <input className="field font-normal" name="creatorName" defaultValue={user.name} maxLength={60} autoComplete="name" required />
        </label>
      )}
      <label className="block font-semibold">Name of the place <span className="font-normal text-ink-soft">(optional)</span>
        <input className="field font-normal" name="placeName" defaultValue={capsule?.placeName} maxLength={40} placeholder="Library steps" />
      </label>

      <div>
        <label className="block font-semibold">Opens on
          <input className="field font-normal" type="datetime-local" required max="2200-01-01T00:00" value={unlockAt} onChange={(e) => setUnlockAt(e.target.value)} />
        </label>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {PRESETS.map(([label, offset]) => (
            <button key={label} type="button" className="link text-sm" onClick={() => setUnlockAt(toInputValue(new Date(Date.now() + offset)))}>{label}</button>
          ))}
        </div>
      </div>

      {!capsule && <fieldset>
        <legend className="font-semibold">Who can open it</legend>
        {[[false, 'Anyone who gets there'], [true, 'Only people with the link']].map(([value, label]) => (
          <label key={label} className="mt-1 flex cursor-pointer items-center gap-2">
            <input type="radio" className="size-4 accent-post" checked={isPrivate === value} onChange={() => setIsPrivate(value)} />
            {label}
          </label>
        ))}
        {isPrivate && <p className="mt-2 text-ink-soft">It stays off the public map. Copy its link after dropping it, and send that to them.</p>}
      </fieldset>}

      <p role="alert" className="font-semibold text-post empty:hidden">{error}</p>
      <div className="flex gap-3">
        <button className="btn btn-post flex-1" disabled={busy}>{capsule ? 'Save changes' : 'Drop capsule'}</button>
        <button type="button" className="btn" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

import { useState } from 'react';
import { api } from './api.js';

export default function You({ user, onRename, onEnd }) {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);

  async function run(action) {
    setMessage('');
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.message);
    }
  }

  function save(event) {
    event.preventDefault();
    const name = new FormData(event.currentTarget).get('name');
    run(async () => {
      onRename(await api('/me', { method: 'PUT', body: { name } }));
      setMessage('Name saved');
    });
  }
  const remove = () => run(async () => { await api('/me', { method: 'DELETE' }); onEnd(); });

  return (
    <>
      <h2 className="text-2xl">You</h2>
      <p className="mt-1 text-ink-soft">
        There is no login. This browser remembers you, so clearing its site data or switching device starts you afresh.
      </p>
      <form onSubmit={save} className="mt-6">
        <label className="block font-semibold">Your name
          <input className="field font-normal" name="name" defaultValue={user.name} maxLength={60} autoComplete="name" required />
          <span className="mt-1 block font-normal text-ink-soft">Shown on capsules you drop and open</span>
        </label>
        <button className="btn mt-4">Save name</button>
      </form>
      <p role="status" className="mt-3 font-semibold empty:hidden">{message}</p>
      <p role="alert" className="mt-3 font-semibold text-post empty:hidden">{error}</p>

      <section className="mt-10 border-t border-crease pt-6">
        <h3 className="text-lg">Delete your data</h3>
        <p className="mt-1">This deletes every capsule you dropped, for everyone, and empties your vault. It cannot be undone.</p>
        <div className="mt-4 flex gap-3">
          {deleting
            ? <>
                <button className="btn btn-post" onClick={remove}>Delete everything</button>
                <button className="btn" onClick={() => setDeleting(false)}>Keep it</button>
              </>
            : <button className="btn" onClick={() => setDeleting(true)}>Delete your data</button>}
        </div>
      </section>
    </>
  );
}

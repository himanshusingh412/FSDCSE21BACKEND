import { useState } from 'react';
import { api } from './api.js';

// Runs one form: sends its fields, then shows the result under the button
function useForm(path, method, onDone) {
  const [status, setStatus] = useState({ busy: false, message: '', failed: false });
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setStatus({ busy: true, message: '', failed: false });
    try {
      const { message } = await api(path, { method, body: Object.fromEntries(new FormData(form)) });
      form.reset();
      setStatus({ busy: false, message, failed: false });
      onDone?.();
    } catch (err) {
      setStatus({ busy: false, message: err.message, failed: true });
    }
  }
  return [status, submit];
}

const Status = ({ status }) => (
  <p role="status" className={`mt-3 font-semibold empty:hidden ${status.failed ? 'text-post' : ''}`}>{status.message}</p>
);

export default function Account({ user, onDeleted }) {
  const [change, submitChange] = useForm('/account/password', 'PUT');
  const [removal, submitRemoval] = useForm('/account', 'DELETE', onDeleted);

  return (
    <>
      <h2 className="text-2xl">Your account</h2>
      <p className="mt-1 break-words text-ink-soft">{user.name}, {user.email}</p>

      <form onSubmit={submitChange} className="mt-6 space-y-4">
        <h3 className="text-lg">Change password</h3>
        <label className="block font-semibold">Current password
          <input className="field font-normal" name="currentPassword" type="password" autoComplete="current-password" required />
        </label>
        <label className="block font-semibold">New password
          <input className="field font-normal" name="newPassword" type="password" autoComplete="new-password" minLength={8} required />
          <span className="mt-1 block font-normal text-ink-soft">At least 8 characters</span>
        </label>
        <button className="btn" disabled={change.busy}>Change password</button>
        <Status status={change} />
      </form>

      <form onSubmit={submitRemoval} className="mt-10 space-y-4 border-t border-crease pt-6">
        <h3 className="text-lg">Delete account</h3>
        <p>This deletes your account and every capsule you dropped, for everyone. It cannot be undone.</p>
        <label className="block font-semibold">Your password
          <input className="field font-normal" name="password" type="password" autoComplete="current-password" required />
        </label>
        <button className="btn btn-post" disabled={removal.busy}>Delete account and capsules</button>
        <Status status={removal} />
      </form>
    </>
  );
}

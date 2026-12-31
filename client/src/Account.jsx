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

export default function Account({ user }) {
  const [change, submitChange] = useForm('/account/password', 'PUT');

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
    </>
  );
}

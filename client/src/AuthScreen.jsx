import { useState } from 'react';
import { api } from './api.js';
import Postmark from './Postmark.jsx';

const NEXT_YEAR = new Date(new Date().getFullYear() + 1, 5, 14);

export default function AuthScreen({ onSession, invited }) {
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      onSession(await api(isNew ? '/register' : '/login', { method: 'POST', body }));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto grid min-h-dvh max-w-6xl items-center gap-10 px-6 py-10 lg:grid-cols-[1.25fr_1fr] lg:gap-20">
      <section>
        <p className="text-xl font-bold" style={{ fontStretch: '118%' }}>Then &amp; There</p>
        <Postmark
          place="Library steps" distance="within 50 m" date={NEXT_YEAR}
          state={{ inPlace: true, due: false, ready: true }}
          className="mt-8 w-72 sm:w-96 lg:w-[30rem]"
        />
        <h1 className="mt-6 max-w-[18ch] text-4xl sm:text-5xl">Leave a message at a place, for a date</h1>
        <p className="mt-4 max-w-[52ch] text-lg text-ink-soft">
          Pin a capsule to a real spot on the map and choose when it opens. Whoever it is for has to
          stand within 50 metres of it, on or after that date, to read what you wrote.
        </p>
      </section>

      <form onSubmit={submit} className="border border-crease bg-sheet p-6 sm:p-8">
        <h2 className="text-2xl">{isNew ? 'Create an account' : 'Log in'}</h2>
        {invited && <p className="mt-2 text-ink-soft">Someone shared a capsule with you. Log in or create an account to see it.</p>}
        <div className="mt-6 space-y-4">
          {isNew && (
            <label className="block font-semibold">Name
              <input className="field font-normal" name="name" autoComplete="name" maxLength={60} required />
            </label>
          )}
          <label className="block font-semibold">Email
            <input className="field font-normal" name="email" type="email" autoComplete="email" required />
          </label>
          <label className="block font-semibold">Password
            <input
              className="field font-normal" name="password" type="password" required
              autoComplete={isNew ? 'new-password' : 'current-password'} minLength={isNew ? 8 : undefined}
            />
            {isNew && <span className="mt-1 block font-normal text-ink-soft">At least 8 characters</span>}
          </label>
        </div>
        <p role="alert" className="mt-4 font-semibold text-post empty:hidden">{error}</p>
        <button className="btn btn-post mt-6 w-full" disabled={busy}>{isNew ? 'Create account' : 'Log in'}</button>
        <p className="mt-5 text-ink-soft">
          {isNew ? 'Already have an account?' : 'New here?'}{' '}
          <button type="button" className="link text-ink" onClick={() => { setIsNew(!isNew); setError(''); }}>
            {isNew ? 'Log in' : 'Create an account'}
          </button>
        </p>
      </form>
    </main>
  );
}

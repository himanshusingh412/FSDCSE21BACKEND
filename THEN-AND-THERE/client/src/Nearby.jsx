import { useState } from 'react';
import { filterCapsules, FILTERS } from './capsule.js';
import CapsuleList from './CapsuleList.jsx';

export default function Nearby({ capsules, error, now, onSelect }) {
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');

  if (error) return <p role="alert" className="font-semibold text-post">{error.message}</p>;
  if (!capsules) return <p className="text-ink-soft">Loading capsules</p>;
  if (capsules.length === 0) return <p>No capsules yet. Click a spot on the map to drop the first one.</p>;

  const shown = filterCapsules(capsules, { filter, search }, now);
  return (
    <>
      <p className="text-ink-soft">Choose a capsule, or click the map to drop your own.</p>
      <div className="my-4 flex gap-3">
        <input
          className="field mt-0 min-w-0 flex-1" type="search" aria-label="Search capsules" placeholder="Title, place or person"
          value={search} onChange={(e) => setSearch(e.target.value)}
        />
        <select className="field mt-0 w-auto" aria-label="Show" value={filter} onChange={(e) => setFilter(e.target.value)}>
          {Object.keys(FILTERS).map((name) => <option key={name}>{name}</option>)}
        </select>
      </div>
      {shown.length > 0
        ? <CapsuleList capsules={shown} now={now} onSelect={onSelect} />
        : <p>No capsules match. Try another word, or show all.</p>}
    </>
  );
}

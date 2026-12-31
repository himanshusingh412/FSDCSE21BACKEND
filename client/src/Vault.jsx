import { useApi } from './api.js';
import CapsuleList from './CapsuleList.jsx';

const SECTIONS = [
  ['received', 'Waiting for you', 'Private capsules appear here after you open their link.'],
  ['opened', 'Opened', 'Capsules you open are kept here so you can read them again.'],
  ['dropped', 'Dropped by you', 'You have not dropped a capsule yet. Click the map to start.'],
];

export default function Vault({ revision, now, onSelect }) {
  const { data, error } = useApi('/vault', revision);
  if (error) return <p role="alert" className="font-semibold text-post">{error.message}</p>;
  if (!data) return <p className="text-ink-soft">Loading your vault</p>;
  return SECTIONS.map(([key, heading, empty]) => (
    <section key={key} className="mb-8">
      <h2 className="mb-2 text-lg">{heading} ({data[key].length})</h2>
      {data[key].length > 0
        ? <CapsuleList capsules={data[key]} now={now} onSelect={onSelect} />
        : <p className="text-ink-soft">{empty}</p>}
    </section>
  ));
}

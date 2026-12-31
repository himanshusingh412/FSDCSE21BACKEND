import { formatDistance, lockState, statusText } from './capsule.js';
import { Stamp } from './Postmark.jsx';

export default function CapsuleList({ capsules, now, onSelect }) {
  return (
    <ul className="divide-y divide-crease border-y border-crease">
      {capsules.map((capsule) => {
        const state = lockState(capsule, now);
        return (
          <li key={capsule.id}>
            <button onClick={() => onSelect(capsule.id)} className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 px-2 py-3 text-left hover:bg-sheet">
              <Stamp state={state} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{capsule.title}</span>
                <span className="block truncate text-sm text-ink-soft">
                  {capsule.isMine ? 'From you' : `From ${capsule.creatorName}`}
                  {capsule.isPrivate && (capsule.isMine ? `, to ${capsule.recipientEmail}` : ', only for you')}
                </span>
              </span>
              <span className="shrink-0 text-right text-sm">
                {capsule.distance !== null && <span className="block font-semibold tabular-nums">{formatDistance(capsule.distance)}</span>}
                <span className={state.ready ? 'font-semibold text-post' : 'text-ink-soft'}>{statusText(capsule, state)}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

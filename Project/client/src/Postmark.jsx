import { useId } from 'react';

// A postmark records a place and a date, which are exactly the two locks.
// Ring: dashed until you are within 50 m. Date bar: hollow until the date arrives.
const INK = '#1a2b5f';
const POST = '#c4213a';

const colour = ({ ready }) => (ready ? POST : INK);

// Small version for map pins and list rows. Contains no user text.
export function stampSvg(state) {
  const c = colour(state);
  if (state.opened) {
    return `<svg viewBox="0 0 36 36" width="36" height="36" aria-hidden="true"><circle cx="18" cy="18" r="16" fill="${INK}" stroke="#fff" stroke-width="2"/><path d="M11 18.5l5 5 9.5-10.5" fill="none" stroke="#fff" stroke-width="3"/></svg>`;
  }
  return `<svg viewBox="0 0 36 36" width="36" height="36" aria-hidden="true"><circle cx="18" cy="18" r="17" fill="#fff"/><circle cx="18" cy="18" r="14.5" fill="none" stroke="${c}" stroke-width="3" ${state.inPlace ? '' : 'stroke-dasharray="4 3.59"'}/><rect x="10.5" y="14" width="15" height="8" fill="${state.due ? c : '#fff'}" stroke="${c}" stroke-width="2"/></svg>`;
}

export function Stamp({ state }) {
  return <span className="block size-9 shrink-0" dangerouslySetInnerHTML={{ __html: stampSvg(state) }} />;
}

const shorten = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

export default function Postmark({ place, distance, date, state, className = '' }) {
  const id = useId().replace(/\W/g, '');
  const c = colour(state);
  const day = new Date(date);
  const onBar = state.due ? '#fff' : c;
  const text = { fill: c, fontSize: 11, fontWeight: 600, textAnchor: 'middle', style: { fontStretch: '80%' } };

  return (
    <svg viewBox="0 0 200 120" className={`${state.opened ? 'postmark-opened' : ''} ${className}`} aria-hidden="true">
      <defs>
        <path id={`${id}t`} d="M 18 60 A 42 42 0 0 1 102 60" />
        <path id={`${id}b`} d="M 10 60 A 50 50 0 0 0 110 60" />
      </defs>
      <g className="postmark-face">
        <circle cx="60" cy="60" r="56" fill="#fff" stroke={c} strokeWidth="4" strokeDasharray={state.inPlace ? undefined : '9 5.66'} />
        <circle cx="60" cy="60" r="36" fill="none" stroke={c} strokeWidth="1.5" />
        <text {...text}><textPath href={`#${id}t`} startOffset="50%">{shorten(place, 20)}</textPath></text>
        <text {...text}><textPath href={`#${id}b`} startOffset="50%">{distance}</textPath></text>
        <rect x="14" y="44" width="92" height="32" fill={state.due ? c : '#fff'} stroke={c} strokeWidth="2.5" />
        <text x="60" y="66.5" textAnchor="middle" fill={onBar} fontSize="18" fontWeight="700" style={{ fontStretch: '80%' }}>
          {day.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
        </text>
      </g>
      {state.opened && (
        <g className="postmark-waves" fill="none" stroke={c} strokeWidth="3">
          {[36, 48, 60, 72, 84].map((y) => (
            <path key={y} d={`M 118 ${y} q 10 -8 20 0 t 20 0 t 20 0 t 20 0`} />
          ))}
        </g>
      )}
    </svg>
  );
}

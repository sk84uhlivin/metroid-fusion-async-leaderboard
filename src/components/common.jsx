import { avatarColor } from '../lib/data.js';

export function Avatar({ name, size = 36 }) {
  return (
    <span
      className="avatar"
      style={{ background: avatarColor(name), width: size, height: size, fontSize: size * 0.42 }}
    >
      {name.replace(/[^a-z0-9]/gi, '').slice(0, 2).toUpperCase()}
    </span>
  );
}

export function PlayerLink({ player, children }) {
  return (
    <a className="player-link" href={`#/player/${encodeURIComponent(player.toLowerCase())}`}>
      {children ?? player}
    </a>
  );
}

export function TierTabs({ tiers, value, onChange }) {
  return (
    <div className="tabs">
      {tiers.map((t) => (
        <button key={t.id} className={t.id === value ? 'active' : ''} onClick={() => onChange(t.id)}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function ProofBadge({ proof, url }) {
  if (!proof) return null;
  const cls = `proof proof-${proof.toLowerCase()}`;
  if (!url) return <span className={cls}>{proof}</span>;
  return (
    <a className={`${cls} proof-link`} href={url} target="_blank" rel="noopener noreferrer">
      {proof} ↗
    </a>
  );
}

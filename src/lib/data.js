import raw from '../data/results.json';

export const weeks = raw.weeks;
export const latestWeek = weeks[weeks.length - 1];

export function formatTime(seconds) {
  if (seconds == null) return '—';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatGap(seconds) {
  if (seconds == null) return '';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `+${m}:${String(s).padStart(2, '0')}`;
}

const playerMap = new Map();
for (const week of weeks) {
  for (const board of week.boards) {
    for (const e of board.entries) {
      const key = e.player.toLowerCase();
      if (!playerMap.has(key)) playerMap.set(key, { key, name: e.player, entries: [] });
      const p = playerMap.get(key);
      p.name = e.player;
      p.entries.push({
        ...e,
        week: week.week,
        map: week.map,
        division: board.division,
        tier: board.tier,
        fieldSize: board.entries.length,
      });
    }
  }
}

function buildPlayers(tier) {
  return [...playerMap.values()]
    .map((p) => {
      const entries = tier === 'combined' ? p.entries : p.entries.filter((e) => e.tier === tier);
      if (!entries.length) return null;
      const ranks = entries.map((e) => e.rank);
      return {
        ...p,
        entries,
        weeksRaced: new Set(entries.map((e) => e.week)).size,
        wins: ranks.filter((r) => r === 1).length,
        podiums: ranks.filter((r) => r <= 3).length,
        avgRank: ranks.reduce((a, b) => a + b, 0) / ranks.length,
        lastWeek: Math.max(...entries.map((e) => e.week)),
      };
    })
    .filter(Boolean);
}

export const TIERS = [
  { id: 'combined', label: 'Combined' },
  { id: 'beginner', label: 'Beginner' },
  { id: 'advanced', label: 'Advanced' },
];

export const playersByTier = Object.fromEntries(TIERS.map((t) => [t.id, buildPlayers(t.id)]));

export const playerByKey = new Map(playersByTier.combined.map((p) => [p.key, p]));

export function weekByNumber(n) {
  return weeks.find((w) => w.week === n) ?? latestWeek;
}

// Colour derived from the name so each player keeps a stable avatar.
export function avatarColor(name) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360;
  return `hsl(${h} 60% 45%)`;
}

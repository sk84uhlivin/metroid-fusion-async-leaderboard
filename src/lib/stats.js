import { weeks, latestWeek, playerByKey } from './data.js';

const boards = weeks.flatMap((w) =>
  w.boards.map((b) => ({ week: w.week, map: w.map, tier: b.tier, division: b.division, entries: b.entries })),
);

export const maps = [...new Set(weeks.map((w) => w.map))];

const forTier = (tier) => boards.filter((b) => tier === 'combined' || b.tier === tier);
const tiersOf = (tier) => (tier === 'combined' ? ['beginner', 'advanced'] : [tier]);
const keyOf = (e) => e.player.toLowerCase();
const nameOf = (key) => playerByKey.get(key)?.name ?? key;

export function participation(tier) {
  const bs = forTier(tier);
  const series = weeks.map((w) => ({
    week: w.week,
    map: w.map,
    count: new Set(bs.filter((b) => b.week === w.week).flatMap((b) => b.entries.map(keyOf))).size,
  }));
  const active = series.filter((s) => s.count > 0);
  const avg = (list) => (list.length ? list.reduce((a, s) => a + s.count, 0) / list.length : 0);
  const recent = active.slice(-8);
  const before = active.slice(-16, -8);
  return {
    series,
    unique: new Set(bs.flatMap((b) => b.entries.map(keyOf))).size,
    average: avg(active),
    peak: active.reduce((best, s) => (s.count > best.count ? s : best), { count: 0 }),
    recentAverage: avg(recent),
    previousAverage: before.length ? avg(before) : null,
  };
}

function bestBy(entries, metric) {
  let best = null;
  for (const e of entries) if (e[metric] != null && (!best || e[metric] < best[metric])) best = e;
  return best;
}

const flat = (bs) =>
  bs.flatMap((b) => b.entries.map((e) => ({ ...e, week: b.week, map: b.map, tier: b.tier })));

export function recordsTable(tier) {
  return maps.flatMap((map) =>
    tiersOf(tier).flatMap((t) => {
      const entries = flat(boards.filter((b) => b.map === map && b.tier === t));
      if (!entries.length) return [];
      return [{ map, tier: t, rta: bestBy(entries, 'rta'), igt: bestBy(entries, 'igt') }];
    }),
  );
}

// One row per player: their best time on the chosen map.
export function topTimes(tier, map, metric, n = 10) {
  const best = new Map();
  for (const e of flat(forTier(tier).filter((b) => b.map === map))) {
    if (e[metric] == null) continue;
    const k = keyOf(e);
    if (!best.has(k) || e[metric] < best.get(k)[metric]) best.set(k, e);
  }
  return [...best.values()].sort((a, b) => a[metric] - b[metric]).slice(0, n);
}

export function closestFinishes(tier, n = 10) {
  return forTier(tier)
    .filter((b) => b.entries.length >= 2 && b.entries[0].rta != null && b.entries[1].rta != null)
    .map((b) => ({
      week: b.week,
      map: b.map,
      tier: b.tier,
      first: b.entries[0],
      second: b.entries[1],
      gap: Math.abs(b.entries[1].rta - b.entries[0].rta),
    }))
    .sort((a, b) => a.gap - b.gap || b.week - a.week)
    .slice(0, n);
}

export function fastestAverages(tier, n = 10, minFinishers = 3) {
  return forTier(tier)
    .map((b) => {
      const times = b.entries.map((e) => e.rta).filter((t) => t != null);
      return {
        week: b.week,
        map: b.map,
        tier: b.tier,
        finishers: times.length,
        average: times.reduce((a, t) => a + t, 0) / (times.length || 1),
      };
    })
    .filter((r) => r.finishers >= minFinishers)
    .sort((a, b) => a.average - b.average)
    .slice(0, n);
}

// Everyone who has shared a board with the player, most frequent first.
export function opponents(tier, key) {
  const counts = new Map();
  for (const b of forTier(tier)) {
    if (!b.entries.some((e) => keyOf(e) === key)) continue;
    for (const e of b.entries) {
      const k = keyOf(e);
      if (k !== key) counts.set(k, (counts.get(k) ?? 0) + 1);
    }
  }
  return [...counts]
    .map(([k, meetings]) => ({ key: k, name: nameOf(k), meetings }))
    .sort((a, b) => b.meetings - a.meetings || a.name.localeCompare(b.name));
}

// Gaps are B's RTA minus A's, so positive means A was faster.
export function headToHead(tier, aKey, bKey) {
  const meetings = forTier(tier)
    .flatMap((board) => {
      const a = board.entries.find((e) => keyOf(e) === aKey);
      const b = board.entries.find((e) => keyOf(e) === bKey);
      if (!a || !b) return [];
      const gap = a.rta != null && b.rta != null ? b.rta - a.rta : null;
      return [{ week: board.week, map: board.map, tier: board.tier, a, b, gap }];
    })
    .sort((x, y) => y.week - x.week);
  const timed = meetings.filter((m) => m.gap != null);
  return {
    meetings,
    aWins: meetings.filter((m) => m.a.rank < m.b.rank).length,
    bWins: meetings.filter((m) => m.b.rank < m.a.rank).length,
    averageGap: timed.length ? timed.reduce((sum, m) => sum + m.gap, 0) / timed.length : null,
    closest: timed.reduce((best, m) => (!best || Math.abs(m.gap) < Math.abs(best.gap) ? m : best), null),
  };
}

export const RANKING_WEEKS = 16;
export const RANKING_MIN_RACES = 3;

// A race scores the share of opponents beaten. Two phantom 50% races are added
// to each average so that a short hot streak can't top the table.
function ratePlayers(tier, lastWeek) {
  const players = new Map();
  for (const b of forTier(tier)) {
    const size = b.entries.length;
    if (size < 2 || b.week > lastWeek || b.week <= lastWeek - RANKING_WEEKS) continue;
    b.entries.forEach((e, i) => {
      const key = keyOf(e);
      const p = players.get(key) ?? { key, races: 0, score: 0, rankSum: 0 };
      p.races += 1;
      p.score += (size - 1 - i) / (size - 1);
      p.rankSum += e.rank;
      players.set(key, p);
    });
  }
  return [...players.values()]
    .filter((p) => p.races >= RANKING_MIN_RACES)
    .map((p) => ({
      key: p.key,
      name: nameOf(p.key),
      races: p.races,
      avgRank: p.rankSum / p.races,
      rating: (100 * (p.score + 1)) / (p.races + 2),
    }))
    .sort((a, b) => b.rating - a.rating || b.races - a.races || a.name.localeCompare(b.name));
}

// `change` is places gained since the previous week, or null if unranked then.
export function powerRankings(tier) {
  const previous = new Map(ratePlayers(tier, latestWeek.week - 1).map((p, i) => [p.key, i + 1]));
  return ratePlayers(tier, latestWeek.week).map((p, i) => ({
    ...p,
    position: i + 1,
    change: previous.has(p.key) ? previous.get(p.key) - (i + 1) : null,
  }));
}

function longestRun(weekNumbers) {
  const sorted = [...new Set(weekNumbers)].sort((a, b) => a - b);
  let best = { length: 0, start: 0, end: 0 };
  let run = { length: 0, start: 0, end: 0 };
  for (const w of sorted) {
    run = run.length && w === run.end + 1 ? { ...run, length: run.length + 1, end: w } : { length: 1, start: w, end: w };
    if (run.length > best.length) best = run;
  }
  return best;
}

export function streaks(tier, n = 5) {
  const raced = new Map();
  const won = new Map();
  for (const b of forTier(tier)) {
    for (const e of b.entries) {
      const k = keyOf(e);
      if (!raced.has(k)) raced.set(k, []);
      raced.get(k).push(b.week);
      if (e.rank === 1) {
        if (!won.has(k)) won.set(k, []);
        won.get(k).push(b.week);
      }
    }
  }
  const rank = (map) =>
    [...map]
      .map(([key, w]) => ({ key, name: nameOf(key), ...longestRun(w) }))
      .sort((a, b) => b.length - a.length || b.end - a.end)
      .slice(0, n);
  return { participation: rank(raced), wins: rank(won) };
}

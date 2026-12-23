import { useMemo, useState } from 'react';
import { TIERS, playersByTier } from '../lib/data.js';
import { Avatar, PlayerLink, TierTabs } from './common.jsx';

const COLUMNS = [
  { key: 'name', label: 'Player', dir: 1 },
  { key: 'weeksRaced', label: 'Weeks', dir: -1, num: true },
  { key: 'wins', label: 'Wins', dir: -1, num: true },
  { key: 'podiums', label: 'Podiums', dir: -1, num: true },
  { key: 'avgRank', label: 'Avg rank', dir: 1, num: true },
  { key: 'lastWeek', label: 'Last week', dir: -1, num: true },
];

export default function PlayersPage() {
  const [sort, setSort] = useState({ key: 'wins', dir: -1 });
  const [query, setQuery] = useState('');
  const [tier, setTier] = useState('combined');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return playersByTier[tier]
      .filter((p) => p.name.toLowerCase().includes(q))
      .sort((a, b) => {
        const x = a[sort.key];
        const y = b[sort.key];
        const cmp = typeof x === 'string' ? x.localeCompare(y) : x - y;
        return cmp * sort.dir || b.podiums - a.podiums || a.name.localeCompare(b.name);
      });
  }, [sort, query, tier]);

  const toggle = (col) =>
    setSort((s) => (s.key === col.key ? { key: col.key, dir: -s.dir } : { key: col.key, dir: col.dir }));

  return (
    <>
      <div className="week-head">
        <div>
          <div className="eyebrow">All time</div>
          <h1>Players</h1>
        </div>
        <input
          className="search"
          type="search"
          placeholder="Search players"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <TierTabs tiers={TIERS} value={tier} onChange={setTier} />
      <div className="card players-card" role="region" aria-label="Players table" tabIndex={0}>
        <table className="rows players">
          <thead>
            <tr>
              {COLUMNS.map((c) => (
                <th key={c.key} className={`sortable${c.num ? ' num' : ''}`} onClick={() => toggle(c)}>
                  {c.label}
                  {sort.key === c.key && (sort.dir === 1 ? ' ▲' : ' ▼')}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.key}>
                <td>
                  <span className="who">
                    <Avatar name={p.name} size={28} />
                    <PlayerLink player={p.name} />
                  </span>
                </td>
                <td className="num">{p.weeksRaced}</td>
                <td className="num">{p.wins}</td>
                <td className="num">{p.podiums}</td>
                <td className="num">{p.avgRank.toFixed(1)}</td>
                <td className="num">{p.lastWeek}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="empty">No players match.</p>}
      </div>
    </>
  );
}

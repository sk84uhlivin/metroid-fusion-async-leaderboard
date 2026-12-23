import { useMemo } from 'react';
import { TIERS } from '../lib/data.js';
import { powerRankings, RANKING_WEEKS, RANKING_MIN_RACES } from '../lib/stats.js';
import { Avatar, PlayerLink } from './common.jsx';

function Movement({ change }) {
  if (change == null) return <span className="up" title="Not ranked last week">NEW</span>;
  if (change === 0) return <span className="muted" title="No change">–</span>;
  return (
    <span className={change > 0 ? 'up' : 'down'} title={`${change > 0 ? 'Up' : 'Down'} ${Math.abs(change)}`}>
      {change > 0 ? '▲' : '▼'}{Math.abs(change)}
    </span>
  );
}

function RankingCard({ tier, query }) {
  const ranked = useMemo(() => powerRankings(tier.id), [tier.id]);
  // Filtering keeps each player's real position.
  const rows = ranked.filter((p) => p.name.toLowerCase().includes(query));

  return (
    <section className="card board players-card ranking" role="region" aria-label={`${tier.label} power rankings`} tabIndex={0}>
      <h3>{tier.label}</h3>
      <table className="rows">
        <thead>
          <tr>
            <th>#</th>
            <th>Player</th>
            <th className="num">Rating</th>
            <th className="num">Races</th>
            <th className="num hide-sm">Avg rank</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.key}>
              <td className="rank ranking-pos">
                {p.position} <Movement change={p.change} />
              </td>
              <td>
                <span className="who">
                  <Avatar name={p.name} size={28} />
                  <PlayerLink player={p.name} />
                </span>
              </td>
              <td className="num strong">{Math.round(p.rating)}</td>
              <td className="num">{p.races}</td>
              <td className="num hide-sm">{p.avgRank.toFixed(1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && (
        <p className="empty">{ranked.length ? 'No players match.' : 'No one has enough races yet.'}</p>
      )}
    </section>
  );
}

export default function PowerRankings({ tier, query }) {
  const shown = TIERS.filter((t) => t.id !== 'combined' && (tier === 'combined' || t.id === tier));
  return (
    <>
      <p className="muted note">
        Each race scores the share of opponents beaten (1st is 100, last is 0). The rating averages the last{' '}
        {RANKING_WEEKS} weeks, plus two scores of 50 so short streaks don't dominate. {RANKING_MIN_RACES} races
        are needed to rank. Arrows show movement since the previous week.
      </p>
      <div className="boards">
        {shown.map((t) => (
          <RankingCard key={t.id} tier={t} query={query} />
        ))}
      </div>
    </>
  );
}

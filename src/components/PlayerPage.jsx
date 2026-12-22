import { weeks, formatTime } from '../lib/data.js';
import { Avatar, ProofBadge } from './common.jsx';

function RankChart({ entries }) {
  const W = 700;
  const H = 180;
  const pad = { l: 34, r: 12, t: 12, b: 24 };
  const first = weeks[0].week;
  const last = weeks[weeks.length - 1].week;
  const maxRank = Math.max(5, ...entries.map((e) => e.rank));
  const x = (w) => pad.l + ((w - first) / (last - first)) * (W - pad.l - pad.r);
  const y = (r) => pad.t + ((r - 1) / (maxRank - 1)) * (H - pad.t - pad.b);
  const ticks = [1, ...[5, 10, 15, 20].filter((t) => t < maxRank)];

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Placement by week">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="grid" />
          <text x={pad.l - 8} y={y(t) + 4} textAnchor="end">{t}</text>
        </g>
      ))}
      <text x={pad.l} y={H - 6}>Week {first}</text>
      <text x={W - pad.r} y={H - 6} textAnchor="end">Week {last}</text>
      {entries.map((e, i) => (
        <circle
          key={i}
          cx={x(e.week)}
          cy={y(e.rank)}
          r={4}
          className={e.tier === 'advanced' ? 'dot adv' : 'dot'}
        >
          <title>{`Week ${e.week} · ${e.division}: #${e.rank}`}</title>
        </circle>
      ))}
    </svg>
  );
}

export default function PlayerPage({ player }) {
  const history = [...player.entries].sort((a, b) => b.week - a.week);
  // Best RTA per map + division, so PBs aren't compared across different maps.
  const best = new Map();
  for (const e of player.entries) {
    if (e.rta == null) continue;
    const k = `${e.map}|${e.division}`;
    if (!best.has(k) || e.rta < best.get(k)) best.set(k, e.rta);
  }

  const stats = [
    ['Weeks raced', player.weeksRaced],
    ['Wins', player.wins],
    ['Podiums', player.podiums],
    ['Avg rank', player.avgRank.toFixed(1)],
  ];

  return (
    <>
      <a className="back" href="#/players">← All players</a>
      <div className="profile-head">
        <Avatar name={player.name} size={72} />
        <h1>{player.name}</h1>
      </div>
      <div className="stats">
        {stats.map(([label, value]) => (
          <div key={label} className="stat card">
            <div className="stat-value">{value}</div>
            <div className="muted">{label}</div>
          </div>
        ))}
      </div>
      <div className="card chart-card">
        <h3>Placement by week</h3>
        <RankChart entries={player.entries} />
        <div className="legend muted">
          <span><i className="dot" /> Beginner / other</span>
          <span><i className="dot adv" /> Advanced</span>
        </div>
      </div>
      <div className="card">
        <table className="rows">
          <thead>
            <tr>
              <th>Week</th>
              <th>Race</th>
              <th className="num">Rank</th>
              <th className="num">RTA</th>
              <th className="num">IGT</th>
              <th>Proof</th>
            </tr>
          </thead>
          <tbody>
            {history.map((e) => (
              <tr key={`${e.week}-${e.division}`}>
                <td><a href={`#/week/${e.week}`}>{e.week}</a></td>
                <td>{e.map} · {e.division}</td>
                <td className="num">{e.rank}<span className="muted">/{e.fieldSize}</span></td>
                <td className="num">
                  {formatTime(e.rta)}
                  {e.rta != null && e.rta === best.get(`${e.map}|${e.division}`) && <span className="pb">PB</span>}
                </td>
                <td className="num">{formatTime(e.igt)}</td>
                <td><ProofBadge proof={e.proof} url={e.proofUrl} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

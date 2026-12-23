import { useMemo, useState } from 'react';
import { TIERS, latestWeek, playersByTier, formatTime } from '../lib/data.js';
import {
  maps,
  participation,
  recordsTable,
  topTimes,
  closestFinishes,
  fastestAverages,
  streaks,
  opponents,
  headToHead,
} from '../lib/stats.js';
import { Avatar, PlayerLink, ProofBadge, TierTabs } from './common.jsx';

const cap = (s) => s[0].toUpperCase() + s.slice(1);
const weekLink = (w) => <a href={`#/week/${w}`}>Week {w}</a>;
const gapText = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function Panel({ title, note, children, wide }) {
  return (
    <section className={`card${wide ? ' span-all' : ''}`}>
      <h3>{title}</h3>
      {note && <p className="muted note">{note}</p>}
      {children}
    </section>
  );
}

function ParticipationChart({ series }) {
  const W = 700;
  const H = 180;
  const pad = { l: 28, r: 8, t: 10, b: 22 };
  const max = Math.max(...series.map((s) => s.count), 1);
  const bw = (W - pad.l - pad.r) / series.length;
  const h = (c) => (c / max) * (H - pad.t - pad.b);
  // Custom tooltip: the browser's native <title> tooltip has a fixed delay.
  const [hover, setHover] = useState(null);
  const tip = series[hover];
  const tipX = ((pad.l + (hover + 0.5) * bw) / W) * 100;

  return (
    <div className="chart-wrap" onPointerLeave={() => setHover(null)}>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Players per week">
        {[0, Math.round(max / 2), max].map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={H - pad.b - h(t)} y2={H - pad.b - h(t)} className="grid" />
            <text x={pad.l - 6} y={H - pad.b - h(t) + 4} textAnchor="end">{t}</text>
          </g>
        ))}
        {series.map((s, i) => (
          <a
            key={s.week}
            className="bar-col"
            href={`#/week/${s.week}`}
            aria-label={`Week ${s.week} · ${s.map}: ${s.count} players`}
            onPointerEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
          >
            <rect x={pad.l + i * bw} y={pad.t} width={bw} height={H - pad.t - pad.b} fill="transparent" />
            <rect
              className="bar"
              x={pad.l + i * bw + 1}
              y={H - pad.b - h(s.count)}
              width={Math.max(bw - 2, 1)}
              height={h(s.count)}
              rx={2}
            />
          </a>
        ))}
        <text x={pad.l} y={H - 6}>Week {series[0].week}</text>
        <text x={W - pad.r} y={H - 6} textAnchor="end">Week {series[series.length - 1].week}</text>
      </svg>
      {tip && (
        <div
          className="chart-tip"
          style={{
            left: `${tipX}%`,
            top: `${((H - pad.b - h(tip.count)) / H) * 100}%`,
            // Shift in proportion to position so the tip never overflows either edge.
            transform: `translate(-${tipX}%, calc(-100% - 6px))`,
          }}
        >
          {`Week ${tip.week} · ${tip.map}: ${tip.count} players`}
        </div>
      )}
    </div>
  );
}

function ParticipationPanel({ tier }) {
  const p = useMemo(() => participation(tier), [tier]);
  const trend = p.previousAverage ? p.recentAverage - p.previousAverage : null;
  const stats = [
    ['Unique players', p.unique],
    ['Average per week', p.average.toFixed(1)],
    ['Peak', `${p.peak.count} (wk ${p.peak.week})`],
    [
      'Last 8 weeks avg',
      <>
        {p.recentAverage.toFixed(1)}
        {trend != null && (
          <span className={trend >= 0 ? 'up' : 'down'}>
            {' '}{trend >= 0 ? '▲' : '▼'} {Math.abs(trend).toFixed(1)}
          </span>
        )}
      </>,
    ],
  ];
  return (
    <Panel title="Participation" note="Unique players who finished each week." wide>
      <div className="mini-stats">
        {stats.map(([label, value]) => (
          <div key={label}>
            <div className="stat-value small">{value}</div>
            <div className="muted">{label}</div>
          </div>
        ))}
      </div>
      <ParticipationChart series={p.series} />
    </Panel>
  );
}

const RECENT_MEETINGS = 8;

function HeadToHeadPanel({ tier }) {
  const [pickedA, setA] = useState(null);
  const [pickedB, setB] = useState(null);
  const [showAll, setShowAll] = useState(false);

  const players = useMemo(
    () => [...playersByTier[tier]].sort((x, y) => x.name.localeCompare(y.name)),
    [tier],
  );
  // Falls back when the picked player has no results in this tier.
  const a =
    players.find((p) => p.key === pickedA) ??
    players.reduce((top, p) => (p.weeksRaced > top.weeksRaced ? p : top), players[0]);
  const rivals = useMemo(() => opponents(tier, a.key), [tier, a.key]);
  const b = rivals.find((r) => r.key === pickedB) ?? rivals[0];
  const h = useMemo(() => headToHead(tier, a.key, b?.key), [tier, a.key, b?.key]);

  const pickA = (key) => {
    setA(key);
    setB(key === b?.key ? a.key : b?.key);
  };

  const side = (player, wins, losses) => (
    <div className={`h2h-side${wins > losses ? ' leader' : ''}`}>
      <Avatar name={player.name} size={48} />
      <PlayerLink player={player.name} />
      <div className="stat-value">{wins}</div>
    </div>
  );
  const time = (entry, other) => (
    <td className={`num${entry.rank < other.rank ? ' strong' : ' muted'}`}>{formatTime(entry.rta)}</td>
  );
  const leaderName = (gap) => (gap > 0 ? a.name : b.name);

  return (
    <Panel title="Head-to-head" note="Races where both players finished on the same board." wide>
      <div className="controls h2h-controls">
        <select aria-label="First player" value={a.key} onChange={(e) => pickA(e.target.value)}>
          {players.map((p) => (
            <option key={p.key} value={p.key}>{p.name}</option>
          ))}
        </select>
        <span className="muted">vs</span>
        <select
          aria-label="Second player"
          value={b?.key ?? ''}
          disabled={!b}
          onChange={(e) => setB(e.target.value)}
        >
          {rivals.map((r) => (
            <option key={r.key} value={r.key}>{`${r.name} (${r.meetings})`}</option>
          ))}
        </select>
      </div>
      {!b ? (
        <p className="empty">{a.name} hasn't shared a board with anyone yet.</p>
      ) : (
        <>
          <div className="h2h-score">
            {side(a, h.aWins, h.bWins)}
            <span className="muted">–</span>
            {side(b, h.bWins, h.aWins)}
          </div>
          <div className="mini-stats">
            <div>
              <div className="stat-value small">{h.meetings.length}</div>
              <div className="muted">Meetings</div>
            </div>
            {h.closest && (
              <>
                <div>
                  <div className="stat-value small">{gapText(Math.round(Math.abs(h.averageGap)))}</div>
                  <div className="muted">
                    {Math.round(h.averageGap) ? `Average edge to ${leaderName(h.averageGap)}` : 'Average gap'}
                  </div>
                </div>
                <div>
                  <div className="stat-value small">{gapText(Math.abs(h.closest.gap))}</div>
                  <div className="muted">Closest race ({weekLink(h.closest.week)})</div>
                </div>
              </>
            )}
          </div>
          <div className="table-scroll" role="region" aria-label="Head-to-head races" tabIndex={0}>
            <table className="rows">
              <thead>
                <tr>
                  <th>Week</th>
                  <th>Race</th>
                  <th className="num">{a.name}</th>
                  <th className="num">{b.name}</th>
                  <th className="num">Margin</th>
                </tr>
              </thead>
              <tbody>
                {(showAll ? h.meetings : h.meetings.slice(0, RECENT_MEETINGS)).map((m) => (
                  <tr key={`${m.week}-${m.tier}`}>
                    <td>{weekLink(m.week)}</td>
                    <td>{m.map} · {cap(m.tier)}</td>
                    {time(m.a, m.b)}
                    {time(m.b, m.a)}
                    <td className="num">{m.gap == null ? '—' : gapText(Math.abs(m.gap))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {h.meetings.length > RECENT_MEETINGS && (
            <button className="more" onClick={() => setShowAll(!showAll)}>
              {showAll ? 'Show fewer' : `Show all ${h.meetings.length} races`}
            </button>
          )}
        </>
      )}
    </Panel>
  );
}

function RecordsPanel({ tier }) {
  const rows = useMemo(() => recordsTable(tier), [tier]);
  const cell = (e) =>
    e ? (
      <>
        <strong>{formatTime(e.rta ?? e.igt)}</strong>
        <span className="muted"> · </span>
        <PlayerLink player={e.player} />
      </>
    ) : (
      '—'
    );
  return (
    <Panel title="Fastest times ever" note="Best time per map. Times from different maps aren't comparable." wide>
      <table className="rows">
        <thead>
          <tr>
            <th>Map</th>
            {tier === 'combined' && <th>Tier</th>}
            <th>Best RTA</th>
            <th>Best IGT</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.map}-${r.tier}`}>
              <td>{r.map}</td>
              {tier === 'combined' && <td>{cap(r.tier)}</td>}
              <td>{cell(r.rta && { ...r.rta, igt: null })}</td>
              <td>{cell(r.igt && { ...r.igt, rta: null })}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

function TopTimesPanel({ tier }) {
  const [map, setMap] = useState(maps[0]);
  const [metric, setMetric] = useState('rta');
  const rows = useMemo(() => topTimes(tier, map, metric), [tier, map, metric]);
  return (
    <Panel title="All-time top 10" note="Each player's personal best on the selected map.">
      <div className="controls">
        <select value={map} onChange={(e) => setMap(e.target.value)}>
          {maps.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
        <select value={metric} onChange={(e) => setMetric(e.target.value)}>
          <option value="rta">RTA</option>
          <option value="igt">IGT</option>
        </select>
      </div>
      <table className="rows">
        <tbody>
          {rows.map((e, i) => (
            <tr key={e.player}>
              <td className="rank">{i + 1}</td>
              <td><PlayerLink player={e.player} /></td>
              <td className="num">{formatTime(e[metric])}</td>
              <td className="muted">{weekLink(e.week)}</td>
              <td><ProofBadge proof={e.proof} url={e.proofUrl} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <p className="empty">No times for this selection.</p>}
    </Panel>
  );
}

function ClosestPanel({ tier }) {
  const rows = useMemo(() => closestFinishes(tier), [tier]);
  return (
    <Panel title="Closest finishes" note="Smallest RTA gap between 1st and 2nd.">
      <table className="rows">
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.week}-${r.tier}`}>
              <td className="num strong">{gapText(r.gap)}</td>
              <td>
                <PlayerLink player={r.first.player} /> <span className="muted">over</span>{' '}
                <PlayerLink player={r.second.player} />
              </td>
              <td className="muted">{weekLink(r.week)} · {cap(r.tier)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

function AveragesPanel({ tier }) {
  const rows = useMemo(() => fastestAverages(tier), [tier]);
  return (
    <Panel title="Fastest average RTA" note="Average finishing time of a race (3+ finishers).">
      <table className="rows">
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.week}-${r.tier}`}>
              <td className="num strong">{formatTime(Math.round(r.average))}</td>
              <td>{r.map}</td>
              <td className="muted">{weekLink(r.week)} · {cap(r.tier)} · {r.finishers} finishers</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

function StreakTable({ rows, unit }) {
  return (
    <table className="rows">
      <tbody>
        {rows.map((r) => (
          <tr key={r.key}>
            <td><PlayerLink player={r.name} /></td>
            <td className="num strong">{r.length} {unit}</td>
            <td className="muted">
              wks {r.start}–{r.end}
              {r.end === latestWeek.week && <span className="pb live">ACTIVE</span>}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function StreaksPanels({ tier }) {
  const s = useMemo(() => streaks(tier), [tier]);
  return (
    <>
      <Panel title="Longest participation streaks" note="Consecutive weeks with a finish.">
        <StreakTable rows={s.participation} unit="weeks" />
      </Panel>
      <Panel title="Longest win streaks" note="Consecutive weeks with a first place.">
        <StreakTable rows={s.wins} unit="wins" />
      </Panel>
    </>
  );
}

export default function DataPage() {
  const [tier, setTier] = useState('combined');
  return (
    <>
      <div className="week-head">
        <div>
          <div className="eyebrow">Stats &amp; records</div>
          <h1>Data</h1>
        </div>
      </div>
      <TierTabs tiers={TIERS} value={tier} onChange={setTier} />
      <div className="data-grid">
        <ParticipationPanel tier={tier} />
        <HeadToHeadPanel tier={tier} />
        <RecordsPanel tier={tier} />
        <TopTimesPanel tier={tier} />
        <ClosestPanel tier={tier} />
        <AveragesPanel tier={tier} />
        <StreaksPanels tier={tier} />
      </div>
    </>
  );
}

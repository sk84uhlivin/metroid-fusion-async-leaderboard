import { weeks, weekByNumber, formatTime, formatGap } from '../lib/data.js';
import { Avatar, PlayerLink, ProofBadge } from './common.jsx';

const MEDALS = { 1: 'gold', 2: 'silver', 3: 'bronze' };

function Podium({ entries }) {
  // Visual order is 2nd, 1st, 3rd.
  const order = [entries[1], entries[0], entries[2]].filter(Boolean);
  return (
    <div className="podium">
      {order.map((e) => (
        <div key={e.player} className={`podium-step ${MEDALS[e.rank]}`}>
          <Avatar name={e.player} size={e.rank === 1 ? 64 : 52} />
          <PlayerLink player={e.player} />
          <div className="time">{formatTime(e.rta)}</div>
          <div className="sub">IGT {formatTime(e.igt)}</div>
          <ProofBadge proof={e.proof} url={e.proofUrl} />
          <div className="pedestal">{e.rank}</div>
        </div>
      ))}
    </div>
  );
}

function Board({ board }) {
  const winner = board.entries[0]?.rta;
  const rest = board.entries.slice(3);
  return (
    <section className="board card">
      <header className="board-head">
        <h3>{board.division}</h3>
        <span className="muted">
          {board.finishes ?? board.entries.length} finishes
          {board.racers != null && ` · ${board.racers} racers`}
        </span>
      </header>
      <Podium entries={board.entries} />
      {rest.length > 0 && (
        <table className="rows">
          <thead>
            <tr>
              <th>#</th>
              <th>Player</th>
              <th className="num">RTA</th>
              <th className="num hide-sm">Gap</th>
              <th className="num">IGT</th>
              <th>Proof</th>
            </tr>
          </thead>
          <tbody>
            {rest.map((e) => (
              <tr key={e.player}>
                <td className="rank">{e.rank}</td>
                <td>
                  <span className="who">
                    <Avatar name={e.player} size={26} />
                    <PlayerLink player={e.player} />
                  </span>
                </td>
                <td className="num">{formatTime(e.rta)}</td>
                <td className="num muted hide-sm">
                  {e.rta != null && winner != null ? formatGap(e.rta - winner) : ''}
                </td>
                <td className="num">{formatTime(e.igt)}</td>
                <td>
                  <ProofBadge proof={e.proof} url={e.proofUrl} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default function WeekPage({ weekNumber }) {
  const week = weekByNumber(weekNumber);
  const prev = weeks.find((w) => w.week === week.week - 1);
  const next = weeks.find((w) => w.week === week.week + 1);

  return (
    <>
      <div className="week-head">
        <div>
          <div className="eyebrow">Week {week.week} · {week.label}</div>
          <h1>{week.map}</h1>
        </div>
        <div className="week-nav">
          {prev ? <a href={`#/week/${prev.week}`}>←</a> : <span>←</span>}
          <select value={week.week} onChange={(e) => (location.hash = `#/week/${e.target.value}`)}>
            {[...weeks].reverse().map((w) => (
              <option key={w.week} value={w.week}>
                Week {w.week} · {w.map}
              </option>
            ))}
          </select>
          {next ? <a href={`#/week/${next.week}`}>→</a> : <span>→</span>}
        </div>
      </div>
      <div className="boards">
        {week.boards.map((b) => (
          <Board key={b.division} board={b} />
        ))}
      </div>
    </>
  );
}

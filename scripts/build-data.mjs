// Parses data/*.csv into src/data/results.json.
import { mkdir, readFile, writeFile } from 'node:fs/promises';

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

function toSeconds(value) {
  const m = value?.trim().match(/^(\d+):(\d{2}):(\d{2})$/);
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : null;
}

function parseSide(rows, offset, links) {
  const title = rows[0][offset]?.trim();
  if (!title) return null;
  const [mapName, ...rest] = title.split(' - ');
  const board = { map: mapName, division: rest.join(' - ') || title, racers: null, finishes: null, entries: [] };

  for (let i = 2; i < rows.length; i++) {
    const [rank, player, rta, igt, proof] = rows[i].slice(offset, offset + 5).map((c) => c?.trim() ?? '');
    if (/^\d+$/.test(rank) && player) {
      board.entries.push({
        rank: Number(rank),
        player,
        rta: toSeconds(rta),
        igt: toSeconds(igt),
        proof: proof.toUpperCase() || null,
        proofUrl: links[`${i}:${offset + 4}`] ?? null,
      });
      continue;
    }
    const racers = rank.match(/^(\d+) Total Racers/i);
    const finishes = rank.match(/^(\d+) Finishes/i);
    if (racers) board.racers = Number(racers[1]);
    if (finishes) board.finishes = Number(finishes[1]);
  }
  return board;
}

const tabs = JSON.parse(await readFile('data/tabs.json', 'utf8'));
const allLinks = JSON.parse(await readFile('data/links.json', 'utf8'));
const weeks = [];

for (const tab of tabs) {
  const rows = parseCsv(await readFile(`data/${tab.file}`, 'utf8'));
  const links = allLinks[tab.week] ?? {};
  // Left board is always the easier tier, right the harder one, even when titles differ.
  const boards = [parseSide(rows, 0, links), parseSide(rows, 6, links)]
    .map((b, i) => b && { ...b, tier: i === 0 ? 'beginner' : 'advanced' })
    .filter((b) => b && b.entries.length);
  weeks.push({
    week: tab.week,
    label: tab.name.replace(/^Week \d+ \| /, '').replace(/\s*-\s*/g, ' - '),
    map: boards[0]?.map ?? '',
    boards: boards.map(({ map, ...b }) => b),
  });
}

await mkdir('src/data', { recursive: true });
await writeFile('src/data/results.json', `${JSON.stringify({ weeks }, null, 2)}\n`);
const entries = weeks.reduce((n, w) => n + w.boards.reduce((m, b) => m + b.entries.length, 0), 0);
console.log(`${weeks.length} weeks, ${entries} entries`);

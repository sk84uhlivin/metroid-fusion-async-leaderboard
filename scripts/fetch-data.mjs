// Downloads new tabs of the public sheet as CSV into data/, and refreshes the newest week already saved.
// Older weeks are never overwritten, so local edits to them are kept.
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const SHEET_ID = '1ZB-DVWfi8R-K2PKCixkGTiXtPhweESjfzDZa_hnjwRk';
const BASE = `https://docs.google.com/spreadsheets/d/${SHEET_ID}`;

const html = await (await fetch(`${BASE}/htmlview`)).text();
const tabs = [...html.matchAll(/items\.push\(\{name: "(.*?)", pageUrl: ".*?", gid: "(\d+)"/g)]
  .map(([, name, gid]) => {
    const clean = name.replace(/\\\//g, '/');
    const week = Number(clean.match(/^Week (\d+)/)?.[1]);
    return { week, name: clean, gid, file: `week-${String(week).padStart(2, '0')}.csv` };
  })
  .filter((t) => Number.isFinite(t.week))
  .sort((a, b) => a.week - b.week);

if (!tabs.length) throw new Error('No tabs found; is the sheet still public?');

// The CSV export drops hyperlinks, so read them from the HTML view, keyed by "row:col" (0-based, matching the CSV).
function extractLinks(page) {
  const links = {};
  const body = page.match(/<tbody>[\s\S]*<\/tbody>/)?.[0] ?? '';
  [...body.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].forEach((row) => {
    // Frozen-row spacer rows shift tr positions, so key on the row id instead.
    const r = row[1].match(/<th[^>]*id="\d+R(\d+)"/)?.[1];
    if (r === undefined) return;
    let col = 0;
    for (const [, kind, attrs, inner] of row[1].matchAll(/<t([dh])([^>]*)>([\s\S]*?)<\/t\1>/g)) {
      if (kind === 'h') continue;
      const href = inner.match(/<a [^>]*href="([^"]+)"/)?.[1]?.replace(/&amp;/g, '&');
      if (href) {
        const target = href.startsWith('https://www.google.com/url?')
          ? new URL(href).searchParams.get('q')
          : href;
        if (target) links[`${r}:${col}`] = target;
      }
      col += Number(attrs.match(/colspan="(\d+)"/)?.[1] ?? 1);
    }
  });
  return links;
}

async function readJson(file, fallback) {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return fallback;
    throw err;
  }
}

await mkdir('data', { recursive: true });
const savedTabs = await readJson('data/tabs.json', []);
const allLinks = await readJson('data/links.json', {});

// The newest saved week may have been downloaded while results were still coming in.
const newestSaved = Math.max(0, ...savedTabs.map((t) => t.week));
const stale = tabs.filter((t) => t.week >= newestSaved || !existsSync(`data/${t.file}`));

for (const tab of stale) {
  const res = await fetch(`${BASE}/export?format=csv&gid=${tab.gid}`);
  if (!res.ok) throw new Error(`${tab.name}: HTTP ${res.status}`);
  await writeFile(`data/${tab.file}`, await res.text());

  const page = await fetch(`${BASE}/htmlview/sheet?headers=true&gid=${tab.gid}`);
  if (!page.ok) throw new Error(`${tab.name} (html): HTTP ${page.status}`);
  allLinks[tab.week] = extractLinks(await page.text());
  process.stdout.write('.');
}
const byWeek = new Map([...savedTabs, ...stale].map((t) => [t.week, t]));
await writeFile('data/links.json', JSON.stringify(allLinks, null, 2));
await writeFile('data/tabs.json', JSON.stringify([...byWeek.values()].sort((a, b) => a.week - b.week), null, 2));
console.log(`\nDownloaded ${stale.length} tabs: ${stale.map((t) => `week ${t.week}`).join(', ')}`);

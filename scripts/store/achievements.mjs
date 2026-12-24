/**
 * Builds the file that creates every achievement in Play Console in one go
 * (docs/PLAY_GAMES.md): docs/store/achievements-import.zip, with the names, descriptions and
 * points from src/config/achievements.js and a 512x512 icon for each.
 *
 *   node scripts/store/achievements.mjs [only,these,ids]
 *
 * Play Console refuses names it already has, so after the first import give the ids of the new
 * achievements to get a zip with just those. Needs the `zip` command.
 */
import { deflateSync, crc32 } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';

const OUT = resolve('docs/store/achievements-import.zip');
const SIZE = 512;

// the game's modules are written for Vite (?raw imports), so load them with it
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { ACHIEVEMENTS } = await vite.ssrLoadModule('/src/config/achievements.js');
const { medalGrid, MEDAL } = await vite.ssrLoadModule('/src/ui/medals.js');
await vite.close();

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

/** Pixel grid -> SIZE x SIZE transparent PNG, every art pixel a whole number of pixels, centred. */
function png(grid) {
  const k = Math.floor(SIZE / MEDAL);
  const pad = (SIZE - k * MEDAL) / 2;
  const rows = Buffer.alloc((SIZE * 4 + 1) * SIZE);
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const c = grid[Math.floor((y - pad) / k)]?.[Math.floor((x - pad) / k)];
      if (c) rows.writeUInt32BE(((parseInt(c.slice(1), 16) << 8) | 255) >>> 0, y * (SIZE * 4 + 1) + 1 + x * 4);
    }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(SIZE, 0);
  head.writeUInt32BE(SIZE, 4);
  head.set([8, 6, 0, 0, 0], 8); // 8 bits per channel, RGBA
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const only = process.argv[2]?.split(',');
const list = ACHIEVEMENTS.map((a, i) => ({ ...a, order: i + 1 })).filter((a) => !only || only.includes(a.id));
const dir = mkdtempSync(join(tmpdir(), 'achievements-'));
const csv = (name, rows) => writeFileSync(join(dir, name), rows.map((r) => r.join(',')).join('\n') + '\n');
// columns: name, description, incremental, steps, state, points, list order (no header row)
csv(
  'AchievementsMetadata.csv',
  list.map((a) => [a.n, a.d, a.inc ? 'True' : 'False', a.inc ? a.goal : '', 'Revealed', a.pts, a.order]),
);
csv(
  'AchievementsIconsMappings.csv',
  list.map((a) => [a.n, a.id + '.png']),
);
for (const a of list) writeFileSync(join(dir, a.id + '.png'), png(medalGrid(a)));
rmSync(OUT, { force: true });
execFileSync('zip', ['-qX', OUT, ...readdirSync(dir)], { cwd: dir });
rmSync(dir, { recursive: true });
console.log(`${OUT}: ${list.length} achievements, ${list.reduce((s, a) => s + a.pts, 0)} points`);

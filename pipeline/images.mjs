// Extracts each Digimon's images from the game and converts them for the site.
//   art  ui_digicard_thum_digimonNNN.img (512px official art, transparent) -> public/digimon/art/{512,160}/<slug>.webp
//   dot  dotNNN.img (32x32 pixel sprite, 2x2 frames of 16px)               -> public/digimon/dot/<slug>.png
//   icon ui_chara_icon_NNNN.img (512px profile portrait, transparent)      -> public/digimon/icon/{512,96}/<slug>.webp
// NNN is the Digimon id (for icons NNNN is 1000 + the id; the others are people). Later layers (patch, DLC) override earlier ones.
// Writes data/dist/images.json with the ids that have each kind, so the site can fall back to initials.
//
// Needs Python 3 with Pillow (pip install pillow), used to decode the BC7 textures.
// Usage: node pipeline/images.mjs [--force]   (--force converts again even if the output exists)
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { config, paths, ROOT } from './config.mjs';
import { listMvglFiles } from './lib/mvgl.mjs';

const force = process.argv.includes('--force');
const exe = join(paths.tools, 'MVGLToolsCLI.exe');
const gameData = config.gameDataPath;
const rawDir = join(paths.raw, 'images');
const outDir = join(ROOT, 'public', 'digimon');

if (!existsSync(exe)) throw new Error('MVGLTools not found: run npm run data:setup');
if (!existsSync(join(gameData, 'app_0.dx11.mvgl'))) throw new Error(`Game data not found in ${gameData}`);

// Same rule as slugOf in lib/game.ts, with the fixes in data/manual/slugs.json
const slugFixes = JSON.parse(readFileSync(join(paths.manual, 'slugs.json'), 'utf8'));
const slug = (key) => slugFixes[key] ?? key.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const digimon = JSON.parse(readFileSync(join(paths.dist, 'digimon.json'), 'utf8'));

// Archives in override order: base, patches, DLC
const files = readdirSync(gameData);
const archives = [
  'app_0.dx11.mvgl',
  ...files.filter((f) => /^patch(_\d+)?\.dx11\.mvgl$/.test(f)).sort(),
  ...files.filter((f) => /^addcont_\d+\.dx11\.mvgl$/.test(f)).sort(),
];

const KINDS = {
  art: /(?:^|\/)ui_digicard_thum_digimon(\d+)\.img$/,
  dot: /(?:^|\/)dot(\d+)\.img$/,
  icon: /(?:^|\/)ui_chara_icon_(\d+)\.img$/,
};
/** Added to the Digimon id in the file name */
const ID_OFFSET = { icon: 1000 };

/** id -> { kind -> { archive, path } }, the last archive wins */
const sources = new Map();
for (const archive of archives) {
  for (const f of listMvglFiles(join(gameData, archive))) {
    for (const [kind, re] of Object.entries(KINDS)) {
      const m = re.exec(f.path);
      if (!m) continue;
      const id = Number(m[1]) - (ID_OFFSET[kind] ?? 0);
      if (!sources.has(id)) sources.set(id, {});
      sources.get(id)[kind] = { archive, path: f.path };
    }
  }
}

function run(cmd, args, input) {
  return new Promise((ok, fail) => {
    const p = spawn(cmd, args, { cwd: paths.tools, stdio: [input ? 'pipe' : 'ignore', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (err += d));
    p.on('error', fail);
    p.on('close', (code) => (code === 0 ? ok(out) : fail(new Error(`${cmd} ${args.join(' ')} -> ${code}: ${err}`))));
    if (input) p.stdin.end(input);
  });
}

async function pool(items, size, fn) {
  let next = 0;
  await Promise.all(Array.from({ length: size }, async () => {
    while (next < items.length) await fn(items[next++]);
  }));
}

// 1. Extract the textures we need (cached in data/raw/images)
mkdirSync(rawDir, { recursive: true });
const jobs = [];
for (const d of digimon) {
  const src = sources.get(d.id) ?? {};
  for (const kind of Object.keys(KINDS)) {
    if (!src[kind]) continue;
    const raw = join(rawDir, `${kind}_${d.id}.img`);
    const target =
      kind === 'art'
        ? [join(outDir, 'art', '512', `${slug(d.key)}.webp`), join(outDir, 'art', '160', `${slug(d.key)}.webp`)]
        : kind === 'icon'
          ? [join(outDir, 'icon', '512', `${slug(d.key)}.webp`), join(outDir, 'icon', '96', `${slug(d.key)}.webp`)]
          : [join(outDir, 'dot', `${slug(d.key)}.png`)];
    jobs.push({ id: d.id, kind, raw, target, src: src[kind] });
  }
}
const toExtract = jobs.filter((j) => force || !existsSync(j.raw));
console.log(`Extracting ${toExtract.length} textures (${jobs.length - toExtract.length} cached)…`);
await pool(toExtract, 6, (j) =>
  run(exe, ['--game=dsts', '--mode=unpack-mvgl-file', '-i', join(gameData, j.src.archive), '-o', j.raw, '--file', j.src.path])
);

// 2. Convert with Pillow
for (const dir of ['art/512', 'art/160', 'dot', 'icon/512', 'icon/96']) mkdirSync(join(outDir, dir), { recursive: true });
const toConvert = jobs.filter((j) => force || j.target.some((t) => !existsSync(t)));
console.log(`Converting ${toConvert.length} images…`);
if (toConvert.length) {
  const python = process.env.PYTHON ?? 'python';
  // -P: don't put the script's or current folder on the import path
  const out = await run(python, ['-P', join(ROOT, 'pipeline', 'images.py')], JSON.stringify(toConvert.map((j) => ({ ...j, kind: j.kind === 'icon' ? 'portrait' : j.kind }))));
  process.stdout.write(out);
}

// 3. Index for the site
const has = (kind) => jobs.filter((j) => j.kind === kind).map((j) => j.id).sort((a, b) => a - b);
const index = { art: has('art'), dot: has('dot'), icon: has('icon') };
writeFileSync(join(paths.dist, 'images.json'), JSON.stringify(index) + '\n');
const missing = (kind) => digimon.filter((d) => !index[kind].includes(d.id)).map((d) => d.key);
console.log(`art: ${index.art.length}/${digimon.length}${missing('art').length ? ` (sem: ${missing('art').join(', ')})` : ''}`);
console.log(`icon: ${index.icon.length}/${digimon.length}${missing('icon').length ? ` (sem: ${missing('icon').join(', ')})` : ''}`);
console.log(`dot: ${index.dot.length}/${digimon.length}${missing('dot').length ? ` (sem: ${missing('dot').join(', ')})` : ''}`);

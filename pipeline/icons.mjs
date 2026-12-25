// Extracts the game's attribute icons (Vaccine, Data, Virus…) and saves them for the site.
//   ui_icon_type_NNN.img (128x128, BC7) -> public/digimon/icon/attribute/<n>.png (lossless, full size)
// <n> is the attribute id (0 Vaccine … 6 No Data, as in lookups.json); the game file for each id is in ICONS below.
// Later layers (patch, DLC) override earlier ones.
//
// Needs Python 3 with Pillow, like data:images.
// Usage: node pipeline/icons.mjs [--force] [--all]
//   --force  extracts again even if cached
//   --all    also saves every ui_icon_type_* file as public/digimon/icon/attribute/raw_NNN.png, to check the mapping
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { config, paths, ROOT } from './config.mjs';
import { listMvglFiles } from './lib/mvgl.mjs';

const force = process.argv.includes('--force');
const all = process.argv.includes('--all');
const exe = join(paths.tools, 'MVGLToolsCLI.exe');
const gameData = config.gameDataPath;
const rawDir = join(paths.raw, 'images', 'icons');
const outDir = join(ROOT, 'public', 'digimon', 'icon', 'attribute');

/** Attribute id -> number in ui_icon_type_NNN */
const ICONS = { 0: '000', 1: '020', 2: '040', 3: '060', 4: '080', 5: '100', 6: '120' };

if (!existsSync(exe)) throw new Error('MVGLTools not found: run npm run data:setup');
if (!existsSync(join(gameData, 'app_0.dx11.mvgl'))) throw new Error(`Game data not found in ${gameData}`);

const files = readdirSync(gameData);
const archives = [
  'app_0.dx11.mvgl',
  ...files.filter((f) => /^patch(_\d+)?\.dx11\.mvgl$/.test(f)).sort(),
  ...files.filter((f) => /^addcont_\d+\.dx11\.mvgl$/.test(f)).sort(),
];

/** NNN -> { archive, path }, the last archive wins */
const sources = new Map();
for (const archive of archives) {
  for (const f of listMvglFiles(join(gameData, archive))) {
    const m = /(?:^|\/)ui_icon_type_(\d+)\.img$/.exec(f.path);
    if (m) sources.set(m[1], { archive, path: f.path });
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

const jobs = [];
for (const [nnn, src] of sources) {
  const targets = Object.entries(ICONS).filter(([, n]) => n === nnn).map(([id]) => join(outDir, `${id}.png`));
  if (all) targets.push(join(outDir, `raw_${nnn}.png`));
  if (targets.length) jobs.push({ kind: 'icon', raw: join(rawDir, `type_${nnn}.img`), target: targets, src });
}
const missing = Object.values(ICONS).filter((n) => !sources.has(n));
if (missing.length) console.warn(`Not in the game files: ui_icon_type_${missing.join(', ui_icon_type_')}`);

mkdirSync(rawDir, { recursive: true });
mkdirSync(outDir, { recursive: true });
for (const j of jobs) {
  if (!force && existsSync(j.raw)) continue;
  await run(exe, ['--game=dsts', '--mode=unpack-mvgl-file', '-i', join(gameData, j.src.archive), '-o', j.raw, '--file', j.src.path]);
}
const python = process.env.PYTHON ?? 'python';
// -P: don't put the script's or current folder on the import path
process.stdout.write(await run(python, ['-P', join(ROOT, 'pipeline', 'images.py')], JSON.stringify(jobs)));

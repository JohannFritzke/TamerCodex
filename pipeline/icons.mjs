// Extracts the game's UI icons and saves them for the site, lossless at full size:
//   attributes  ui_icon_type_NNN.img  -> public/digimon/icon/attribute/<id>.png  (0 Vaccine … 6 No Data, as in lookups.json)
//   elements    ui_icon_skill_NNN.img -> public/digimon/icon/element/<key>.png   (null, fire… as in lib/constants.ts)
// Which game file is which comes from the game's own text (digimon_type and skill_explanation use {image(...)}).
// Later layers (patch, DLC) override earlier ones.
//
// Needs Python 3 with Pillow, like data:images.
// Usage: node pipeline/icons.mjs [--force] [--all]
//   --force  extracts again even if cached
//   --all    also saves every file of each set as raw_NNN.png in its folder, to check the mapping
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
const iconDir = join(ROOT, 'public', 'digimon', 'icon');

/** Each set: game file prefix, output folder, and site name -> NNN in the game file */
const SETS = [
  {
    prefix: 'ui_icon_type_',
    folder: 'attribute',
    icons: { 0: '000', 1: '020', 2: '040', 3: '060', 4: '080', 5: '100', 6: '120' },
  },
  {
    prefix: 'ui_icon_skill_',
    folder: 'element',
    icons: {
      null: '000', fire: '001', ice: '002', plant: '003', water: '004', electric: '005',
      steel: '006', wind: '007', earth: '008', light: '009', dark: '010',
    },
  },
];

if (!existsSync(exe)) throw new Error('MVGLTools not found: run npm run data:setup');
if (!existsSync(join(gameData, 'app_0.dx11.mvgl'))) throw new Error(`Game data not found in ${gameData}`);

const files = readdirSync(gameData);
const archives = [
  'app_0.dx11.mvgl',
  ...files.filter((f) => /^patch(_\d+)?\.dx11\.mvgl$/.test(f)).sort(),
  ...files.filter((f) => /^addcont_\d+\.dx11\.mvgl$/.test(f)).sort(),
];

/** "<prefix>NNN" -> { archive, path }, the last archive wins */
const sources = new Map();
for (const archive of archives) {
  for (const f of listMvglFiles(join(gameData, archive))) {
    const m = /(?:^|\/)(ui_icon_(?:type|skill)_\d+)\.img$/.exec(f.path);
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
mkdirSync(rawDir, { recursive: true });
for (const set of SETS) {
  const outDir = join(iconDir, set.folder);
  mkdirSync(outDir, { recursive: true });
  for (const [name, src] of sources) {
    if (!name.startsWith(set.prefix)) continue;
    const nnn = name.slice(set.prefix.length);
    const targets = Object.entries(set.icons).filter(([, n]) => n === nnn).map(([id]) => join(outDir, `${id}.png`));
    if (all) targets.push(join(outDir, `raw_${nnn}.png`));
    if (targets.length) jobs.push({ kind: 'icon', raw: join(rawDir, `${name}.img`), target: targets, src });
  }
  const missing = Object.values(set.icons).filter((n) => !sources.has(set.prefix + n));
  if (missing.length) console.warn(`Not in the game files: ${missing.map((n) => set.prefix + n).join(', ')}`);
}

for (const j of jobs) {
  if (!force && existsSync(j.raw)) continue;
  await run(exe, ['--game=dsts', '--mode=unpack-mvgl-file', '-i', join(gameData, j.src.archive), '-o', j.raw, '--file', j.src.path]);
}
const python = process.env.PYTHON ?? 'python';
// -P: don't put the script's or current folder on the import path
process.stdout.write(await run(python, ['-P', join(ROOT, 'pipeline', 'images.py')], JSON.stringify(jobs)));

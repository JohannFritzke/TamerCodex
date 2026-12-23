// Step 1: extracts the game's data and text tables to CSV in data/raw/<layer>/.
//
// Layers are found automatically in the game folder, so a new DLC or patch only needs this script run again:
//   base        app_0.dx11.mvgl        + app_textNN.dx11.mvgl
//   patch       patch.dx11.mvgl        + patch_textNN.dx11.mvgl
//   addcont_NN  addcont_NN.dx11.mvgl   + addcont_NN_textNN.dx11.mvgl   (one per installed DLC)
//
// Usage: node pipeline/extract.mjs [--only=addcont_01]
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { config, paths } from './config.mjs';
import { listMvglFiles } from './lib/mvgl.mjs';

const exe = join(paths.tools, 'MVGLToolsCLI.exe');
if (!existsSync(exe)) {
  console.error('MVGLTools not found. Run: npm run setup');
  process.exit(1);
}
const gameData = resolve(config.gameDataPath);
if (!existsSync(join(gameData, 'app_0.dx11.mvgl'))) {
  console.error(`Game data not found in ${gameData}. Set gameDataPath in pipeline/config.local.json`);
  process.exit(1);
}
const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7);

function discoverLayers() {
  const files = readdirSync(gameData);
  const layers = [{ id: 'base', data: 'app_0.dx11.mvgl', textPrefix: 'app_text' }];
  for (const f of files.filter((f) => /^patch(_\d+)?\.dx11\.mvgl$/.test(f)).sort()) {
    const id = f.replace('.dx11.mvgl', '');
    layers.push({ id, data: f, textPrefix: `${id}_text` });
  }
  for (const f of files.filter((f) => /^addcont_\d+\.dx11\.mvgl$/.test(f)).sort()) {
    const id = f.replace('.dx11.mvgl', '');
    layers.push({ id, data: f, textPrefix: `${id}_text` });
  }
  return layers;
}

function run(args) {
  return new Promise((ok, fail) => {
    const p = spawn(exe, ['--game=dsts', ...args], { cwd: paths.tools, stdio: ['ignore', 'pipe', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => (err += d));
    p.on('close', (code) => (code === 0 ? ok() : fail(new Error(`MVGLTools ${args.join(' ')} -> ${code}: ${err}`))));
  });
}

async function pool(items, size, fn) {
  let next = 0;
  await Promise.all(Array.from({ length: size }, async () => {
    while (next < items.length) await fn(items[next++]);
  }));
}

const tableName = (path) => path.split('/').pop().replace(/\.mbe$/, '');
const skip = (path) => config.skipTables.some((re) => re.test(tableName(path)));

// Pulls the chosen .mbe files out of an archive and converts them to CSV in outDir.
async function extractTables(archive, filter, outDir) {
  const archivePath = join(gameData, archive);
  if (!existsSync(archivePath)) return 0;
  const wanted = listMvglFiles(archivePath).filter((f) => f.ext === 'mbe' && filter(f.path));
  if (!wanted.length) return 0;

  const tmp = join(paths.raw, '.tmp', archive);
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });
  await pool(wanted, 8, (f) =>
    run(['--mode=unpack-mvgl-file', '-i', archivePath, '-o', join(tmp, tableName(f.path) + '.mbe'), '--file', f.path]));

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  await run(['--mode=unpack-mbe-dir', '-i', tmp, '-o', outDir]);
  rmSync(tmp, { recursive: true, force: true });
  return wanted.length;
}

function readBuildId() {
  const acf = join(gameData, '..', '..', '..', 'appmanifest_1984270.acf');
  if (!existsSync(acf)) return null;
  return readFileSync(acf, 'utf8').match(/"buildid"\s+"(\d+)"/)?.[1] ?? null;
}

const layers = discoverLayers().filter((l) => !only || l.id === only);
const manifest = { extractedAt: new Date().toISOString(), steamBuildId: readBuildId(), layers: [] };

for (const layer of layers) {
  const out = join(paths.raw, layer.id);
  const count = await extractTables(layer.data, (p) => p.startsWith('data/') && !skip(p), join(out, 'data'));
  const text = {};
  for (const [lang, code] of Object.entries(config.languages)) {
    text[lang] = await extractTables(`${layer.textPrefix}${code}.dx11.mvgl`, (p) => p.startsWith('text/'), join(out, 'text', lang));
  }
  manifest.layers.push({ id: layer.id, archive: layer.data, dataTables: count, textTables: text });
  console.log(`${layer.id.padEnd(12)} data: ${String(count).padStart(4)}  text: ${JSON.stringify(text)}`);
}
rmSync(join(paths.raw, '.tmp'), { recursive: true, force: true });

if (!only) writeFileSync(join(paths.raw, 'manifest.json'), JSON.stringify(manifest, null, 2));

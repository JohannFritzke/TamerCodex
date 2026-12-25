// Shrinks the animated WebPs recorded in the DSTS Model Viewer (https://nuffle.me/dsts-viewer,
// Screenshot > Recording: Animation, format .webp, other settings at their defaults) for the site.
// The recordings hold 3 loops at 60 fps; the site keeps 1 loop at 30 fps, at the recorded
// resolution (only those taller than MAX_HEIGHT are scaled down). The page sizes each one by
// generation, so keep as many pixels as there are: scaling down here blurs them on screen.
// Output: public/digimon/anim/<slug>.webp, and data/dist/anims.json with each one's size.
//
// Usage: node pipeline/anims.mjs <folder with the recordings> [--loops=3] [--force]
// The recordings are named as the viewer names them (data/manual/nuffle.json maps our slugs to
// those). Ones already made are skipped unless --force is given.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

import sharp from 'sharp';

import { paths, ROOT } from './config.mjs';

const args = process.argv.slice(2);
const inDir = args.find((a) => !a.startsWith('--'));
if (!inDir) throw new Error('Usage: node pipeline/anims.mjs <folder with .webp recordings> [--loops=3]');
const loops = Number(args.find((a) => a.startsWith('--loops='))?.split('=')[1] ?? 3);
const MAX_HEIGHT = 600;
const STEP = 2; // keep every 2nd frame: 60 -> 30 fps
const outDir = join(ROOT, 'public', 'digimon', 'anim');
mkdirSync(outDir, { recursive: true });

// slug -> [width, height] of every animation made so far
const indexPath = join(paths.dist, 'anims.json');
const index = existsSync(indexPath) ? JSON.parse(readFileSync(indexPath, 'utf8')) : {};

// viewer name -> our slug
const ourSlug = Object.fromEntries(
  Object.entries(JSON.parse(readFileSync(join(paths.manual, 'nuffle.json'), 'utf8'))).map(([ours, theirs]) => [theirs, ours]),
);
const force = process.argv.includes('--force');

for (const file of readdirSync(inDir).filter((f) => f.endsWith('.webp'))) {
  const src = join(inDir, file);
  const slug = ourSlug[basename(file, '.webp')];
  if (!slug) {
    console.warn(`${file}: not a Digimon of ours, skipped`);
    continue;
  }
  const out = join(outDir, `${slug}.webp`);
  if (!force && index[slug] && existsSync(out)) continue;
  const meta = await sharp(src, { animated: true }).metadata();
  const pages = meta.pages ?? 1;
  const perLoop = Math.max(1, Math.round(pages / loops));
  const height = meta.pageHeight ?? meta.height;
  const scale = Math.min(1, MAX_HEIGHT / height);
  const width = Math.round(meta.width * scale);
  const h = Math.round(height * scale);

  const frames = [];
  const delays = [];
  for (let i = 0; i < perLoop; i += STEP) {
    frames.push(await sharp(src, { page: i, pages: 1 }).resize(width, h).png().toBuffer());
    delays.push((meta.delay ?? []).slice(i, i + STEP).reduce((a, b) => a + b, 0) || 33);
  }

  await sharp(frames, { join: { animated: true } })
    .webp({ quality: 82, effort: 4, loop: 0, delay: delays })
    .toFile(out);
  const mb = (p) => (statSync(p).size / 1e6).toFixed(2);
  console.log(`${slug}: ${mb(src)} MB -> ${mb(out)} MB (${frames.length} frames, ${width}x${h})`);
  index[slug] = [width, h];
}
writeFileSync(indexPath, JSON.stringify(index) + '\n');

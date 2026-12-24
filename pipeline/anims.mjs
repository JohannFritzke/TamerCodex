// Shrinks the animated WebPs recorded in the DSTS Model Viewer (https://nuffle.me/dsts-viewer,
// Screenshot > Recording: Animation, format .webp, other settings at their defaults) for the site.
// The recordings hold 3 loops at 60 fps; the site keeps 1 loop at 30 fps, at the recorded
// resolution (only those taller than MAX_HEIGHT are scaled down). The page sizes each one by
// generation, so keep as many pixels as there are: scaling down here blurs them on screen.
// Output: public/digimon/anim/<slug>.webp, and data/dist/anims.json with each one's size.
//
// Usage: node pipeline/anims.mjs <folder with <slug>.webp recordings> [--loops=3]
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

for (const file of readdirSync(inDir).filter((f) => f.endsWith('.webp'))) {
  const src = join(inDir, file);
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

  const out = join(outDir, file);
  await sharp(frames, { join: { animated: true } })
    .webp({ quality: 82, effort: 4, loop: 0, delay: delays })
    .toFile(out);
  const mb = (p) => (statSync(p).size / 1e6).toFixed(2);
  console.log(`${basename(file)}: ${mb(src)} MB -> ${mb(out)} MB (${frames.length} frames, ${width}x${h})`);
  index[basename(file, '.webp')] = [width, h];
}
writeFileSync(indexPath, JSON.stringify(index) + '\n');

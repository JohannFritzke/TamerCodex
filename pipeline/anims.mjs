// Prepares the animated WebPs recorded in the DSTS Model Viewer (https://nuffle.me/dsts-viewer,
// Screenshot > Recording: Animation, format .webp, other settings at their defaults) for the site,
// keeping the picture exactly as recorded: no frame is decoded or compressed again.
//
// A recording holds 3 loops at 60 fps, and every frame is a whole picture of its own (full canvas,
// no blending with the frame before). So the site's file is cut out of it byte for byte: the first
// loop, every 2nd frame (60 -> 30 fps, each kept frame showing twice as long). The first frame is
// also saved alone as a still, shown at once while the animation loads.
// A recording whose frames depend on each other can't be cut that way: it is rebuilt losslessly
// with sharp instead (same pixels, bigger file), and the log says so.
//
// Output: public/digimon/anim/<slug>.webp, public/digimon/anim/poster/<slug>.webp,
// and data/dist/anims.json with each one's size.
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
if (!inDir) throw new Error('Usage: node pipeline/anims.mjs <folder with .webp recordings> [--loops=3] [--force]');
const loops = Number(args.find((a) => a.startsWith('--loops='))?.split('=')[1] ?? 3);
const force = args.includes('--force');
const STEP = 2; // keep every 2nd frame: 60 -> 30 fps
const outDir = join(ROOT, 'public', 'digimon', 'anim');
const posterDir = join(outDir, 'poster');
mkdirSync(posterDir, { recursive: true });

// slug -> [width, height] of every animation made so far
const indexPath = join(paths.dist, 'anims.json');
const index = existsSync(indexPath) ? JSON.parse(readFileSync(indexPath, 'utf8')) : {};

// viewer name -> our slug
const ourSlug = Object.fromEntries(
  Object.entries(JSON.parse(readFileSync(join(paths.manual, 'nuffle.json'), 'utf8'))).map(([ours, theirs]) => [theirs, ours]),
);

const mb = (p) => (statSync(p).size / 1e6).toFixed(2);
let done = 0;
for (const file of readdirSync(inDir).filter((f) => f.endsWith('.webp'))) {
  const src = join(inDir, file);
  const slug = ourSlug[basename(file, '.webp')];
  if (!slug) {
    console.warn(`${file}: not a Digimon of ours, skipped`);
    continue;
  }
  const out = join(outDir, `${slug}.webp`);
  const poster = join(posterDir, `${slug}.webp`);
  if (!force && index[slug] && existsSync(out) && existsSync(poster)) continue;
  try {
    const { width, height, frames, how } = await prepare(src, out, poster);
    index[slug] = [width, height];
    writeFileSync(indexPath, JSON.stringify(index) + '\n');
    done++;
    console.log(`${slug}: ${mb(src)} MB -> ${mb(out)} MB + poster ${(statSync(poster).size / 1e3).toFixed(0)} KB (${frames} frames, ${width}x${height}, ${how})`);
  } catch (e) {
    console.warn(`${file}: failed, skipped (${e.message})`);
  }
}
console.log(`${done} made, ${Object.keys(index).length} in the index`);

// ---- WebP container (RIFF) ----

/** Splits a RIFF body into its chunks: { id, data } */
function chunksOf(buf, start, end) {
  const out = [];
  for (let o = start; o + 8 <= end; ) {
    const id = buf.toString('ascii', o, o + 4);
    const size = buf.readUInt32LE(o + 4);
    if (o + 8 + size > end) throw new Error(`broken ${id} chunk`);
    out.push({ id, data: buf.subarray(o + 8, o + 8 + size) });
    o += 8 + size + (size & 1);
  }
  return out;
}

function chunk(id, data) {
  const head = Buffer.alloc(8);
  head.write(id, 0, 'ascii');
  head.writeUInt32LE(data.length, 4);
  return data.length & 1 ? [head, data, Buffer.alloc(1)] : [head, data];
}

function riff(chunks) {
  const body = Buffer.concat(chunks.flatMap((c) => chunk(c.id, c.data)));
  const head = Buffer.alloc(12);
  head.write('RIFF', 0, 'ascii');
  head.writeUInt32LE(body.length + 4, 4);
  head.write('WEBP', 8, 'ascii');
  return Buffer.concat([head, body]);
}

function u24(b, o) {
  return b.readUIntLE(o, 3);
}
function vp8x(flags, width, height) {
  const d = Buffer.alloc(10);
  d[0] = flags;
  d.writeUIntLE(width - 1, 4, 3);
  d.writeUIntLE(height - 1, 7, 3);
  return d;
}

/**
 * Cuts one recording into the site's animation and poster, copying the frames' bytes.
 * Falls back to a lossless rebuild if its frames are not whole pictures of their own.
 */
async function prepare(src, out, poster) {
  const buf = readFileSync(src);
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') throw new Error('not a WebP');
  const chunks = chunksOf(buf, 12, Math.min(buf.length, 8 + buf.readUInt32LE(4)));
  const head = chunks.find((c) => c.id === 'VP8X');
  const anim = chunks.find((c) => c.id === 'ANIM');
  const frames = chunks.filter((c) => c.id === 'ANMF');
  if (!head || !anim || !frames.length) throw new Error('not an animated WebP');
  const width = u24(head.data, 4) + 1;
  const height = u24(head.data, 7) + 1;

  const perLoop = Math.max(1, Math.round(frames.length / loops));
  const parsed = frames.slice(0, perLoop).map((f) => ({
    x: u24(f.data, 0) * 2,
    y: u24(f.data, 3) * 2,
    w: u24(f.data, 6) + 1,
    h: u24(f.data, 9) + 1,
    duration: u24(f.data, 12),
    flags: f.data[15],
    image: f.data.subarray(16),
  }));
  // A whole picture: covers the canvas and doesn't blend with the frame before (flag bit 1 = no blend)
  const whole = (p) => p.x === 0 && p.y === 0 && p.w === width && p.h === height && (p.flags & 2) !== 0;

  if (!parsed.every(whole)) return { ...(await rebuildLossless(src, out, poster, perLoop)), how: 'rebuilt lossless' };

  // Animation: every STEP-th frame of the first loop, lasting as long as the frames it stands for
  const kept = [];
  for (let i = 0; i < parsed.length; i += STEP) {
    const p = parsed[i];
    const duration = parsed.slice(i, i + STEP).reduce((a, q) => a + q.duration, 0) || 33;
    const d = Buffer.from(frames[i].data.subarray(0, 16));
    d.writeUIntLE(Math.min(duration, 0xffffff), 12, 3);
    kept.push({ id: 'ANMF', data: Buffer.concat([d, p.image]) });
  }
  const loop = Buffer.from(anim.data);
  loop.writeUInt16LE(0, 4); // loop forever
  // VP8X flags: animation (0x02) and alpha (0x10), as in the recording; no ICC/EXIF/XMP carried over
  writeFileSync(out, riff([{ id: 'VP8X', data: vp8x(head.data[0] & 0x12, width, height) }, { id: 'ANIM', data: loop }, ...kept]));

  // Poster: the first frame's image chunks (ALPH + VP8, or VP8L) as a still
  const image = chunksOf(parsed[0].image, 0, parsed[0].image.length);
  const hasAlpha = image.some((c) => c.id === 'ALPH' || c.id === 'VP8L');
  writeFileSync(poster, riff([{ id: 'VP8X', data: vp8x(hasAlpha ? 0x10 : 0, width, height) }, ...image]));

  return { width, height, frames: kept.length, how: 'cut, same bytes' };
}

/** Same pixels, compressed losslessly: for recordings whose frames depend on the one before */
async function rebuildLossless(src, out, poster, perLoop) {
  const limit = { limitInputPixels: 4e9 };
  const meta = await sharp(src, { animated: true, ...limit }).metadata();
  const pics = [];
  const delays = [];
  for (let i = 0; i < perLoop; i += STEP) {
    pics.push(await sharp(src, { page: i, pages: 1, ...limit }).png().toBuffer());
    delays.push((meta.delay ?? []).slice(i, i + STEP).reduce((a, b) => a + b, 0) || 33);
  }
  await sharp(pics, { join: { animated: true } }).webp({ lossless: true, loop: 0, delay: delays }).toFile(out);
  await sharp(pics[0]).webp({ lossless: true }).toFile(poster);
  return { width: meta.width, height: meta.pageHeight ?? meta.height, frames: pics.length };
}

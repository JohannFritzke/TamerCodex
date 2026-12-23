// Loads the extracted tables and merges the layers (base -> patch -> addcont_NN) into one view.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseMbeCsv } from './csv.mjs';

// "digimon_status_dlc01.mbe" -> "digimon_status"; "hex_digistar_training_dlc1.mbe" -> "hex_digistar_training"
const baseTable = (dir) => dir.replace(/\.mbe$/, '').replace(/_dlc\d+$/, '');
// The DLC that introduced a row. Base and patch rows count as the base game.
const packOf = (layer) => (layer.startsWith('addcont_') ? layer : 'base');

export function loadLayers(rawDir) {
  const manifestPath = join(rawDir, 'manifest.json');
  if (!existsSync(manifestPath)) throw new Error('data/raw/manifest.json not found. Run: npm run extract');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const order = manifest.layers.map((l) => l.id);

  // tables["digimon_status/000_digimon_status_data"] = Map(id -> { row, layer, pack })
  const tables = {};
  // text[lang]["char_name"] = Map(key -> string)
  const text = {};

  const mergeDir = (dir, layer, onSheet) => {
    if (!existsSync(dir)) return;
    for (const tableDir of readdirSync(dir)) {
      const name = baseTable(tableDir);
      for (const sheet of readdirSync(join(dir, tableDir))) {
        const parsed = parseMbeCsv(readFileSync(join(dir, tableDir, sheet), 'utf8'));
        onSheet(name, sheet.replace(/\.csv$/, ''), parsed, layer);
      }
    }
  };

  for (const layer of order) {
    mergeDir(join(rawDir, layer, 'data'), layer, (name, sheet, { columns, rows }) => {
      const key = `${name}/${sheet}`;
      const t = (tables[key] ??= { columns, rows: new Map() });
      // Tables without a unique id in column 0 (rare) keep every row.
      for (const row of rows) {
        const prev = t.rows.get(row[0]);
        // A row keeps the pack that first introduced it, even when a later layer replaces it.
        t.rows.set(row[0], { row, layer, pack: prev?.pack ?? packOf(layer) });
      }
    });
    const textDir = join(rawDir, layer, 'text');
    if (!existsSync(textDir)) continue;
    for (const lang of readdirSync(textDir)) {
      mergeDir(join(textDir, lang), layer, (name, _sheet, { rows }) => {
        const t = ((text[lang] ??= {})[name] ??= new Map());
        for (const [k, v] of rows) t.set(k, v);
      });
    }
  }
  return { manifest, tables, text };
}

// Strips the game's inline markup ({is28}{image(...)}, {fc9 ...}) and line wrapping.
export function cleanText(s, { keepLines = false, keepPlaceholders = false } = {}) {
  if (s == null) return null;
  let out = s.replace(/\{is\d+\}\{image\([^)]*\)\}\s*/g, '').replace(/\{image\([^)]*\)\}/g, '');
  // {fc9 text} -> text (colour tags), repeated for nesting
  for (let i = 0; i < 3; i++) out = out.replace(/\{fc\d+\s?([^{}]*)\}/g, '$1');
  // {d0}/{n0} are value placeholders (kept in templates); the rest are control tags
  out = out.replace(keepPlaceholders ? /\{(?![dn]\d\})[a-z]+\d*\}/g : /\{[a-z]+\d*\}/g, '');
  if (!keepLines) out = out.replace(/\s*\n\s*/g, ' ');
  return out.trim();
}

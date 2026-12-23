// Shared paths and settings. Override per machine in pipeline/config.local.json (gitignored).
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const defaults = {
  // Folder with app_0.dx11.mvgl, patch.dx11.mvgl, addcont_XX.dx11.mvgl...
  gameDataPath: 'C:/Program Files (x86)/Steam/steamapps/common/Digimon Story Time Stranger/gamedata',
  mvglToolsVersion: 'v2.2.0',
  // Game text language suffix (app_textNN). 00 ja, 01 en, 02 fr, 03 es, 04 de, 05 it, 07 pt, 09 ko, 10 zh-Hant, 11 zh-Hans, 30 es-419
  languages: { pt: '07', en: '01', ja: '00' },
  // Data tables we never need for the site (map scripting, cameras, models...).
  skipTables: [
    /^field_(battle|gimmick|mob|npc|talk|anime|object|treasure)/, /^subtitle_/, /^(aim_|anim_|bone_|model_|lod|cam|battle_camera|battle_effect|battle_direction|bgm_|fix_front)/,
  ],
};

const localPath = join(ROOT, 'pipeline', 'config.local.json');
const local = existsSync(localPath) ? JSON.parse(readFileSync(localPath, 'utf8')) : {};

export const config = { ...defaults, ...local };
export const paths = {
  tools: join(ROOT, 'tools', 'mvgltools'),
  raw: join(ROOT, 'data', 'raw'),
  manual: join(ROOT, 'data', 'manual'),
  dist: join(ROOT, 'data', 'dist'),
  schema: join(ROOT, 'pipeline', 'schema'),
};

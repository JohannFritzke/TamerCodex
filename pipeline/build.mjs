// Step 2: turns data/raw (extracted from the game) + data/manual (packs we can't extract) into data/dist/*.json for the site.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { config, paths } from './config.mjs';
import { describeSkill } from './lib/describe.mjs';
import { cleanText, loadLayers } from './lib/layers.mjs';

const schema = JSON.parse(readFileSync(join(paths.schema, 'columns.json'), 'utf8'));
const packs = JSON.parse(readFileSync(join(paths.schema, '..', 'packs.json'), 'utf8'));
delete packs.$comment;
const { manifest, tables, text } = loadLayers(paths.raw);
const langs = Object.keys(config.languages);

const table = (name) => {
  const t = tables[schema[name].table];
  if (!t) throw new Error(`Table ${schema[name].table} not extracted`);
  return t;
};
const f = (name) => schema[name].fields;
const int = (v) => (v === '' || v == null ? null : Number(v));

// Localized text: { pt, en, ja } from a text table, or null if no language has it.
function loc(tableName, key, opts) {
  const out = {};
  for (const lang of langs) {
    const v = text[lang]?.[tableName]?.get(String(key));
    if (v != null && v !== '') out[lang] = cleanText(v, opts);
  }
  return Object.keys(out).length ? out : null;
}

// ---------- lookups ----------
const lookupFrom = (tableName, ids, keyOf = (id) => id) =>
  Object.fromEntries(ids.map((id) => [id, loc(tableName, keyOf(id))]).filter(([, v]) => v));

const ELEMENT_IDS = { null: 0, fire: 1, ice: 2, plant: 3, water: 4, electric: 5, steel: 6, wind: 7, earth: 8, light: 9, dark: 10 };
const STAT_KEYS = ['hp', 'sp', 'atk', 'def', 'int', 'spi', 'spd'];
const range = (n) => Array.from({ length: n }, (_, i) => i);

const lookups = {
  generations: lookupFrom('generation_name', range(15)),
  attributes: lookupFrom('digimon_type', range(7), (id) => 100 + id),
  elements: Object.fromEntries(Object.entries(ELEMENT_IDS).map(([k, id]) => [k, loc('element', 100 + id)])),
  traits: lookupFrom('digimon_class_name', range(42)),
  personalities: lookupFrom('personality_name', range(17)),
  stats: Object.fromEntries(STAT_KEYS.map((k, i) => [k, loc('status_name', i)])),
  resistanceMultipliers: f('digimon_status').resistances.values,
  // Skill target ("[Target: 1 enemy]"), ids 1-13 of skill_auto_explanation
  targets: Object.fromEntries(range(14).map((i) => [i, loc('skill_auto_explanation', i)]).filter(([, v]) => v)),
  buffs: {}, // filled after the skills are read
  // The game's description templates ({d0}, {n0} = values), used for conditions and special mechanics
  skillTemplates: Object.fromEntries(range(120).map((i) => [i, loc('skill_auto_explanation', i, { keepPlaceholders: true })]).filter(([, v]) => v)),
};

// ---------- skills ----------
const skillTable = table('battle_skill');
const sf = f('battle_skill');
const elementKey = (id) => Object.keys(ELEMENT_IDS).find((k) => ELEMENT_IDS[k] === id) ?? null;
const DAMAGE_KINDS = new Set(['physical', 'magic', 'speed', 'fixed', 'hpPercent', 'crossArt']);

// Effect sets (buff_set): up to 11 entries of [buff, chance %, value %, turns].
const bf = f('buff_set').entries;
const buffSets = new Map();
for (const { row } of table('buff_set').rows.values()) {
  const entries = [];
  for (let i = 0; i < bf.count; i++) {
    const c = bf.start + i * bf.stride;
    const buff = int(row[c]);
    if (!(buff > 0)) continue;
    entries.push({ buff, chance: int(row[c + 1]), value: int(row[c + 2]), turns: int(row[c + 3]) || 3 });
  }
  buffSets.set(int(row[0]), entries);
}
const usedBuffs = new Set();
// col 52 = target state that raises the damage ("If target is affected by..."), col 54 = main effect
const SLOT = { 52: 'condition', 54: 'main' };

const skills = new Map();
for (const { row, pack } of skillTable.rows.values()) {
  const id = int(row[sf.id.col]);
  const kind = sf.kind.values[row[sf.kind.col]] ?? `unknown_${row[sf.kind.col]}`;
  const isDamage = DAMAGE_KINDS.has(kind);
  const trait = int(row[sf.traitBonus.col]);
  const effects = sf.effects.cols.flatMap((c, slot) =>
    (buffSets.get(int(row[c])) ?? []).map((e) => (usedBuffs.add(e.buff), { slot: SLOT[c] ?? `extra${slot}`, ...e })));
  skills.set(id, {
    id,
    pack,
    name: loc('skill_name', id),
    description: loc('skill_explanation', id),
    kind,
    target: int(row[sf.target.col]),
    element: isDamage ? elementKey(int(row[sf.element.col])) : null,
    power: isDamage ? int(row[sf.power.col]) : null,
    hits: isDamage ? { min: int(row[sf.hits.cols.min]), max: int(row[sf.hits.cols.max]) } : null,
    traitBonus: trait > 0 ? trait : null,
    spCost: int(row[sf.spCost.col]),
    accuracy: int(row[sf.accuracy.col]),
    critRate: int(row[sf.critRate.col]),
    effects,
    // Mechanics outside the effect sets (see schema battle_skill.special/recoil/damageScaling/conditional)
    drain: int(row[sf.drain.cols.hp]) || int(row[sf.drain.cols.sp])
      ? { hp: int(row[sf.drain.cols.hp]), sp: int(row[sf.drain.cols.sp]) }
      : null,
    recoil: int(row[sf.recoil.col]) === 100 ? 'ko' : int(row[sf.recoil.col]) || null,
    special: sf.special.values[row[sf.special.col]] ?? (int(row[sf.special.col]) ? `unknown_${row[sf.special.col]}` : null),
    damageScaling: int(row[sf.damageScaling.col]) || null,
    conditional: int(row[sf.conditional.cols.when])
      ? {
          when: int(row[sf.conditional.cols.when]),
          param: int(row[sf.conditional.cols.param]),
          then: int(row[sf.conditional.cols.then]),
          value: int(row[sf.conditional.cols.value]),
        }
      : null,
  });
}

for (const b of [...usedBuffs].sort((a, b) => a - b)) lookups.buffs[b] = loc('buff_name', b);

// ---------- growth curves ----------
// growth[type][level - 1] = stats gained on reaching that level (level 1 = 0).
const growth = {};
for (const [key, t] of Object.entries(tables)) {
  const m = key.match(/^digimon_growth\/\d+_digimon_growth_(\d+)$/);
  if (!m) continue;
  growth[m[1]] = [...t.rows.values()]
    .map(({ row }) => row.map(Number))
    .sort((a, b) => a[0] - b[0])
    .map(([, ...v]) => Object.fromEntries(STAT_KEYS.map((k, i) => [k, v[i]])));
}

// ---------- evolution ----------
const ef = f('evolution_condition');
const conditions = new Map();
for (const { row } of table('evolution_condition').rows.values()) {
  conditions.set(int(row[ef.id.col]), {
    agentRank: int(row[ef.agentRank.col]),
    minStats: Object.fromEntries(Object.entries(ef.minStats.cols).map(([k, c]) => [k, int(row[c])]).filter(([, v]) => v > 0)),
    jogress: ef.jogress.cols.map((c) => int(row[c])).filter((v) => v > 0),
  });
}
const evoTo = new Map();
const evoFrom = new Map();
const tf = f('evolution_to');
for (const { row } of table('evolution_to').rows.values()) {
  const from = int(row[tf.from.col]);
  const to = int(row[tf.to.col]);
  if (!(from > 0 && to > 0)) continue;
  (evoTo.get(from) ?? evoTo.set(from, []).get(from)).push(to);
  (evoFrom.get(to) ?? evoFrom.set(to, []).get(to)).push(from);
}
const chrono = new Map();
for (const { row } of table('chronodevolution').rows.values()) {
  chrono.set(int(row[0]), f('chronodevolution').targets.cols.map((c) => int(row[c])).filter((v) => v > 0));
}

// ---------- digimon ----------
const df = f('digimon_status');
const hex = (n) => n.toString(16).padStart(2, '0');
const all = [];
for (const { row, pack } of table('digimon_status').rows.values()) {
  const id = int(row[df.id.col]);
  const key = row[df.key.col];
  const [r, g, b] = df.color.cols.map((c) => int(row[c]));
  all.push({
    id,
    key: key.replace(/^char_/, ''),
    fieldGuide: int(row[df.fieldGuide.col]),
    enemyOnly: int(row[df.enemyOnly.col]) === 1,
    pack,
    name: loc('char_name', key),
    profile: loc('digimon_profile', `digimon_${String(id).padStart(4, '0')}_profile`),
    generation: int(row[df.generation.col]),
    attribute: int(row[df.attribute.col]),
    traits: df.traits.cols.map((c, i) => (row[c] === 'true' || row[c] === '1' ? i : null)).filter((v) => v !== null),
    defaultPersonality: int(row[df.defaultPersonality.col]) || null,
    growthType: int(row[df.growthType.col]) || null,
    baseStats: Object.fromEntries(Object.entries(df.baseStats.cols).map(([k, c]) => [k, int(row[c])])),
    resistances: Object.fromEntries(Object.entries(df.resistances.cols).map(([k, c]) => [k, df.resistances.values[row[c]] ?? null])),
    signatureSkills: df.signatureSkills.slots.map(([s, t]) => ({ id: int(row[s]), tier: int(row[t]) })).filter((s) => s.id > 0),
    learnedSkills: df.learnedSkills.slots.map(([s, l]) => ({ id: int(row[s]), level: int(row[l]) })).filter((s) => s.id > 0),
    color: [r, g, b].every((v) => v >= 0) ? `#${hex(r)}${hex(g)}${hex(b)}` : null,
    sortOrder: int(row[df.sortOrder.col]),
  });
}

// Playable = in the Field Guide and not a boss variant.
const playable = all.filter((d) => !d.enemyOnly && d.fieldGuide > 0);
const playableIds = new Set(playable.map((d) => d.id));
for (const d of playable) {
  delete d.enemyOnly;
  d.evolvesTo = [...new Set(evoTo.get(d.id) ?? [])].filter((x) => playableIds.has(x));
  d.evolvesFrom = [...new Set(evoFrom.get(d.id) ?? [])].filter((x) => playableIds.has(x));
  d.evolutionRequirements = conditions.get(d.id) ?? null;
  d.chronodevolution = (chrono.get(d.id) ?? []).filter((x) => playableIds.has(x) && x !== d.id);
  // Level 99 = base + sum of the growth curve (no personality, training or Agent Skills).
  // Checked: x1.75 (Agent Skills maxed) gives Game8's values exactly for DEF/INT/SPI/SPD.
  const curve = growth[d.growthType];
  d.stats99 = curve
    ? Object.fromEntries(STAT_KEYS.map((k) => [k, d.baseStats[k] + curve.reduce((a, lv) => a + lv[k], 0)]))
    : null;
}

// ---------- manual packs (DLC we can't extract) ----------
const extractedPacks = new Set(playable.map((d) => d.pack));
for (const pack of existsSync(paths.manual) ? readdirSync(paths.manual) : []) {
  if (extractedPacks.has(pack)) {
    console.log(`manual/${pack} skipped: this pack was extracted from the game`);
    continue;
  }
  const file = join(paths.manual, pack, 'digimon.json');
  if (!existsSync(file)) continue;
  const entries = JSON.parse(readFileSync(file, 'utf8'));
  for (const d of entries) playable.push({ ...d, pack, manual: true });
  const skillFile = join(paths.manual, pack, 'skills.json');
  if (existsSync(skillFile)) for (const s of JSON.parse(readFileSync(skillFile, 'utf8'))) skills.set(s.id, { ...s, pack, manual: true });
  extractedPacks.add(pack);
  console.log(`manual/${pack}: ${entries.length} Digimon`);
}
playable.sort((a, b) => a.fieldGuide - b.fieldGuide);

// Only the skills some Digimon uses.
const usedSkills = new Set(playable.flatMap((d) => [...d.signatureSkills, ...d.learnedSkills].map((s) => s.id)));
const skillList = [...skills.values()].filter((s) => usedSkills.has(s.id)).sort((a, b) => a.id - b.id);
for (const s of skillList) if (!s.manual) s.summary = describeSkill(s, lookups);

// ---------- packs ----------
const packCounts = Object.groupBy(playable, (d) => d.pack);
for (const p of Object.keys(packCounts)) {
  if (!packs[p]) packs[p] = { kind: 'dlc', name: { pt: p, en: p }, source: 'extracted', note: 'Not in pipeline/packs.json yet' };
}
for (const [id, p] of Object.entries(packs)) {
  p.digimonCount = packCounts[id]?.length ?? 0;
  if (p.source !== 'pending' && !extractedPacks.has(id) && p.digimonCount === 0 && p.kind === 'dlc') p.source = 'pending';
}

// ---------- write ----------
mkdirSync(paths.dist, { recursive: true });
const write = (name, data) => writeFileSync(join(paths.dist, name), JSON.stringify(data, null, 1) + '\n');
write('digimon.json', playable);
write('skills.json', skillList);
write('lookups.json', lookups);
write('growth.json', growth);
write('packs.json', packs);
write('meta.json', {
  builtAt: new Date().toISOString(),
  steamBuildId: manifest.steamBuildId,
  layers: manifest.layers.map((l) => l.id),
  languages: langs,
  counts: { digimon: playable.length, skills: skillList.length },
});

console.log(`digimon: ${playable.length}  skills: ${skillList.length}`);
for (const [id, p] of Object.entries(packs)) console.log(`  ${id.padEnd(11)} ${String(p.digimonCount).padStart(4)}  ${p.source}`);

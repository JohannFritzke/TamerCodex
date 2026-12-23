// Generates prototypes/v1/data.json (a compact version of data/dist) for the navigable prototype.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => JSON.parse(readFileSync(join(root, 'data', 'dist', f), 'utf8'));
const digimon = read('digimon.json');
const skills = read('skills.json');
const L = read('lookups.json');
const packs = read('packs.json');

const ELEMENTS = ['null', 'fire', 'water', 'ice', 'plant', 'wind', 'electric', 'earth', 'steel', 'light', 'dark'];
const STATS = ['hp', 'sp', 'atk', 'def', 'int', 'spi', 'spd'];
const two = (o) => (o ? { pt: o.pt ?? o.en, en: o.en ?? o.pt } : null);
const slug = (key) => key.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const out = {
  elements: ELEMENTS,
  stats: STATS,
  lookups: {
    generations: Object.fromEntries(Object.entries(L.generations).map(([k, v]) => [k, two(v)])),
    attributes: Object.fromEntries(Object.entries(L.attributes).map(([k, v]) => [k, two(v)])),
    elements: Object.fromEntries(ELEMENTS.map((e) => [e, two(L.elements[e])])),
    traits: Object.fromEntries(Object.entries(L.traits).map(([k, v]) => [k, two(v)])),
    stats: Object.fromEntries(STATS.map((s) => [s, two(L.stats[s])])),
    targets: Object.fromEntries(Object.entries(L.targets).map(([k, v]) => [k, two(v)])),
    buffs: Object.fromEntries(Object.entries(L.buffs).map(([k, v]) => [k, two(v)])),
    packs: Object.fromEntries(Object.entries(packs).map(([k, v]) => [k, { n: two(v.name), src: v.source, count: v.digimonCount }])),
  },
  digimon: digimon.map((d) => ({
    id: d.id,
    s: slug(d.key),
    fg: d.fieldGuide,
    pk: d.pack,
    n: { pt: d.name.pt, en: d.name.en, ja: d.name.ja },
    pr: two(d.profile),
    g: d.generation,
    a: d.attribute,
    t: d.traits,
    b: STATS.map((k) => d.baseStats[k]),
    m: d.stats99 ? STATS.map((k) => d.stats99[k]) : null,
    r: ELEMENTS.map((e) => d.resistances[e]),
    sg: d.signatureSkills.map((x) => x.id),
    ln: d.learnedSkills.map((x) => [x.id, x.level]),
    c: d.color,
    to: d.evolvesTo,
    fr: d.evolvesFrom,
    rq: d.evolutionRequirements
      ? { rank: d.evolutionRequirements.agentRank, min: d.evolutionRequirements.minStats, j: d.evolutionRequirements.jogress }
      : null,
  })),
  skills: skills.map((s) => ({
    id: s.id,
    n: two(s.name),
    d: two(s.description) ?? two(s.summary),
    k: s.kind,
    tg: s.target,
    e: s.element,
    pw: s.power,
    h: s.hits ? [s.hits.min, s.hits.max] : null,
    sp: s.spCost,
    tr: s.traitBonus,
    // effect buff ids, to infer roles (heal, buff, debuff)
    fx: s.effects.filter((e) => e.slot === 'main').map((e) => e.buff),
    rv: s.special === 'revive' ? 1 : 0,
  })),
};

const file = join(root, 'prototypes', 'v1', 'data.json');
writeFileSync(file, JSON.stringify(out));
console.log(`${file}: ${(JSON.stringify(out).length / 1024).toFixed(0)} KB, ${out.digimon.length} Digimon, ${out.skills.length} skills`);

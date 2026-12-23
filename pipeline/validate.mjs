// Step 3: checks data/dist against the game's own text.
// Skills that have a written description ("[Target: 1 enemy] Performs Fire physical attack at power 35 x 2 hits")
// serve as an answer key for the decoded columns. If a patch changes the table layout, this fails.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { paths } from './config.mjs';

const read = (name) => JSON.parse(readFileSync(join(paths.dist, name), 'utf8'));
const digimon = read('digimon.json');
const skills = read('skills.json');
const lookups = read('lookups.json');

const results = [];
const check = (name, total, failures) => results.push({ name, total, failures });

// ---- skills vs. their English description ----
const elementByName = Object.fromEntries(Object.entries(lookups.elements).map(([k, v]) => [v?.en, k]));
const targetByText = Object.fromEntries(Object.entries(lookups.targets).map(([id, v]) => [v?.en, Number(id)]));
const traitName = (id) => lookups.traits[id]?.en?.replace(/^Digimon\s*/, '');

const fails = { target: [], attack: [], trait: [], effects: [] };
let nTarget = 0, nAttack = 0, nTrait = 0, nEffects = 0;
for (const s of skills) {
  const d = s.description?.en;
  if (!d) continue;

  const t = d.match(/^\[Target: [^\]]+\]/);
  if (t) {
    nTarget++;
    if (targetByText[t[0]] !== s.target) fails.target.push(`${s.id} ${s.name?.en}: "${t[0]}" vs target ${s.target}`);
  }

  const a = d.match(/Performs (\w+) (physical|magic) attack at power (\d+)(?: or (\d+))?(?: x (\d+)(?:[-～](\d+))? hits)?/);
  if (a) {
    nAttack++;
    const [, el, kind, p1, p2, h1, h2] = a;
    const ok = elementByName[el] === s.element && kind === s.kind
      && [Number(p1), Number(p2 ?? p1)].includes(s.power)
      && s.hits.min === Number(h1 ?? 1) && s.hits.max === Number(h2 ?? h1 ?? 1);
    if (!ok) fails.attack.push(`${s.id} ${s.name?.en}: "${a[0]}" vs ${s.element} ${s.kind} ${s.power} x${s.hits.min}-${s.hits.max}`);
  }

  const tr = d.match(/targets with (.+?) Trait/);
  if (tr || s.traitBonus) {
    nTrait++;
    if (tr && !traitName(s.traitBonus)?.includes(tr[1])) fails.trait.push(`${s.id} ${s.name?.en}: "${tr[1]}" vs ${traitName(s.traitBonus)}`);
  }

  // "100% chance of 10% reduction to DEF/SPI for 3 turns": the main effect set must hold that value and duration.
  for (const m of d.matchAll(/(\d+)% chance of (\d+)% (?:boost|reduction) to [A-Z/]+ for (\d+) turns?/g)) {
    nEffects++;
    const [, chance, value, turns] = m.map(Number);
    if (!s.effects.some((e) => e.chance === chance && e.value === value && e.turns === turns)) {
      fails.effects.push(`${s.id} ${s.name?.en}: "${m[0]}"`);
    }
  }
}
// Generated summary vs. official description: every number and capitalized word of the official text
// (power, %, turns, elements, effects) must appear in the summary.
const gen = [];
let nGen = 0;
const tokens = (t) => new Set((t.match(/\d+|[A-Z][a-zA-Z]+/g) ?? []).filter((w) => !['Performs', 'Increased', 'If', 'Target', 'All', 'Receives', 'Causes', 'The', 'Applies', 'Removes', 'Deals', 'Recovers', 'Nullifies', 'Consumes', 'Always', 'Acts', 'Steals', 'Fully', 'Revives'].includes(w)));
for (const s of skills) {
  const d = s.description?.en;
  if (!d || !s.summary?.en || !/^\[Target/.test(d)) continue;
  nGen++;
  const have = tokens(s.summary.en);
  const missing = [...tokens(d)].filter((w) => !have.has(w));
  if (missing.length) gen.push(`${s.id} ${s.name?.en}: missing ${missing.join(', ')}`);
}

check('skill target', nTarget, fails.target);
check('skill attack (element/kind/power/hits)', nAttack, fails.attack);
check('skill trait bonus', nTrait, fails.trait);
check('skill effects (chance/value/turns)', nEffects, fails.effects);
results.push({ name: 'generated summary covers the official text', total: nGen, failures: gen, informative: true });

// ---- consistency of the Digimon ----
const ids = new Set(digimon.map((d) => d.id));
const skillIds = new Set(skills.map((s) => s.id));
const fg = digimon.map((d) => d.fieldGuide);
check('Digimon with a pt name', digimon.length, digimon.filter((d) => !d.name?.pt).map((d) => d.key));
check('unique Field Guide numbers', digimon.length, fg.filter((v, i) => fg.indexOf(v) !== i).map(String));
check('evolutions point to existing Digimon', digimon.length,
  digimon.filter((d) => [...d.evolvesTo, ...d.evolvesFrom].some((x) => !ids.has(x))).map((d) => d.key));
check('Digimon skills exist', digimon.length,
  digimon.filter((d) => [...d.signatureSkills, ...d.learnedSkills].some((s) => !skillIds.has(s.id))).map((d) => d.key));
check('resistances filled', digimon.length,
  digimon.filter((d) => Object.values(d.resistances).some((v) => v == null)).map((d) => d.key));

// ---- report ----
let failed = false;
for (const r of results) {
  const ok = r.total - r.failures.length;
  const mark = !r.failures.length ? '✓' : r.informative ? '~' : '✗';
  console.log(`${mark} ${r.name.padEnd(42)} ${ok}/${r.total}`);
  for (const f of r.failures.slice(0, 5)) console.log(`    ${f}`);
  if (r.failures.length > 5) console.log(`    ... +${r.failures.length - 5}`);
  // Tolerate up to 2% of exceptions (descriptions that don't follow the template).
  // The summary check is informative (the site shows the official description when there is one).
  if (!r.informative && r.failures.length > Math.max(1, r.total * 0.02)) failed = true;
}
if (failed) {
  console.error('\nValidation failed: the column map may be outdated (game patch?). See pipeline/schema/columns.json');
  process.exit(1);
}

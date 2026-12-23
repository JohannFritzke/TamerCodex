// Builds a short pt/en summary of a skill from its decoded data, using the game's official names and
// templates where they exist. Most skills have no written description in the game: the game assembles
// it from templates at runtime. When the game has one, the site shows the official description.

const KIND = {
  physical: { pt: 'Ataque físico', en: 'Physical attack' },
  magic: { pt: 'Ataque mágico', en: 'Magic attack' },
  speed: { pt: 'Ataque de velocidade', en: 'Speed attack' },
  fixed: { pt: 'Dano fixo', en: 'Fixed damage' },
  crossArt: { pt: 'Cross Art', en: 'Cross Art' },
};
const SPECIAL = {
  revive: { pt: 'Revive do nocaute.', en: 'Revives from KO.' },
  nullifyCompatibility: 45,
  stealStatChanges: 47,
  overheal: 48,
  consumeAllSp: 49,
};
const STATUS_MAX = 14; // buffs 2-14 are status ailments (Poison, Sleep...), with no % value

const fill = (tpl, d = []) => tpl?.replace(/\{[dn](\d)\}/g, (_, i) => d[i] ?? '').replace(/\s+/g, ' ').trim();

export function describeSkill(s, L) {
  const out = {};
  for (const lang of ['pt', 'en']) {
    const T = (id, d) => fill(L.skillTemplates[id]?.[lang], d);
    const buffName = (e) => L.buffs[e.buff]?.[lang] ?? `#${e.buff}`;
    const parts = [];

    const target = L.targets[s.target]?.[lang];
    if (target) parts.push(target);

    // damage
    if (s.kind === 'hpPercent') {
      parts.push(lang === 'pt' ? `Causa ${s.power}% de dano dos PV${hits(s, lang)}.` : `Deals ${s.power}% HP damage${hits(s, lang)}.`);
    } else if (KIND[s.kind] && s.power != null) {
      const el = s.element ? L.elements[s.element]?.[lang] : null;
      const kind = KIND[s.kind][lang];
      parts.push(lang === 'pt'
        ? `${kind}${el ? ` de ${el}` : ''} com poder ${s.power}${hits(s, lang)}.`
        : `${el ? `${el} ${kind.toLowerCase()}` : kind} at power ${s.power}${hits(s, lang)}.`);
    } else if (s.kind === 'heal') {
      parts.push(lang === 'pt' ? 'Recupera PV.' : 'Recovers HP.');
    }

    // special mechanics
    const special = SPECIAL[s.special];
    if (typeof special === 'number') parts.push(T(special));
    else if (special) parts.push(special[lang]);
    // Only the confirmed values: 7 (lower SP, lower damage) and 9-13 (no parameter). The others aren't decoded yet.
    if (s.damageScaling === 7 || (s.damageScaling >= 9 && s.damageScaling <= 13)) {
      parts.push(T(30 + s.damageScaling, [lang === 'pt' ? 'PE' : 'SP']));
    }
    if (s.drain) {
      const { hp, sp } = s.drain;
      parts.push(hp && sp ? T(32, [hp]) : hp ? T(30, [hp]) : T(31, [sp]));
    }
    if (s.power != null && s.critRate > 5) parts.push(T(29, [s.critRate]));
    if (s.recoil === 'ko') parts.push(T(34));
    else if (s.recoil) parts.push(T(33, [s.recoil]));

    const main = s.effects.filter((e) => e.slot === 'main').map((e) => effect(e, L, lang));
    const states = s.effects.filter((e) => e.slot === 'condition');

    // conditional bonus: "If target has yet to act: 25% CRT Rate."
    const c = s.conditional;
    if (c) {
      let when = null;
      if (c.when === 2) when = T(53, [states.map(buffName).join('/')]);
      else if (c.when === 3) when = T(55, [L.attributes[c.param]?.[lang] ?? c.param]);
      else if (c.when >= 5 && c.when <= 13) when = T(52 + c.when, [c.param]);
      let then = null;
      if (c.then === 1) then = T(66, [c.value]);
      else if (c.then === 2) then = T(67);
      else if (c.then === 3) then = T(68, [c.value]);
      else if (c.then === 4) then = main.splice(0).join(' ');
      if (when && then) parts.push(`${when} ${then}`);
    }

    if (s.traitBonus != null) {
      const trait = L.traits[s.traitBonus]?.[lang]?.replace(/^Digimon\s*/, '');
      parts.push(T(102, [trait]));
    }

    parts.push(...main);
    // Extra slots: chance 0 = removes the effect (e.g. "Removes status abnormalities")
    const extra = s.effects.filter((e) => e.slot.startsWith('extra'));
    const removed = extra.filter((e) => !e.chance).map(buffName);
    if (removed.length) parts.push(lang === 'pt' ? `Remove ${removed.join('/')}.` : `Removes ${removed.join('/')}.`);
    parts.push(...extra.filter((e) => e.chance).map((e) => effect(e, L, lang)));

    out[lang] = parts.filter(Boolean).join(' ');
  }
  return out;
}

function hits(s, lang) {
  if (!s.hits || s.hits.max <= 1) return '';
  const n = s.hits.min === s.hits.max ? `${s.hits.min}` : `${s.hits.min}-${s.hits.max}`;
  return lang === 'pt' ? ` x ${n} acertos` : ` x ${n} hits`;
}

function effect(e, L, lang) {
  const name = L.buffs[e.buff]?.[lang] ?? `#${e.buff}`;
  if (e.buff <= STATUS_MAX) {
    return lang === 'pt' ? `${e.chance}% de chance de causar ${name}.` : `${e.chance}% chance to apply ${name}.`;
  }
  const value = e.value ? ` ${e.value}%` : '';
  return lang === 'pt'
    ? `${e.chance}% de chance: ${name}${value} por ${e.turns} turno(s).`
    : `${e.chance}% chance: ${name}${value} for ${e.turns} turn(s).`;
}

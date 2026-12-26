import "server-only"

import type { Digimon, Skill } from "@/data/types"
import type { Locale } from "@/lib/i18n"
import type { SkillLite } from "@/lib/analysis"
import { rolesOf } from "@/lib/analysis"
import {
  getGame,
  loc,
  resistArray,
  skillIdsOf,
  slugOf,
  statArray,
} from "@/lib/game"
import type {
  DigimonCardView,
  DigimonMini,
  LookupNames,
  SkillRowView,
} from "@/lib/view-types"
import { names } from "@/lib/game"

export function lookupNames(locale: Locale): LookupNames {
  const { lookups, packs } = getGame()
  return {
    generations: names(lookups.generations, locale),
    attributes: names(lookups.attributes, locale),
    elements: names(lookups.elements, locale),
    // Short labels: "PV máximos" / "Max HP" -> "PV" / "HP"
    stats: Object.fromEntries(
      Object.entries(names(lookups.stats, locale)).map(([k, v]) => [
        k,
        v.replace(/ máximos$|^Max /, ""),
      ])
    ),
    packs: Object.fromEntries(
      Object.entries(packs).map(([k, p]) => [k, loc(p.name, locale)])
    ),
  }
}

// Builders of the small, serializable objects that pages pass to Client Components.

export const skillLite = (s: Skill): SkillLite => ({
  id: s.id,
  kind: s.kind,
  target: s.target,
  element: s.element,
  power: s.power,
  fx: s.effects.filter((e) => e.slot === "main").map((e) => e.buff),
  revive: s.special === "revive",
})

export function skillsOf(d: Digimon): Skill[] {
  const { skillById } = getGame()
  return skillIdsOf(d)
    .map((id) => skillById.get(id))
    .filter((s): s is Skill => Boolean(s))
}

export const rolesOfDigimon = (d: Digimon) =>
  rolesOf(skillsOf(d).map(skillLite), statArray(d.stats99 ?? d.baseStats)!)

export const miniOf = (d: Digimon, locale: Locale): DigimonMini => ({
  id: d.id,
  slug: slugOf(d.key),
  name: loc(d.name, locale),
  color: d.color ?? "#555555",
  gen: d.generation,
  art: getGame().images.art.has(d.id),
  icon: getGame().images.icon.has(d.id),
})

export const cardOf = (d: Digimon, locale: Locale): DigimonCardView => ({
  ...miniOf(d, locale),
  fg: d.fieldGuide,
  nameAlt: loc(d.name, locale === "pt" ? "en" : "pt"),
  attr: d.attribute,
  pack: d.pack,
  dot: getGame().images.dot.has(d.id),
  base: statArray(d.baseStats)!,
  s99: statArray(d.stats99),
  res: resistArray(d),
})

/** Official description when the game has one, else the summary built from the data */
export const skillText = (s: Skill, locale: Locale) =>
  loc(s.description, locale) || loc(s.summary, locale)

/** Target name without the "[Alvo: ...]" wrapper the game uses */
export const targetName = (s: Skill, locale: Locale) =>
  loc(getGame().lookups.targets[String(s.target)], locale).replace(
    /^\[[^:]+:\s*|\]$/g,
    ""
  )

export function skillRowOf(s: Skill, locale: Locale): SkillRowView {
  const { learners, byId } = getGame()
  const ids = learners.get(s.id) ?? []
  return {
    id: s.id,
    name: loc(s.name, locale),
    nameAlt: loc(s.name, locale === "pt" ? "en" : "pt"),
    text: skillText(s, locale),
    kind: s.kind,
    element: s.element,
    power: s.power,
    hits: s.hits ? [s.hits.min, s.hits.max] : null,
    sp: s.spCost,
    target: targetName(s, locale),
    accuracy: s.accuracy,
    crit: s.critRate,
    learners: ids,
    // The level each one learns it at; 0 for a signature skill
    learnedAt: ids.map(
      (id) => byId.get(id)?.learnedSkills.find((x) => x.id === s.id)?.level ?? 0
    ),
  }
}

import "server-only"

import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"

import type { Digimon, Lookups, Meta, Packs, Skill, Localized } from "@/data/types"
import type { Locale } from "@/lib/i18n"
import { ELEMENTS, STATS, type ElementKey, type StatKey } from "@/lib/constants"

// Game data from data/dist (built by `npm run data:build`). Read once at build time:
// every page is prerendered, so this never runs on a request.
const read = <T,>(file: string): T =>
  JSON.parse(readFileSync(join(process.cwd(), "data", "dist", file), "utf8")) as T

interface Game {
  digimon: Digimon[]
  skills: Skill[]
  lookups: Lookups
  packs: Packs
  meta: Meta
  byId: Map<number, Digimon>
  bySlug: Map<string, Digimon>
  skillById: Map<number, Skill>
  /** skill id -> ids of the Digimon that learn it (signature or by level) */
  learners: Map<number, number[]>
  /** Ids with extracted images (npm run data:images); empty when not extracted */
  images: { art: Set<number>; dot: Set<number>; icon: Set<number> }
}

let cache: Game | null = null

function readImages(): Game["images"] {
  const file = join(process.cwd(), "data", "dist", "images.json")
  if (!existsSync(file)) return { art: new Set(), dot: new Set(), icon: new Set() }
  const index = JSON.parse(readFileSync(file, "utf8")) as { art: number[]; dot: number[]; icon?: number[] }
  return { art: new Set(index.art), dot: new Set(index.dot), icon: new Set(index.icon ?? []) }
}

export function getGame(): Game {
  if (cache) return cache
  const digimon = read<Digimon[]>("digimon.json").sort((a, b) => a.fieldGuide - b.fieldGuide)
  const skills = read<Skill[]>("skills.json")
  const learners = new Map<number, number[]>()
  for (const d of digimon) {
    for (const id of skillIdsOf(d)) {
      const list = learners.get(id) ?? []
      if (!list.includes(d.id)) list.push(d.id)
      learners.set(id, list)
    }
  }
  cache = {
    digimon,
    skills,
    lookups: read<Lookups>("lookups.json"),
    packs: read<Packs>("packs.json"),
    meta: read<Meta>("meta.json"),
    images: readImages(),
    byId: new Map(digimon.map((d) => [d.id, d])),
    bySlug: new Map(digimon.map((d) => [slugOf(d.key), d])),
    skillById: new Map(skills.map((s) => [s.id, s])),
    learners,
  }
  return cache
}

/** URL slug from the game key: "OMEGAMON_ALTER_B" -> "omegamon-alter-b" */
/** URL and file name of a Digimon, from its internal key; data/manual/slugs.json fixes the odd ones */
const SLUG_FIXES: Record<string, string> = JSON.parse(
  readFileSync(join(process.cwd(), "data", "manual", "slugs.json"), "utf8")
)
export const slugOf = (key: string) =>
  SLUG_FIXES[key] ?? key.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")

/** Text in the current language, falling back to the other one */
export const loc = (value: Localized | null | undefined, locale: Locale): string =>
  value ? (value[locale] ?? value.pt ?? value.en ?? "") : ""

export const skillIdsOf = (d: Digimon) => [
  ...d.signatureSkills.map((s) => s.id),
  ...d.learnedSkills.map((s) => s.id),
]

/** Stats as an array in STATS order */
export const statArray = (stats: Record<StatKey, number> | null) =>
  stats ? STATS.map((k) => stats[k]) : null

/** Resistances as an array in ELEMENTS order */
export const resistArray = (d: Digimon) => ELEMENTS.map((e: ElementKey) => d.resistances[e])

/** Lookup table as { id: name } in the current language */
export const names = (table: Record<string, Localized>, locale: Locale) =>
  Object.fromEntries(Object.entries(table).map(([k, v]) => [k, loc(v, locale)]))

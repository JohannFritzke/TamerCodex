import "server-only"

import { readFileSync } from "node:fs"
import { join } from "node:path"

import type { Locale } from "@/lib/i18n"
import type {
  DwArea,
  DwArmor,
  DwDigimonData,
  DwFarm,
  DwFusion,
  DwMini,
  DwMove,
  DwMoveRow,
  DwSpecial,
  DwSpriteSize,
  DwTraitCategory,
  DwTraitFamily,
} from "@/lib/dwdd-types"
import { DW_STAGE_HEIGHT, dwScale, type Body } from "@/lib/dwdd-types"

// Digimon World Dawn/Dusk data from data/dist/dwdd (python pipeline/dwdd/extract.py on the user's own
// ROM). Read once at build time: every page is prerendered.
const read = <T,>(file: string): T =>
  JSON.parse(readFileSync(join(process.cwd(), "data", "dist", "dwdd", file), "utf8")) as T

interface DwGame {
  digimon: DwDigimonData[]
  moves: DwMove[]
  armor: DwArmor[]
  dna: DwFusion[]
  traits: string[]
  /** What each trait does, in the game's English and in Portuguese (data/manual/dwdd-traits-pt.json) */
  traitText: Record<Locale, string[]>
  habitats: string[]
  sprites: Record<string, DwSpriteSize>
  manual: Manual
  byId: Map<number, DwDigimonData>
  bySlug: Map<string, DwDigimonData>
}

let cache: DwGame | null = null

/** URL of a Digimon from its name: "Imperialdramon Dragon Mode(Black)" -> "imperialdramon-dragon-mode-black" */
export const dwSlug = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")

const manual = (file: string) =>
  JSON.parse(readFileSync(join(process.cwd(), "data", "manual", file), "utf8")) as Record<
    string,
    number | string
  >

/** The manual size steps (data/manual/dwdd-sizes.json) and flying heights (dwdd-air.json), by name,
 * on top of the extracted sizes */
function withSteps(sprites: Record<string, DwSpriteSize>, digimon: DwDigimonData[]) {
  const steps = manual("dwdd-sizes.json")
  const airs = manual("dwdd-air.json")
  for (const d of digimon) {
    const step = steps[d.name]
    if (typeof step === "number" && sprites[d.id]) sprites[d.id].step = step
    const air = airs[d.name]
    if (typeof air === "number" && sprites[d.id]) sprites[d.id].air = air
  }
  return sprites
}

/** A Digimon's sprite as the pages need it; boost is what the manual step does to its size */
export function spriteOf(d: DwDigimonData) {
  const s = getDw().sprites[d.id]
  const w = s?.w ?? 32
  const h = s?.h ?? 32
  const body: Body = s?.body ?? [0, 0, w, h]
  const step = s?.step ?? 0
  const base = dwScale(body, DW_STAGE_HEIGHT[d.stage].lg, 8, 500, 720)
  const boost = step ? dwScale(body, DW_STAGE_HEIGHT[d.stage].lg, 8, 500, 720, step) / base : 1
  return { w, h, body, step, boost, anims: s?.anims ?? ["idle"], air: s?.air ?? 0 }
}

interface Manual {
  hidden: string[]
  special: Record<string, { postgame: boolean; steps: Record<Locale, string[]> }>
}

/** How to get a Digimon the game data doesn't show, in the page's language */
export function specialOf(name: string, locale: Locale): DwSpecial | null {
  const s = getDw().manual.special[name]
  return s ? { postgame: s.postgame, steps: s.steps[locale] ?? s.steps.en } : null
}

/**
 * The extracted Digimon without the ones that are in the code but can't be had (data/manual/
 * dwdd-obtain.json, hidden), and without every evolution, fusion and armor that leads to them
 */
function obtainable(
  all: DwDigimonData[],
  evolutions: { armor: DwArmor[]; dna: DwFusion[] },
  manual: Manual
) {
  const out = new Set(all.filter((d) => manual.hidden.includes(d.name)).map((d) => d.id))
  const digimon = all
    .filter((d) => !out.has(d.id))
    .map((d) => ({
      ...d,
      devolvesTo: d.devolvesTo !== null && out.has(d.devolvesTo) ? null : d.devolvesTo,
      evolvesTo: d.evolvesTo.filter((e) => !out.has(e.id)),
    }))
  return {
    digimon,
    armor: evolutions.armor.filter((x) => !out.has(x.from) && !out.has(x.to)),
    dna: evolutions.dna.filter((x) => !out.has(x.a) && !out.has(x.b) && !out.has(x.to)),
  }
}

export function getDw(): DwGame {
  // In development the files are read again, so a new extraction shows without a restart
  if (cache && process.env.NODE_ENV !== "development") return cache
  const manual = JSON.parse(
    readFileSync(join(process.cwd(), "data", "manual", "dwdd-obtain.json"), "utf8")
  ) as Manual
  const { digimon, ...evolutions } = obtainable(
    read<DwDigimonData[]>("digimon.json"),
    read<{ armor: DwArmor[]; dna: DwFusion[] }>("evolutions.json"),
    manual
  )
  const lookups = read<{ traits: string[]; traitText: string[]; habitats: string[] }>("lookups.json")
  const traitPt = JSON.parse(
    readFileSync(join(process.cwd(), "data", "manual", "dwdd-traits-pt.json"), "utf8")
  ) as { traitText: string[] }
  cache = {
    digimon,
    moves: read<DwMove[]>("moves.json"),
    armor: evolutions.armor,
    dna: evolutions.dna,
    traits: lookups.traits,
    traitText: { en: lookups.traitText, pt: traitPt.traitText },
    habitats: lookups.habitats,
    manual,
    sprites: withSteps(read<Record<string, DwSpriteSize>>("sprites.json"), digimon),
    byId: new Map(digimon.map((d) => [d.id, d])),
    bySlug: new Map(digimon.map((d) => [dwSlug(d.name), d])),
  }
  return cache
}

/** A Digimon for the Moves & Traits page */
export const miniOf = (d: DwDigimonData): DwMini => ({ id: d.id, slug: dwSlug(d.name), name: d.name, stage: d.stage })

/** Every move some Digimon has, with who: by level, or as its signature (each signature belongs to one) */
export function moveRows(): DwMoveRow[] {
  const { digimon, moves } = getDw()
  const learners = new Map<number, number[]>()
  const signature = new Set<number>()
  for (const d of digimon) {
    for (const m of d.moves) learners.set(m, [...(learners.get(m) ?? []), d.id])
    if (d.signature) {
      learners.set(d.signature, [...(learners.get(d.signature) ?? []), d.id])
      signature.add(d.signature)
    }
  }
  return moves
    .filter((m) => m.name && learners.has(m.id))
    .map((m) => ({
      id: m.id,
      name: m.name,
      element: m.element,
      power: m.power,
      mp: m.mp,
      hits: m.hits,
      level: m.level,
      signature: signature.has(m.id),
      learners: learners.get(m.id)!,
    }))
}

// The game words each tier of a family alike, but for how much: "Slightly increases resistance to
// Dark-based attacks", "Greatly increases ...", 'Digimon's "Attack" +5'. Without those, the text
// names the family.
const STRENGTH = /\b(slightly|somewhat|moderately|significantly|greatly|minutely|tremendously|enormously|much)\b/g
const familyKey = (text: string) =>
  text
    .toLowerCase()
    .replace(STRENGTH, "")
    .replace(/[+\d.]/g, "")
    .replace(/\bincrease\b/g, "increases")
    .replace(/\s+/g, " ")
    .trim()

function categoryOf(key: string): DwTraitCategory {
  if (key.startsWith("digimon's")) return "status"
  if (key.includes("ally")) return "support"
  if (/-based|all attacks/.test(key)) return "element"
  if (/resistance to "|nuetralizes|blocks|voids/.test(key)) return "protection"
  if (/bits|species exp|items/.test(key)) return "rewards"
  return "battle"
}

/** The traits some Digimon has, in families, in the page's language */
export function traitFamilies(locale: Locale): DwTraitFamily[] {
  const { digimon, traits, traitText } = getDw()
  const holders = new Map<number, number[]>()
  for (const d of digimon)
    for (const t of new Set([...d.traits, d.supportTrait]))
      if (traits[t]) holders.set(t, [...(holders.get(t) ?? []), d.id])
  const families = new Map<string, DwTraitFamily>()
  for (const id of [...holders.keys()].sort((a, b) => a - b)) {
    const key = familyKey(traitText.en[id] ?? traits[id])
    const tier = { id, name: traits[id], text: traitText[locale][id] ?? "", holders: holders.get(id)! }
    const family = families.get(key)
    if (family) family.tiers.push(tier)
    else
      families.set(key, {
        key,
        // "Powerful 1" -> "Powerful", "Collector1" -> "Collector"
        name: traits[id].replace(/\s*\d+$/, ""),
        category: categoryOf(key),
        tiers: [tier],
      })
  }
  return [...families.values()]
}

/** The wild areas (data/dist/dwdd/areas.json), with where the game's world map draws each one */
export function areas(): DwArea[] {
  const ids = getDw().byId
  return read<DwArea[]>("areas.json").map((a) => ({
    ...a,
    // Yatakaramon and the like are hidden from the site
    digimon: a.digimon.filter((id) => ids.has(id)),
  }))
}

/** The DigiFarm: goods and islands (data/dist/dwdd/farm.json) */
export const farm = () => read<DwFarm>("farm.json")

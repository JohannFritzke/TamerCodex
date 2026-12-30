import "server-only"

import { readFileSync } from "node:fs"
import { join } from "node:path"

import type { Locale } from "@/lib/i18n"
import type {
  DwArmor,
  DwDigimonData,
  DwFusion,
  DwMove,
  DwSpecial,
  DwSpriteSize,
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
  const lookups = read<{ traits: string[]; habitats: string[] }>("lookups.json")
  cache = {
    digimon,
    moves: read<DwMove[]>("moves.json"),
    armor: evolutions.armor,
    dna: evolutions.dna,
    traits: lookups.traits,
    habitats: lookups.habitats,
    manual,
    sprites: withSteps(read<Record<string, DwSpriteSize>>("sprites.json"), digimon),
    byId: new Map(digimon.map((d) => [d.id, d])),
    bySlug: new Map(digimon.map((d) => [dwSlug(d.name), d])),
  }
  return cache
}

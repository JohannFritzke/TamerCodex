import "server-only"

import { readFileSync } from "node:fs"
import { join } from "node:path"

import type {
  DwArmor,
  DwDigimonData,
  DwFusion,
  DwMove,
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
  byId: Map<number, DwDigimonData>
  bySlug: Map<string, DwDigimonData>
}

let cache: DwGame | null = null

/** URL of a Digimon from its name: "Imperialdramon Dragon Mode(Black)" -> "imperialdramon-dragon-mode-black" */
export const dwSlug = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")

/** The manual size steps (data/manual/dwdd-sizes.json, by name) on top of the extracted sizes */
function withSteps(sprites: Record<string, DwSpriteSize>, digimon: DwDigimonData[]) {
  const steps = JSON.parse(
    readFileSync(join(process.cwd(), "data", "manual", "dwdd-sizes.json"), "utf8")
  ) as Record<string, number | string>
  for (const d of digimon) {
    const step = steps[d.name]
    if (typeof step === "number" && sprites[d.id]) sprites[d.id].step = step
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
  return { w, h, body, step, boost, anims: s?.anims ?? ["idle"] }
}

export function getDw(): DwGame {
  // In development the files are read again, so a new extraction shows without a restart
  if (cache && process.env.NODE_ENV !== "development") return cache
  const digimon = read<DwDigimonData[]>("digimon.json")
  const evolutions = read<{ armor: DwArmor[]; dna: DwFusion[] }>("evolutions.json")
  const lookups = read<{ traits: string[]; habitats: string[] }>("lookups.json")
  cache = {
    digimon,
    moves: read<DwMove[]>("moves.json"),
    armor: evolutions.armor,
    dna: evolutions.dna,
    traits: lookups.traits,
    habitats: lookups.habitats,
    sprites: withSteps(read<Record<string, DwSpriteSize>>("sprites.json"), digimon),
    byId: new Map(digimon.map((d) => [d.id, d])),
    bySlug: new Map(digimon.map((d) => [dwSlug(d.name), d])),
  }
  return cache
}

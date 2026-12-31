// Digimon World Dawn/Dusk: the shapes of data/dist/dwdd (written by pipeline/dwdd/extract.py) and of
// what the pages pass to the browser. No server code here, so client components can import it.

export const DW_STAGES = ["inTraining", "rookie", "champion", "ultimate", "mega"] as const
export type DwStage = (typeof DW_STAGES)[number]

export const DW_SPECIES = ["dragon", "beast", "aquan", "bird", "insectPlant", "machine", "dark", "holy"] as const
export type DwSpecies = (typeof DW_SPECIES)[number] | "unknown"

/** The dot of each species, as in the prototype */
export const DW_SPECIES_COLOR: Record<string, string> = {
  dragon: "#e8743b",
  beast: "#d9a441",
  aquan: "#3fa9d6",
  bird: "#7cc4e8",
  insectPlant: "#6cbf5a",
  machine: "#9aa6b8",
  dark: "#9b6bd6",
  holy: "#f0d77a",
  unknown: "#6b7385",
}

export const DW_ROLES = ["balance", "attacker", "tank", "technical", "speed", "hp", "mp"] as const

/** The six stats with bars, then the two shown as figures */
export const DW_STATS = ["hp", "mp", "atk", "def", "spi", "spd"] as const
/** The stats the Digimon page draws a bar for, in order; statMax follows this order */
export const STAT_COLUMNS = [...DW_STATS, "apt"] as const
export type DwStat = (typeof DW_STATS)[number] | "eva" | "apt"

/** Elements in the order the page shows them */
export const DW_ELEMENTS = ["fire", "water", "earth", "wind", "thunder", "steel", "light", "dark"] as const
export type DwElement = (typeof DW_ELEMENTS)[number]
/** The element icons are Time Stranger's; its thunder is "electric" */
export const DW_ELEMENT_ICON: Record<DwElement, string> = {
  fire: "fire",
  water: "water",
  earth: "earth",
  wind: "wind",
  thunder: "electric",
  steel: "steel",
  light: "light",
  dark: "dark",
}

/** An evolution condition. "befriended" is not understood yet and is not shown */
export interface DwRequirement {
  kind: string
  value: number
}

export interface DwDigimonData {
  id: number
  name: string
  stage: DwStage
  species: DwSpecies
  role: (typeof DW_ROLES)[number]
  stats: Record<DwStat, number>
  resist: Record<DwElement, number>
  traits: number[]
  supportTrait: number
  signature: number
  moves: number[]
  habitat: number
  scannable: boolean
  devolvesTo: number | null
  /** Only in this version, Pokémon style: the other one never gets it */
  version: DwVersion | null
  evolvesTo: { id: number; requires: DwRequirement[] }[]
}

export interface DwMove {
  id: number
  name: string
  mp: number
  element: DwElement | null
  power: number
  hits: number
  range: number
  level: number
}

export interface DwArmor {
  from: number
  item: string
  to: number
  requires: DwRequirement[]
}

export interface DwFusion {
  a: number
  b: number
  to: number
  requires: DwRequirement[]
}

/** Size of a battle sprite (px) and which loops it has */
export interface DwSpriteSize {
  w: number
  h: number
  /** Manual size step (data/manual/dwdd-sizes.json); added by lib/dwdd, not in the extracted file */
  step?: number
  /** Where the body stands while idle inside that box: [x0, y0, x1, y1]. The box also holds the
   * reach of the attack, so sizes and places go by this, not by the box */
  body?: Body
  anims?: string[]
  /** For one that flies: how far above the ground its feet are in the game (px), the page lifts it
   * as much. From the extractor, or data/manual/dwdd-air.json where that gets it wrong */
  air?: number
}
export type Body = [number, number, number, number]

/**
 * How tall each stage stands, by its idle body: a baby small, a Mega big. On the page (px, large
 * screen and phone) and in the small boxes (share of the box)
 */
export const DW_STAGE_HEIGHT: Record<DwStage, { lg: number; sm: number; box: number }> = {
  inTraining: { lg: 150, sm: 95, box: 0.5 },
  rookie: { lg: 230, sm: 145, box: 0.64 },
  champion: { lg: 320, sm: 200, box: 0.76 },
  ultimate: { lg: 380, sm: 235, box: 0.86 },
  mega: { lg: 430, sm: 265, box: 0.95 },
}

/**
 * The scales the Digimon page uses: each splits into the 2× or 3× upscaled loop (dwHdFactor), shown
 * in whole steps from there
 */
const DW_SCALES = [1, 2, 3, 4, 6, 8]

/**
 * How many times to enlarge a sprite so its idle body comes near `target` px tall (rather over than
 * under): one of DW_SCALES, so the pixels stay square, and never past what fits (maxH × maxW)
 */
export function dwScale(
  body: Body,
  target: number,
  most: number,
  maxH: number,
  maxW: number,
  /** Steps up or down DW_SCALES from data/manual/dwdd-sizes.json, for the ones the rule gets wrong */
  step = 0
) {
  const bw = body[2] - body[0]
  const bh = body[3] - body[1]
  const scales = DW_SCALES.filter((s) => s <= most)
  const fits = (s: number, h: number) => s * bh <= h && s * bw <= maxW
  // Rounded up from .35: rounding to the nearest left Greymon and Angemon at 2× and too small
  const want = Math.min(most, Math.max(1, Math.floor(target / bh + 0.65)))
  let i = scales.findLastIndex((s) => s <= want)
  while (i > 0 && !fits(scales[i], maxH)) i--
  if (step) {
    const auto = i
    i = Math.min(scales.length - 1, Math.max(0, i + step))
    // A step up may go a little past the height limit: the tall Megas it is for (Beelzemon Blast
    // Mode, Cherubimon…) would otherwise stay at 2×, well under the other Megas
    while (i > auto && !fits(scales[i], maxH * 1.12)) i--
  }
  return scales[i]
}

/** Which upscaled loop (pipeline/dwdd/pixelscale.py) to show at page scale s: 2×, 3× or the original */
export const dwHdFactor = (s: number) => (s % 2 === 0 ? 2 : s % 3 === 0 ? 3 : 1)

export type DwVersion = "dawn" | "dusk"
export const DW_VERSIONS: DwVersion[] = ["dawn", "dusk"]
/** How to get a Digimon the game data doesn't show (data/manual/dwdd-obtain.json, special) */
export interface DwSpecial {
  postgame: boolean
  /** Steps in the page's language; **text** is bold */
  steps: string[]
}

/** A Digimon in the evolution graph the map downloads (/api/dwdd-graph) */
export interface DwGraphNode {
  id: number
  slug: string
  name: string
  stage: DwStage
  species: DwSpecies
  version: DwVersion | null
  /** Sprite size in px, the idle body inside it, and how much bigger or smaller it shows */
  w: number
  h: number
  body: Body
  boost: number
  /** Evolutions and Armor evolutions; egg is the Digi-Egg an Armor one needs */
  to: { id: number; rq: DwRequirement[]; egg?: string }[]
}
export interface DwGraph {
  nodes: DwGraphNode[]
  dna: DwFusion[]
}

/** A Digimon of the list */
export interface DwCard {
  id: number
  slug: string
  name: string
  stage: DwStage
  species: DwSpecies
  version: DwVersion | null
  role: string
  /** DW_STATS order */
  stats: number[]
  /** Elements it resists well (game value ≥ 800) */
  strong: string[]
  w: number
  h: number
  body: Body
  boost: number
}

/** A Digimon as the Moves & Traits page lists it: a face that links to its page */
export interface DwMini {
  id: number
  slug: string
  name: string
  stage: DwStage
}

/** A move with who has it: learned by level, or the signature move of one Digimon */
export interface DwMoveRow {
  id: number
  name: string
  element: DwElement | null
  power: number
  mp: number
  hits: number
  level: number
  signature: boolean
  learners: number[]
}

/** A wild area: its Digimon and where its pin sits on the world map (px of the 512x192 map) */
export interface DwArea {
  key: string
  name: string
  /** Only one version opens it */
  version: DwVersion | null
  digimon: number[]
  pin: [number, number]
}

/** A DigiFarm good: the memory it takes (G), its rank and where its sprite stands */
export interface DwGood {
  id: number
  name: string
  size: number
  rank: "S" | "A" | "B" | "C" | "D"
  w: number
  h: number
  /** The point of the sprite (px from its top left) that sits on the spot */
  pivot: [number, number]
}

/** A farm island: its map (public/dwdd/farm/<id>.png) and the spots goods take, in order */
export interface DwFarmTerrain {
  id: number
  name: string
  w: number
  h: number
  spots: [number, number][]
}

export interface DwFarm {
  /** Memory of a fully upgraded farm, in G */
  memory: number
  goods: DwGood[]
  terrains: DwFarmTerrain[]
}

export const DW_TRAIT_CATEGORIES = ["status", "element", "protection", "battle", "rewards", "support"] as const
export type DwTraitCategory = (typeof DW_TRAIT_CATEGORIES)[number]

/** Traits that do the same thing more or less strongly (Powerful 1-4, Heroic Power), weakest first */
export interface DwTraitFamily {
  key: string
  name: string
  category: DwTraitCategory
  tiers: { id: number; name: string; text: string; holders: number[] }[]
}

export const dwSpriteUrl = (id: number) => `/dwdd/sprite/${id}.png`
/** The 32×32 face icon from the game's menus; @2x is the pipeline's soft upscale */
export const dwFaceUrl = (id: number, factor: 1 | 2 = 1) => `/dwdd/face/${id}${factor > 1 ? "@2x" : ""}.png`
export const dwAnimUrl = (id: number, anim: "idle" | "attack" | "hurt" = "idle") =>
  `/dwdd/anim/${id}${anim === "idle" ? "" : `-${anim}`}.webp`
/** The idle loop upscaled 2× or 3× by the pipeline, for the Digimon page */
export const dwIdleUrl = (id: number, factor: number) =>
  `/dwdd/anim/${id}${factor > 1 ? `@${factor}x` : ""}.webp`

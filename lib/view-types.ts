// Shapes that Server Components pass to Client Components (all serializable).

export interface DigimonMini {
  id: number
  slug: string
  name: string
  color: string
  gen: number
  /** Has official art in /digimon/art/ */
  art: boolean
  /** Has the in-game profile portrait in /digimon/icon/ */
  icon: boolean
}

export interface DigimonCardView extends DigimonMini {
  fg: number
  /** Name in the other language, so search finds both */
  nameAlt: string
  attr: number
  pack: string
  /** Has a dot sprite */
  dot: boolean
  /** STATS order */
  base: number[]
  s99: number[] | null
  /** ELEMENTS order */
  res: number[]
}

export interface SkillRowView {
  id: number
  name: string
  nameAlt: string
  text: string
  kind: string
  element: string | null
  power: number | null
  hits: [number, number] | null
  sp: number
  target: string
  accuracy: number | null
  crit: number | null
  /** Ids of the Digimon that learn it */
  learners: number[]
  /** Level each learner learns it at (same order); 0 for a signature skill */
  learnedAt: number[]
}

/** Names of lookup ids in the current language */
export interface LookupNames {
  generations: Record<string, string>
  attributes: Record<string, string>
  elements: Record<string, string>
  stats: Record<string, string>
  packs: Record<string, string>
}

/** Node of the evolution graph (/api/evo-graph) */
export interface EvoGraphNode {
  id: number
  slug: string
  n: { pt: string; en: string }
  c: string
  art: boolean
  /** Has the in-game profile portrait */
  icon: boolean
  /** Has the in-game pixel sprite */
  dot: boolean
  /** Attribute id */
  a: number
  g: number
  to: number[]
  fr: number[]
  rq: { rank: number; min: Record<string, number>; j: number[] } | null
}

/** One skill as shown on the Digimon page */
export interface SkillCardView {
  id: number
  name: string
  text: string
  kind: string
  element: string | null
  power: number | null
  hits: [number, number] | null
  sp: number
}

/** Animated idle in /digimon/anim/: its size in px, where the body stands and how tall it shows */
export interface AnimSize {
  width: number
  height: number
  /** Alpha-weighted middle of the body, 0–1 across the width */
  centre: number
  /** Short hash of the file, for the cache */
  version: string
  /** Share of the stage's height */
  share: number
}

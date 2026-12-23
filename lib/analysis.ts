// Pure game analysis shared by server and client: roles, ranking scores, team coverage.
// The criteria are provisional (see ranking.note): they use level 99 stats and skill counts.

/** The skill fields the analysis needs */
export interface SkillLite {
  id: number
  kind: string
  target: number
  element: string | null
  power: number | null
  /** buff ids of the main effect */
  fx: number[]
  revive: boolean
}

export const DAMAGE_KINDS = new Set(["physical", "magic", "speed", "fixed", "hpPercent", "crossArt"])
/** Targets that hit allies (lookups.targets) */
const ALLY_TARGETS = new Set([2, 3, 6, 7, 10, 12])
/** Area targets */
const AREA_TARGETS = new Set([5, 8, 9])
const BUFFS = new Set([
  15, 17, 19, 21, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51,
  85, 86, 87, 88, 89, 90, 91, 92, 94, 96, 97, 99, 101, 102,
])
const DEBUFFS = new Set([
  2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 18, 20, 22, 33, 34, 35, 36, 37, 38, 39, 40, 63,
  64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 93, 95, 98, 100,
])
const HEAL_BUFF = 23

export const ROLE_KEYS = ["phys", "mag", "heal", "buff", "debuff", "aoe"] as const
export type RoleKey = (typeof ROLE_KEYS)[number]
export type Roles = Record<RoleKey, boolean> & { supportCount: number }

/**
 * Roles a Digimon can fill, from its skills and level 99 stats (STATS order: hp sp atk def int spi spd).
 */
export function rolesOf(skills: SkillLite[], stats: number[]): Roles {
  const atk = stats[2]
  const int = stats[4]
  const isDamage = (s: SkillLite) => DAMAGE_KINDS.has(s.kind)
  return {
    phys: skills.some((s) => s.kind === "physical") && atk >= int,
    mag: skills.some((s) => s.kind === "magic") && int > atk,
    heal: skills.some((s) => s.kind === "heal" || s.revive || s.fx.includes(HEAL_BUFF)),
    buff: skills.some((s) => !isDamage(s) && ALLY_TARGETS.has(s.target) && s.fx.some((f) => BUFFS.has(f))),
    debuff: skills.some((s) => !ALLY_TARGETS.has(s.target) && s.fx.some((f) => DEBUFFS.has(f))),
    aoe: skills.some((s) => isDamage(s) && AREA_TARGETS.has(s.target)),
    supportCount: skills.filter(
      (s) => s.kind === "heal" || s.revive || (!isDamage(s) && ALLY_TARGETS.has(s.target))
    ).length,
  }
}

// ---------- ranking ----------

export const RANK_ROLES = ["phys", "mag", "tank", "spd", "sup"] as const
export type RankRole = (typeof RANK_ROLES)[number]

/** Raw score per role, or null when the Digimon doesn't qualify */
export function rankScores(skills: SkillLite[], stats: number[], roles: Roles): Record<RankRole, number | null> {
  const [hp, , atk, def, int, spi, spd] = stats
  return {
    phys: skills.some((s) => s.kind === "physical") ? atk + spd * 0.25 : null,
    mag: skills.some((s) => s.kind === "magic") ? int + spd * 0.25 : null,
    tank: hp * 0.4 + def + spi,
    spd,
    sup: roles.supportCount > 0 ? roles.supportCount + spi / 100000 : null,
  }
}

/** Tier list by position: S = top 6, A = 7-15, B = 16-30, C = 31-60 */
export const TIERS = [
  { tier: "S", upTo: 6 },
  { tier: "A", upTo: 15 },
  { tier: "B", upTo: 30 },
  { tier: "C", upTo: 60 },
] as const

// ---------- evolution ----------

export interface EvoNode {
  id: number
  to: number[]
  fr: number[]
}

/**
 * Form change: both Digimon evolve into each other (e.g. Cerberumon ⇄ Werewolf Mode).
 * It is shown next to the card, not as a route step.
 */
export function formPartners(node: EvoNode, byId: Map<number, EvoNode>) {
  return node.to.filter((id) => byId.get(id)?.to.includes(node.id))
}

export function evoOptions(node: EvoNode, dir: "to" | "fr", byId: Map<number, EvoNode>) {
  const partners = formPartners(node, byId)
  return node[dir].filter((id) => !partners.includes(id) && byId.has(id))
}

import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"

import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { skillCard } from "@/components/game/digimon-sections"
import { GameScreen, type GameScreenDigimon } from "@/components/game/game-screen"
import type { Digimon, Skill } from "@/data/types"
import { ATTRIBUTE_COLOR, ATTRIBUTES, ELEMENTS, STATS } from "@/lib/constants"
import { getDictionary, getLocale } from "@/lib/dictionaries"
import { getGame, loc, slugOf, statArray } from "@/lib/game"
import type { Locale } from "@/lib/i18n"
import { lookupNames } from "@/lib/views"

// Test version of the Digimon page, rebuilt after the Digimon screen of the in-game Digivice.
export function generateStaticParams() {
  return getGame().digimon.map((d) => ({ slug: slugOf(d.key) }))
}
export const dynamicParams = false

async function findDigimon(props: PageProps<"/[lang]/digimon/[slug]/v2">) {
  const { slug } = await props.params
  const d = getGame().bySlug.get(slug)
  if (!d) notFound()
  return d
}

export async function generateMetadata(props: PageProps<"/[lang]/digimon/[slug]/v2">): Promise<Metadata> {
  const d = await findDigimon(props)
  const locale = await getLocale()
  // Test page: kept out of search engines while it is being evaluated
  return { title: loc(d.name, locale), robots: { index: false } }
}

/** Sizes of the animated idles (npm run data:anims): slug -> [width, height] */
let anims: Record<string, [number, number]> | null = null
/**
 * How tall the Digimon stands, as a share of the stage, by generation: the recordings don't keep
 * the real proportions, so a higher level simply stands taller.
 */
const STAGE_SHARE: Record<number, number> = {
  1: 0.28, 2: 0.36, 3: 0.5, 4: 0.64, 5: 0.78, 6: 0.9, 7: 0.95,
  8: 0.64, 9: 0.64, 10: 0.78, 11: 0.78, 12: 0.78, 13: 0.78,
}
function animSize(slug: string, generation: number) {
  if (!anims) {
    const file = join(process.cwd(), "data", "dist", "anims.json")
    anims = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {}
  }
  const size = anims![slug]
  return size ? { width: size[0], height: size[1], share: STAGE_SHARE[generation] ?? 0.64 } : null
}

/**
 * Attribute damage taken, from the attribute triangle (Vaccine beats Virus, Virus beats Data,
 * Data beats Vaccine). Derived, not read from the game files: the other attributes are neutral.
 */
const BEATS: Record<number, number> = { 0: 2, 2: 1, 1: 0 }
function attributeTaken(defender: number, attacker: number) {
  if (BEATS[attacker] === defender) return 1.5
  if (BEATS[defender] === attacker) return 0.5
  return 1
}

/** The line it most likely came from: first pre-evolution, back to the baby (no loops) */
function historyOf(d: Digimon) {
  const { byId } = getGame()
  const line: Digimon[] = [d]
  let cur = d
  while (cur.evolvesFrom.length && line.length < 7) {
    const prev = byId.get(cur.evolvesFrom[0])
    if (!prev || line.includes(prev) || prev.generation >= cur.generation) break
    line.unshift(prev)
    cur = prev
  }
  return line
}

function screenData(d: Digimon, locale: Locale): GameScreenDigimon {
  const game = getGame()
  const names = lookupNames(locale)
  const signature = d.signatureSkills
    .map((x) => game.skillById.get(x.id))
    .filter((s): s is Skill => Boolean(s))
    .map((s) => skillCard(s, locale))
  const learned = d.learnedSkills
    .map((x) => ({ skill: game.skillById.get(x.id), level: x.level }))
    .filter((x): x is { skill: Skill; level: number } => Boolean(x.skill))
    .map((x) => ({ ...skillCard(x.skill, locale), level: x.level }))
  return {
    slug: slugOf(d.key),
    name: loc(d.name, locale),
    ja: d.name.ja ?? null,
    fg: d.fieldGuide,
    color: d.color ?? "#555555",
    hasDot: game.images.dot.has(d.id),
    anim: animSize(slugOf(d.key), d.generation),
    attribute: { name: names.attributes[d.attribute], color: ATTRIBUTE_COLOR[d.attribute] ?? "#888" },
    generation: names.generations[d.generation],
    // Species first (ids 0-6 are groups like Royal Knight and the body sizes), like the game header
    traits: [...d.traits]
      .sort((a, b) => Number(a < 7) - Number(b < 7))
      .map((x) => loc(game.lookups.traits[String(x)], locale)),
    personality: d.defaultPersonality ? loc(game.lookups.personalities[String(d.defaultPersonality)], locale) : null,
    stats: { lv99: statArray(d.stats99), base: statArray(d.baseStats)! },
    attrResist: ATTRIBUTES.map((a) => ({
      name: names.attributes[a],
      color: ATTRIBUTE_COLOR[a] ?? "#888",
      mult: attributeTaken(d.attribute, a),
    })),
    elemResist: ELEMENTS.map((e) => ({ key: e, name: names.elements[e], mult: d.resistances[e] })),
    signature,
    learned,
    profile: loc(d.profile, locale),
    history: historyOf(d).map((x) => ({
      slug: slugOf(x.key),
      name: loc(x.name, locale),
      hasDot: game.images.dot.has(x.id),
    })),
  }
}

export default async function DigimonPageV2(props: PageProps<"/[lang]/digimon/[slug]/v2">) {
  const d = await findDigimon(props)
  const locale = await getLocale()
  const t = await getDictionary()
  const game = getGame()
  const names = lookupNames(locale)
  const index = game.digimon.indexOf(d)
  const neighbor = (x: Digimon | undefined) =>
    x ? { slug: slugOf(x.key), name: loc(x.name, locale), fg: x.fieldGuide } : null

  return (
    <GameScreen
      d={screenData(d, locale)}
      prev={neighbor(game.digimon[index - 1])}
      next={neighbor(game.digimon[index + 1])}
      locale={locale}
      t={t}
      statNames={STATS.map((s) => names.stats[s])}
      elementNames={names.elements}
    />
  )
}

import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"

import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { skillCard } from "@/components/game/digimon-sections"
import { GameScreen, type GameScreenDigimon } from "@/components/game/game-screen"
import type { Digimon, Skill } from "@/data/types"
import { ATTRIBUTES, ELEMENTS, STATS } from "@/lib/constants"
import { getDictionary, getLocale } from "@/lib/dictionaries"
import { getGame, loc, slugOf, statArray } from "@/lib/game"
import type { Locale } from "@/lib/i18n"
import { lookupNames } from "@/lib/views"

// The Digimon page, rebuilt after the Digimon screen of the in-game Digivice.
export function generateStaticParams() {
  return getGame().digimon.map((d) => ({ slug: slugOf(d.key) }))
}
export const dynamicParams = false

async function findDigimon(props: PageProps<"/[lang]/digimon/[slug]">) {
  const { slug } = await props.params
  const d = getGame().bySlug.get(slug)
  if (!d) notFound()
  return d
}

export async function generateMetadata(props: PageProps<"/[lang]/digimon/[slug]">): Promise<Metadata> {
  const d = await findDigimon(props)
  const locale = await getLocale()
  return { title: loc(d.name, locale), description: loc(d.profile, locale) || undefined }
}

/**
 * The animated idles (npm run data:anims): slug -> [width, height, centre, version].
 * Read once in production; in development on every request, so a new recording shows at once.
 */
let anims: Record<string, [number, number, number?, string?]> | null = null
/**
 * Per-Digimon size fixes (data/manual/anim-scale.json): slug -> factor on its share of the stage,
 * for a pose that makes it look smaller or bigger than others of its level. Still never upscaled.
 */
let animScale: Record<string, number> | null = null
/**
 * How tall the Digimon stands, as a share of the stage, by generation: the recordings don't keep
 * the real proportions, so a higher level simply stands taller.
 */
const STAGE_SHARE: Record<number, number> = {
  1: 0.28, 2: 0.36, 3: 0.5, 4: 0.64, 5: 0.78, 6: 0.9, 7: 0.95,
  8: 0.64, 9: 0.64, 10: 0.78, 11: 0.78, 12: 0.78, 13: 0.78,
}
function animSize(slug: string, generation: number) {
  if (!anims || process.env.NODE_ENV === "development") {
    const file = join(process.cwd(), "data", "dist", "anims.json")
    anims = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {}
    const scale = join(process.cwd(), "data", "manual", "anim-scale.json")
    animScale = existsSync(scale) ? JSON.parse(readFileSync(scale, "utf8")) : {}
  }
  const size = anims![slug]
  return size
    ? { width: size[0], height: size[1], centre: size[2] ?? 0.5, version: size[3] ?? "", share: Math.min(1, (STAGE_SHARE[generation] ?? 0.64) * (animScale![slug] ?? 1)) }
    : null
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
    id: d.id,
    slug: slugOf(d.key),
    name: loc(d.name, locale),
    ja: d.name.ja ?? null,
    fg: d.fieldGuide,
    color: d.color ?? "#555555",
    hasDot: game.images.dot.has(d.id),
    hasIcon: game.images.icon.has(d.id),
    anim: animSize(slugOf(d.key), d.generation),
    attribute: { id: d.attribute, name: names.attributes[d.attribute] },
    generation: names.generations[d.generation],
    // Species first (ids 0-6 are groups like Royal Knight and the body sizes), like the game header
    traits: [...d.traits]
      .sort((a, b) => Number(a < 7) - Number(b < 7))
      .map((x) => loc(game.lookups.traits[String(x)], locale)),
    stats: statArray(d.baseStats)!,
    pack: d.pack !== "base" ? names.packs[d.pack] ?? d.pack : null,
    attrResist: ATTRIBUTES.map((a) => ({
      name: names.attributes[a],
      id: a,
      mult: attributeTaken(d.attribute, a),
    })),
    elemResist: ELEMENTS.map((e) => ({ key: e, name: names.elements[e], mult: d.resistances[e] })),
    signature,
    learned,
    profile: loc(d.profile, locale),
  }
}

/** Digimon shown on each side of this one in the strip above the stage */
const AROUND = 3

export default async function DigimonPage(props: PageProps<"/[lang]/digimon/[slug]">) {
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
      around={game.digimon.slice(Math.max(0, index - AROUND), index + AROUND + 1).map((x) => ({
        ...neighbor(x)!,
        hasDot: game.images.dot.has(x.id),
        current: x === d,
      }))}
      locale={locale}
      t={t}
      statNames={STATS.map((s) => names.stats[s])}
      statRecord={names.stats}
      generationNames={names.generations}
      elementNames={names.elements}
    />
  )
}

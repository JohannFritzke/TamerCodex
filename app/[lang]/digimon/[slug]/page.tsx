import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { skillCard } from "@/components/game/digimon-sections"
import {
  GameScreen,
  type GameScreenDigimon,
} from "@/components/game/game-screen"
import type { Digimon, Skill } from "@/data/types"
import { ATTRIBUTES, ELEMENTS, STATS } from "@/lib/constants"
import { getDictionary, getLocale } from "@/lib/dictionaries"
import { getGame, loc, slugOf, statArray } from "@/lib/game"
import type { Locale } from "@/lib/i18n"
import { animOf } from "@/lib/anims"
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

export async function generateMetadata(
  props: PageProps<"/[lang]/digimon/[slug]">
): Promise<Metadata> {
  const d = await findDigimon(props)
  const locale = await getLocale()
  return {
    title: loc(d.name, locale),
    description: loc(d.profile, locale) || undefined,
  }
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
    anim: animOf(slugOf(d.key), d.generation),
    attribute: { id: d.attribute, name: names.attributes[d.attribute] },
    generation: names.generations[d.generation],
    // Species first (ids 0-6 are groups like Royal Knight and the body sizes), like the game header
    traits: [...d.traits]
      .sort((a, b) => Number(a < 7) - Number(b < 7))
      .map((x) => loc(game.lookups.traits[String(x)], locale)),
    stats: statArray(d.baseStats)!,
    pack: d.pack !== "base" ? (names.packs[d.pack] ?? d.pack) : null,
    attrResist: ATTRIBUTES.map((a) => ({
      name: names.attributes[a],
      id: a,
      mult: attributeTaken(d.attribute, a),
    })),
    elemResist: ELEMENTS.map((e) => ({
      key: e,
      name: names.elements[e],
      mult: d.resistances[e],
    })),
    signature,
    learned,
  }
}

/** The highest level 1 value of each stat in the game, to scale the bars of every Digimon alike */
let statMaxCache: number[] | null = null
function statMax() {
  statMaxCache ??= getGame().digimon.reduce<number[]>(
    (max, x) => {
      const v = statArray(x.baseStats)
      return v ? max.map((m, i) => Math.max(m, v[i])) : max
    },
    STATS.map(() => 1)
  )
  return statMaxCache
}

/** Digimon shown on each side of this one in the strip above the stage */
const AROUND = 3

export default async function DigimonPage(
  props: PageProps<"/[lang]/digimon/[slug]">
) {
  const d = await findDigimon(props)
  const locale = await getLocale()
  const t = await getDictionary()
  const game = getGame()
  const names = lookupNames(locale)
  const index = game.digimon.indexOf(d)
  const neighbor = (x: Digimon | undefined) =>
    x
      ? { slug: slugOf(x.key), name: loc(x.name, locale), fg: x.fieldGuide }
      : null

  return (
    <GameScreen
      d={screenData(d, locale)}
      prev={neighbor(game.digimon[index - 1])}
      next={neighbor(game.digimon[index + 1])}
      around={game.digimon
        .slice(Math.max(0, index - AROUND), index + AROUND + 1)
        .map((x) => ({
          ...neighbor(x)!,
          hasDot: game.images.dot.has(x.id),
          hasIcon: game.images.icon.has(x.id),
          current: x === d,
        }))}
      locale={locale}
      t={t}
      statNames={STATS.map((s) => names.stats[s])}
      statMax={statMax()}
      statRecord={names.stats}
      generationNames={names.generations}
      elementNames={names.elements}
    />
  )
}

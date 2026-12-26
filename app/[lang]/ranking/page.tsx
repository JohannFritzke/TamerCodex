import type { Metadata } from "next"

import { RankingBoard, type RankRow } from "@/components/game/ranking-board"
import { RANK_ROLES, rankScores, rolesOf } from "@/lib/analysis"
import { getDictionary, getLocale } from "@/lib/dictionaries"
import { animOf } from "@/lib/anims"
import { getGame, slugOf, statArray } from "@/lib/game"
import { lookupNames, miniOf, skillLite, skillsOf } from "@/lib/views"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary()
  return { title: t.nav.ranking }
}

export default async function RankingPage() {
  const locale = await getLocale()
  const t = await getDictionary()
  // Only Digimon with level 99 stats; scores are normalized in the browser against the chosen pool
  const rows: RankRow[] = getGame()
    .digimon.filter((d) => d.stats99)
    .map((d) => {
      const skills = skillsOf(d).map(skillLite)
      const stats = statArray(d.stats99)!
      const scores = rankScores(skills, stats, rolesOf(skills, stats))
      return {
        d: miniOf(d, locale),
        raw: RANK_ROLES.map((k) => scores[k]),
        anim: animOf(slugOf(d.key), d.generation),
        dot: getGame().images.dot.has(d.id),
        attr: d.attribute,
        stats,
      }
    })
  const names = lookupNames(locale)
  return (
    <RankingBoard
      locale={locale}
      t={t}
      rows={rows}
      generationNames={names.generations}
      attributeNames={names.attributes}
      statNames={names.stats}
    />
  )
}

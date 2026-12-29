import type { Metadata } from "next"
import { Suspense } from "react"

import { SkillsTable, SkillsTableFromUrl } from "@/components/game/skills-table"
import { getDictionary, getLocale } from "@/lib/dictionaries"
import { getGame } from "@/lib/game"
import { animOf } from "@/lib/anims"
import { lookupNames, miniOf, skillRowOf } from "@/lib/views"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary()
  return { title: t.nav.skills }
}

export default async function SkillsPage() {
  const locale = await getLocale()
  const t = await getDictionary()
  const { skills, digimon, images } = getGame()
  // Skills with a name; the game has a few internal ones without
  const rows = skills.filter((s) => s.name).map((s) => skillRowOf(s, locale))
  const props = {
    locale,
    t,
    elementNames: lookupNames(locale).elements,
    skills: rows,
    digimon: Object.fromEntries(digimon.map((d) => [d.id, miniOf(d, locale)])),
    // What each learner shows on the stage: its animated idle, else its pixel sprite
    stage: Object.fromEntries(
      digimon.map((d) => {
        const mini = miniOf(d, locale)
        return [
          d.id,
          { anim: animOf(mini.slug, d.generation), dot: images.dot.has(d.id) },
        ]
      })
    ),
    kinds: [...new Set(rows.map((s) => s.kind))].filter((k) => k in t.kinds),
  }
  return (
    <Suspense fallback={<SkillsTable {...props} />}>
      <SkillsTableFromUrl {...props} />
    </Suspense>
  )
}

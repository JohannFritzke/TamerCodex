import type { Metadata } from "next"
import { Suspense } from "react"

import { SkillsTable, SkillsTableFromUrl } from "@/components/game/skills-table"
import { getDictionary, getLocale } from "@/lib/dictionaries"
import { getGame } from "@/lib/game"
import { lookupNames, miniOf, skillRowOf } from "@/lib/views"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary()
  return { title: t.nav.skills }
}

export default async function SkillsPage() {
  const locale = await getLocale()
  const t = await getDictionary()
  const { skills, digimon } = getGame()
  // Skills with a name; the game has a few internal ones without
  const rows = skills.filter((s) => s.name).map((s) => skillRowOf(s, locale))
  const props = {
    locale,
    t,
    elementNames: lookupNames(locale).elements,
    skills: rows,
    digimon: Object.fromEntries(digimon.map((d) => [d.id, miniOf(d, locale)])),
    kinds: [...new Set(rows.map((s) => s.kind))].filter((k) => k in t.kinds),
  }
  return (
    <Suspense fallback={<SkillsTable {...props} />}>
      <SkillsTableFromUrl {...props} />
    </Suspense>
  )
}

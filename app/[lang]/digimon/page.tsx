import type { Metadata } from "next"
import { Suspense } from "react"

import { DigimonList, DigimonListFromUrl } from "@/components/game/digimon-list"
import { getDictionary, getLocale } from "@/lib/dictionaries"
import { getGame } from "@/lib/game"
import { cardOf, lookupNames } from "@/lib/views"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary()
  return { title: `${t.screen.title} · ${t.game.full}` }
}

export default async function DigimonListPage() {
  const locale = await getLocale()
  const t = await getDictionary()
  const { digimon, packs } = getGame()
  const props = {
    locale,
    t,
    names: lookupNames(locale),
    digimon: digimon.map((d) => cardOf(d, locale)),
    packs: Object.entries(packs)
      .filter(([, p]) => p.digimonCount > 0)
      .map(([id]) => id),
  }
  // The prerendered HTML has the full list; in the browser the ?gen= filter is applied.
  return (
    <Suspense fallback={<DigimonList {...props} />}>
      <DigimonListFromUrl {...props} />
    </Suspense>
  )
}

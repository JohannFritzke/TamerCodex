import type { Metadata } from "next"
import { Suspense } from "react"

import { DwMovesTraits, DwMovesTraitsFromUrl } from "@/components/dwdd/dw-moves"
import { getDictionary, getLocale } from "@/lib/dictionaries"
import { getDw, miniOf, moveRows, traitFamilies } from "@/lib/dwdd"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary()
  return { title: `${t.dw.mt.title} · ${t.dw.full}`, description: t.dw.mt.description }
}

export default async function DawnDuskMovesPage() {
  const locale = await getLocale()
  const t = await getDictionary()
  const props = {
    locale,
    t,
    moves: moveRows(),
    families: traitFamilies(locale),
    digimon: Object.fromEntries(getDw().digimon.map((d) => [d.id, miniOf(d)])),
  }
  return (
    <Suspense fallback={<DwMovesTraits {...props} />}>
      <DwMovesTraitsFromUrl {...props} />
    </Suspense>
  )
}

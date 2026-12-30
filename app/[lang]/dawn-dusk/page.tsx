import type { Metadata } from "next"

import { DwList } from "@/components/dwdd/dw-list"
import { getDictionary, getLocale } from "@/lib/dictionaries"
import { dwSlug, getDw, spriteOf } from "@/lib/dwdd"
import { DW_ELEMENTS, DW_STATS, type DwCard } from "@/lib/dwdd-types"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary()
  return {
    title: `${t.dw.listTitle} · ${t.dw.full}`,
    description: t.dw.description,
  }
}

export default async function DawnDuskListPage() {
  const locale = await getLocale()
  const t = await getDictionary()
  const { digimon } = getDw()
  const cards: DwCard[] = digimon.map((d) => {
    const { w, h, body, boost } = spriteOf(d)
    return {
      id: d.id,
      slug: dwSlug(d.name),
      name: d.name,
      stage: d.stage,
      species: d.species,
      version: d.version,
      role: d.role,
      stats: DW_STATS.map((s) => d.stats[s]),
      strong: DW_ELEMENTS.filter((e) => d.resist[e] >= 800),
      w,
      h,
      body,
      boost,
    }
  })
  return <DwList locale={locale} t={t} digimon={cards} />
}

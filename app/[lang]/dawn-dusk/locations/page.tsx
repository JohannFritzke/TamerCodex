import type { Metadata } from "next"

import { DwLocations } from "@/components/dwdd/dw-locations"
import { getDictionary, getLocale } from "@/lib/dictionaries"
import { areas, getDw, miniOf } from "@/lib/dwdd"
import { DW_STAGES } from "@/lib/dwdd-types"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary()
  return { title: `${t.dw.loc.title} · ${t.dw.full}`, description: t.dw.loc.description }
}

export default async function DawnDuskLocationsPage() {
  const locale = await getLocale()
  const t = await getDictionary()
  // Field Guide order: stage, then id
  const digimon = [...getDw().digimon]
    .sort((a, b) => DW_STAGES.indexOf(a.stage) - DW_STAGES.indexOf(b.stage) || a.id - b.id)
    .map(miniOf)
  return <DwLocations locale={locale} t={t} digimon={digimon} areas={areas()} />
}

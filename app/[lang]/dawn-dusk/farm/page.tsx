import type { Metadata } from "next"
import { Suspense } from "react"

import { DwFarmBuilder, DwFarmBuilderFromUrl } from "@/components/dwdd/dw-farm"
import { getDictionary, getLocale } from "@/lib/dictionaries"
import { farm } from "@/lib/dwdd"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary()
  return { title: `${t.dw.farm.title} · ${t.dw.full}`, description: t.dw.farm.description }
}

export default async function DawnDuskFarmPage() {
  const locale = await getLocale()
  const t = await getDictionary()
  const props = { locale, t, farm: farm() }
  return (
    <Suspense fallback={<DwFarmBuilder {...props} />}>
      <DwFarmBuilderFromUrl {...props} />
    </Suspense>
  )
}

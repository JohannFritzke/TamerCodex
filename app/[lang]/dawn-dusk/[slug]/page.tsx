import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { DwScreen, type DwScreenData } from "@/components/dwdd/dw-screen"
import { getDictionary, getLocale } from "@/lib/dictionaries"
import { dwSlug, getDw, specialOf, spriteOf } from "@/lib/dwdd"
import { DW_STAGES, STAT_COLUMNS, type DwMove } from "@/lib/dwdd-types"

// A Digimon of Dawn/Dusk. Prerendered for every Digimon in both languages.
export function generateStaticParams() {
  return getDw().digimon.map((d) => ({ slug: dwSlug(d.name) }))
}
export const dynamicParams = false

async function findDigimon(props: PageProps<"/[lang]/dawn-dusk/[slug]">) {
  const { slug } = await props.params
  const d = getDw().bySlug.get(slug)
  if (!d) notFound()
  return d
}

export async function generateMetadata(props: PageProps<"/[lang]/dawn-dusk/[slug]">): Promise<Metadata> {
  const d = await findDigimon(props)
  const t = await getDictionary()
  return { title: `${d.name} · ${t.dw.short}` }
}

/** Digimon shown on each side of this one in the strip above the stage */
const AROUND = 3

/** Field Guide order (stage, then id), for the arrows */
let orderCache: string[] | null = null
const order = () =>
  (orderCache ??= [...getDw().digimon]
    .sort((a, b) => DW_STAGES.indexOf(a.stage) - DW_STAGES.indexOf(b.stage) || a.id - b.id)
    .map((d) => dwSlug(d.name)))

let maxCache: number[] | null = null
const statMax = () =>
  (maxCache ??= STAT_COLUMNS.map((s) => Math.max(...getDw().digimon.map((d) => d.stats[s]))))

export default async function DawnDuskDigimonPage(props: PageProps<"/[lang]/dawn-dusk/[slug]">) {
  const d = await findDigimon(props)
  const locale = await getLocale()
  const t = await getDictionary()
  const dw = getDw()
  const slug = dwSlug(d.name)
  const move = (id: number) => dw.moves[id] as DwMove | undefined
  const at = order().indexOf(slug)
  const data: DwScreenData = {
    d,
    slug,
    sprite: spriteOf(d),
    traits: d.traits.map((i) => dw.traits[i]).filter(Boolean),
    support: dw.traits[d.supportTrait] ?? null,
    signature: (d.signature && move(d.signature)) || null,
    moves: d.moves
      .map(move)
      .filter((m): m is DwMove => Boolean(m?.name))
      .sort((a, b) => a.level - b.level),
    special: specialOf(d.name, locale),
    statMax: statMax(),
    prev: order()[at - 1] ?? null,
    next: order()[at + 1] ?? null,
    around: order()
      .slice(Math.max(0, at - AROUND), at + AROUND + 1)
      .map((s) => {
        const x = dw.bySlug.get(s)!
        const { w, h, body, boost } = spriteOf(x)
        return { slug: s, name: x.name, id: x.id, stage: x.stage, w, h, body, boost, current: s === slug }
      }),
  }
  return <DwScreen data={data} locale={locale} t={t} />
}

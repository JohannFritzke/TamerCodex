"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { SearchIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Field, FieldLabel } from "@/components/ui/field"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { AttributeBadge, DigimonAvatar, Dot, ElementDot } from "@/components/game/bits"
import { SimpleSelect } from "@/components/game/simple-select"
import { useIncremental } from "@/hooks/use-incremental"
import { ATTRIBUTES, ATTRIBUTE_COLOR, ELEMENTS, MAIN_GENERATIONS, STATS } from "@/lib/constants"
import type { Dictionary } from "@/lib/dictionaries"
import { fmt, htmlLang, type Locale } from "@/lib/i18n"
import type { DigimonCardView, LookupNames } from "@/lib/view-types"

type StatMode = "99" | "base"
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

interface Props {
  locale: Locale
  t: Dictionary
  names: LookupNames
  digimon: DigimonCardView[]
  /** Packs that have Digimon (for the DLC filter) */
  packs: string[]
}

/** Reads ?gen= and ?q= from the URL (links and search from the home page) */
export function DigimonListFromUrl(props: Props) {
  const params = useSearchParams()
  const gen = params.get("gen")
  const q = params.get("q") ?? ""
  return <DigimonList key={`${gen}|${q}`} {...props} initialGen={gen} initialQuery={q} />
}

export function DigimonList({
  locale,
  t,
  names,
  digimon,
  packs,
  initialGen,
  initialQuery = "",
}: Props & { initialGen?: string | null; initialQuery?: string }) {
  const [mode, setMode] = React.useState<StatMode>("99")
  const [q, setQ] = React.useState(initialQuery)
  const [gens, setGens] = React.useState<string[]>(initialGen ? [initialGen] : [])
  const [attrs, setAttrs] = React.useState<string[]>([])
  const [weak, setWeak] = React.useState<string | null>(null)
  const [pack, setPack] = React.useState<string | null>(null)
  const [sort, setSort] = React.useState<string | null>("fg")

  const statsOf = React.useCallback((d: DigimonCardView) => (mode === "99" && d.s99 ? d.s99 : d.base), [mode])
  const nf = React.useMemo(() => new Intl.NumberFormat(htmlLang[locale]), [locale])

  const list = React.useMemo(() => {
    const query = q.trim().toLowerCase()
    const weakIndex = weak ? ELEMENTS.indexOf(weak as (typeof ELEMENTS)[number]) : -1
    const result = digimon.filter(
      (d) =>
        (!query ||
          d.name.toLowerCase().includes(query) ||
          d.nameAlt.toLowerCase().includes(query) ||
          String(d.fg) === query.replace("#", "")) &&
        (!gens.length || gens.includes(String(d.gen))) &&
        (!attrs.length || attrs.includes(String(d.attr))) &&
        (weakIndex < 0 || d.res[weakIndex] > 1) &&
        (!pack || d.pack === pack)
    )
    const key = sort ?? "fg"
    const statIndex = STATS.indexOf(key as (typeof STATS)[number])
    if (key === "name") return result.sort((a, b) => a.name.localeCompare(b.name, htmlLang[locale]))
    if (key === "fg") return result.sort((a, b) => a.fg - b.fg)
    const value = key === "total" ? (d: DigimonCardView) => sum(statsOf(d)) : (d: DigimonCardView) => statsOf(d)[statIndex]
    return result.sort((a, b) => value(b) - value(a))
  }, [digimon, q, gens, attrs, weak, pack, sort, statsOf, locale])

  const { count: shownCount, more: hasMore, showMore, sentinel } = useIncremental(list.length, 40, list)

  const clear = () => {
    setQ("")
    setGens([])
    setAttrs([])
    setWeak(null)
    setPack(null)
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">{t.nav.digimon}</h1>
          <p className="text-sm text-muted-foreground">{fmt(t.common.countDigimon, { n: list.length })}</p>
        </div>
        <Tabs value={mode} onValueChange={(v) => setMode(v as StatMode)}>
          <TabsList>
            <TabsTrigger value="99">{t.common.level99}</TabsTrigger>
            <TabsTrigger value="base">{t.common.base}</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <Card className="gap-4 px-4">
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
          <Field className="sm:col-span-2 md:col-span-1">
            <FieldLabel htmlFor="list-q">{t.list.searchLabel}</FieldLabel>
            <InputGroup>
              <InputGroupInput
                id="list-q"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t.search.placeholder.replace(/ ou skill| or skills/, "")}
                autoComplete="off"
              />
              <InputGroupAddon>
                <SearchIcon />
              </InputGroupAddon>
            </InputGroup>
          </Field>
          <SimpleSelect
            id="list-weak"
            label={t.common.weakTo}
            value={weak}
            onChange={setWeak}
            options={[{ value: null, label: t.common.any }, ...ELEMENTS.map((e) => ({ value: e, label: names.elements[e] }))]}
          />
          <SimpleSelect
            id="list-pack"
            label={t.common.dlc}
            value={pack}
            onChange={setPack}
            options={[{ value: null, label: t.common.allContent }, ...packs.map((p) => ({ value: p, label: names.packs[p] }))]}
          />
          <SimpleSelect
            id="list-sort"
            label={t.common.sortBy}
            value={sort}
            onChange={setSort}
            options={[
              { value: "fg", label: t.common.number },
              { value: "name", label: t.common.name },
              { value: "total", label: t.common.total },
              ...STATS.map((s) => ({ value: s, label: names.stats[s] })),
            ]}
          />
        </div>
        <Field>
          <FieldLabel>{t.common.generation}</FieldLabel>
          <ToggleGroup multiple value={gens} onValueChange={setGens} variant="outline" size="sm" className="flex-wrap">
            {MAIN_GENERATIONS.map((g) => (
              <ToggleGroupItem key={g} value={String(g)}>
                {names.generations[g]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Field>
        <Field>
          <FieldLabel>{t.common.attribute}</FieldLabel>
          <ToggleGroup multiple value={attrs} onValueChange={setAttrs} variant="outline" size="sm" className="flex-wrap">
            {ATTRIBUTES.map((a) => (
              <ToggleGroupItem key={a} value={String(a)}>
                <Dot color={ATTRIBUTE_COLOR[a]} />
                {names.attributes[a]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Field>
      </Card>

      {list.length ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            {list.slice(0, shownCount).map((d) => (
              <DigimonCard key={d.id} d={d} locale={locale} t={t} names={names} total={nf.format(sum(statsOf(d)))} />
            ))}
          </div>
          {hasMore && (
            <div ref={sentinel} className="flex justify-center">
              <Button variant="outline" onClick={showMore}>
                {t.common.showMore}
              </Button>
            </div>
          )}
        </>
      ) : (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>{t.list.emptyTitle}</EmptyTitle>
            <EmptyDescription>{t.list.emptyDescription}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={clear}>
              {t.list.clearFilters}
            </Button>
          </EmptyContent>
        </Empty>
      )}
    </div>
  )
}

const DigimonCard = React.memo(function DigimonCard({
  d,
  locale,
  t,
  names,
  total,
}: {
  d: DigimonCardView
  locale: Locale
  t: Dictionary
  names: LookupNames
  total: string
}) {
  const weak = ELEMENTS.filter((_, i) => d.res[i] > 1)
  return (
    <Link href={`/${locale}/digimon/${d.slug}`} className="group/link rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring">
    <Card className="relative h-full gap-3 pt-5 transition-colors group-hover/link:ring-ring/60">
      <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: d.color }} />
      <div className="flex items-center gap-3 px-4">
        <DigimonAvatar digimon={d} size={44} />
        <div className="grid min-w-0">
          <span className="text-xs text-muted-foreground tabular-nums">#{d.fg}</span>
          <span className="truncate text-sm font-medium">{d.name}</span>
        </div>
      </div>
      <div className="flex flex-wrap gap-1 px-4">
        <Badge variant="secondary">{names.generations[d.gen]}</Badge>
        <AttributeBadge attr={d.attr} name={names.attributes[d.attr]} />
      </div>
      <div className="grid gap-1 px-4">
        <span className="text-xs text-muted-foreground">{t.common.weakTo}</span>
        <div className="flex flex-wrap gap-x-2 gap-y-1">
          {weak.length ? (
            weak.map((e) => (
              <span key={e} className="inline-flex items-center gap-1 text-xs">
                <ElementDot element={e} />
                {names.elements[e]}
              </span>
            ))
          ) : (
            <span className="text-xs text-muted-foreground">{t.common.none}</span>
          )}
        </div>
      </div>
      <div className="mt-auto flex justify-between px-4 text-sm">
        <span className="text-muted-foreground">{t.common.total}</span>
        <span className="font-semibold tabular-nums">{total}</span>
      </div>
    </Card>
    </Link>
  )
})

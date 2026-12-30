"use client"

import * as React from "react"
import Link from "next/link"
import { SearchIcon, SlidersHorizontalIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { SimpleSelect } from "@/components/game/simple-select"
import { DwSpriteBox, SpeciesIcon, VersionGlyph, VersionIcon } from "@/components/dwdd/bits"
import { useIncremental } from "@/hooks/use-incremental"
import type { Dictionary } from "@/lib/dictionaries"
import {
  DW_ELEMENTS,
  DW_ROLES,
  DW_SPECIES,
  DW_STAGES,
  DW_STATS,
  DW_VERSIONS,
  type DwCard,
} from "@/lib/dwdd-types"
import { fmt, htmlLang, type Locale } from "@/lib/i18n"
import { cn } from "@/lib/utils"

// The Dawn/Dusk Field Guide: the same look as Time Stranger's list. Search and filters in the left
// column, every Digimon with its battle sprite in the grid; a click opens its page.

const STAGE_ORDER = Object.fromEntries(DW_STAGES.map((s, i) => [s, i]))

export function DwList({
  locale,
  t,
  digimon,
}: {
  locale: Locale
  t: Dictionary
  digimon: DwCard[]
}) {
  const w = t.dw
  const [q, setQ] = React.useState("")
  const [stages, setStages] = React.useState<string[]>([])
  const [species, setSpecies] = React.useState<string[]>([])
  const [versions, setVersions] = React.useState<string[]>([])
  const [role, setRole] = React.useState<string | null>(null)
  const [strong, setStrong] = React.useState<string | null>(null)
  const [sort, setSort] = React.useState<string | null>("stage")

  const stageCount = React.useMemo(() => {
    const c: Record<string, number> = {}
    for (const d of digimon) {
      c[d.stage] = (c[d.stage] ?? 0) + 1
      if (d.version) c[d.version] = (c[d.version] ?? 0) + 1
    }
    return c
  }, [digimon])

  const list = React.useMemo(() => {
    const query = q.trim().toLowerCase()
    const result = digimon.filter(
      (d) =>
        (!query || d.name.toLowerCase().includes(query)) &&
        (!stages.length || stages.includes(d.stage)) &&
        (!species.length || species.includes(d.species)) &&
        (!versions.length || (d.version !== null && versions.includes(d.version))) &&
        (!role || d.role === role) &&
        (!strong || d.strong.includes(strong))
    )
    const key = sort ?? "stage"
    if (key === "name")
      return result.sort((a, b) => a.name.localeCompare(b.name, htmlLang[locale]))
    if (key === "stage")
      return result.sort((a, b) => STAGE_ORDER[a.stage] - STAGE_ORDER[b.stage] || a.id - b.id)
    const i = DW_STATS.indexOf(key as (typeof DW_STATS)[number])
    return result.sort((a, b) => b.stats[i] - a.stats[i])
  }, [digimon, q, stages, species, versions, role, strong, sort, locale])

  const { count: shownCount, more: hasMore, showMore, sentinel } = useIncremental(list.length, 80, list)
  const href = (d: DwCard) => `/${locale}/dawn-dusk/${d.slug}`

  const clear = () => {
    setQ("")
    setStages([])
    setSpecies([])
    setVersions([])
    setRole(null)
    setStrong(null)
  }
  const activeFilters = stages.length + species.length + versions.length + (role ? 1 : 0) + (strong ? 1 : 0)

  const filters = (id: string) => (
    <>
      <FilterGroup title={w.stage}>
        <ToggleGroup multiple value={stages} onValueChange={setStages} spacing={1.5} className={GRID}>
          {DW_STAGES.map((s) => (
            <ToggleGroupItem key={s} value={s} className={GRID_CHIP}>
              {w.stages[s]}
              <span className="ml-auto text-xs text-muted-foreground tabular-nums">{stageCount[s] ?? 0}</span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </FilterGroup>

      <FilterGroup title={w.species}>
        <ToggleGroup multiple value={species} onValueChange={setSpecies} spacing={1.5} className={GRID}>
          {DW_SPECIES.map((s) => (
            <ToggleGroupItem key={s} value={s} className={GRID_CHIP}>
              <SpeciesIcon species={s} />
              {w.speciesNames[s]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </FilterGroup>

      <FilterGroup title={w.version.label}>
        <ToggleGroup multiple value={versions} onValueChange={setVersions} spacing={1.5} className={GRID}>
          {DW_VERSIONS.map((v) => (
            <ToggleGroupItem key={v} value={v} className={GRID_CHIP}>
              <VersionGlyph version={v} />
              {w.version[v]}
              <span className="ml-auto text-xs text-muted-foreground tabular-nums">{stageCount[v] ?? 0}</span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </FilterGroup>

      <div className="grid grid-cols-3 gap-2.5 max-sm:grid-cols-2">
        <SimpleSelect
          id={`${id}-role`}
          label={w.role}
          value={role}
          onChange={setRole}
          options={[{ value: null, label: w.any }, ...DW_ROLES.map((r) => ({ value: r, label: w.roles[r] }))]}
        />
        <SimpleSelect
          id={`${id}-strong`}
          label={w.resistsTo}
          value={strong}
          onChange={setStrong}
          options={[{ value: null, label: w.any }, ...DW_ELEMENTS.map((e) => ({ value: e, label: w.elements[e] }))]}
        />
        <SimpleSelect
          id={`${id}-sort`}
          label={w.sortBy}
          value={sort}
          onChange={setSort}
          options={[
            { value: "stage", label: w.sortStage },
            { value: "name", label: w.sortName },
            ...DW_STATS.map((s) => ({ value: s, label: w.stats[s] })),
          ]}
        />
      </div>
    </>
  )

  return (
    <div className="game-screen grid w-full gap-6 px-4 pt-4 pb-10 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:gap-7 lg:px-8 lg:pt-6 lg:pb-6">
      <aside className="flex min-w-0 flex-col gap-5 lg:sticky lg:gap-4 lg:pr-3 lg:top-[calc(var(--header-h)+1.5rem)] lg:scroll-thin lg:h-[calc(100svh-var(--header-h)-3rem)] lg:self-start lg:overflow-y-auto">
        <h1 className="text-[30px] leading-[1.05] font-bold tracking-[-0.025em] lg:text-[40px]">{w.listTitle}</h1>
        <InputGroup className="h-10">
          <InputGroupInput
            aria-label={w.searchLabel}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={w.search}
            autoComplete="off"
          />
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
        </InputGroup>

        <Sheet>
          <SheetTrigger render={<Button variant="outline" size="lg" className="h-11 self-start lg:hidden" />}>
            <SlidersHorizontalIcon data-icon="inline-start" />
            {w.filters}
            {activeFilters > 0 && (
              <span className="rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground tabular-nums">
                {activeFilters}
              </span>
            )}
          </SheetTrigger>
          <SheetContent side="bottom" className="max-h-[85svh] gap-5 overflow-y-auto p-5">
            <SheetHeader className="p-0">
              <SheetTitle>{w.filters}</SheetTitle>
            </SheetHeader>
            {filters("sheet")}
          </SheetContent>
        </Sheet>
        <div className="hidden flex-col gap-4 lg:flex">{filters("list")}</div>
      </aside>

      <section className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[22px] font-bold tabular-nums">
            {fmt(w.shown, { n: list.length, total: digimon.length })}
          </h2>
        </div>

        {list.length ? (
          <>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(112px,1fr))] sm:gap-2.5">
              {list.slice(0, shownCount).map((d) => (
                <Tile
                  key={d.id}
                  d={d}
                  href={href(d)}
                  t={t}
                />
              ))}
            </div>
            {hasMore && (
              <div ref={sentinel} className="flex justify-center py-4">
                <Button variant="outline" onClick={showMore}>
                  {t.common.showMore}
                </Button>
              </div>
            )}
          </>
        ) : (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>{w.emptyTitle}</EmptyTitle>
              <EmptyDescription>{w.emptyDescription}</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button variant="outline" onClick={clear}>
                {w.clearFilters}
              </Button>
            </EmptyContent>
          </Empty>
        )}
      </section>

    </div>
  )
}

/** A filter chip (DESIGN.md): outlined, gold tint when on */
const CHIP =
  "h-8 rounded-lg border border-[#333a48] px-2.5 text-[13px] font-medium text-[#c6cdda] hover:bg-[#1f2430] aria-pressed:border-primary/50 aria-pressed:bg-primary/14 aria-pressed:text-white max-lg:h-10"
/** Stage, species and version share two even columns, so every chip lines up; counts on the right */
const GRID = "grid w-full grid-cols-2"
const GRID_CHIP = cn(CHIP, "w-full justify-start")

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2">
      <h2 className="text-[15px] font-semibold">{title}</h2>
      {children}
    </div>
  )
}

/** A Field Guide entry: species, battle sprite and name. A link, so it also opens in a new tab */
const Tile = React.memo(function Tile({
  d,
  href,
  t,
}: {
  d: DwCard
  href: string
  t: Dictionary
}) {
  return (
    <Link
      href={href}
      className="relative grid justify-items-center gap-1.5 rounded-xl border border-border bg-[#1a1e27] px-1.5 pt-[22px] pb-2.5 transition-colors outline-none hover:border-primary/60 hover:bg-[#1f2430] focus-visible:ring-2 focus-visible:ring-ring"
    >
      <VersionIcon version={d.version} t={t} className="absolute top-2 left-2" />
      <SpeciesIcon species={d.species} className="absolute top-2 right-2" />
      <DwSpriteBox id={d.id} w={d.w} h={d.h} body={d.body} stage={d.stage} boost={d.boost} box={72} />
      <span className="w-full truncate text-center text-[13px] font-medium max-sm:text-xs">{d.name}</span>
    </Link>
  )
})

"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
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
import { Progress } from "@/components/ui/progress"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { ElementIcon } from "@/components/game/bits"
import { SimpleSelect } from "@/components/game/simple-select"
import { DwSpriteBox, SpeciesDot, VersionGlyph, VersionIcon } from "@/components/dwdd/bits"
import { useIncremental } from "@/hooks/use-incremental"
import type { Dictionary } from "@/lib/dictionaries"
import {
  DW_ELEMENT_ICON,
  DW_ELEMENTS,
  DW_ROLES,
  DW_SPECIES,
  DW_STAGES,
  DW_STATS,
  DW_VERSIONS,
  type DwCard,
  type DwElement,
} from "@/lib/dwdd-types"
import { fmt, htmlLang, type Locale } from "@/lib/i18n"
import { cn } from "@/lib/utils"

// The Dawn/Dusk Field Guide: the same look as Time Stranger's list. Search, filters and the picked
// Digimon in the left column, every Digimon with its battle sprite in the grid.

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
  const router = useRouter()
  const [q, setQ] = React.useState("")
  const [stages, setStages] = React.useState<string[]>([])
  const [species, setSpecies] = React.useState<string[]>([])
  const [versions, setVersions] = React.useState<string[]>([])
  const [role, setRole] = React.useState<string | null>(null)
  const [strong, setStrong] = React.useState<string | null>(null)
  const [sort, setSort] = React.useState<string | null>("stage")
  const [picked, setPicked] = React.useState<number | null>(null)

  const nf = React.useMemo(() => new Intl.NumberFormat(htmlLang[locale]), [locale])
  const max = React.useMemo(
    () => DW_STATS.map((_, i) => Math.max(...digimon.map((d) => d.stats[i]))),
    [digimon]
  )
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
  const sel = list.find((d) => d.id === picked) ?? list[0]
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
        <ToggleGroup multiple value={stages} onValueChange={setStages} spacing={1.5} className="flex-wrap">
          {DW_STAGES.map((s) => (
            <ToggleGroupItem key={s} value={s} className={CHIP}>
              {w.stages[s]}
              <span className="text-xs text-muted-foreground tabular-nums">{stageCount[s] ?? 0}</span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </FilterGroup>

      <FilterGroup title={w.species}>
        <ToggleGroup multiple value={species} onValueChange={setSpecies} spacing={1.5} className="flex-wrap">
          {DW_SPECIES.map((s) => (
            <ToggleGroupItem key={s} value={s} className={CHIP}>
              <SpeciesDot species={s} />
              {w.speciesNames[s]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </FilterGroup>

      <FilterGroup title={w.version.label}>
        <ToggleGroup multiple value={versions} onValueChange={setVersions} spacing={1.5} className="flex-wrap">
          {DW_VERSIONS.map((v) => (
            <ToggleGroupItem key={v} value={v} className={CHIP}>
              <VersionGlyph version={v} />
              {w.version[v]}
              <span className="text-xs text-muted-foreground tabular-nums">{stageCount[v] ?? 0}</span>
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
    <div className="game-screen grid w-full gap-6 px-4 pt-4 pb-[230px] lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:gap-7 lg:px-8 lg:pt-6 lg:pb-6">
      <aside className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:scroll-thin lg:h-[calc(100svh-var(--header-h)-3rem)] lg:self-start lg:overflow-y-auto">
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
        <div className="hidden flex-col gap-5 lg:flex">{filters("list")}</div>

        {sel && (
          <div className="mt-auto max-lg:hidden">
            <Preview d={sel} href={href(sel)} t={t} max={max} format={nf.format} />
          </div>
        )}
      </aside>

      <section className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[22px] font-bold tabular-nums">
            {fmt(w.shown, { n: list.length, total: digimon.length })}
          </h2>
          <span className="text-[13px] text-muted-foreground max-sm:hidden">{w.hint}</span>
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
                  picked={d.id === sel?.id}
                  onPick={() => (d.id === sel?.id ? router.push(href(d)) : setPicked(d.id))}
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

      {sel && (
        <div className="fixed inset-x-3 bottom-3 z-30 lg:hidden">
          <Preview d={sel} href={href(sel)} t={t} max={max} format={nf.format} compact />
        </div>
      )}
    </div>
  )
}

/** A filter chip (DESIGN.md): outlined, gold tint when on */
const CHIP =
  "h-8 rounded-lg border border-[#333a48] px-2.5 text-[13px] font-medium text-[#c6cdda] hover:bg-[#1f2430] aria-pressed:border-primary/50 aria-pressed:bg-primary/14 aria-pressed:text-white max-lg:h-10"

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2">
      <h2 className="text-[15px] font-semibold">{title}</h2>
      {children}
    </div>
  )
}

function Preview({
  d,
  href,
  t,
  max,
  format,
  compact,
}: {
  d: DwCard
  href: string
  t: Dictionary
  max: number[]
  format: (n: number) => string
  compact?: boolean
}) {
  const w = t.dw
  return (
    <div
      className={cn(
        "grid gap-3.5 rounded-[14px] border bg-card p-4",
        compact && "gap-3 rounded-2xl border-[#333a48] bg-[#1a1e27] p-3.5 shadow-[0_-12px_32px_rgba(0,0,0,.45)]"
      )}
    >
      <div className="flex items-center gap-3">
        <DwSpriteBox id={d.id} w={d.w} h={d.h} body={d.body} stage={d.stage} boost={d.boost} box={compact ? 48 : 64} className="rounded-lg bg-accent" />
        <div className="grid min-w-0 gap-1">
          <span className={cn("flex min-w-0 items-center gap-2 font-bold", compact ? "text-lg" : "text-xl")}>
            <span className="truncate">{d.name}</span>
            <VersionIcon version={d.version} t={t} />
          </span>
          <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <SpeciesDot species={d.species} />
            {`${w.speciesNames[d.species]} · ${w.stages[d.stage]} · ${w.roles[d.role as keyof typeof w.roles]}`}
          </span>
        </div>
      </div>

      {compact ? (
        <div className="grid grid-cols-4 gap-1.5 tabular-nums">
          {[0, 2, 3, 5].map((i) => (
            <div key={i} className="grid gap-px rounded-lg bg-accent px-2 py-1.5">
              <span className="text-[11px] text-muted-foreground">{w.stats[DW_STATS[i]]}</span>
              <span className="text-[15px] font-bold">{format(d.stats[i])}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-[18px] gap-y-2.5 text-[13px] tabular-nums">
          {DW_STATS.map((s, i) => (
            <div key={s} className="grid gap-1">
              <span className="flex justify-between">
                <span className="text-muted-foreground">{w.stats[s]}</span>
                <span className="font-semibold">{format(d.stats[i])}</span>
              </span>
              <Progress
                value={(d.stats[i] / max[i]) * 100}
                aria-label={w.stats[s]}
                className={cn(
                  "**:data-[slot=progress-track]:h-1.5 **:data-[slot=progress-track]:rounded-[3px] **:data-[slot=progress-track]:bg-track",
                  i === 0
                    ? "**:data-[slot=progress-indicator]:bg-hp"
                    : i === 1
                      ? "**:data-[slot=progress-indicator]:bg-sp"
                      : "**:data-[slot=progress-indicator]:bg-[#dfe4ee]"
                )}
              />
            </div>
          ))}
          {d.strong.length > 0 && (
            <span className="col-span-2 flex items-center gap-1.5 text-muted-foreground">
              {w.resistsTo}
              {d.strong.map((e) => (
                <ElementIcon key={e} element={DW_ELEMENT_ICON[e as DwElement]} className="size-4" />
              ))}
            </span>
          )}
        </div>
      )}

      <Button render={<Link href={href} />} nativeButton={false} size="lg" className="h-10 w-full max-lg:h-11">
        {fmt(w.openPage, { name: d.name })}
      </Button>
    </div>
  )
}

/** A Field Guide entry: species, battle sprite and name. A link, so it also opens in a new tab */
const Tile = React.memo(function Tile({
  d,
  href,
  t,
  picked,
  onPick,
}: {
  d: DwCard
  href: string
  t: Dictionary
  picked: boolean
  onPick: () => void
}) {
  return (
    <Link
      href={href}
      aria-current={picked ? "true" : undefined}
      onClick={(e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return
        e.preventDefault()
        onPick()
      }}
      className={cn(
        "relative grid justify-items-center gap-1.5 rounded-xl border px-1.5 pt-[22px] pb-2.5 transition-colors outline-none hover:bg-[#1f2430] focus-visible:ring-2 focus-visible:ring-ring",
        picked ? "border-primary bg-primary/10 hover:bg-primary/14" : "border-border bg-[#1a1e27]"
      )}
    >
      <VersionIcon version={d.version} t={t} className="absolute top-2 left-2" />
      <SpeciesDot species={d.species} className="absolute top-2.5 right-2.5" />
      <DwSpriteBox id={d.id} w={d.w} h={d.h} body={d.body} stage={d.stage} boost={d.boost} box={72} />
      <span className="w-full truncate text-center text-[13px] font-medium max-sm:text-xs">{d.name}</span>
    </Link>
  )
})

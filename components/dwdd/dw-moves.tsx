"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { SearchIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { ElementIcon } from "@/components/game/bits"
import { SimpleSelect } from "@/components/game/simple-select"
import { DwFace, FaceCard } from "@/components/dwdd/bits"
import { useIncremental } from "@/hooks/use-incremental"
import type { Dictionary } from "@/lib/dictionaries"
import {
  DW_ELEMENT_ICON,
  DW_ELEMENTS,
  DW_TRAIT_CATEGORIES,
  type DwMini,
  type DwMoveRow,
  type DwTraitFamily,
} from "@/lib/dwdd-types"
import { fmt, htmlLang, type Locale } from "@/lib/i18n"
import { cn } from "@/lib/utils"

// Dawn/Dusk Moves & Traits: one page, two tabs. Moves are fixed per Digimon in this game, so both
// tabs answer "who has this?": filters on the left, the list in the middle, the picked one and its
// Digimon on the right.

interface Props {
  locale: Locale
  t: Dictionary
  moves: DwMoveRow[]
  families: DwTraitFamily[]
  digimon: Record<number, DwMini>
}

type Tab = "moves" | "traits"

/** Reads ?tab= and ?q= from the URL (links from the Digimon page) */
export function DwMovesTraitsFromUrl(props: Props) {
  const params = useSearchParams()
  const tab: Tab = params.get("tab") === "traits" ? "traits" : "moves"
  const q = params.get("q") ?? ""
  return <DwMovesTraits key={`${tab}:${q}`} {...props} initialTab={tab} initialQuery={q} />
}

export function DwMovesTraits({
  initialTab = "moves",
  initialQuery = "",
  ...props
}: Props & { initialTab?: Tab; initialQuery?: string }) {
  const [tab, setTab] = React.useState<Tab>(initialTab)
  const m = props.t.dw.mt
  const tabs = (
    <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
      <TabsList className="h-11! w-full">
        <TabsTrigger value="moves" className="text-sm">
          {m.tabs.moves}
          <span className="text-xs text-muted-foreground tabular-nums">{props.moves.length}</span>
        </TabsTrigger>
        <TabsTrigger value="traits" className="text-sm">
          {m.tabs.traits}
          <span className="text-xs text-muted-foreground tabular-nums">
            {props.families.reduce((n, f) => n + f.tiers.length, 0)}
          </span>
        </TabsTrigger>
      </TabsList>
    </Tabs>
  )
  // A query only fills the tab it was sent to
  return tab === "moves" ? (
    <MovesView {...props} tabs={tabs} initialQuery={initialTab === "moves" ? initialQuery : ""} />
  ) : (
    <TraitsView {...props} tabs={tabs} initialQuery={initialTab === "traits" ? initialQuery : ""} />
  )
}

interface ViewProps extends Props {
  tabs: React.ReactNode
  initialQuery: string
}

/** The three columns both tabs share */
function Layout({
  title,
  tabs,
  filters,
  list,
  detail,
}: {
  title: string
  tabs: React.ReactNode
  filters: React.ReactNode
  list: React.ReactNode
  detail: React.ReactNode
}) {
  return (
    <div className="game-screen grid w-full gap-6 px-4 pt-4 pb-10 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:gap-7 lg:px-8 lg:pt-6 lg:pb-6 2xl:grid-cols-[minmax(0,340px)_minmax(0,1fr)_minmax(0,1.1fr)]">
      <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:scroll-thin lg:h-[calc(100svh-var(--header-h)-3rem)] lg:self-start lg:overflow-y-auto lg:pr-3 lg:row-span-2 2xl:row-span-1">
        <h1 className="text-[30px] leading-[1.05] font-bold tracking-[-0.025em] lg:text-[40px]">{title}</h1>
        {tabs}
        {filters}
      </aside>
      <div className="min-w-0 max-2xl:order-last 2xl:order-none">{list}</div>
      <div className="min-w-0 2xl:sticky 2xl:top-[calc(var(--header-h)+1.5rem)] 2xl:scroll-thin 2xl:max-h-[calc(100svh-var(--header-h)-3rem)] 2xl:self-start 2xl:overflow-y-auto">
        {detail}
      </div>
    </div>
  )
}

function Search({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <InputGroup className="h-10">
      <InputGroupInput
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={label}
        autoComplete="off"
        type="search"
      />
      <InputGroupAddon>
        <SearchIcon />
      </InputGroupAddon>
    </InputGroup>
  )
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2">
      <h2 className="text-[15px] font-semibold">{title}</h2>
      {children}
    </div>
  )
}

/** A filter chip (DESIGN.md): outlined, gold tint when on; two even columns */
const CHIP =
  "h-8 w-full justify-start rounded-lg border border-[#333a48] px-2.5 text-[13px] font-medium text-[#c6cdda] hover:bg-[#1f2430] aria-pressed:border-primary/50 aria-pressed:bg-primary/14 aria-pressed:text-white max-lg:h-10"
const GRID = "grid w-full grid-cols-2"
const ROW_ON = "bg-primary/10 shadow-[inset_0_0_0_1px] shadow-primary/45"

/** One choice at a time, or none */
function SingleChips<T extends string>({
  value,
  onChange,
  items,
}: {
  value: T | null
  onChange: (v: T | null) => void
  items: { value: T; label: React.ReactNode; count?: number }[]
}) {
  return (
    <ToggleGroup
      value={value ? [value] : []}
      onValueChange={(v) => onChange((v[0] as T | undefined) ?? null)}
      spacing={1.5}
      className={GRID}
    >
      {items.map((it) => (
        <ToggleGroupItem key={it.value} value={it.value} className={CHIP}>
          {it.label}
          {it.count !== undefined && (
            <span className="ml-auto text-xs text-muted-foreground tabular-nums">{it.count}</span>
          )}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

function Nothing({ t }: { t: Dictionary }) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyTitle>{t.dw.mt.emptyTitle}</EmptyTitle>
        <EmptyDescription>{t.dw.mt.emptyDescription}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

const Panel = ({ children }: { children: React.ReactNode }) => (
  <section className="grid content-start gap-5 rounded-2xl border border-border bg-[#181c24] p-5 lg:p-6">
    {children}
  </section>
)

/** A small face with the name on hover, for long lists of holders */
function FaceChip({ d, locale }: { d: DwMini; locale: Locale }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Link
            href={`/${locale}/dawn-dusk/${d.slug}`}
            aria-label={d.name}
            className="grid size-11 place-items-center rounded-lg transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
          />
        }
      >
        <DwFace id={d.id} />
      </TooltipTrigger>
      <TooltipContent>{d.name}</TooltipContent>
    </Tooltip>
  )
}

const Tile = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="grid gap-0.5 rounded-xl border border-border bg-[#1a1e27] px-3.5 py-3">
    <span className="text-xs text-muted-foreground">{label}</span>
    <span className="text-2xl font-bold tabular-nums">{value}</span>
  </div>
)

// ---------- Moves ----------

function MovesView({ locale, t, moves, digimon, tabs, initialQuery }: ViewProps) {
  const w = t.dw
  const m = w.mt
  const [q, setQ] = React.useState(initialQuery)
  const [element, setElement] = React.useState<string | null>(null)
  const [kind, setKind] = React.useState<"common" | "signature" | null>(null)
  const [sort, setSort] = React.useState<string | null>("level")
  const [picked, setPicked] = React.useState<number | null>(() => {
    const exact = moves.filter((x) => x.name.toLowerCase() === initialQuery.trim().toLowerCase())
    return exact.length === 1 ? exact[0].id : null
  })

  const counts = React.useMemo(() => {
    const c: Record<string, number> = { common: 0, signature: 0 }
    for (const x of moves) {
      if (x.element) c[x.element] = (c[x.element] ?? 0) + 1
      c[x.signature ? "signature" : "common"]++
    }
    return c
  }, [moves])

  const list = React.useMemo(() => {
    const query = q.trim().toLowerCase()
    const result = moves.filter(
      (x) =>
        (!query ||
          x.name.toLowerCase().includes(query) ||
          x.learners.some((id) => digimon[id]?.name.toLowerCase().includes(query))) &&
        (!element || x.element === element) &&
        (!kind || x.signature === (kind === "signature"))
    )
    const name = (a: DwMoveRow, b: DwMoveRow) => a.name.localeCompare(b.name, htmlLang[locale])
    const by: Record<string, (a: DwMoveRow, b: DwMoveRow) => number> = {
      // A signature move is there from the start (the game says level 1): after the learned ones
      level: (a, b) => Number(a.signature) - Number(b.signature) || a.level - b.level || name(a, b),
      name,
      power: (a, b) => b.power - a.power || name(a, b),
      mp: (a, b) => a.mp - b.mp || name(a, b),
      learners: (a, b) => b.learners.length - a.learners.length || name(a, b),
    }
    return result.sort(by[sort ?? "level"])
  }, [moves, digimon, q, element, kind, sort, locale])
  const { count, more, showMore, sentinel } = useIncremental(list.length, 80, list)
  const sel = list.find((x) => x.id === picked) ?? list[0]

  const filters = (
    <>
      <Search label={m.searchMoves} value={q} onChange={setQ} />
      <FilterGroup title={m.element}>
        <SingleChips
          value={element}
          onChange={setElement}
          items={DW_ELEMENTS.map((e) => ({
            value: e,
            label: (
              <>
                <ElementIcon element={DW_ELEMENT_ICON[e]} className="size-4" />
                {w.elements[e]}
              </>
            ),
            count: counts[e] ?? 0,
          }))}
        />
      </FilterGroup>
      <FilterGroup title={m.kind}>
        <SingleChips
          value={kind}
          onChange={setKind}
          items={(["common", "signature"] as const).map((k) => ({ value: k, label: m.kinds[k], count: counts[k] }))}
        />
      </FilterGroup>
      <SimpleSelect
        id="dw-moves-sort"
        label={w.sortBy}
        value={sort}
        onChange={setSort}
        options={(["level", "name", "power", "mp", "learners"] as const).map((s) => ({ value: s, label: m.sort[s] }))}
      />
    </>
  )

  const COLS = "grid-cols-[16px_minmax(0,1fr)_52px_44px_36px_76px] max-sm:grid-cols-[16px_minmax(0,1fr)_44px_36px]"
  const listNode = (
    <section className="grid gap-2">
      <h2 className="text-[22px] font-bold tabular-nums">{fmt(m.movesShown, { n: list.length })}</h2>
      {list.length ? (
        <div className="grid gap-0.5">
          <div className={cn("grid gap-2.5 px-2.5 pb-1 text-xs text-muted-foreground", COLS)}>
            <span />
            <span />
            <span className="max-sm:hidden">{m.level}</span>
            <span className="text-right">{m.power}</span>
            <span className="text-right">{m.mp}</span>
            <span className="text-right max-sm:hidden">{m.who}</span>
          </div>
          {list.slice(0, count).map((x) => (
            <button
              key={x.id}
              type="button"
              aria-pressed={x.id === sel?.id}
              onClick={() => {
                setPicked(x.id)
                if (window.matchMedia("(max-width: 1535px)").matches) window.scrollTo({ top: 0, behavior: "smooth" })
              }}
              className={cn(
                "grid h-10 items-center gap-2.5 rounded-lg px-2.5 text-left text-sm transition-colors outline-none hover:bg-[#1f2430] focus-visible:ring-2 focus-visible:ring-ring",
                COLS,
                x.id === sel?.id && ROW_ON
              )}
            >
              <ElementIcon element={x.element ? DW_ELEMENT_ICON[x.element] : null} className="size-4" />
              <span className="flex min-w-0 items-baseline gap-2">
                <span className="truncate">{x.name}</span>
                {x.signature && <span className="shrink-0 text-[11px] font-semibold text-highlight">{w.signature}</span>}
              </span>
              <span className="text-[13px] text-muted-foreground tabular-nums max-sm:hidden">
                {x.signature ? "–" : fmt(w.level, { n: x.level })}
              </span>
              <span className="text-right text-muted-foreground tabular-nums">{x.power}</span>
              <span className="text-right font-semibold tabular-nums">{x.mp}</span>
              <span className="text-right text-xs text-muted-foreground tabular-nums max-sm:hidden">
                {fmt(m.nDigimon, { n: x.learners.length })}
              </span>
            </button>
          ))}
          {more && (
            <div ref={sentinel} className="flex justify-center py-4">
              <Button variant="outline" onClick={showMore}>
                {t.common.showMore}
              </Button>
            </div>
          )}
        </div>
      ) : (
        <Nothing t={t} />
      )}
    </section>
  )

  const who = sel ? sel.learners.map((id) => digimon[id]).filter(Boolean) : []
  const detail = sel && (
    <Panel>
      <header className="grid gap-2.5">
        <h2 className="text-[30px] leading-tight font-bold tracking-[-0.02em]">{sel.name}</h2>
        <div className="flex flex-wrap gap-2">
          {sel.element && (
            <Badge variant="secondary" className="h-7 gap-1.5 text-sm font-normal">
              <ElementIcon element={DW_ELEMENT_ICON[sel.element]} className="size-4" />
              {w.elements[sel.element]}
            </Badge>
          )}
          {sel.signature ? (
            <Badge variant="secondary" className="h-7 text-sm font-normal text-highlight">
              {w.signature}
            </Badge>
          ) : (
            <Badge variant="secondary" className="h-7 text-sm font-normal">
              {fmt(m.learnsAt, { n: sel.level })}
            </Badge>
          )}
        </div>
      </header>
      <div className="grid grid-cols-4 gap-2 max-sm:grid-cols-2">
        <Tile label={m.power} value={sel.power} />
        <Tile label={m.mp} value={sel.mp} />
        <Tile label={m.hits} value={`×${sel.hits}`} />
        <Tile label={m.level} value={sel.signature ? "–" : sel.level} />
      </div>
      <div className="grid gap-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-base font-bold">{sel.signature ? m.signatureOf : m.learners}</h3>
          <span className="text-[13px] text-muted-foreground">
            {sel.signature ? m.signatureNote : fmt(m.nDigimon, { n: who.length })}
          </span>
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-2">
          {who.map((d) => (
            <FaceCard key={d.id} d={d} locale={locale} t={t} />
          ))}
        </div>
      </div>
    </Panel>
  )

  return <Layout title={m.title} tabs={tabs} filters={filters} list={listNode} detail={detail} />
}

// ---------- Traits ----------

function TraitsView({ locale, t, families, digimon, tabs, initialQuery }: ViewProps) {
  const m = t.dw.mt
  const [q, setQ] = React.useState(initialQuery)
  const [category, setCategory] = React.useState<string | null>(null)
  const [picked, setPicked] = React.useState<string | null>(() => {
    const query = initialQuery.trim().toLowerCase()
    return families.find((f) => f.tiers.some((x) => x.name.toLowerCase() === query))?.key ?? null
  })

  const counts = React.useMemo(() => {
    const c: Record<string, number> = {}
    for (const f of families) c[f.category] = (c[f.category] ?? 0) + 1
    return c
  }, [families])

  const list = React.useMemo(() => {
    const query = q.trim().toLowerCase()
    return families
      .filter(
        (f) =>
          (!category || f.category === category) &&
          (!query ||
            f.tiers.some(
              (x) =>
                x.name.toLowerCase().includes(query) ||
                x.holders.some((id) => digimon[id]?.name.toLowerCase().includes(query))
            ))
      )
      .sort(
        (a, b) =>
          DW_TRAIT_CATEGORIES.indexOf(a.category) - DW_TRAIT_CATEGORIES.indexOf(b.category) ||
          a.tiers[0].id - b.tiers[0].id
      )
  }, [families, digimon, q, category])
  const sel = list.find((f) => f.key === picked) ?? list[0]
  const holdersOf = (f: DwTraitFamily) => new Set(f.tiers.flatMap((x) => x.holders)).size

  const filters = (
    <>
      <Search label={m.searchTraits} value={q} onChange={setQ} />
      <FilterGroup title={m.category}>
        <SingleChips
          value={category}
          onChange={setCategory}
          items={DW_TRAIT_CATEGORIES.map((c) => ({ value: c, label: m.categories[c], count: counts[c] ?? 0 }))}
        />
      </FilterGroup>
    </>
  )

  const listNode = (
    <section className="grid gap-2">
      <h2 className="text-[22px] font-bold tabular-nums">
        {fmt(m.traitsShown, { n: list.reduce((n, f) => n + f.tiers.length, 0) })}
      </h2>
      {list.length ? (
        <div className="grid gap-0.5">
          {list.map((f, i) => (
            <React.Fragment key={f.key}>
              {(i === 0 || list[i - 1].category !== f.category) && (
                <h3 className="px-2.5 pt-3 pb-1 text-xs font-semibold text-muted-foreground">
                  {m.categories[f.category]}
                </h3>
              )}
              <button
                type="button"
                aria-pressed={f.key === sel?.key}
                onClick={() => {
                  setPicked(f.key)
                  if (window.matchMedia("(max-width: 1535px)").matches) window.scrollTo({ top: 0, behavior: "smooth" })
                }}
                className={cn(
                  "grid min-h-12 grid-cols-[minmax(0,1fr)_auto_76px] items-center gap-2.5 rounded-lg px-2.5 py-1 text-left transition-colors outline-none hover:bg-[#1f2430] focus-visible:ring-2 focus-visible:ring-ring max-sm:grid-cols-[minmax(0,1fr)_auto]",
                  f.key === sel?.key && ROW_ON
                )}
              >
                <span className="grid min-w-0 gap-px">
                  <span className="truncate text-sm font-semibold">{f.name}</span>
                  <span className="truncate text-xs text-muted-foreground">{f.tiers[f.tiers.length - 1].text}</span>
                </span>
                <span className="flex gap-[3px]" aria-label={fmt(m.tiers, { n: f.tiers.length })}>
                  {f.tiers.map((x, k) => (
                    <span
                      key={x.id}
                      className="grid h-[18px] min-w-[18px] place-items-center rounded-[5px] bg-[#232834] px-1 text-[11px] font-semibold text-[#c6cdda]"
                    >
                      {f.tiers.length > 1 && k === f.tiers.length - 1 ? "★" : k + 1}
                    </span>
                  ))}
                </span>
                <span className="text-right text-xs text-muted-foreground tabular-nums max-sm:hidden">
                  {fmt(m.nDigimon, { n: holdersOf(f) })}
                </span>
              </button>
            </React.Fragment>
          ))}
        </div>
      ) : (
        <Nothing t={t} />
      )}
    </section>
  )

  const detail = sel && (
    <Panel>
      <header className="grid gap-2.5">
        <h2 className="text-[30px] leading-tight font-bold tracking-[-0.02em]">{sel.name}</h2>
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary" className="h-7 text-sm font-normal">
            {m.categories[sel.category]}
          </Badge>
          {sel.tiers.length > 1 && (
            <Badge variant="secondary" className="h-7 text-sm font-normal">
              {fmt(m.tiers, { n: sel.tiers.length })}
            </Badge>
          )}
        </div>
        {sel.category === "support" && <p className="text-sm text-muted-foreground">{m.supportNote}</p>}
      </header>
      <div className="grid gap-2.5">
        {sel.tiers.map((x) => (
          <div key={x.id} className="grid gap-2 rounded-xl border border-border bg-[#1a1e27] px-3.5 py-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <h3 className="text-[15px] font-bold">{x.name}</h3>
              <span className="text-[13px] text-muted-foreground">{fmt(m.nDigimon, { n: x.holders.length })}</span>
            </div>
            <p className="text-sm text-[#c6cdda]">{x.text}</p>
            <div className="-mx-1 flex flex-wrap">
              {x.holders.map((id) => digimon[id] && <FaceChip key={id} d={digimon[id]} locale={locale} />)}
            </div>
          </div>
        ))}
      </div>
    </Panel>
  )

  return <Layout title={m.title} tabs={tabs} filters={filters} list={listNode} detail={detail} />
}

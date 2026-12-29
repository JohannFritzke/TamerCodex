"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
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
import {
  AttributeIcon,
  DigimonAvatar,
  DotSprite,
  ElementIcon,
  Portrait,
} from "@/components/game/bits"
import { SimpleSelect } from "@/components/game/simple-select"
import { useIncremental } from "@/hooks/use-incremental"
import { ATTRIBUTES, ELEMENTS, MAIN_GENERATIONS, STATS } from "@/lib/constants"
import type { Dictionary } from "@/lib/dictionaries"
import { fmt, htmlLang, type Locale } from "@/lib/i18n"
import type { DigimonCardView, LookupNames } from "@/lib/view-types"
import { cn } from "@/lib/utils"

// The Digimon list (DESIGN.md): search, filters and the picked Digimon in the left column, every
// Digimon in a grid of framed portraits. On the phone the filters open in a sheet and the picked
// Digimon sits in a card fixed to the bottom of the screen.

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
  return (
    <DigimonList
      key={`${gen}|${q}`}
      {...props}
      initialGen={gen}
      initialQuery={q}
    />
  )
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
  const router = useRouter()
  const [q, setQ] = React.useState(initialQuery)
  const [gens, setGens] = React.useState<string[]>(
    initialGen ? [initialGen] : []
  )
  const [attrs, setAttrs] = React.useState<string[]>([])
  const [weak, setWeak] = React.useState<string | null>(null)
  const [pack, setPack] = React.useState<string | null>(null)
  const [sort, setSort] = React.useState<string | null>("fg")
  const [picked, setPicked] = React.useState<number | null>(null)

  const nf = React.useMemo(
    () => new Intl.NumberFormat(htmlLang[locale]),
    [locale]
  )
  // Highest level 1 value of each stat, the scale of the bars
  const max = React.useMemo(
    () => STATS.map((_, i) => Math.max(...digimon.map((d) => d.base[i]))),
    [digimon]
  )

  const list = React.useMemo(() => {
    const query = q.trim().toLowerCase()
    const weakIndex = weak
      ? ELEMENTS.indexOf(weak as (typeof ELEMENTS)[number])
      : -1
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
    if (key === "name")
      return result.sort((a, b) =>
        a.name.localeCompare(b.name, htmlLang[locale])
      )
    if (key === "fg") return result.sort((a, b) => a.fg - b.fg)
    const value =
      key === "total"
        ? (d: DigimonCardView) => sum(d.base)
        : (d: DigimonCardView) => d.base[statIndex]
    return result.sort((a, b) => value(b) - value(a))
  }, [digimon, q, gens, attrs, weak, pack, sort, locale])

  const {
    count: shownCount,
    more: hasMore,
    showMore,
    sentinel,
  } = useIncremental(list.length, 60, list)
  // The picked one, or the first of the list when it was filtered out
  const sel = list.find((d) => d.id === picked) ?? list[0]
  const href = (d: DigimonCardView) => `/${locale}/digimon/${d.slug}`

  const clear = () => {
    setQ("")
    setGens([])
    setAttrs([])
    setWeak(null)
    setPack(null)
  }

  /** The filters: in the left column on a large screen, in a sheet on the phone */
  const filters = (id: string) => (
    <>
      <FilterGroup title={t.common.generation}>
        <ToggleGroup
          multiple
          value={gens}
          onValueChange={setGens}
          spacing={1.5}
          className="flex-wrap"
        >
          {MAIN_GENERATIONS.map((g) => (
            <ToggleGroupItem key={g} value={String(g)} className={CHIP}>
              {names.generations[g]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </FilterGroup>

      <FilterGroup title={t.common.attribute}>
        <ToggleGroup
          multiple
          value={attrs}
          onValueChange={setAttrs}
          spacing={1.5}
          className="flex-wrap"
        >
          {ATTRIBUTES.map((a) => (
            <ToggleGroupItem key={a} value={String(a)} className={CHIP}>
              <AttributeIcon attr={a} className="size-3.5" />
              {names.attributes[a]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </FilterGroup>

      {/* On the phone, DLC ("All content", the longest value) takes its own row at the end */}
      <div className="grid grid-cols-3 gap-2.5 max-sm:grid-cols-2 max-sm:[&>:nth-child(2)]:order-last max-sm:[&>:nth-child(2)]:col-span-2">
        <SimpleSelect
          id={`${id}-weak`}
          label={t.common.weakTo}
          value={weak}
          onChange={setWeak}
          options={[
            { value: null, label: t.common.any },
            ...ELEMENTS.map((e) => ({ value: e, label: names.elements[e] })),
          ]}
        />
        <SimpleSelect
          id={`${id}-pack`}
          label={t.common.dlc}
          value={pack}
          onChange={setPack}
          options={[
            { value: null, label: t.common.allContent },
            ...packs.map((p) => ({ value: p, label: names.packs[p] })),
          ]}
        />
        <SimpleSelect
          id={`${id}-sort`}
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
    </>
  )
  const activeFilters =
    gens.length + attrs.length + (weak ? 1 : 0) + (pack ? 1 : 0)

  const search = (
    <InputGroup className="h-10">
      <InputGroupInput
        id="list-q"
        aria-label={t.list.searchLabel}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t.search.placeholder.replace(/ ou skill| or skills/, "")}
        autoComplete="off"
      />
      <InputGroupAddon>
        <SearchIcon />
      </InputGroupAddon>
    </InputGroup>
  )

  return (
    <div className="game-screen grid w-full gap-6 px-4 pt-4 pb-[230px] lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:gap-7 lg:px-8 lg:pt-6 lg:pb-6">
      {/* The left column: title, search and filters, and the picked Digimon at the bottom */}
      <aside className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:scroll-thin lg:h-[calc(100svh-var(--header-h)-3rem)] lg:self-start lg:overflow-y-auto">
        <h1 className="text-[30px] leading-[1.05] font-bold tracking-[-0.025em] lg:text-[40px]">
          {t.screen.title}
        </h1>
        {search}

        {/* The phone: the filters open in a sheet */}
        <Sheet>
          <SheetTrigger
            render={
              <Button
                variant="outline"
                size="lg"
                className="h-11 self-start lg:hidden"
              />
            }
          >
            <SlidersHorizontalIcon data-icon="inline-start" />
            {t.list.filters}
            {activeFilters > 0 && (
              <span className="rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground tabular-nums">
                {activeFilters}
              </span>
            )}
          </SheetTrigger>
          <SheetContent
            side="bottom"
            className="max-h-[85svh] gap-5 overflow-y-auto p-5"
          >
            <SheetHeader className="p-0">
              <SheetTitle>{t.list.filters}</SheetTitle>
            </SheetHeader>
            {filters("sheet")}
          </SheetContent>
        </Sheet>
        <div className="hidden flex-col gap-5 lg:flex">{filters("list")}</div>

        {sel && (
          <div className="mt-auto max-lg:hidden">
            <Preview
              d={sel}
              href={href(sel)}
              names={names}
              t={t}
              max={max}
              format={nf.format}
            />
          </div>
        )}
      </aside>

      <section className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[22px] font-bold tabular-nums">
            {fmt(t.list.shown, { n: list.length, total: digimon.length })}
          </h2>
          <span className="text-[13px] text-muted-foreground max-sm:hidden">
            {t.list.hint}
          </span>
        </div>

        {list.length ? (
          <>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(112px,1fr))] sm:gap-2.5">
              {list.slice(0, shownCount).map((d) => (
                <Tile
                  key={d.id}
                  d={d}
                  href={href(d)}
                  picked={d.id === sel?.id}
                  // A click picks it; a second one (or a double click) opens its page
                  onPick={() =>
                    d.id === sel?.id ? router.push(href(d)) : setPicked(d.id)
                  }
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
      </section>

      {/* The phone: the picked Digimon in a sheet fixed to the bottom of the screen */}
      {sel && (
        <div className="fixed inset-x-3 bottom-3 z-30 lg:hidden">
          <Preview
            d={sel}
            href={href(sel)}
            names={names}
            t={t}
            max={max}
            format={nf.format}
            compact
          />
        </div>
      )}
    </div>
  )
}

/** A filter chip (DESIGN.md): outlined, gold tint when on */
const CHIP =
  "h-8 rounded-lg border border-[#333a48] px-2.5 text-[13px] font-medium text-[#c6cdda] hover:bg-[#1f2430] aria-pressed:border-primary/50 aria-pressed:bg-primary/14 aria-pressed:text-white max-lg:h-10"

function FilterGroup({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="grid gap-2">
      <h2 className="text-[15px] font-semibold">{title}</h2>
      {children}
    </div>
  )
}

/** The picked Digimon: portrait, name, stats and the link to its page */
function Preview({
  d,
  href,
  names,
  t,
  max,
  format,
  compact,
}: {
  d: DigimonCardView
  href: string
  names: LookupNames
  t: Dictionary
  max: number[]
  format: (n: number) => string
  /** The phone sheet: four stats as figures, no bars */
  compact?: boolean
}) {
  return (
    <div
      className={cn(
        "grid gap-3.5 rounded-[14px] border bg-card p-4",
        compact &&
          "gap-3 rounded-2xl border-[#333a48] bg-[#1a1e27] p-3.5 shadow-[0_-12px_32px_rgba(0,0,0,.45)]"
      )}
    >
      <div className="flex items-center gap-3">
        {d.icon ? (
          <Portrait slug={d.slug} size={compact ? 48 : 56} />
        ) : d.dot ? (
          <DotSprite slug={d.slug} size={compact ? 48 : 56} />
        ) : (
          <DigimonAvatar digimon={d} size={compact ? 48 : 56} />
        )}
        <div className="grid min-w-0 gap-1">
          <span
            className={cn(
              "truncate font-bold",
              compact ? "text-lg" : "text-xl"
            )}
          >
            {d.name}
          </span>
          <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <AttributeIcon attr={d.attr} className="size-3.5" />
            {`${names.attributes[d.attr]} · ${names.generations[d.gen]}`}
          </span>
        </div>
        <span className="ml-auto self-start text-[13px] text-muted-foreground tabular-nums">
          {`Nº ${String(d.fg).padStart(3, "0")}`}
        </span>
      </div>

      {compact ? (
        <div className="grid grid-cols-4 gap-1.5 tabular-nums">
          {[0, 2, 4, 6].map((i) => (
            <div
              key={i}
              className="grid gap-px rounded-lg bg-accent px-2 py-1.5"
            >
              <span className="text-[11px] text-muted-foreground">
                {names.stats[STATS[i]]}
              </span>
              <span className="text-[15px] font-bold">{format(d.base[i])}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-[18px] gap-y-2.5 text-[13px] tabular-nums">
          {STATS.map((s, i) => (
            <div key={s} className="grid gap-1">
              <span className="flex justify-between">
                <span className="text-muted-foreground">{names.stats[s]}</span>
                <span className="font-semibold">{format(d.base[i])}</span>
              </span>
              <Progress
                value={(d.base[i] / max[i]) * 100}
                aria-label={names.stats[s]}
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
          <span className="flex items-center gap-1.5 text-muted-foreground">
            {t.common.weakTo}
            {ELEMENTS.filter((_, i) => d.res[i] > 1).map((e) => (
              <ElementIcon key={e} element={e} className="size-4" />
            ))}
          </span>
        </div>
      )}

      <Button
        render={<Link href={href} />}
        nativeButton={false}
        size="lg"
        className="h-10 w-full max-lg:h-11"
      >
        {fmt(t.list.openPage, { name: d.name })}
      </Button>
    </div>
  )
}

/** A Field Guide entry: number, attribute, sprite and name. A link, so it also opens in a new tab */
const Tile = React.memo(function Tile({
  d,
  href,
  picked,
  onPick,
}: {
  d: DigimonCardView
  href: string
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
        "relative grid justify-items-center gap-1.5 rounded-xl border px-1.5 pt-[30px] pb-2.5 transition-colors outline-none hover:bg-[#1f2430] focus-visible:ring-2 focus-visible:ring-ring",
        picked
          ? "border-primary bg-primary/10 hover:bg-primary/14"
          : "border-border bg-[#1a1e27]"
      )}
    >
      <span className="absolute top-2 left-2.5 text-xs text-muted-foreground tabular-nums">
        {String(d.fg).padStart(3, "0")}
      </span>
      <AttributeIcon
        attr={d.attr}
        className="absolute top-2 right-2 size-3.5"
      />
      {/* The in-game profile portrait (96px file, light enough for the whole list); the sprite for the few without one */}
      {d.icon ? (
        <Portrait slug={d.slug} size={64} radius={14} />
      ) : d.dot ? (
        <DotSprite slug={d.slug} size={64} />
      ) : (
        <DigimonAvatar digimon={d} size={52} />
      )}
      <span className="w-full truncate text-center text-[13px] font-medium max-sm:text-xs">
        {d.name}
      </span>
    </Link>
  )
})

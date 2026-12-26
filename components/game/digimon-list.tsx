"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { SearchIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Progress } from "@/components/ui/progress"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  AttributeIcon,
  DigimonAvatar,
  DotSprite,
  ElementIcon,
  portraitUrl,
} from "@/components/game/bits"
import { PanelSection, Screen } from "@/components/game/screen"
import { SimpleSelect } from "@/components/game/simple-select"
import { useIncremental } from "@/hooks/use-incremental"
import { ATTRIBUTES, ELEMENTS, MAIN_GENERATIONS, STATS } from "@/lib/constants"
import type { Dictionary } from "@/lib/dictionaries"
import { fmt, htmlLang, type Locale } from "@/lib/i18n"
import type { DigimonCardView, LookupNames } from "@/lib/view-types"
import { cn } from "@/lib/utils"

// The Field Guide list: filters and the picked Digimon in the panel, every Digimon on the stage.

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

  const panel = (
    <>
      <Field>
        <FieldLabel htmlFor="list-q">{t.list.searchLabel}</FieldLabel>
        <InputGroup>
          <InputGroupInput
            id="list-q"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.search.placeholder.replace(
              / ou skill| or skills/,
              ""
            )}
            autoComplete="off"
          />
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
        </InputGroup>
      </Field>

      <PanelSection title={t.common.generation}>
        <ToggleGroup
          multiple
          value={gens}
          onValueChange={setGens}
          variant="outline"
          size="sm"
          className="flex-wrap py-1.5"
        >
          {MAIN_GENERATIONS.map((g) => (
            <ToggleGroupItem key={g} value={String(g)}>
              {names.generations[g]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </PanelSection>

      <PanelSection title={t.common.attribute}>
        <ToggleGroup
          multiple
          value={attrs}
          onValueChange={setAttrs}
          variant="outline"
          size="sm"
          className="flex-wrap py-1.5"
        >
          {ATTRIBUTES.map((a) => (
            <ToggleGroupItem key={a} value={String(a)}>
              <AttributeIcon attr={a} />
              {names.attributes[a]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </PanelSection>

      <div className="grid grid-cols-3 gap-2">
        <SimpleSelect
          id="list-weak"
          label={t.common.weakTo}
          value={weak}
          onChange={setWeak}
          options={[
            { value: null, label: t.common.any },
            ...ELEMENTS.map((e) => ({ value: e, label: names.elements[e] })),
          ]}
        />
        <SimpleSelect
          id="list-pack"
          label={t.common.dlc}
          value={pack}
          onChange={setPack}
          options={[
            { value: null, label: t.common.allContent },
            ...packs.map((p) => ({ value: p, label: names.packs[p] })),
          ]}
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

      {/* The picked Digimon, at the bottom */}
      {sel && (
        <PanelSection
          title={t.list.selected}
          aside={`Nº ${String(sel.fg).padStart(3, "0")}`}
          className="mt-auto"
        >
          <div className="flex items-center gap-3 px-1 pt-2.5 pb-1">
            <span className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-brand/30 to-brand/5 ring-2 ring-brand ring-offset-2 ring-offset-card">
              {sel.icon ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={portraitUrl(sel.slug, 96)}
                  alt=""
                  width={64}
                  height={64}
                  draggable={false}
                  className="size-full object-cover select-none"
                />
              ) : (
                <DigimonAvatar digimon={sel} size={56} />
              )}
            </span>
            <span className="grid min-w-0 gap-1">
              <span className="truncate font-heading text-2xl font-medium">
                {sel.name}
              </span>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <AttributeIcon attr={sel.attr} className="size-4" />
                {`Digimon ${names.attributes[sel.attr]} / ${names.generations[sel.gen]}`}
              </span>
            </span>
          </div>
          <div className="grid grid-cols-2 gap-x-5 gap-y-1.5 px-1 py-2 text-sm tabular-nums">
            {STATS.map((s, i) => (
              <div key={s} className="grid gap-0.5">
                <span className="flex justify-between">
                  <span className="text-muted-foreground">
                    {names.stats[s]}
                  </span>
                  <span>{nf.format(sel.base[i])}</span>
                </span>
                <Progress
                  value={(sel.base[i] / max[i]) * 100}
                  aria-label={names.stats[s]}
                  className={cn(
                    "**:data-[slot=progress-track]:h-1 **:data-[slot=progress-track]:rounded-none **:data-[slot=progress-track]:bg-muted",
                    i === 0
                      ? "**:data-[slot=progress-indicator]:bg-primary"
                      : i === 1
                        ? "**:data-[slot=progress-indicator]:bg-brand"
                        : "**:data-[slot=progress-indicator]:bg-muted-foreground"
                  )}
                />
              </div>
            ))}
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              {t.common.weakTo}
              {ELEMENTS.filter((_, i) => sel.res[i] > 1).map((e) => (
                <ElementIcon key={e} element={e} className="size-4" />
              ))}
            </span>
          </div>
          <Button
            render={<Link href={href(sel)} />}
            nativeButton={false}
            size="lg"
            className="w-full"
          >
            {fmt(t.list.openPage, { name: sel.name })}
          </Button>
        </PanelSection>
      )}
    </>
  )

  return (
    <Screen title={t.screen.title} panel={panel} panelClassName="gap-3">
      <div className="flex flex-wrap items-end justify-between gap-2 pb-3">
        <div className="grid gap-0.5">
          <span className="text-xs text-muted-foreground">{t.list.hint}</span>
          <span className="font-heading text-2xl font-medium tabular-nums">
            {fmt(t.list.shown, { n: list.length, total: digimon.length })}
          </span>
        </div>
      </div>

      {list.length ? (
        <div className="-mr-2 scroll-thin min-h-0 flex-1 overflow-y-auto pr-2">
          <div className="grid grid-cols-[repeat(auto-fill,minmax(124px,1fr))] gap-2">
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
        </div>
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
    </Screen>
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
        "relative grid justify-items-center gap-1.5 border bg-card px-1.5 pt-6 pb-2 transition-colors outline-none hover:border-brand focus-visible:ring-2 focus-visible:ring-ring",
        picked
          ? "border-highlight bg-muted ring-1 ring-highlight"
          : "border-border"
      )}
    >
      <span className="absolute top-1 left-1.5 font-heading text-xs text-muted-foreground tabular-nums">
        {String(d.fg).padStart(3, "0")}
      </span>
      <AttributeIcon attr={d.attr} className="absolute top-1 right-1 size-4" />
      <span className="grid size-16 place-items-center">
        {/* The in-game profile portrait (96px file, light enough for the whole list); the sprite for the few without one */}
        {d.icon ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={portraitUrl(d.slug, 96)}
            alt=""
            width={64}
            height={64}
            loading="lazy"
            draggable={false}
            className="size-16 rounded-full object-cover select-none"
          />
        ) : d.dot ? (
          <DotSprite slug={d.slug} size={64} />
        ) : (
          <DigimonAvatar digimon={d} size={52} />
        )}
      </span>
      <span className="w-full truncate text-center text-xs">{d.name}</span>
    </Link>
  )
})

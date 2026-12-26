"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeftIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { AttributeIcon, DigimonAvatar } from "@/components/game/bits"
import { Progress } from "@/components/ui/progress"
import { AddToTeamButton } from "@/components/game/digimon-client"
import { BigNumber, PanelSection, Screen } from "@/components/game/screen"
import { DigimonFigure, StageFloor } from "@/components/game/stage"
import { RANK_ROLES, TIERS, type RankRole } from "@/lib/analysis"
import type { Dictionary } from "@/lib/dictionaries"
import { STATS } from "@/lib/constants"
import { fmt, htmlLang, type Locale } from "@/lib/i18n"
import type { AnimSize, DigimonMini } from "@/lib/view-types"
import { cn } from "@/lib/utils"

// The ranking: roles, filter and tiers in the panel, the podium of the role on the stage.

export interface RankRow {
  d: DigimonMini
  /** Raw score per role (RANK_ROLES order), null when the Digimon doesn't qualify */
  raw: (number | null)[]
  anim: AnimSize | null
  dot: boolean
  attr: number
  /** Level 99 stats, STATS order */
  stats: number[]
}

/** Stats each role's criterion uses, highlighted in the stats of the picked Digimon */
const ROLE_STATS: Record<RankRole, readonly string[]> = {
  phys: ["atk", "spd"],
  mag: ["int", "spd"],
  tank: ["hp", "def", "spi"],
  spd: ["spd"],
  sup: ["spi"],
}

/** Generation filter: all, Ultimate, Mega, Mega + */
const GEN_FILTER = ["all", "5", "6", "7"]
/** Podium order on the stage: 2nd, 1st, 3rd */
const PODIUM = [1, 0, 2]

export function RankingBoard({
  locale,
  t,
  rows,
  generationNames,
  attributeNames,
  statNames,
}: {
  locale: Locale
  t: Dictionary
  rows: RankRow[]
  generationNames: Record<string, string>
  attributeNames: Record<string, string>
  /** Short stat names by key */
  statNames: Record<string, string>
}) {
  const router = useRouter()
  const r0 = t.ranking
  const [role, setRole] = React.useState<RankRole>("phys")
  const [gen, setGen] = React.useState("all")
  const [picked, setPicked] = React.useState<number | null>(null)
  const r = RANK_ROLES.indexOf(role)

  const top = React.useMemo(() => {
    const pool = rows.filter(
      (x) => x.raw[r] != null && (gen === "all" || String(x.d.gen) === gen)
    )
    const max = Math.max(...pool.map((x) => x.raw[r]!), 0) || 1
    return pool
      .sort((a, b) => b.raw[r]! - a.raw[r]!)
      .slice(0, TIERS[TIERS.length - 1].upTo)
      .map((x, i) => ({
        ...x,
        pos: i + 1,
        score: Math.round((x.raw[r]! / max) * 100),
      }))
  }, [rows, r, gen])

  const groups = TIERS.map((tier, i) => ({
    tier: tier.tier,
    from: (i ? TIERS[i - 1].upTo : 0) + 1,
    items: top.slice(i ? TIERS[i - 1].upTo : 0, tier.upTo),
  })).filter((g) => g.items.length)
  // Nothing picked: the podium of the role; a pick: that Digimon alone, with its stats
  const sel = top.find((x) => x.d.id === picked) ?? null
  const href = (d: DigimonMini) => `/${locale}/digimon/${d.slug}`
  // A click picks it; a second one opens its page
  const pick = (d: DigimonMini) =>
    d.id === picked ? router.push(href(d)) : setPicked(d.id)
  // Highest level 99 value of each stat, the scale of the bars
  const max = React.useMemo(
    () => STATS.map((_, i) => Math.max(...rows.map((x) => x.stats[i]))),
    [rows]
  )
  const nf = React.useMemo(
    () => new Intl.NumberFormat(htmlLang[locale]),
    [locale]
  )

  // Escape goes back to the podium
  React.useEffect(() => {
    if (picked == null) return
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === "Escape" &&
        !(e.target as HTMLElement).closest("[role=dialog]")
      )
        setPicked(null)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [picked])

  const panel = (
    <>
      <Tabs
        value={role}
        onValueChange={(v) => {
          setRole(v as RankRole)
          setPicked(null)
        }}
      >
        <TabsList className="grid w-full grid-cols-5">
          {RANK_ROLES.map((k) => (
            <TabsTrigger key={k} value={k} className="px-1 text-xs">
              {r0.roles[k]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <ToggleGroup
        value={[gen]}
        onValueChange={(v) => {
          if (!v[0]) return
          setGen(v[0])
          setPicked(null)
        }}
        variant="outline"
        size="sm"
        className="flex-wrap"
      >
        {GEN_FILTER.map((g) => (
          <ToggleGroupItem key={g} value={g}>
            {g === "all" ? r0.allGens : generationNames[g]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <p className="text-xs/relaxed text-muted-foreground">
        {r0.criteria[role]}
      </p>

      <div className="-mr-2 scroll-thin grid min-h-0 flex-1 content-start gap-3 overflow-y-auto pr-2">
        {groups.map((g) => (
          <PanelSection
            key={g.tier}
            title={fmt(r0.tierRange, {
              tier: g.tier,
              from: g.from,
              to: g.from + g.items.length - 1,
            })}
            aside={r0.score}
            barClassName={
              g.tier === "S" ? undefined : "bg-muted text-foreground"
            }
          >
            {g.items.map((x) => (
              <Button
                key={x.d.id}
                variant="ghost"
                aria-pressed={x.d.id === sel?.d.id}
                onClick={() => pick(x.d)}
                title={x.d.id === sel?.d.id ? r0.hint : undefined}
                className={cn(
                  "h-8 justify-start gap-2 rounded-none px-2 font-normal hover:bg-muted",
                  x.d.id === sel?.d.id && "bg-muted"
                )}
              >
                <span className="w-6 text-right text-muted-foreground tabular-nums">
                  {x.pos}
                </span>
                <DigimonAvatar digimon={x.d} size={22} />
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate text-left",
                    x.d.id === sel?.d.id && "text-highlight"
                  )}
                >
                  {x.d.name}
                </span>
                <span className="text-xs text-muted-foreground">
                  {generationNames[x.d.gen]}
                </span>
                <span
                  className={cn(
                    "w-8 text-right font-semibold tabular-nums",
                    g.tier === "S" && "text-highlight"
                  )}
                >
                  {x.score}
                </span>
              </Button>
            ))}
          </PanelSection>
        ))}
        <p className="text-xs text-muted-foreground">{r0.tierNote}</p>
      </div>
    </>
  )

  return (
    <Screen
      title={t.nav.ranking}
      panel={panel}
      glow={sel?.d.color ?? top[0]?.d.color}
    >
      {sel ? (
        <Button
          variant="ghost"
          size="sm"
          className="absolute top-0 left-0 z-10 -ml-2"
          onClick={() => setPicked(null)}
        >
          <ArrowLeftIcon data-icon="inline-start" />
          {r0.backToPodium}
        </Button>
      ) : (
        <span className="absolute top-1 left-0 z-10 text-sm text-muted-foreground">
          {r0.podium} · {r0.roles[role]}
        </span>
      )}
      <BigNumber
        value={`#${sel?.pos ?? 1}`}
        caption={fmt(r0.ofN, { n: top.length })}
      />

      {sel ? (
        // The picked Digimon alone: on the stage, its stats beside it
        <div className="grid min-h-0 flex-1 gap-6 pt-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
          <Link
            href={href(sel.d)}
            aria-label={sel.d.name}
            title={t.common.openPage}
            className="relative flex min-h-[320px] items-end justify-center pb-6"
          >
            <StageFloor className="absolute bottom-6 left-1/2 h-16 w-[min(420px,90%)] -translate-x-1/2 translate-y-1/2" />
            <DigimonFigure
              key={sel.d.id}
              d={sel.d}
              anim={sel.anim}
              dot={sel.dot}
              dotSize={190}
              className="relative size-full"
            />
          </Link>

          <div className="flex flex-col gap-3 self-end border border-border bg-card/90 p-4 backdrop-blur-sm">
            <div className="grid gap-1">
              <Link
                href={href(sel.d)}
                className="truncate font-heading text-3xl font-medium hover:underline"
              >
                {sel.d.name}
              </Link>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <AttributeIcon attr={sel.attr} className="size-4" />
                {`Digimon ${attributeNames[sel.attr]} / ${generationNames[sel.d.gen]}`}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-heading text-4xl text-highlight tabular-nums">
                {sel.score}
              </span>
              <span className="text-sm text-muted-foreground">
                {fmt(r0.picked, {
                  pos: sel.pos,
                  n: top.length,
                  gen: r0.roles[role],
                  score: sel.score,
                })}
              </span>
            </div>
            <PanelSection title={r0.stats99}>
              <div className="grid gap-1.5 px-1 pt-2 text-sm tabular-nums">
                {STATS.map((st, i) => {
                  const used = ROLE_STATS[role].includes(st)
                  return (
                    <div
                      key={st}
                      className="grid grid-cols-[2.5rem_minmax(0,1fr)_3.5rem] items-center gap-2"
                    >
                      <span
                        className={
                          used
                            ? "font-medium text-highlight"
                            : "text-muted-foreground"
                        }
                      >
                        {statNames[st]}
                      </span>
                      <Progress
                        value={(sel.stats[i] / max[i]) * 100}
                        aria-label={statNames[st]}
                        className={cn(
                          "**:data-[slot=progress-track]:h-1.5 **:data-[slot=progress-track]:rounded-none **:data-[slot=progress-track]:bg-muted",
                          used
                            ? "**:data-[slot=progress-indicator]:bg-primary"
                            : "**:data-[slot=progress-indicator]:bg-muted-foreground"
                        )}
                      />
                      <span className="text-right">
                        {nf.format(sel.stats[i])}
                      </span>
                    </div>
                  )
                })}
              </div>
            </PanelSection>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-xs text-muted-foreground">{r0.hint}</span>
              <AddToTeamButton id={sel.d.id} t={t} />
            </div>
          </div>
        </div>
      ) : (
        // The podium: 2nd, 1st, 3rd; a click picks one
        <div className="grid min-h-0 flex-1 grid-cols-[1fr_1.25fr_1fr] items-end gap-4 pt-28 pb-2">
          {PODIUM.map((i) => {
            const x = top[i]
            if (!x) return <span key={i} />
            return (
              <button
                key={x.d.id}
                type="button"
                onClick={() => setPicked(x.d.id)}
                className="group relative flex h-full min-h-0 cursor-pointer flex-col items-center justify-end outline-none"
                aria-label={`${x.pos}º ${x.d.name}`}
              >
                <span className="relative flex min-h-0 w-full flex-1 items-end justify-center">
                  <StageFloor
                    tone={i === 0 ? "gold" : "muted"}
                    className="absolute bottom-0 left-1/2 h-12 w-[90%] -translate-x-1/2 translate-y-1/2"
                  />
                  <DigimonFigure
                    d={x.d}
                    anim={x.anim && { ...x.anim, share: i === 0 ? 0.95 : 0.8 }}
                    dot={x.dot}
                    dotSize={i === 0 ? 150 : 120}
                    className="relative size-full"
                  />
                </span>
                <span
                  className={cn(
                    "mt-8 font-heading text-sm",
                    i === 0 ? "text-highlight" : "text-muted-foreground"
                  )}
                >
                  {x.pos}º · {x.score}
                </span>
                <span
                  className={cn(
                    "font-heading group-hover:underline",
                    i === 0 ? "text-2xl font-medium" : "text-lg"
                  )}
                >
                  {x.d.name}
                </span>
              </button>
            )
          })}
        </div>
      )}
    </Screen>
  )
}

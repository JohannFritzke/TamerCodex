"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeftIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { AttributeIcon, DigimonAvatar, Portrait } from "@/components/game/bits"
import { Progress } from "@/components/ui/progress"
import { AddToTeamButton } from "@/components/game/digimon-client"
import { DigimonFigure, StageScene } from "@/components/game/stage"
import { RANK_ROLES, TIERS, type RankRole } from "@/lib/analysis"
import type { Dictionary } from "@/lib/dictionaries"
import { STATS } from "@/lib/constants"
import { fmt, htmlLang, type Locale } from "@/lib/i18n"
import type { AnimSize, DigimonMini } from "@/lib/view-types"
import { cn } from "@/lib/utils"

// The ranking (DESIGN.md): role tabs and generation chips on top, the podium of the role on the
// stage, then the top 60 in tinted tier bands of cards. A pick puts that Digimon alone on the stage.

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

  const count = fmt(t.common.countDigimon, { n: top.length })
  const TIER_HEAD: Record<string, string> = {
    S: "border-[rgba(248,113,113,.22)] bg-[rgba(248,113,113,.12)] text-[#fca5a5]",
    A: "border-[rgba(251,146,60,.2)] bg-[rgba(251,146,60,.11)] text-[#fdba74]",
  }

  return (
    <div className="game-screen flex w-full flex-col gap-4 px-4 pt-4 pb-6 lg:gap-[22px] lg:px-8 lg:pt-6 lg:pb-10">
      <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-5 lg:gap-y-3.5">
        <h1 className="text-[30px] leading-[1.1] font-bold tracking-[-0.02em] lg:text-[40px] lg:leading-[1.05] lg:tracking-[-0.025em]">
          {t.nav.ranking}
        </h1>
        <Tabs
          value={role}
          onValueChange={(v) => {
            setRole(v as RankRole)
            setPicked(null)
          }}
          className="max-w-full"
        >
          <TabsList className="h-auto max-w-full [scrollbar-width:none] justify-start gap-0.5 overflow-x-auto rounded-[9px] border bg-[#1c2029] p-[3px]">
            {RANK_ROLES.map((k) => (
              <TabsTrigger
                key={k}
                value={k}
                className="h-[34px] flex-none rounded-md px-3.5 text-sm font-medium text-muted-foreground data-active:bg-[#2a303c] data-active:text-white"
              >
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
          spacing={1.5}
          aria-label={t.common.generation}
          className="max-lg:-mx-4 max-lg:w-[calc(100%+2rem)] max-lg:[scrollbar-width:none] max-lg:overflow-x-auto max-lg:px-4 lg:ml-auto"
        >
          {GEN_FILTER.map((g) => (
            <ToggleGroupItem
              key={g}
              value={g}
              className="h-8 shrink-0 rounded-lg border border-[#333a48] px-2.5 text-[13px] font-medium text-[#c6cdda] hover:bg-[#1f2430] aria-pressed:border-primary/50 aria-pressed:bg-primary/14 aria-pressed:text-white"
            >
              {g === "all" ? r0.allGens : generationNames[g]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <StageScene
        aria-label={sel ? sel.d.name : `${r0.podium} · ${r0.roles[role]}`}
        className="h-[300px] shrink-0 lg:h-[380px]"
      >
        <div className="absolute inset-x-3.5 top-3 z-10 flex justify-between gap-3 text-xs/[1.4] text-muted-foreground lg:inset-x-[18px] lg:top-4 lg:gap-4 lg:text-sm">
          {sel ? (
            <Button
              variant="ghost"
              size="sm"
              className="-mt-1 -ml-2.5 text-muted-foreground"
              onClick={() => setPicked(null)}
            >
              <ArrowLeftIcon data-icon="inline-start" />
              {r0.backToPodium}
            </Button>
          ) : (
            <span>{r0.criteria[role]}</span>
          )}
          <span className="shrink-0 tabular-nums">{count}</span>
        </div>

        {sel ? (
          // The picked Digimon alone; its stats beside it on a large screen
          <div className="absolute inset-x-1.5 top-12 bottom-3 flex flex-col items-center gap-1 lg:right-[400px] lg:bottom-4 lg:left-6">
            <DigimonFigure
              key={sel.d.id}
              d={sel.d}
              anim={sel.anim}
              dot={sel.dot}
              dotSize={170}
              className="relative min-h-0 w-full flex-1"
            />
            <span className="text-[13px] font-semibold text-primary">
              {`${sel.pos}º · ${sel.score}`}
            </span>
            <Link
              href={href(sel.d)}
              className="text-base font-bold hover:text-white lg:text-[22px]"
            >
              {sel.d.name}
            </Link>
          </div>
        ) : (
          // The podium: 2nd, 1st, 3rd; a click picks one
          <div className="absolute inset-x-1.5 top-14 bottom-3 grid grid-cols-3 items-end gap-1 lg:inset-x-[20%] lg:top-12 lg:bottom-4 lg:gap-3">
            {PODIUM.map((i) => {
              const x = top[i]
              if (!x) return <span key={i} />
              return (
                <button
                  key={x.d.id}
                  type="button"
                  onClick={() => setPicked(x.d.id)}
                  className="group flex h-full min-h-0 min-w-0 cursor-pointer flex-col items-center justify-end gap-1 outline-none"
                  aria-label={`${x.pos}º ${x.d.name}`}
                >
                  <DigimonFigure
                    d={x.d}
                    anim={
                      x.anim && {
                        ...x.anim,
                        share: i === 0 ? 1 : i === 1 ? 0.8 : 0.75,
                      }
                    }
                    dot={x.dot}
                    dotSize={i === 0 ? 150 : 120}
                    className="relative min-h-0 w-full flex-1"
                  />
                  <span
                    className={cn(
                      "font-semibold tabular-nums",
                      i === 0
                        ? "text-[13px] text-primary"
                        : "text-xs text-muted-foreground lg:text-[13px]"
                    )}
                  >
                    {`${x.pos}º · ${x.score}`}
                  </span>
                  <span
                    className={cn(
                      "w-full text-center leading-[1.2] font-bold group-hover:text-white",
                      i === 0
                        ? "text-base lg:text-[22px]"
                        : "text-[13px] lg:truncate lg:text-[17px]"
                    )}
                  >
                    {x.d.name}
                  </span>
                </button>
              )
            })}
          </div>
        )}

        {sel && (
          <div className="absolute top-12 right-4 bottom-4 hidden w-[360px] lg:block">
            <PickedStats />
          </div>
        )}
      </StageScene>
      {sel && (
        <div className="lg:hidden">
          <PickedStats />
        </div>
      )}

      {groups.map((g) => (
        <section key={g.tier} className="flex flex-col gap-2.5">
          <div
            className={cn(
              "flex items-baseline gap-2.5 rounded-xl border px-4 py-2.5",
              TIER_HEAD[g.tier] ?? "bg-card text-foreground"
            )}
          >
            <h2 className="text-lg font-bold">
              {fmt(r0.tierName, { tier: g.tier })}
            </h2>
            <span className="text-[13px] text-muted-foreground">
              {fmt(r0.tierFromTo, {
                from: g.from,
                to: g.from + g.items.length - 1,
              })}
            </span>
          </div>
          <div className="grid gap-2 sm:grid-cols-[repeat(auto-fill,minmax(320px,1fr))] lg:grid-cols-[repeat(auto-fill,minmax(380px,1fr))]">
            {g.items.map((x) => {
              const on = x.d.id === sel?.d.id
              const podium = x.pos <= 3
              return (
                <Link
                  key={x.d.id}
                  href={href(x.d)}
                  aria-current={on || undefined}
                  title={on ? r0.hint : undefined}
                  onClick={(e) => {
                    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0)
                      return
                    e.preventDefault()
                    pick(x.d)
                    if (x.d.id !== picked)
                      window.scrollTo({ top: 0, behavior: "smooth" })
                  }}
                  className={cn(
                    "grid grid-cols-[26px_36px_minmax(0,1fr)_auto] items-center gap-2.5 rounded-xl border py-2 pr-3.5 pl-2.5 transition-colors outline-none hover:bg-[#1f2430] focus-visible:ring-2 focus-visible:ring-ring",
                    on
                      ? "border-primary bg-primary/14"
                      : podium
                        ? "border-primary/45 bg-primary/7"
                        : "bg-card"
                  )}
                >
                  <span
                    className={cn(
                      "text-right text-[15px] font-semibold tabular-nums",
                      podium ? "text-primary" : "text-muted-foreground"
                    )}
                  >
                    {`${x.pos}º`}
                  </span>
                  {x.d.icon ? (
                    <Portrait slug={x.d.slug} size={36} radius={9} />
                  ) : (
                    <DigimonAvatar digimon={x.d} size={36} />
                  )}
                  <span className="grid min-w-0 gap-0.5">
                    <span className="truncate text-sm font-semibold">
                      {x.d.name}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {generationNames[x.d.gen]}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "text-xl font-bold tabular-nums",
                      g.tier === "S" && "text-primary"
                    )}
                  >
                    {x.score}
                  </span>
                </Link>
              )
            })}
          </div>
        </section>
      ))}
      <p className="text-[13px] text-muted-foreground">{r0.tierNote}</p>
    </div>
  )

  /** The picked Digimon's score and level 99 stats, the ones the role uses in gold */
  function PickedStats() {
    if (!sel) return null
    return (
      <div className="flex h-full flex-col gap-2.5 rounded-[14px] border bg-[#181c24]/92 p-3.5">
        <div className="flex items-baseline gap-2">
          <span className="text-[28px] leading-none font-bold text-primary tabular-nums">
            {sel.score}
          </span>
          <span className="text-[13px] text-muted-foreground">
            {fmt(r0.picked, {
              pos: sel.pos,
              n: top.length,
              gen: r0.roles[role],
              score: sel.score,
            })}
          </span>
        </div>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <AttributeIcon attr={sel.attr} className="size-3" />
          {`${attributeNames[sel.attr]} · ${generationNames[sel.d.gen]}`}
        </span>
        <div className="grid gap-1.5 text-[13px] tabular-nums">
          {STATS.map((st, i) => {
            const used = ROLE_STATS[role].includes(st)
            return (
              <div
                key={st}
                className="grid grid-cols-[2.25rem_minmax(0,1fr)_3.25rem] items-center gap-2"
              >
                <span
                  className={
                    used
                      ? "font-semibold text-primary"
                      : "text-muted-foreground"
                  }
                >
                  {statNames[st]}
                </span>
                <Progress
                  value={(sel.stats[i] / max[i]) * 100}
                  aria-label={statNames[st]}
                  className={cn(
                    "**:data-[slot=progress-track]:h-1.5 **:data-[slot=progress-track]:rounded-[3px] **:data-[slot=progress-track]:bg-track",
                    used
                      ? "**:data-[slot=progress-indicator]:bg-primary"
                      : "**:data-[slot=progress-indicator]:bg-[#dfe4ee]/60"
                  )}
                />
                <span className="text-right font-semibold">
                  {nf.format(sel.stats[i])}
                </span>
              </div>
            )
          })}
        </div>
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <span className="text-xs text-muted-foreground">{r0.hint}</span>
          <AddToTeamButton id={sel.d.id} t={t} />
        </div>
      </div>
    )
  }
}

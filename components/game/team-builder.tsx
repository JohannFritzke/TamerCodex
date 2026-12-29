"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowDownIcon,
  ArrowLeftRightIcon,
  ArrowUpIcon,
  CheckIcon,
  LinkIcon,
  PlusIcon,
  XIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item"
import { Progress } from "@/components/ui/progress"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  AttributeIcon,
  DigimonAvatar,
  DigimonLink,
  ElementIcon,
  Multiplier,
  Portrait,
} from "@/components/game/bits"
import { DigimonFigure, StageScene } from "@/components/game/stage"
import { ROLE_KEYS, type RoleKey } from "@/lib/analysis"
import { ELEMENTS } from "@/lib/constants"
import type { Dictionary } from "@/lib/dictionaries"
import { fmt, htmlLang, type Locale } from "@/lib/i18n"
import { ACTIVE_SIZE, TEAM_SIZE, useTeam, type Team } from "@/lib/team-store"
import type { AnimSize, DigimonMini, LookupNames } from "@/lib/view-types"

// The team builder (DESIGN.md): the team in cards on the left, the 3 in battle on the stage with the
// team's numbers under it. On the phone the stage and the numbers come first.

export interface TeamDigimon extends DigimonMini {
  fg: number
  attr: number
  nameAlt: string
  /** Level 99 stats (base when there are none), STATS order */
  stats: number[]
  /** ELEMENTS order */
  res: number[]
  roles: RoleKey[]
  /** Elements of its damage skills */
  attack: string[]
  anim: AnimSize | null
  dot: boolean
}

type Panel = "coverage" | "weak" | "roles"

// Share link: /pt/team#t=27.135.88.0.0.0 (0 = empty slot)
const HASH = /^#t=([\d.]+)$/
const encodeTeam = (team: Team) => `#t=${team.map((id) => id ?? 0).join(".")}`
function decodeTeam(hash: string, valid: Set<number>): Team | null {
  const m = HASH.exec(hash)
  if (!m) return null
  const ids = m[1].split(".").map(Number).slice(0, TEAM_SIZE)
  const team = ids.map((id) => (valid.has(id) ? id : null))
  while (team.length < TEAM_SIZE) team.push(null)
  return team
}

export function TeamBuilder({
  locale,
  t,
  names,
  pool,
}: {
  locale: Locale
  t: Dictionary
  names: LookupNames
  pool: TeamDigimon[]
}) {
  const byId = React.useMemo(() => new Map(pool.map((d) => [d.id, d])), [pool])
  const { team, isExample, setTeam } = useTeam()
  const [panel, setPanel] = React.useState<Panel | null>(null)
  const [picking, setPicking] = React.useState<number | null>(null)
  const [copied, setCopied] = React.useState(false)
  const nf = React.useMemo(
    () => new Intl.NumberFormat(htmlLang[locale]),
    [locale]
  )
  // Scale of the HP and SP bars: the highest in the game
  const maxHp = React.useMemo(
    () => Math.max(...pool.map((d) => d.stats[0])),
    [pool]
  )
  const maxSp = React.useMemo(
    () => Math.max(...pool.map((d) => d.stats[1])),
    [pool]
  )

  // A shared link replaces the saved team, then the hash is dropped
  React.useEffect(() => {
    const shared = decodeTeam(window.location.hash, new Set(byId.keys()))
    if (shared) {
      setTeam(shared)
      history.replaceState(null, "", window.location.pathname)
    }
  }, [byId, setTeam])

  const active = React.useMemo(
    () =>
      team
        .slice(0, ACTIVE_SIZE)
        .map((id) => (id != null ? byId.get(id) : undefined))
        .filter((d): d is TeamDigimon => Boolean(d)),
    [team, byId]
  )
  const analysis = React.useMemo(() => analyze(active, pool), [active, pool])

  const update = (fn: (next: Team) => void) => {
    const next = [...team]
    fn(next)
    setTeam(next)
  }
  // Swaps a slot between battle and reserve: goes to the first free slot of the other side,
  // or trades places with the first Digimon there
  const moveSide = (i: number) =>
    update((next) => {
      const range =
        i < ACTIVE_SIZE ? [ACTIVE_SIZE, TEAM_SIZE] : [0, ACTIVE_SIZE]
      let j = next.slice(range[0], range[1]).indexOf(null)
      j = j >= 0 ? j + range[0] : range[0]
      ;[next[i], next[j]] = [next[j], next[i]]
    })
  const remove = (i: number) => update((next) => void (next[i] = null))
  const choose = (id: number) => {
    if (picking == null) return
    update((next) => {
      const other = next.indexOf(id)
      if (other >= 0) next[other] = next[picking]
      next[picking] = id
    })
    setPicking(null)
  }
  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}${encodeTeam(team)}`
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      window.location.hash = encodeTeam(team).slice(1)
    }
  }

  const actions = (i: number) => {
    const isActive = i < ACTIVE_SIZE
    return (
      <div className="ml-auto flex shrink-0">
        <IconAction
          label={isActive ? t.team.toReserve : t.team.toBattle}
          onClick={() => moveSide(i)}
        >
          {isActive ? <ArrowDownIcon /> : <ArrowUpIcon />}
        </IconAction>
        <IconAction label={t.team.swap} onClick={() => setPicking(i)}>
          <ArrowLeftRightIcon />
        </IconAction>
        <IconAction label={t.team.remove} onClick={() => remove(i)}>
          <XIcon />
        </IconAction>
      </div>
    )
  }
  const head = (d: TeamDigimon, size: number) => (
    <div className="flex min-w-0 items-center gap-2.5">
      {d.icon ? (
        <Portrait slug={d.slug} size={size} radius={10} />
      ) : (
        <DigimonAvatar digimon={d} size={size} />
      )}
      <div className="grid min-w-0 gap-0.5">
        <Link
          href={`/${locale}/digimon/${d.slug}`}
          className="truncate text-base font-semibold hover:text-white"
        >
          {d.name}
        </Link>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <AttributeIcon attr={d.attr} className="size-3" />
          {`${names.attributes[d.attr]} · ${names.generations[d.gen]}`}
        </span>
      </div>
    </div>
  )
  const addSlot = (i: number) => (
    <Button
      key={i}
      variant="outline"
      className="h-11 w-full rounded-xl border-dashed border-[#333a48] bg-transparent text-sm font-normal text-muted-foreground hover:bg-[#1f2430]"
      onClick={() => setPicking(i)}
    >
      <PlusIcon data-icon="inline-start" />
      {t.team.add}
    </Button>
  )

  const battleSlot = (i: number) => {
    const d = team[i] != null ? byId.get(team[i]!) : undefined
    if (!d) return addSlot(i)
    const weak = ELEMENTS.filter((_, j) => d.res[j] > 1)
    return (
      <div
        key={i}
        className="flex flex-col gap-2.5 rounded-xl border bg-card p-3"
      >
        <div className="flex items-center gap-2.5">
          {head(d, 44)}
          {actions(i)}
        </div>
        <div className="grid grid-cols-2 gap-3 text-[13px] tabular-nums">
          <Bar
            label={names.stats.hp}
            value={nf.format(d.stats[0])}
            pct={(d.stats[0] / maxHp) * 100}
            tone="hp"
          />
          <Bar
            label={names.stats.sp}
            value={nf.format(d.stats[1])}
            pct={(d.stats[1] / maxSp) * 100}
            tone="sp"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {d.roles.map((k) => (
            <span
              key={k}
              className="rounded-md bg-accent px-2 py-[3px] text-[#dfe4ee]"
            >
              {t.team.roleNames[k]}
            </span>
          ))}
          <span className="ml-auto flex items-center gap-[5px] text-muted-foreground">
            {t.common.weakTo}
            {weak.length
              ? weak.map((e) => (
                  <ElementIcon key={e} element={e} className="size-3.5" />
                ))
              : ` ${t.common.none}`}
          </span>
        </div>
      </div>
    )
  }

  const reserveSlot = (i: number) => {
    const d = team[i] != null ? byId.get(team[i]!) : undefined
    if (!d) return addSlot(i)
    return (
      <div
        key={i}
        className="flex items-center gap-2.5 rounded-xl border bg-card px-3 py-1.5"
      >
        {head(d, 32)}
        {actions(i)}
      </div>
    )
  }

  const missing = ROLE_KEYS.filter(
    (k) => !active.some((d) => d.roles.includes(k))
  )
  const sharedWeak = ELEMENTS.filter(
    (_, i) => active.filter((d) => d.res[i] > 1).length >= 2
  )
  const roleNames = (keys: readonly RoleKey[]) =>
    keys.map((k) => t.team.roleNames[k]).join(", ")
  const reserveCount = team.slice(ACTIVE_SIZE).filter((x) => x != null).length

  const groupHead = (title: string, count: string) => (
    <div className="flex items-baseline justify-between">
      <h2 className="text-[15px] font-semibold">{title}</h2>
      <span className="text-[13px] text-muted-foreground tabular-nums">
        {count}
      </span>
    </div>
  )

  const stage = (
    <StageScene
      aria-label={t.team.stage}
      className="h-[290px] shrink-0 sm:h-[400px] lg:h-auto lg:min-h-[480px] lg:flex-1"
    >
      <span className="absolute top-3 left-3.5 z-10 text-xs text-muted-foreground lg:top-4 lg:left-[18px] lg:text-sm">
        {t.team.stage}
      </span>
      {/* The 3 in battle on the floor; an empty place opens the picker */}
      <div className="absolute inset-x-1.5 top-10 bottom-3 grid grid-cols-3 gap-1 lg:inset-x-6 lg:top-12 lg:bottom-[22px] lg:gap-3">
        {[0, 1, 2].map((i) => {
          const d = team[i] != null ? byId.get(team[i]!) : undefined
          return (
            <div
              key={i}
              className="flex min-h-0 min-w-0 flex-col items-center justify-end gap-1.5 lg:gap-2.5"
            >
              {d ? (
                <DigimonFigure
                  d={d}
                  anim={d.anim && { ...d.anim, share: 0.85 }}
                  dot={d.dot}
                  dotSize={130}
                  className="relative min-h-0 w-full flex-1"
                />
              ) : (
                <Button
                  variant="outline"
                  className="mb-4 size-16 rounded-full border-dashed bg-transparent text-muted-foreground lg:size-24"
                  aria-label={t.team.add}
                  onClick={() => setPicking(i)}
                >
                  <PlusIcon />
                </Button>
              )}
              <span className="h-5 w-full truncate text-center text-xs font-semibold lg:h-6 lg:text-base">
                {d?.name}
              </span>
            </div>
          )
        })}
      </div>
    </StageScene>
  )

  const summaries = (
    <div className="flex flex-wrap gap-2.5 *:flex-[1_1_140px] lg:*:flex-[1_1_200px]">
      <Summary label={t.team.coverage} onClick={() => setPanel("coverage")}>
        <span className="text-[22px] font-bold text-primary tabular-nums lg:text-[28px]">
          {analysis.pct}%
        </span>
        <span className="text-[13px] text-muted-foreground">
          {t.team.coverageShort}
        </span>
      </Summary>
      <Summary label={t.team.sharedWeak} onClick={() => setPanel("weak")}>
        <span
          className={cn(
            "text-[22px] font-bold tabular-nums lg:text-[28px]",
            sharedWeak.length > 0 && "text-[#ffa3ae]"
          )}
        >
          {sharedWeak.length}
        </span>
        <span className="truncate text-[13px] text-muted-foreground">
          {sharedWeak.length
            ? sharedWeak.map((e) => names.elements[e]).join(", ")
            : t.team.noShared}
        </span>
      </Summary>
      <Summary label={t.team.roles} onClick={() => setPanel("roles")}>
        <span className="text-[22px] font-bold tabular-nums lg:text-[28px]">
          {missing.length
            ? `${ROLE_KEYS.length - missing.length}/${ROLE_KEYS.length}`
            : t.team.complete}
        </span>
        <span className="truncate text-[13px] text-muted-foreground">
          {missing.length
            ? `${t.team.missing}: ${roleNames(missing)}`
            : t.team.allRoles}
        </span>
      </Summary>
    </div>
  )

  return (
    <div className="game-screen grid w-full gap-4 px-4 pt-4 pb-6 lg:min-h-[calc(100svh-var(--header-h))] lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:gap-7 lg:px-8 lg:pt-6">
      <section className="flex min-w-0 flex-col gap-4">
        <h1 className="text-[30px] leading-[1.1] font-bold tracking-[-0.02em] lg:text-[40px] lg:leading-[1.05] lg:tracking-[-0.025em]">
          {t.team.title}
        </h1>
        {/* On the phone the stage and the numbers come first */}
        <div className="flex flex-col gap-4 lg:hidden">
          {stage}
          {summaries}
        </div>
        {isExample && (
          <p className="text-[13px] text-muted-foreground">{t.team.example}</p>
        )}
        <div className="flex flex-col gap-2.5">
          {groupHead(t.team.active, `${active.length}/${ACTIVE_SIZE}`)}
          {[0, 1, 2].map(battleSlot)}
        </div>
        <div className="flex flex-col gap-2">
          {groupHead(
            t.team.reserve,
            `${reserveCount}/${TEAM_SIZE - ACTIVE_SIZE}`
          )}
          {[3, 4, 5].map(reserveSlot)}
        </div>
        <div className="mt-auto grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            className="h-11 lg:h-[38px]"
            onClick={() => setTeam(Array(TEAM_SIZE).fill(null))}
          >
            {t.team.clear}
          </Button>
          <Button
            variant="outline"
            className="h-11 lg:h-[38px]"
            onClick={share}
          >
            {copied ? (
              <CheckIcon data-icon="inline-start" />
            ) : (
              <LinkIcon data-icon="inline-start" />
            )}
            {copied ? t.team.copied : t.team.share}
          </Button>
        </div>
      </section>

      {/* On a large screen: the stage fills the column, the numbers end level with the buttons */}
      <section className="hidden min-w-0 flex-col gap-4 lg:flex">
        {stage}
        {summaries}
      </section>

      <Dialog open={panel != null} onOpenChange={(o) => !o && setPanel(null)}>
        <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-3xl">
          {panel === "coverage" && (
            <>
              <DialogHeader>
                <DialogTitle className="font-heading text-xl">
                  {t.team.coverage}
                </DialogTitle>
                <DialogDescription>
                  {t.team.coverageDescription}
                </DialogDescription>
              </DialogHeader>
              <div className="flex flex-col gap-4">
                <div>
                  <p className="font-heading text-4xl font-semibold tabular-nums">
                    {analysis.pct}%
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {fmt(t.team.coverageLong, { p: analysis.pct })}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ELEMENTS.map((e) => (
                    <Badge
                      key={e}
                      variant="outline"
                      className={cn(!analysis.elements.has(e) && "opacity-35")}
                    >
                      <ElementIcon element={e} />
                      {names.elements[e]}
                    </Badge>
                  ))}
                </div>
                {analysis.walls.length > 0 && (
                  <div className="grid gap-2">
                    <p className="text-sm text-muted-foreground">
                      {t.team.walls} ({analysis.walls.length})
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {analysis.walls.slice(0, 24).map((x) => (
                        <DigimonLink
                          key={x.id}
                          digimon={x}
                          locale={locale}
                          size={22}
                        />
                      ))}
                      {analysis.walls.length > 24 && (
                        <span className="self-center text-sm text-muted-foreground">
                          +{analysis.walls.length - 24}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
          {panel === "weak" && (
            <>
              <DialogHeader>
                <DialogTitle className="font-heading text-xl">
                  {t.team.weaknesses}
                </DialogTitle>
                <DialogDescription>
                  {t.team.weaknessesDescription}
                </DialogDescription>
              </DialogHeader>
              {active.length ? (
                <WeakMatrix
                  active={active}
                  locale={locale}
                  t={t}
                  names={names}
                />
              ) : (
                <p className="text-sm text-muted-foreground">{t.common.none}</p>
              )}
            </>
          )}
          {panel === "roles" && (
            <>
              <DialogHeader>
                <DialogTitle className="font-heading text-xl">
                  {t.team.roles}
                </DialogTitle>
                {missing.length > 0 && (
                  <DialogDescription>
                    {t.team.missing}: {roleNames(missing)}
                  </DialogDescription>
                )}
              </DialogHeader>
              <div className="flex flex-wrap gap-2">
                {ROLE_KEYS.map((k) => {
                  const has = !missing.includes(k)
                  return (
                    <Badge
                      key={k}
                      variant={has ? "secondary" : "outline"}
                      className={cn(
                        !has && "border-dashed text-muted-foreground"
                      )}
                    >
                      {has ? <CheckIcon data-icon="inline-start" /> : null}
                      {t.team.roleNames[k]}
                    </Badge>
                  )
                })}
              </div>
              <div className="grid gap-2">
                <p className="text-sm font-medium">{t.team.attributes}</p>
                <p className="text-sm text-muted-foreground">
                  {t.team.attributeTriangle}
                </p>
                <div className="grid grid-cols-3 gap-3">
                  {[0, 1, 2].map((a) => (
                    <Item key={a} variant="outline">
                      <ItemContent>
                        <ItemDescription className="inline-flex items-center gap-1.5">
                          <AttributeIcon attr={a} />
                          {names.attributes[a]}
                        </ItemDescription>
                        <ItemTitle className="font-heading text-2xl font-semibold tabular-nums">
                          {active.filter((d) => d.attr === a).length}
                        </ItemTitle>
                      </ItemContent>
                    </Item>
                  ))}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <CommandDialog
        open={picking != null}
        onOpenChange={(o) => !o && setPicking(null)}
        title={t.team.pickTitle}
        description={t.team.pickTitle}
      >
        <Command>
          <CommandInput placeholder={t.team.pickTitle} />
          <CommandList>
            <CommandEmpty>{t.search.empty}</CommandEmpty>
            <CommandGroup heading={t.search.digimon}>
              {pool.map((d) => (
                <CommandItem
                  key={d.id}
                  value={`${d.name} ${d.nameAlt} #${d.fg}`}
                  onSelect={() => choose(d.id)}
                >
                  <DigimonAvatar digimon={d} size={20} />
                  <span className="flex-1">{d.name}</span>
                  <span className="text-muted-foreground">
                    {names.generations[d.gen]}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
    </div>
  )
}

/** HP or SP of a Digimon in battle: value over a bar on the game's scale */
function Bar({
  label,
  value,
  pct,
  tone,
}: {
  label: string
  value: string
  pct: number
  tone: "hp" | "sp"
}) {
  return (
    <span className="grid gap-1">
      <span className="flex justify-between">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold">{value}</span>
      </span>
      <Progress
        value={pct}
        aria-label={label}
        className={cn(
          "**:data-[slot=progress-track]:h-1.5 **:data-[slot=progress-track]:rounded-[3px] **:data-[slot=progress-track]:bg-track",
          tone === "hp"
            ? "**:data-[slot=progress-indicator]:bg-hp"
            : "**:data-[slot=progress-indicator]:bg-sp"
        )}
      />
    </span>
  )
}

/** One of the team's numbers under the stage; a click opens its details */
function Summary({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="grid min-w-0 cursor-pointer content-start gap-1 rounded-xl border bg-card px-3.5 py-3 text-left transition-colors outline-none hover:bg-[#1f2430] focus-visible:ring-2 focus-visible:ring-ring lg:gap-1.5 lg:px-4 lg:py-3.5"
    >
      <span className="text-[13px] text-muted-foreground">{label}</span>
      {children}
    </button>
  )
}

/** Offensive coverage of the 3 in battle against every Digimon */
function analyze(active: TeamDigimon[], pool: TeamDigimon[]) {
  const elements = new Set(active.flatMap((d) => d.attack))
  const idx = [...elements].map((e) =>
    ELEMENTS.indexOf(e as (typeof ELEMENTS)[number])
  )
  let hit = 0
  const walls: TeamDigimon[] = []
  for (const x of pool) {
    const best = idx.length ? Math.max(...idx.map((i) => x.res[i])) : 1
    if (best >= 1.5) hit++
    if (idx.length && best < 1) walls.push(x)
  }
  return { elements, pct: Math.round((hit / pool.length) * 100), walls }
}

function WeakMatrix({
  active,
  locale,
  t,
  names,
}: {
  active: TeamDigimon[]
  locale: Locale
  t: Dictionary
  names: LookupNames
}) {
  const counts = ELEMENTS.map(
    (_, i) => active.filter((d) => d.res[i] > 1).length
  )
  const hl = (i: number) => counts[i] >= 2 && "bg-destructive/10"
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead />
          {ELEMENTS.map((e, i) => (
            <TableHead key={e} className={cn("px-1 text-center", hl(i))}>
              <span className="inline-flex flex-col items-center gap-1 py-1">
                <ElementIcon element={e} />
                <span className="text-xs">{names.elements[e]}</span>
              </span>
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {active.map((d) => (
          <TableRow key={d.id}>
            <TableCell>
              <DigimonLink digimon={d} locale={locale} size={26} />
            </TableCell>
            {ELEMENTS.map((e, i) => (
              <TableCell key={e} className={cn("px-1 text-center", hl(i))}>
                <Multiplier value={d.res[i]} />
              </TableCell>
            ))}
          </TableRow>
        ))}
        <TableRow className="hover:bg-transparent">
          <TableCell className="text-xs text-muted-foreground">
            {t.team.weakCount}
          </TableCell>
          {counts.map((c, i) => (
            <TableCell
              key={i}
              className={cn(
                "px-1 text-center text-sm tabular-nums",
                hl(i),
                c >= 2
                  ? "font-semibold text-destructive"
                  : "text-muted-foreground"
              )}
            >
              {c || "–"}
            </TableCell>
          ))}
        </TableRow>
      </TableBody>
    </Table>
  )
}

function IconAction({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={label}
            onClick={onClick}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

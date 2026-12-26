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
} from "@/components/game/bits"
import { BigNumber, PanelSection, Screen } from "@/components/game/screen"
import { DigimonFigure, StageFloor } from "@/components/game/stage"
import { ROLE_KEYS, type RoleKey } from "@/lib/analysis"
import { ELEMENTS } from "@/lib/constants"
import type { Dictionary } from "@/lib/dictionaries"
import { fmt, htmlLang, type Locale } from "@/lib/i18n"
import { ACTIVE_SIZE, TEAM_SIZE, useTeam, type Team } from "@/lib/team-store"
import type { AnimSize, DigimonMini, LookupNames } from "@/lib/view-types"

// The team builder: the team in the panel, the 3 in battle on the stage with the team's numbers.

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
      <div className="flex shrink-0">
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
  const nameLine = (d: TeamDigimon, big?: boolean) => (
    <span className="flex min-w-0 items-baseline gap-2">
      <Link
        href={`/${locale}/digimon/${d.slug}`}
        className={cn(
          "truncate font-heading font-medium hover:underline",
          big ? "text-lg" : "text-sm"
        )}
      >
        {d.name}
      </Link>
      <span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
        <AttributeIcon attr={d.attr} className="size-3.5" />
        {names.attributes[d.attr]} · {names.generations[d.gen]}
      </span>
    </span>
  )

  const battleSlot = (i: number) => {
    const d = team[i] != null ? byId.get(team[i]!) : undefined
    if (!d) {
      return (
        <Button
          key={i}
          variant="outline"
          className="h-[104px] w-full rounded-none border-dashed text-muted-foreground"
          onClick={() => setPicking(i)}
        >
          <PlusIcon data-icon="inline-start" />
          {t.team.add}
        </Button>
      )
    }
    const weak = ELEMENTS.filter((_, j) => d.res[j] > 1)
    return (
      <div
        key={i}
        className="grid h-[104px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-border px-1"
      >
        <span className="rounded-full ring-2 ring-brand ring-offset-2 ring-offset-card">
          <DigimonAvatar digimon={d} size={52} />
        </span>
        <div className="grid min-w-0 gap-1.5">
          {nameLine(d, true)}
          <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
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
          <div className="flex min-h-5 flex-wrap gap-1 overflow-hidden">
            {d.roles.map((k) => (
              <Badge key={k} variant="secondary" className="h-5 text-[11px]">
                {t.team.roleNames[k]}
              </Badge>
            ))}
          </div>
        </div>
        <div className="grid justify-items-end gap-1.5 self-stretch py-2">
          {actions(i)}
          <span className="mt-auto flex items-center gap-1 text-xs text-muted-foreground">
            {t.common.weakTo}
            {weak.length
              ? weak.map((e) => (
                  <ElementIcon key={e} element={e} className="size-4" />
                ))
              : ` ${t.common.none}`}
          </span>
        </div>
      </div>
    )
  }

  const reserveSlot = (i: number) => {
    const d = team[i] != null ? byId.get(team[i]!) : undefined
    if (!d) {
      return (
        <Button
          key={i}
          variant="outline"
          className="h-11 w-full rounded-none border-dashed text-muted-foreground"
          onClick={() => setPicking(i)}
        >
          <PlusIcon data-icon="inline-start" />
          {t.team.add}
        </Button>
      )
    }
    return (
      <div
        key={i}
        className="flex h-11 items-center gap-2.5 border-b border-border px-1"
      >
        <DigimonAvatar digimon={d} size={30} />
        <span className="min-w-0 flex-1">{nameLine(d)}</span>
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

  const panelContent = (
    <>
      {isExample && (
        <p className="text-xs text-muted-foreground">{t.team.example}</p>
      )}
      <PanelSection
        title={t.team.active}
        aside={`${active.length}/${ACTIVE_SIZE}`}
      >
        <div className="grid gap-1 pt-1">{[0, 1, 2].map(battleSlot)}</div>
      </PanelSection>
      <PanelSection
        title={t.team.reserve}
        aside={`${reserveCount}/${TEAM_SIZE - ACTIVE_SIZE}`}
      >
        <div className="grid gap-1 pt-1">{[3, 4, 5].map(reserveSlot)}</div>
      </PanelSection>
      <div className="mt-auto flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="lg"
          onClick={() => setTeam(Array(TEAM_SIZE).fill(null))}
        >
          {t.team.clear}
        </Button>
        <Button variant="outline" size="lg" onClick={share}>
          {copied ? (
            <CheckIcon data-icon="inline-start" />
          ) : (
            <LinkIcon data-icon="inline-start" />
          )}
          {copied ? t.team.copied : t.team.share}
        </Button>
      </div>
    </>
  )

  return (
    <Screen title={t.team.title} panel={panelContent}>
      <span className="absolute top-1 left-0 z-10 text-sm text-muted-foreground">
        {t.team.stage}
      </span>
      <BigNumber value={`${analysis.pct}%`} caption={t.team.coverageCaption} />

      {/* The 3 in battle on the stage; an empty place opens the picker */}
      <div className="grid min-h-0 flex-1 grid-cols-3 items-end gap-6 pt-28 pb-6">
        {[0, 1, 2].map((i) => {
          const d = team[i] != null ? byId.get(team[i]!) : undefined
          return (
            <div
              key={i}
              className="flex h-full min-h-0 flex-col items-center justify-end"
            >
              <span className="relative flex min-h-0 w-full flex-1 items-end justify-center">
                <StageFloor className="absolute bottom-0 left-1/2 h-12 w-[90%] -translate-x-1/2 translate-y-1/2" />
                {d ? (
                  <DigimonFigure
                    d={d}
                    anim={d.anim && { ...d.anim, share: 0.85 }}
                    dot={d.dot}
                    dotSize={130}
                    className="relative size-full"
                  />
                ) : (
                  <Button
                    variant="outline"
                    className="relative mb-6 size-24 rounded-full border-dashed text-muted-foreground"
                    aria-label={t.team.add}
                    onClick={() => setPicking(i)}
                  >
                    <PlusIcon />
                  </Button>
                )}
              </span>
              <span className="mt-8 h-7 truncate font-heading text-lg">
                {d?.name}
              </span>
            </div>
          )
        })}
      </div>

      {/* The team's numbers; each opens its details */}
      <div className="grid gap-2 sm:grid-cols-[1.4fr_1fr_1fr]">
        <Summary label={t.team.coverage} onClick={() => setPanel("coverage")}>
          <span className="flex items-baseline gap-2">
            <span className="font-heading text-3xl text-highlight tabular-nums">
              {analysis.pct}%
            </span>
            <span className="text-xs text-muted-foreground">
              {t.team.coverageShort}
            </span>
          </span>
          <span className="flex gap-1">
            {ELEMENTS.map((e) => (
              <ElementIcon
                key={e}
                element={e}
                className={cn(
                  "size-4",
                  !analysis.elements.has(e) && "opacity-25 grayscale"
                )}
              />
            ))}
          </span>
        </Summary>
        <Summary label={t.team.sharedWeak} onClick={() => setPanel("weak")}>
          <span
            className={cn(
              "font-heading text-3xl tabular-nums",
              sharedWeak.length > 0 && "text-destructive"
            )}
          >
            {sharedWeak.length}
          </span>
          <span className="truncate text-xs text-muted-foreground">
            {sharedWeak.length
              ? sharedWeak.map((e) => names.elements[e]).join(", ")
              : t.team.noShared}
          </span>
        </Summary>
        <Summary label={t.team.roles} onClick={() => setPanel("roles")}>
          <span className="font-heading text-3xl tabular-nums">
            {missing.length
              ? `${ROLE_KEYS.length - missing.length}/${ROLE_KEYS.length}`
              : "✓"}
          </span>
          <span className="truncate text-xs text-muted-foreground">
            {missing.length
              ? `${t.team.missing}: ${roleNames(missing)}`
              : t.team.allRoles}
          </span>
        </Summary>
      </div>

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
    </Screen>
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
    <span className="grid gap-0.5">
      <span className="flex justify-between">
        <span className="text-muted-foreground">{label}</span>
        <span>{value}</span>
      </span>
      <Progress
        value={pct}
        aria-label={label}
        className={cn(
          "**:data-[slot=progress-track]:h-1 **:data-[slot=progress-track]:rounded-none **:data-[slot=progress-track]:bg-muted",
          tone === "hp"
            ? "**:data-[slot=progress-indicator]:bg-primary"
            : "**:data-[slot=progress-indicator]:bg-brand"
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
      className="grid min-w-0 cursor-pointer content-start gap-1.5 border border-border bg-card px-3.5 py-3 text-left transition-colors outline-none hover:border-brand focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="text-xs text-muted-foreground">{label}</span>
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

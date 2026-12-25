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
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  DigimonAvatar,
  DigimonLink,
  AttributeIcon,
  ElementIcon,
  Multiplier,
} from "@/components/game/bits"
import { ROLE_KEYS, type RoleKey } from "@/lib/analysis"
import { ELEMENTS, STATS } from "@/lib/constants"
import type { Dictionary } from "@/lib/dictionaries"
import { fmt, htmlLang, type Locale } from "@/lib/i18n"
import { ACTIVE_SIZE, TEAM_SIZE, useTeam, type Team } from "@/lib/team-store"
import type { DigimonMini, LookupNames } from "@/lib/view-types"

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
  const [panel, setPanel] = React.useState<Panel>("coverage")
  const [picking, setPicking] = React.useState<number | null>(null)
  const [copied, setCopied] = React.useState(false)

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

  const slot = (i: number) => {
    const d = team[i] != null ? byId.get(team[i]!) : undefined
    const isActive = i < ACTIVE_SIZE
    if (!d) {
      return (
        <Button
          key={i}
          variant="outline"
          className={cn(
            "w-full border-dashed text-muted-foreground",
            isActive ? "h-[232px]" : "h-[60px]"
          )}
          onClick={() => setPicking(i)}
        >
          <PlusIcon data-icon="inline-start" />
          {t.team.add}
        </Button>
      )
    }
    const actions = (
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
    const title = (
      <div className="grid min-w-0 flex-1">
        <Link
          href={`/${locale}/digimon/${d.slug}`}
          className="truncate text-sm font-medium hover:underline"
        >
          {d.name}
        </Link>
        <span className="inline-flex items-center gap-1 truncate text-xs text-muted-foreground">
          {names.generations[d.gen]} · <AttributeIcon attr={d.attr} className="-mt-0.5 align-middle" />{" "}
          {names.attributes[d.attr]}
        </span>
      </div>
    )
    if (!isActive) {
      return (
        <Card
          key={i}
          size="sm"
          className="h-[60px] flex-row items-center gap-3 px-3"
        >
          <DigimonAvatar digimon={d} size={36} />
          {title}
          {actions}
        </Card>
      )
    }
    const weak = ELEMENTS.filter((_, j) => d.res[j] > 1)
    const nf = new Intl.NumberFormat(htmlLang[locale])
    return (
      <Card key={i} className="relative h-[232px] gap-3 pt-5">
        <span
          aria-hidden
          className="absolute inset-x-0 top-0 h-1"
          style={{ background: d.color }}
        />
        <div className="flex items-center gap-3 px-4">
          <DigimonAvatar digimon={d} size={44} />
          {title}
          {actions}
        </div>
        <div className="flex min-h-5 flex-wrap gap-1 px-4">
          {d.roles.map((k) => (
            <Badge key={k} variant="secondary">
              {t.team.roleNames[k]}
            </Badge>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1 px-4 text-center">
          {STATS.map((s, j) => (
            <div key={s} className="grid rounded-md bg-muted/40 py-1">
              <span className="text-[10px] text-muted-foreground">
                {names.stats[s]}
              </span>
              <span className="text-[11px] tabular-nums">
                {nf.format(d.stats[j])}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 px-4 text-xs">
          <span className="text-muted-foreground">{t.common.weakTo}</span>
          {weak.length ? (
            weak.map((e) => (
              <span key={e} className="inline-flex items-center gap-1">
                <ElementIcon element={e} />
                {names.elements[e]}
              </span>
            ))
          ) : (
            <span className="text-muted-foreground">{t.common.none}</span>
          )}
        </div>
      </Card>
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

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">
            {t.nav.team}
          </h1>
          {isExample && (
            <p className="text-sm text-muted-foreground">{t.team.example}</p>
          )}
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setTeam(Array(TEAM_SIZE).fill(null))}
          >
            {t.team.clear}
          </Button>
          <Button onClick={share}>
            {copied ? (
              <CheckIcon data-icon="inline-start" />
            ) : (
              <LinkIcon data-icon="inline-start" />
            )}
            {copied ? t.team.copied : t.team.share}
          </Button>
        </div>
      </div>

      <section className="grid gap-2">
        <h2 className="text-sm font-semibold">{t.team.active}</h2>
        <div className="grid gap-3 md:grid-cols-3">{[0, 1, 2].map(slot)}</div>
      </section>
      <section className="grid gap-2">
        <h2 className="text-sm font-semibold text-muted-foreground">
          {t.team.reserve}
        </h2>
        <div className="grid gap-3 md:grid-cols-3">{[3, 4, 5].map(slot)}</div>
      </section>

      <Tabs
        value={panel}
        onValueChange={(v) => setPanel(v as Panel)}
        className="gap-6"
      >
        <TabsList className="grid w-full gap-3 bg-transparent p-0 group-data-horizontal/tabs:h-auto sm:grid-cols-3">
          <SummaryTab
            value="coverage"
            label={t.team.coverage}
            stat={`${analysis.pct}%`}
            note={t.team.coverageShort}
          />
          <SummaryTab
            value="weak"
            label={t.team.sharedWeak}
            stat={String(sharedWeak.length)}
            note={
              sharedWeak.length
                ? sharedWeak.map((e) => names.elements[e]).join(", ")
                : t.team.noShared
            }
            warn={sharedWeak.length > 0}
          />
          <SummaryTab
            value="roles"
            label={t.team.roles}
            stat={
              missing.length
                ? `${ROLE_KEYS.length - missing.length}/${ROLE_KEYS.length}`
                : "✓"
            }
            note={
              missing.length
                ? `${t.team.missing}: ${roleNames(missing)}`
                : t.team.allRoles
            }
          />
        </TabsList>

        <TabsContent value="coverage">
          <Card>
            <CardHeader>
              <CardTitle>{t.team.coverage}</CardTitle>
              <CardDescription>{t.team.coverageDescription}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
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
                    {analysis.walls.slice(0, 12).map((x) => (
                      <DigimonLink
                        key={x.id}
                        digimon={x}
                        locale={locale}
                        size={22}
                      />
                    ))}
                    {analysis.walls.length > 12 && (
                      <span className="self-center text-sm text-muted-foreground">
                        +{analysis.walls.length - 12}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="weak">
          <Card>
            <CardHeader>
              <CardTitle>{t.team.weaknesses}</CardTitle>
              <CardDescription>{t.team.weaknessesDescription}</CardDescription>
            </CardHeader>
            <CardContent>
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
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="roles">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{t.team.roles}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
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
                {missing.length > 0 && (
                  <p className="text-sm text-muted-foreground">
                    {t.team.missing}: {roleNames(missing)}
                  </p>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>{t.team.attributes}</CardTitle>
                <CardDescription>{t.team.attributeTriangle}</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-3 gap-3">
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
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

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

/** Summary number that also works as the tab of its panel */
function SummaryTab({
  value,
  label,
  stat,
  note,
  warn,
}: {
  value: Panel
  label: string
  stat: string
  note: string
  warn?: boolean
}) {
  return (
    <TabsTrigger
      value={value}
      className="h-auto flex-col items-start gap-0.5 rounded-lg px-4 py-3 text-left whitespace-normal ring-1 ring-foreground/10"
    >
      <span className="text-sm text-muted-foreground">{label}</span>
      <span
        className={cn(
          "font-heading text-2xl font-semibold tabular-nums",
          warn && "text-destructive"
        )}
      >
        {stat}
      </span>
      <span className="w-full truncate text-xs font-normal text-muted-foreground">
        {note}
      </span>
    </TabsTrigger>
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

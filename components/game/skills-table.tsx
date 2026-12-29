"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { SearchIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { DigimonAvatar, ElementIcon, Portrait } from "@/components/game/bits"
import { DigimonFigure, StageScene } from "@/components/game/stage"
import { SimpleSelect } from "@/components/game/simple-select"
import { hitsText, kindName } from "@/components/game/skill-item"
import { useIncremental } from "@/hooks/use-incremental"
import { ELEMENTS } from "@/lib/constants"
import type { Dictionary } from "@/lib/dictionaries"
import { fmt, htmlLang, type Locale } from "@/lib/i18n"
import type { AnimSize, DigimonMini, SkillRowView } from "@/lib/view-types"
import { cn } from "@/lib/utils"

// The skills (DESIGN.md): the picked skill on the stage, with a Digimon that learns it standing on
// the floor, and every skill in a list of cards under it.

interface Props {
  locale: Locale
  t: Dictionary
  elementNames: Record<string, string>
  skills: SkillRowView[]
  kinds: string[]
  /** Every Digimon by id, for the learners */
  digimon: Record<number, DigimonMini>
  /** What each Digimon shows on the stage */
  stage: Record<number, { anim: AnimSize | null; dot: boolean }>
}

/** Reads ?q= from the URL (links from the global search) */
export function SkillsTableFromUrl(props: Props) {
  const q = useSearchParams().get("q") ?? ""
  return <SkillsTable key={q} {...props} initialQuery={q} />
}

export function SkillsTable({
  locale,
  t,
  elementNames,
  skills,
  kinds,
  digimon,
  stage,
  initialQuery = "",
}: Props & { initialQuery?: string }) {
  const k = t.skills
  const [q, setQ] = React.useState(initialQuery)
  const [element, setElement] = React.useState<string | null>(null)
  const [kind, setKind] = React.useState<string | null>(null)
  const [sort, setSort] = React.useState<string | null>("name")
  // The exact skill the search sent us to, when there is one
  const [picked, setPicked] = React.useState<number | null>(() => {
    const exact =
      initialQuery &&
      skills.filter((s) => s.name.toLowerCase() === initialQuery.toLowerCase())
    return exact && exact.length === 1 ? exact[0].id : null
  })

  const list = React.useMemo(() => {
    const query = q.trim().toLowerCase()
    const result = skills.filter(
      (s) =>
        (!query ||
          s.name.toLowerCase().includes(query) ||
          s.nameAlt.toLowerCase().includes(query)) &&
        (!element || s.element === element) &&
        (!kind || s.kind === kind)
    )
    const by: Record<string, (a: SkillRowView, b: SkillRowView) => number> = {
      name: (a, b) => a.name.localeCompare(b.name, htmlLang[locale]),
      power: (a, b) => (b.power ?? -1) - (a.power ?? -1),
      sp: (a, b) => a.sp - b.sp,
      learners: (a, b) => b.learners.length - a.learners.length,
    }
    return result.sort(by[sort ?? "name"])
  }, [skills, q, element, kind, sort, locale])
  const {
    count: shownCount,
    more: hasMore,
    showMore,
    sentinel,
  } = useIncremental(list.length, 80, list)
  const sel = list.find((s) => s.id === picked) ?? list[0]
  const kindLabel = (s: SkillRowView) =>
    `[${kindName(t, s.kind)}${s.hits && s.hits[1] > 1 ? ` ×${hitsText(s.hits)}` : ""}]`

  // The learner on the stage (the first by default) and whether the strip shows them all
  const [learnerAt, setLearnerAt] = React.useState(0)
  const [allLearners, setAllLearners] = React.useState(false)
  const pick = (id: number) => {
    setPicked(id)
    setLearnerAt(0)
    setAllLearners(false)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }
  const at = sel && learnerAt < sel.learners.length ? learnerAt : 0
  const learner = sel?.learners.length ? digimon[sel.learners[at]] : null
  const signatureOnly =
    sel?.learners.length === 1 && sel.learnedAt[0] === 0 ? learner : null
  const STRIP = 10

  const description = sel?.text && (
    <p className="max-w-[46ch] text-[15px]/relaxed whitespace-pre-line text-[#dfe4ee]">
      {sel.text}
    </p>
  )
  const figures = sel && (
    <div className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap sm:gap-2">
      <Figure label={t.common.sp} value={String(sel.sp)} highlight />
      <Figure
        label={t.common.power}
        value={sel.power != null ? String(sel.power) : "–"}
      />
      <Figure label={k.hits} value={`×${hitsText(sel.hits)}`} />
      <Figure
        label={k.accuracy}
        value={sel.accuracy != null ? `${sel.accuracy}%` : "–"}
      />
      <Figure label={k.crit} value={sel.crit != null ? `${sel.crit}%` : "–"} />
    </div>
  )
  // Who learns it: one signature owner as a link, else a strip of portraits to put on the stage
  const learners =
    sel &&
    (!sel.learners.length ? (
      <p className="text-sm text-muted-foreground">{k.noLearners}</p>
    ) : signatureOnly ? (
      <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
        {k.signatureOf}
        <Link
          href={`/${locale}/digimon/${signatureOnly.slug}`}
          className="flex items-center gap-2 rounded-[10px] bg-accent py-1 pr-2.5 pl-1 font-semibold text-foreground hover:bg-[#2a303c]"
        >
          <LearnerPortrait d={signatureOnly} size={28} />
          {signatureOnly.name}
        </Link>
      </div>
    ) : (
      <div className="grid gap-2">
        <span className="text-[13px] text-muted-foreground">
          {`${k.learners} · ${fmt(t.common.countDigimon, { n: sel.learners.length })}`}
        </span>
        <nav
          aria-label={k.learners}
          className="flex gap-1 max-sm:-mx-4 max-sm:[scrollbar-width:none] max-sm:overflow-x-auto max-sm:px-4 sm:scroll-thin sm:max-h-[104px] sm:flex-wrap sm:overflow-y-auto"
        >
          {sel.learners
            .slice(0, allLearners ? undefined : STRIP)
            .map((id, i) => {
              const d = digimon[id]
              const on = i === at
              return (
                <button
                  key={id}
                  type="button"
                  aria-label={d.name}
                  aria-current={on || undefined}
                  title={`${d.name} · ${
                    sel.learnedAt[i]
                      ? fmt(t.digimon.level, { n: sel.learnedAt[i] })
                      : k.signatureShort
                  }`}
                  onClick={() => setLearnerAt(i)}
                  className={cn(
                    "grid size-12 shrink-0 place-items-center rounded-[10px] transition-colors hover:bg-accent",
                    on &&
                      "bg-accent outline-1 -outline-offset-1 outline-primary outline-dashed"
                  )}
                >
                  <LearnerPortrait
                    d={d}
                    size={40}
                    className={cn(!on && "opacity-60")}
                  />
                </button>
              )
            })}
          {!allLearners && sel.learners.length > STRIP && (
            <Button
              variant="outline"
              className="size-12 shrink-0 rounded-[10px] text-sm"
              onClick={() => setAllLearners(true)}
            >
              {fmt(k.moreLearners, { n: sel.learners.length - STRIP })}
            </Button>
          )}
        </nav>
      </div>
    ))

  return (
    <div className="game-screen flex w-full flex-col gap-5 px-4 pt-4 pb-10 lg:h-[calc(100svh-var(--header-h))] lg:px-8 lg:pt-6 lg:pb-6">
      {sel ? (
        <>
          <StageScene aria-label={sel.name} className={STAGE}>
            {learner && (
              <>
                <DigimonFigure
                  key={learner.id}
                  d={learner}
                  anim={stage[learner.id]?.anim ?? null}
                  dot={stage[learner.id]?.dot ?? false}
                  className="absolute top-24 right-[-4%] bottom-3.5 w-[72%] lg:top-14 lg:right-[6%] lg:bottom-[18px] lg:w-[46%]"
                />
                <Link
                  href={`/${locale}/digimon/${learner.slug}`}
                  className="absolute bottom-4 left-4 z-10 grid gap-0.5 hover:text-white lg:top-5 lg:right-6 lg:bottom-auto lg:left-auto lg:justify-items-end"
                >
                  <span className="text-[15px] font-bold lg:text-lg">
                    {learner.name}
                  </span>
                  <span className="text-xs text-muted-foreground lg:text-[13px]">
                    {sel.learnedAt[at]
                      ? fmt(k.learnsAt, { n: sel.learnedAt[at] })
                      : k.signatureShort}
                  </span>
                </Link>
              </>
            )}
            <div className="absolute top-4 left-4 z-10 flex flex-col gap-4 max-lg:right-4 lg:top-[30px] lg:bottom-[26px] lg:left-8 lg:w-1/2">
              <div className="flex flex-wrap gap-1.5 text-[13px] max-sm:text-xs">
                {sel.element && (
                  <Badge className="h-auto gap-1.5 rounded-full bg-accent px-2.5 py-1 font-normal text-foreground">
                    <ElementIcon element={sel.element} />
                    {elementNames[sel.element]}
                  </Badge>
                )}
                <Badge className="h-auto rounded-full bg-accent px-2.5 py-1 font-normal text-foreground">
                  {kindName(t, sel.kind)}
                </Badge>
                {sel.target && (
                  <Badge className="h-auto rounded-full bg-accent px-2.5 py-1 font-normal text-foreground max-sm:hidden">
                    {sel.target}
                  </Badge>
                )}
              </div>
              <h1 className="max-w-[12ch] text-[32px] leading-none font-bold tracking-[-0.03em] sm:max-w-none lg:text-[56px]">
                {sel.name}
              </h1>
              <div className="hidden flex-col gap-4 lg:flex lg:flex-1">
                {description}
                {figures}
                <div className="mt-auto">{learners}</div>
              </div>
            </div>
          </StageScene>

          {/* Under the stage on smaller screens */}
          <div className="flex flex-col gap-4 lg:hidden">
            {description}
            {figures}
            {learners}
          </div>
        </>
      ) : (
        // The same room as the stage, so the list below does not move
        <StageScene className={STAGE}>
          <Empty className="absolute inset-0 z-10">
            <EmptyHeader>
              <EmptyTitle>{k.empty}</EmptyTitle>
              <EmptyDescription>{t.list.emptyDescription}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        </StageScene>
      )}

      {/* The list */}
      <section className="flex flex-col gap-3 max-lg:mt-2 max-lg:border-t max-lg:pt-[18px] lg:min-h-0 lg:flex-1">
        <div className="flex flex-wrap items-end gap-3">
          <h2 className="text-[22px] font-bold tabular-nums max-lg:text-xl">
            {fmt(t.common.countSkills, { n: list.length })}
          </h2>
          <InputGroup className="h-10 w-full sm:h-9 sm:w-64">
            <InputGroupInput
              id="sk-q"
              aria-label={t.list.searchLabel}
              placeholder={t.list.searchLabel}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              autoComplete="off"
            />
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
          </InputGroup>
          <ToggleGroup
            value={element ? [element] : []}
            onValueChange={(v) => setElement(v[0] ?? null)}
            spacing={1.5}
            aria-label={t.common.element}
            className="max-sm:-mx-4 max-sm:w-[calc(100%+2rem)] max-sm:[scrollbar-width:none] max-sm:overflow-x-auto max-sm:px-4"
          >
            {ELEMENTS.map((e) => (
              <Tooltip key={e}>
                <TooltipTrigger
                  render={
                    <ToggleGroupItem
                      value={e}
                      aria-label={elementNames[e]}
                      className="size-9 shrink-0 rounded-lg border border-[#333a48] px-0 aria-pressed:border-primary/50 aria-pressed:bg-primary/14 max-sm:size-10"
                    />
                  }
                >
                  <ElementIcon element={e} className="size-[18px]" />
                </TooltipTrigger>
                <TooltipContent>{elementNames[e]}</TooltipContent>
              </Tooltip>
            ))}
          </ToggleGroup>
          <ToggleGroup
            value={[kind ?? "__all"]}
            onValueChange={(v) =>
              v[0] && setKind(v[0] === "__all" ? null : v[0])
            }
            spacing={0.5}
            aria-label={t.common.kind}
            className="rounded-[9px] border bg-[#1c2029] p-[3px] max-sm:w-full max-sm:[scrollbar-width:none] max-sm:overflow-x-auto"
          >
            {["__all", ...kinds].map((x) => (
              <ToggleGroupItem
                key={x}
                value={x}
                className="h-[30px] rounded-md px-3 text-[13px] font-medium text-muted-foreground aria-pressed:bg-[#2a303c] aria-pressed:text-white max-sm:h-9"
              >
                {x === "__all" ? k.allKindsShort : kindName(t, x)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <div className="w-40 lg:ml-auto">
            <SimpleSelect
              id="sk-sort"
              label={t.common.sortBy}
              value={sort}
              onChange={setSort}
              options={[
                { value: "name", label: t.common.name },
                { value: "power", label: t.common.power },
                { value: "sp", label: t.common.sp },
                { value: "learners", label: t.common.learnedBy },
              ]}
            />
          </div>
        </div>

        {/* On a large screen the list scrolls in its own box, under the stage */}
        <div className="lg:-mr-2 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-2">
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {list.slice(0, shownCount).map((s) => {
              const on = s.id === sel?.id
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => pick(s.id)}
                  className={cn(
                    "grid h-[46px] grid-cols-[20px_minmax(0,1fr)_auto_auto] items-center gap-2.5 rounded-xl border px-3.5 text-left transition-colors hover:bg-[#1f2430] max-sm:h-[52px]",
                    on
                      ? "border-primary/50 bg-primary/8 hover:bg-primary/12"
                      : "bg-card"
                  )}
                >
                  <ElementIcon
                    element={s.element}
                    className={s.element ? "size-[18px]" : "mx-1.5 size-2"}
                  />
                  <span className="grid min-w-0">
                    <span
                      className={cn(
                        "truncate text-sm",
                        on ? "font-semibold" : "font-medium"
                      )}
                    >
                      {s.name}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {kindLabel(s)}
                      {s.target && ` · ${s.target}`}
                    </span>
                  </span>
                  <span className="text-[13px] text-muted-foreground">
                    {s.power != null ? `${t.common.power} ${s.power}` : ""}
                  </span>
                  <span className="w-9 text-right text-base font-bold text-primary tabular-nums">
                    {s.sp}
                  </span>
                </button>
              )
            })}
          </div>
          {hasMore && (
            <div ref={sentinel} className="flex justify-center py-4">
              <Button variant="outline" onClick={showMore}>
                {t.common.showMore}
              </Button>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

/** The stage's size, also kept when no skill is found */
const STAGE =
  "-mx-4 -mt-4 h-[280px] shrink-0 rounded-none sm:mx-0 sm:mt-0 sm:rounded-[14px] lg:h-[370px]"

/** A learner's portrait in its frame; its sprite or avatar when it has none */
function LearnerPortrait({
  d,
  size,
  className,
}: {
  d: DigimonMini
  size: number
  className?: string
}) {
  return d.icon ? (
    <Portrait slug={d.slug} size={size} className={className} />
  ) : (
    <DigimonAvatar digimon={d} size={size} className={className} />
  )
}

/** One figure of the skill: label over a big value */
function Figure({
  label,
  value,
  highlight,
}: {
  label: string
  value: string
  highlight?: boolean
}) {
  return (
    <div className="grid min-w-[92px] gap-0.5 rounded-[10px] border bg-[#15181f]/72 px-3.5 py-2.5 max-sm:min-w-0 max-sm:bg-card max-sm:px-2.5 max-sm:py-2">
      <span className="text-xs text-muted-foreground max-sm:text-[11px]">
        {label}
      </span>
      <span
        className={cn(
          "text-[22px] font-bold tabular-nums max-sm:text-lg",
          highlight && "text-primary"
        )}
      >
        {value}
      </span>
    </div>
  )
}

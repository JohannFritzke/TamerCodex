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
import { Field, FieldLabel } from "@/components/ui/field"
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
import { DigimonAvatar, ElementIcon } from "@/components/game/bits"
import { BigNumber, PanelSection, Screen } from "@/components/game/screen"
import { SimpleSelect } from "@/components/game/simple-select"
import { hitsText, kindName } from "@/components/game/skill-item"
import { useIncremental } from "@/hooks/use-incremental"
import { ELEMENTS } from "@/lib/constants"
import type { Dictionary } from "@/lib/dictionaries"
import { fmt, htmlLang, type Locale } from "@/lib/i18n"
import type { DigimonMini, SkillRowView } from "@/lib/view-types"
import { cn } from "@/lib/utils"

// The skills: filters and the list in the panel, the picked skill on the stage.

interface Props {
  locale: Locale
  t: Dictionary
  elementNames: Record<string, string>
  skills: SkillRowView[]
  kinds: string[]
  /** Every Digimon by id, for the learners */
  digimon: Record<number, DigimonMini>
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

  const panel = (
    <>
      <Field>
        <FieldLabel htmlFor="sk-q">{t.list.searchLabel}</FieldLabel>
        <InputGroup>
          <InputGroupInput
            id="sk-q"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            autoComplete="off"
          />
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
        </InputGroup>
      </Field>

      <PanelSection
        title={t.common.element}
        aside={element ? elementNames[element] : k.allElements}
      >
        <ToggleGroup
          value={element ? [element] : []}
          onValueChange={(v) => setElement(v[0] ?? null)}
          variant="outline"
          size="sm"
          className="flex-wrap py-1.5"
        >
          {ELEMENTS.map((e) => (
            <Tooltip key={e}>
              <TooltipTrigger
                render={
                  <ToggleGroupItem
                    value={e}
                    aria-label={elementNames[e]}
                    className="size-8 px-0"
                  />
                }
              >
                <ElementIcon element={e} className="size-5" />
              </TooltipTrigger>
              <TooltipContent>{elementNames[e]}</TooltipContent>
            </Tooltip>
          ))}
        </ToggleGroup>
      </PanelSection>

      <div className="grid grid-cols-2 gap-2">
        <SimpleSelect
          id="sk-kind"
          label={t.common.kind}
          value={kind}
          onChange={setKind}
          options={[
            { value: null, label: k.allKinds },
            ...kinds.map((x) => ({ value: x, label: kindName(t, x) })),
          ]}
        />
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

      <PanelSection
        title={fmt(t.common.countSkills, { n: list.length })}
        aside={t.common.sp}
        className="min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)]"
      >
        <div className="scroll-thin grid min-h-0 content-start overflow-y-auto pr-1">
          {list.slice(0, shownCount).map((s) => (
            <Button
              key={s.id}
              variant="ghost"
              aria-pressed={s.id === sel?.id}
              onClick={() => setPicked(s.id)}
              className={cn(
                "h-7 justify-between rounded-none px-2 font-normal hover:bg-muted",
                s.id === sel?.id && "bg-muted text-highlight"
              )}
            >
              <span className="flex min-w-0 items-center gap-2">
                <ElementIcon element={s.element} />
                <span className="truncate">{s.name}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {kindLabel(s)}
                </span>
              </span>
              <span className="tabular-nums">{s.sp}</span>
            </Button>
          ))}
          {hasMore && (
            <div ref={sentinel} className="flex justify-center py-2">
              <Button variant="ghost" size="sm" onClick={showMore}>
                {t.common.showMore}
              </Button>
            </div>
          )}
        </div>
      </PanelSection>
    </>
  )

  return (
    <Screen title={k.title} panel={panel}>
      {sel ? (
        <div className="flex min-h-0 flex-1 flex-col gap-5">
          <BigNumber
            value={sel.power != null ? String(sel.power) : "–"}
            caption={t.common.power}
          />
          <div className="grid gap-2 pt-1 pr-40">
            <span className="flex flex-wrap gap-2">
              {sel.element && (
                <Badge variant="secondary">
                  <ElementIcon element={sel.element} />
                  {elementNames[sel.element]}
                </Badge>
              )}
              <Badge variant="outline">{kindName(t, sel.kind)}</Badge>
              <Badge variant="outline">{sel.target}</Badge>
            </span>
            <h2 className="font-heading text-4xl leading-tight font-semibold xl:text-5xl">
              {sel.name}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Figure label={k.spCost} value={String(sel.sp)} highlight />
            <Figure label={k.hits} value={`×${hitsText(sel.hits)}`} />
            <Figure
              label={k.accuracy}
              value={sel.accuracy != null ? `${sel.accuracy}%` : "–"}
            />
            <Figure
              label={k.crit}
              value={sel.crit != null ? `${sel.crit}%` : "–"}
            />
          </div>

          {sel.text && (
            <PanelSection title={k.description}>
              <p className="max-w-[80ch] px-2 py-1.5 text-sm/relaxed whitespace-pre-line text-muted-foreground">
                {sel.text}
              </p>
            </PanelSection>
          )}

          <PanelSection
            title={k.learners}
            aside={fmt(t.common.countDigimon, { n: sel.learners.length })}
            className="min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)]"
          >
            {sel.learners.length ? (
              <div className="scroll-thin grid min-h-0 grid-cols-[repeat(auto-fill,minmax(190px,1fr))] content-start gap-2 overflow-y-auto pt-2 pr-1">
                {sel.learners.map((id, i) => {
                  const d = digimon[id]
                  return (
                    <Link
                      key={id}
                      href={`/${locale}/digimon/${d.slug}`}
                      className="flex items-center gap-2.5 border border-border bg-card px-2.5 py-2 transition-colors hover:border-brand"
                    >
                      <DigimonAvatar digimon={d} size={36} />
                      <span className="grid min-w-0">
                        <span className="truncate text-sm">{d.name}</span>
                        <span className="text-xs text-highlight">
                          {sel.learnedAt[i]
                            ? fmt(t.digimon.level, { n: sel.learnedAt[i] })
                            : k.signature}
                        </span>
                      </span>
                    </Link>
                  )
                })}
              </div>
            ) : (
              <p className="px-2 py-2 text-sm text-muted-foreground">
                {k.noLearners}
              </p>
            )}
          </PanelSection>
        </div>
      ) : (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>{k.empty}</EmptyTitle>
            <EmptyDescription>{t.list.emptyDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </Screen>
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
    <div className="grid gap-1 border border-border bg-card px-3.5 py-3">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span
        className={cn(
          "font-heading text-2xl tabular-nums",
          highlight && "text-highlight"
        )}
      >
        {value}
      </span>
    </div>
  )
}

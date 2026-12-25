"use client"

import * as React from "react"
import { useSearchParams } from "next/navigation"
import { ChevronDownIcon, SearchIcon } from "lucide-react"
import { cn } from "@/lib/utils"

import { Card } from "@/components/ui/card"
import { Field, FieldLabel } from "@/components/ui/field"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DigimonLink, ElementIcon } from "@/components/game/bits"
import { SimpleSelect } from "@/components/game/simple-select"
import { hitsText, kindName } from "@/components/game/skill-item"
import { ELEMENTS } from "@/lib/constants"
import type { Dictionary } from "@/lib/dictionaries"
import { fmt, htmlLang, type Locale } from "@/lib/i18n"
import type { DigimonMini, SkillRowView } from "@/lib/view-types"
import { Button } from "@/components/ui/button"
import { useIncremental } from "@/hooks/use-incremental"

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

export function SkillsTable({ locale, t, elementNames, skills, kinds, digimon, initialQuery = "" }: Props & { initialQuery?: string }) {
  const [q, setQ] = React.useState(initialQuery)
  const [element, setElement] = React.useState<string | null>(null)
  const [kind, setKind] = React.useState<string | null>(null)
  const [sort, setSort] = React.useState<string | null>("name")
  // Opening the exact skill the search sent us to
  const [open, setOpen] = React.useState<number | null>(() => {
    const exact = initialQuery && skills.filter((s) => s.name.toLowerCase() === initialQuery.toLowerCase())
    return exact && exact.length === 1 ? exact[0].id : null
  })

  const list = React.useMemo(() => {
    const query = q.trim().toLowerCase()
    const result = skills.filter(
      (s) =>
        (!query || s.name.toLowerCase().includes(query) || s.nameAlt.toLowerCase().includes(query)) &&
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
  const { count: shownCount, more: hasMore, showMore, sentinel } = useIncremental(list.length, 80, list)

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{t.nav.skills}</h1>
        <p className="text-sm text-muted-foreground">{fmt(t.common.countSkills, { n: list.length })}</p>
      </div>
      <Card className="px-4">
        <div className="grid gap-3 md:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
          <Field>
            <FieldLabel htmlFor="sk-q">{t.list.searchLabel}</FieldLabel>
            <InputGroup>
              <InputGroupInput id="sk-q" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
              <InputGroupAddon>
                <SearchIcon />
              </InputGroupAddon>
            </InputGroup>
          </Field>
          <SimpleSelect
            id="sk-el"
            label={t.common.element}
            value={element}
            onChange={setElement}
            options={[{ value: null, label: t.skills.allElements }, ...ELEMENTS.map((e) => ({ value: e, label: elementNames[e] }))]}
          />
          <SimpleSelect
            id="sk-kind"
            label={t.common.kind}
            value={kind}
            onChange={setKind}
            options={[{ value: null, label: t.skills.allKinds }, ...kinds.map((k) => ({ value: k, label: kindName(t, k) }))]}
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
      </Card>

      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t.common.name}</TableHead>
              <TableHead>{t.common.kind}</TableHead>
              <TableHead>{t.common.element}</TableHead>
              <TableHead className="text-right">{t.common.power}</TableHead>
              <TableHead className="text-right">{t.common.hits}</TableHead>
              <TableHead className="text-right">{t.common.sp}</TableHead>
              <TableHead>{t.common.target}</TableHead>
              <TableHead className="text-right">{t.common.learnedBy}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.slice(0, shownCount).map((s) => {
              const isOpen = open === s.id
              return (
                <React.Fragment key={s.id}>
                  <TableRow
                    className={cn("cursor-pointer", isOpen && "bg-muted/40")}
                    aria-expanded={isOpen}
                    tabIndex={0}
                    onClick={() => setOpen(isOpen ? null : s.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault()
                        setOpen(isOpen ? null : s.id)
                      }
                    }}
                  >
                    <TableCell className="font-medium">
                      <span className="inline-flex items-center gap-1.5">
                        <ChevronDownIcon
                          className={cn("size-3.5 text-muted-foreground transition-transform", !isOpen && "-rotate-90")}
                          aria-hidden
                        />
                        {s.name}
                      </span>
                    </TableCell>
                    <TableCell>{kindName(t, s.kind)}</TableCell>
                    <TableCell>
                      {s.element ? (
                        <span className="inline-flex items-center gap-1.5">
                          <ElementIcon element={s.element} />
                          {elementNames[s.element]}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">–</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{s.power ?? "–"}</TableCell>
                    <TableCell className="text-right tabular-nums">{hitsText(s.hits)}</TableCell>
                    <TableCell className="text-right tabular-nums">{s.sp}</TableCell>
                    <TableCell className="text-muted-foreground">{s.target}</TableCell>
                    <TableCell className="text-right tabular-nums">{s.learners.length}</TableCell>
                  </TableRow>
                  {isOpen && (
                    <TableRow className="bg-muted/20 hover:bg-muted/20">
                      <TableCell colSpan={8} className="p-4 whitespace-normal">
                        <div className="flex flex-col gap-3">
                          {s.text && <p className="max-w-[80ch] text-sm/relaxed">{s.text}</p>}
                          {s.learners.length ? (
                            <div className="flex flex-wrap gap-1">
                              {s.learners.map((id) => (
                                <DigimonLink key={id} digimon={digimon[id]} locale={locale} size={22} />
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-muted-foreground">{t.skills.noLearners}</p>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </React.Fragment>
              )
            })}
          </TableBody>
        </Table>
      </Card>
      {hasMore && (
        <div ref={sentinel} className="flex justify-center">
          <Button variant="outline" onClick={showMore}>
            {t.common.showMore}
          </Button>
        </div>
      )}
    </div>
  )
}

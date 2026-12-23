import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AttributeBadge, DigimonAvatar, DigimonLink, ElementDot, Multiplier, multiplierSymbol } from "@/components/game/bits"
import { AddToTeamButton, StatsCard, type StatSet } from "@/components/game/digimon-client"
import { EvolutionPlanner } from "@/components/game/evolution-planner"
import { SkillItem, kindName } from "@/components/game/skill-item"
import { ELEMENTS } from "@/lib/constants"
import type { Digimon, Skill } from "@/data/types"
import { fmt, type Locale } from "@/lib/i18n"
import { getDictionary, getLocale, type Dictionary } from "@/lib/dictionaries"
import { getGame, loc, slugOf, statArray } from "@/lib/game"
import { lookupNames, miniOf, skillText } from "@/lib/views"
import type { LookupNames, SkillCardView } from "@/lib/view-types"
import { cn } from "@/lib/utils"

// Every Digimon page is prerendered, in both languages.
export function generateStaticParams() {
  return getGame().digimon.map((d) => ({ slug: slugOf(d.key) }))
}
// Unknown slugs are a 404, not rendered on demand
export const dynamicParams = false

async function findDigimon(props: PageProps<"/[lang]/digimon/[slug]">) {
  const { slug } = await props.params
  const d = getGame().bySlug.get(slug)
  if (!d) notFound()
  return d
}

export async function generateMetadata(props: PageProps<"/[lang]/digimon/[slug]">): Promise<Metadata> {
  const d = await findDigimon(props)
  const locale = await getLocale()
  return { title: loc(d.name, locale), description: loc(d.profile, locale) || undefined }
}

/** Values, positions and scale of one stat set among every Digimon */
function statSet(d: Digimon, pick: (x: Digimon) => number[] | null): StatSet | null {
  const values = pick(d)
  if (!values) return null
  const all = getGame().digimon.map(pick).filter((x): x is number[] => Boolean(x))
  return {
    values,
    ranks: values.map((v, i) => 1 + all.filter((x) => x[i] > v).length),
    max: values.map((_, i) => Math.max(...all.map((x) => x[i]))),
  }
}

const skillCard = (s: Skill, locale: Locale): SkillCardView => ({
  id: s.id,
  name: loc(s.name, locale),
  text: skillText(s, locale),
  kind: s.kind,
  element: s.element,
  power: s.power,
  hits: s.hits ? [s.hits.min, s.hits.max] : null,
  sp: s.spCost,
})

export default async function DigimonPage(props: PageProps<"/[lang]/digimon/[slug]">) {
  const d = await findDigimon(props)
  const locale = await getLocale()
  const t = await getDictionary()
  const game = getGame()
  const names = lookupNames(locale)

  const index = game.digimon.indexOf(d)
  const prev = game.digimon[index - 1]
  const next = game.digimon[index + 1]

  const signature = d.signatureSkills
    .map((x) => game.skillById.get(x.id))
    .filter((s): s is Skill => Boolean(s))
    .map((s) => skillCard(s, locale))
  const learned = d.learnedSkills
    .map((x) => ({ skill: game.skillById.get(x.id), level: x.level }))
    .filter((x): x is { skill: Skill; level: number } => Boolean(x.skill))
    .map((x) => ({ ...skillCard(x.skill, locale), level: x.level }))
  const skillCount = signature.length + learned.length
  const evoCount = d.evolvesFrom.length + d.evolvesTo.length

  const level99 = statSet(d, (x) => statArray(x.stats99))
  const base = statSet(d, (x) => statArray(x.baseStats))!

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href={`/${locale}/digimon`} className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-2 text-muted-foreground")}>
          <ArrowLeftIcon data-icon="inline-start" />
          {t.digimon.back}
        </Link>
        <div className="flex min-w-0 gap-2">
          {prev && (
            <Link href={`/${locale}/digimon/${miniOf(prev, locale).slug}`} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "max-w-[44vw]")}>
              <ArrowLeftIcon data-icon="inline-start" />
              <span className="truncate">
                #{prev.fieldGuide} {loc(prev.name, locale)}
              </span>
            </Link>
          )}
          {next && (
            <Link href={`/${locale}/digimon/${miniOf(next, locale).slug}`} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "max-w-[44vw]")}>
              <span className="truncate">
                #{next.fieldGuide} {loc(next.name, locale)}
              </span>
              <ArrowRightIcon data-icon="inline-end" />
            </Link>
          )}
        </div>
      </div>

      <Card className="pt-0">
        <div className="h-20 md:h-24" style={{ background: `linear-gradient(120deg, ${d.color ?? "#555"}, transparent 70%)` }} />
        <div className="-mt-12 flex flex-wrap items-end gap-4 px-6">
          <DigimonAvatar digimon={miniOf(d, locale)} size={88} className="ring-4 ring-card" />
          <div className="grid min-w-[220px] flex-1 gap-1.5">
            <p className="text-sm text-muted-foreground">
              #{d.fieldGuide}
              {d.name.ja ? ` · ${d.name.ja}` : ""}
            </p>
            <h1 className="font-heading text-3xl leading-tight font-semibold tracking-tight md:text-4xl">{loc(d.name, locale)}</h1>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="secondary">{names.generations[d.generation]}</Badge>
              <AttributeBadge attr={d.attribute} name={names.attributes[d.attribute]} />
              {d.pack !== "base" && <Badge>{names.packs[d.pack]}</Badge>}
            </div>
          </div>
          <AddToTeamButton id={d.id} t={t} />
        </div>
      </Card>

      <Tabs defaultValue="overview">
          <TabsList>
            <TabsTrigger value="overview">{t.digimon.tabs.overview}</TabsTrigger>
            <TabsTrigger value="skills">
              {t.digimon.tabs.skills} ({skillCount})
            </TabsTrigger>
            <TabsTrigger value="evolution">
              {t.digimon.tabs.evolution} ({evoCount})
            </TabsTrigger>
            <TabsTrigger value="profile">{t.digimon.tabs.profile}</TabsTrigger>
          </TabsList>

        <TabsContent value="overview" className="pt-2">
          <div className="grid gap-6 lg:grid-cols-2">
            <StatsCard
              locale={locale}
              t={t}
              title={t.digimon.stats}
              description={fmt(t.digimon.rankHint, { n: game.digimon.length })}
              statNames={names.stats}
              level99={level99}
              base={base}
            />
            <ResistCard d={d} t={t} names={names} />
            <Card>
              <CardHeader>
                <CardTitle>{t.digimon.signatureSkills}</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-2">
                {signature.length ? (
                  signature.map((s) => (
                    <div key={s.id} className="flex items-center gap-2 text-sm">
                      <ElementDot element={s.element} />
                      <span className="flex-1 truncate font-medium">{s.name}</span>
                      <span className="text-muted-foreground">{kindName(t, s.kind)}</span>
                      <span className="w-20 text-right text-muted-foreground tabular-nums">
                        {s.power != null ? `${t.common.power} ${s.power}` : ""}
                      </span>
                    </div>
                  ))
                ) : (
                  <span className="text-sm text-muted-foreground">{t.common.none}</span>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>{t.digimon.evolution}</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3">
                <EvoChips label={t.digimon.evolvesFrom} ids={d.evolvesFrom} locale={locale} t={t} />
                <EvoChips label={t.digimon.evolvesTo} ids={d.evolvesTo} locale={locale} t={t} />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="skills" className="pt-2">
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle>{t.digimon.signatureSkills}</CardTitle>
                <CardDescription>{t.digimon.signatureHint}</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-2">
                {signature.length ? (
                  signature.map((s) => <SkillItem key={s.id} skill={s} label={t.digimon.signature} t={t} elementNames={names.elements} />)
                ) : (
                  <p className="text-sm text-muted-foreground">{t.common.none}</p>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>{t.digimon.learnedSkills}</CardTitle>
              </CardHeader>
              <CardContent>
                {learned.length ? (
                  <ol className="grid gap-2">
                    {learned.map((s) => (
                      <li key={`${s.id}-${s.level}`}>
                        <SkillItem skill={s} label={fmt(t.digimon.level, { n: s.level })} t={t} elementNames={names.elements} />
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-sm text-muted-foreground">{t.common.none}</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="evolution" className="pt-2">
          <Card>
            <CardContent>
              <EvolutionPlanner
                rootId={d.id}
                locale={locale}
                t={t}
                statNames={names.stats}
                generationNames={names.generations}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="profile" className="pt-2">
          <Card>
            <CardHeader>
              <CardTitle>{t.digimon.profile}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <p className="max-w-[70ch] text-sm/relaxed text-muted-foreground">{loc(d.profile, locale) || t.common.none}</p>
              <div className="grid gap-2">
                <span className="text-sm font-medium">{t.digimon.traits}</span>
                <div className="flex flex-wrap gap-1.5">
                  {d.traits.length
                    ? d.traits.map((x) => (
                        <Badge key={x} variant="outline">
                          {loc(game.lookups.traits[String(x)], locale)}
                        </Badge>
                      ))
                    : t.common.none}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function ResistCard({ d, t, names }: { d: Digimon; t: Dictionary; names: LookupNames }) {
  const values = ELEMENTS.map((e) => d.resistances[e])
  const group = (label: string, test: (v: number) => boolean) => {
    const els = ELEMENTS.filter((_, i) => test(values[i]))
    return (
      <div className="grid gap-1.5">
        <span className="text-xs text-muted-foreground">{label}</span>
        <div className="flex flex-wrap gap-1.5">
          {els.length ? (
            els.map((e) => (
              <Badge key={e} variant="outline">
                <ElementDot element={e} />
                {names.elements[e]} {multiplierSymbol(d.resistances[e])}
              </Badge>
            ))
          ) : (
            <span className="text-sm text-muted-foreground">{t.common.none}</span>
          )}
        </div>
      </div>
    )
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.digimon.resistances}</CardTitle>
        <CardDescription>{t.common.resistLegend}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid gap-3">
          {group(t.common.weakTo, (v) => v > 1)}
          {group(t.common.resists, (v) => v === 0.5)}
          {values.some((v) => v === 0) && group(t.common.immune, (v) => v === 0)}
        </div>
        <Separator />
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {ELEMENTS.map((e, i) => (
            <div key={e} className="flex items-center gap-2 rounded-md border px-2 py-1">
              <ElementDot element={e} />
              <span className="flex-1 truncate text-sm">{names.elements[e]}</span>
              <Multiplier value={values[i]} />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

function EvoChips({ label, ids, locale, t }: { label: string; ids: number[]; locale: Locale; t: Dictionary }) {
  const { byId } = getGame()
  const list = ids.map((id) => byId.get(id)).filter((x): x is Digimon => Boolean(x))
  return (
    <div className="grid gap-1.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      {list.length ? (
        <div className="flex flex-wrap gap-1">
          {list.map((x) => (
            <DigimonLink key={x.id} digimon={miniOf(x, locale)} locale={locale} />
          ))}
        </div>
      ) : (
        <span className="text-sm text-muted-foreground">{t.common.none}</span>
      )}
    </div>
  )
}

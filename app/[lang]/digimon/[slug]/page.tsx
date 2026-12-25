import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AttributeBadge, DigimonAvatar, ElementIcon } from "@/components/game/bits"
import { AddToTeamButton, StatsCard } from "@/components/game/digimon-client"
import { EvolutionPlanner } from "@/components/game/evolution-planner"
import { SkillItem, kindName } from "@/components/game/skill-item"
import { EvoChips, ResistCard, skillCard, statSet } from "@/components/game/digimon-sections"
import type { Skill } from "@/data/types"
import { fmt } from "@/lib/i18n"
import { getDictionary, getLocale } from "@/lib/dictionaries"
import { getGame, loc, slugOf, statArray } from "@/lib/game"
import { lookupNames, miniOf } from "@/lib/views"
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
                      <ElementIcon element={s.element} />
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

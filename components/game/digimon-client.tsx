"use client"

import * as React from "react"
import { CheckIcon, PlusIcon } from "lucide-react"
import { cn } from "@/lib/utils"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { STATS } from "@/lib/constants"
import type { Dictionary } from "@/lib/dictionaries"
import { htmlLang, type Locale } from "@/lib/i18n"
import { addToTeam, useTeam } from "@/lib/team-store"

export interface StatSet {
  values: number[]
  /** Position among every Digimon, 1 = highest */
  ranks: number[]
  /** Highest value of each stat among every Digimon (bar scale) */
  max: number[]
}

/** Stats with a level 99 / base switch, bars and the position of each stat */
export function StatsCard({
  locale,
  t,
  title,
  description,
  statNames,
  level99,
  base,
}: {
  locale: Locale
  t: Dictionary
  title: string
  description: string
  statNames: Record<string, string>
  level99: StatSet | null
  base: StatSet
}) {
  const [mode, setMode] = React.useState<"99" | "base">(level99 ? "99" : "base")
  const set = mode === "99" && level99 ? level99 : base
  const nf = new Intl.NumberFormat(htmlLang[locale])
  const best = set.ranks.indexOf(Math.min(...set.ranks))
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {level99 && (
          <Tabs value={mode} onValueChange={(v) => setMode(v as "99" | "base")}>
            <TabsList>
              <TabsTrigger value="99">{t.common.level99}</TabsTrigger>
              <TabsTrigger value="base">{t.common.base}</TabsTrigger>
            </TabsList>
          </Tabs>
        )}
        <div className="grid gap-2">
          {STATS.map((s, i) => (
            <div key={s} className="grid grid-cols-[3.2rem_minmax(0,1fr)_3.5rem_3rem] items-center gap-2 text-sm">
              <span className={cn(i === best ? "font-medium" : "text-muted-foreground")}>{statNames[s]}</span>
              <Progress value={(set.values[i] / set.max[i]) * 100} aria-label={statNames[s]} />
              <span className="text-right font-medium tabular-nums">{nf.format(set.values[i])}</span>
              <span
                className={cn(
                  "text-right text-xs tabular-nums",
                  set.ranks[i] <= 25 ? "text-primary" : "text-muted-foreground"
                )}
              >
                #{set.ranks[i]}
              </span>
            </div>
          ))}
          <Separator className="my-1" />
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">{t.common.total}</span>
            <span className="font-semibold tabular-nums">
              {nf.format(set.values.reduce((a, b) => a + b, 0))}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export function AddToTeamButton({ id, t }: { id: number; t: Dictionary }) {
  const { team, isExample, setTeam } = useTeam()
  const inTeam = !isExample && team.includes(id)
  return (
    <Button
      variant={inTeam ? "secondary" : "default"}
      size="lg"
      disabled={inTeam}
      onClick={() => setTeam(addToTeam(team, isExample, id))}
    >
      {inTeam ? <CheckIcon data-icon="inline-start" /> : <PlusIcon data-icon="inline-start" />}
      {inTeam ? t.digimon.inTeam : t.digimon.addToTeam}
    </Button>
  )
}

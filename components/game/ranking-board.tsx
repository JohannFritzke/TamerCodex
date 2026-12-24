"use client"

import * as React from "react"
import Link from "next/link"
import { cn } from "@/lib/utils"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { DigimonAvatar } from "@/components/game/bits"
import { RANK_ROLES, TIERS, type RankRole } from "@/lib/analysis"
import type { Dictionary } from "@/lib/dictionaries"
import type { Locale } from "@/lib/i18n"
import type { DigimonMini } from "@/lib/view-types"

export interface RankRow {
  d: DigimonMini
  /** Raw score per role (RANK_ROLES order), null when the Digimon doesn't qualify */
  raw: (number | null)[]
}

// Tier colors come from the theme's chart scale
const TIER_CLASS: Record<string, string> = {
  S: "bg-primary text-primary-foreground",
  A: "bg-chart-3 text-background",
  B: "bg-chart-4 text-background",
  C: "bg-chart-5 text-foreground",
}
/** Generation filter: all, Ultimate, Mega, Mega + */
const GEN_FILTER = ["all", "5", "6", "7"]

export function RankingBoard({
  locale,
  t,
  rows,
  generationNames,
}: {
  locale: Locale
  t: Dictionary
  rows: RankRow[]
  generationNames: Record<string, string>
}) {
  const [role, setRole] = React.useState<RankRole>("phys")
  const [gen, setGen] = React.useState("all")
  const r = RANK_ROLES.indexOf(role)

  const top = React.useMemo(() => {
    const pool = rows.filter((x) => x.raw[r] != null && (gen === "all" || String(x.d.gen) === gen))
    const max = Math.max(...pool.map((x) => x.raw[r]!), 0) || 1
    return pool
      .sort((a, b) => b.raw[r]! - a.raw[r]!)
      .slice(0, TIERS[TIERS.length - 1].upTo)
      .map((x) => ({ ...x, score: Math.round((x.raw[r]! / max) * 100) }))
  }, [rows, r, gen])

  const groups = TIERS.map((tier, i) => ({
    tier: tier.tier,
    items: top.slice(i ? TIERS[i - 1].upTo : 0, tier.upTo),
  })).filter((g) => g.items.length)

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{t.nav.ranking}</h1>
        <p className="text-sm text-muted-foreground">{t.ranking.note}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="max-w-full overflow-x-auto overflow-y-hidden">
          <Tabs value={role} onValueChange={(v) => setRole(v as RankRole)}>
            <TabsList>
              {RANK_ROLES.map((k) => (
                <TabsTrigger key={k} value={k}>
                  {t.ranking.roles[k]}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
        <ToggleGroup
          value={[gen]}
          onValueChange={(v) => v[0] && setGen(v[0])}
          variant="outline"
          size="sm"
          className="flex-wrap"
        >
          {GEN_FILTER.map((g) => (
            <ToggleGroupItem key={g} value={g}>
              {g === "all" ? t.ranking.allGens : generationNames[g]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{t.ranking.roles[role]}</CardTitle>
          <CardDescription>{t.ranking.criteria[role]}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="grid gap-2">
            {groups.map((g) => (
              <Card key={g.tier} size="sm" className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-0 py-0">
                <div className={cn("grid place-items-center font-heading text-2xl font-bold", TIER_CLASS[g.tier])}>
                  {g.tier}
                </div>
                <ItemGroup className="flex-row flex-wrap gap-2 p-2">
                  {g.items.map((x) => (
                    <Item
                      key={x.d.id}
                      variant="outline"
                      size="xs"
                      className="w-auto flex-nowrap"
                      title={`${x.d.name}: ${x.score}`}
                      render={<Link href={`/${locale}/digimon/${x.d.slug}`} />}
                    >
                      <ItemMedia>
                        <DigimonAvatar digimon={x.d} size={28} />
                      </ItemMedia>
                      <ItemContent>
                        <ItemTitle className="text-sm">{x.d.name}</ItemTitle>
                        <ItemDescription className="tabular-nums">
                          {x.score} · {generationNames[x.d.gen]}
                        </ItemDescription>
                      </ItemContent>
                    </Item>
                  ))}
                </ItemGroup>
              </Card>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{t.ranking.tierNote}</p>
        </CardContent>
      </Card>
    </div>
  )
}

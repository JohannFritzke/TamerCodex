import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Item, ItemActions, ItemContent, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Separator } from "@/components/ui/separator"
import { DigimonLink, ElementIcon, Multiplier, multiplierSymbol } from "@/components/game/bits"
import type { StatSet } from "@/components/game/digimon-client"
import type { Digimon, Skill } from "@/data/types"
import { ELEMENTS } from "@/lib/constants"
import type { Dictionary } from "@/lib/dictionaries"
import { getGame, loc } from "@/lib/game"
import type { Locale } from "@/lib/i18n"
import type { LookupNames, SkillCardView } from "@/lib/view-types"
import { miniOf, skillText } from "@/lib/views"

// Parts of the Digimon page shared by its versions (server only).

/** Values, positions and scale of one stat set among every Digimon */
export function statSet(d: Digimon, pick: (x: Digimon) => number[] | null): StatSet | null {
  const values = pick(d)
  if (!values) return null
  const all = getGame().digimon.map(pick).filter((x): x is number[] => Boolean(x))
  return {
    values,
    ranks: values.map((v, i) => 1 + all.filter((x) => x[i] > v).length),
    max: values.map((_, i) => Math.max(...all.map((x) => x[i]))),
  }
}

export const skillCard = (s: Skill, locale: Locale): SkillCardView => ({
  id: s.id,
  name: loc(s.name, locale),
  text: skillText(s, locale),
  kind: s.kind,
  element: s.element,
  power: s.power,
  hits: s.hits ? [s.hits.min, s.hits.max] : null,
  sp: s.spCost,
})


export function ResistCard({ d, t, names }: { d: Digimon; t: Dictionary; names: LookupNames }) {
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
                <ElementIcon element={e} />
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
            <Item key={e} variant="outline" size="xs" className="flex-nowrap">
              <ItemMedia>
                <ElementIcon element={e} />
              </ItemMedia>
              <ItemContent className="min-w-0">
                <ItemTitle className="truncate">{names.elements[e]}</ItemTitle>
              </ItemContent>
              <ItemActions>
                <Multiplier value={values[i]} />
              </ItemActions>
            </Item>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

export function EvoChips({ label, ids, locale, t }: { label: string; ids: number[]; locale: Locale; t: Dictionary }) {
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

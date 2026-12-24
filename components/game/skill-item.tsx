import { Badge } from "@/components/ui/badge"
import { Item, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item"
import { ElementBadge } from "@/components/game/bits"
import type { Dictionary } from "@/lib/dictionaries"
import type { SkillCardView } from "@/lib/view-types"

export const hitsText = (hits: [number, number] | null) =>
  hits ? (hits[0] === hits[1] ? String(hits[0]) : `${hits[0]}–${hits[1]}`) : "–"

export const kindName = (t: Dictionary, kind: string) => t.kinds[kind as keyof Dictionary["kinds"]] ?? kind

/** A skill as a bordered row: label, name, element, kind, power and SP, then its text */
export function SkillItem({
  skill,
  label,
  t,
  elementNames,
}: {
  skill: SkillCardView
  label: string
  t: Dictionary
  elementNames: Record<string, string>
}) {
  const multiHit = skill.hits && skill.hits[1] > 1
  return (
    <Item variant="outline">
      <ItemContent>
        <ItemTitle className="line-clamp-none w-full flex-wrap">
          <Badge variant="secondary">{label}</Badge>
          <span className="text-sm">{skill.name}</span>
          {skill.element && <ElementBadge element={skill.element} name={elementNames[skill.element]} />}
          <Badge variant="outline">{kindName(t, skill.kind)}</Badge>
          <span className="ml-auto text-xs font-normal text-muted-foreground tabular-nums">
          {skill.power != null && (
            <>
              {t.common.power} {skill.power}
              {multiHit && ` ×${hitsText(skill.hits)}`} ·{" "}
            </>
          )}
            {t.common.sp} {skill.sp}
          </span>
        </ItemTitle>
        {skill.text && <ItemDescription className="line-clamp-none">{skill.text}</ItemDescription>}
      </ItemContent>
    </Item>
  )
}

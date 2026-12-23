import { Badge } from "@/components/ui/badge"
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
    <div className="grid gap-1 rounded-lg border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">{label}</Badge>
        <span className="text-sm font-medium">{skill.name}</span>
        {skill.element && <ElementBadge element={skill.element} name={elementNames[skill.element]} />}
        <Badge variant="outline">{kindName(t, skill.kind)}</Badge>
        <span className="ml-auto text-xs text-muted-foreground tabular-nums">
          {skill.power != null && (
            <>
              {t.common.power} {skill.power}
              {multiHit && ` ×${hitsText(skill.hits)}`} ·{" "}
            </>
          )}
          {t.common.sp} {skill.sp}
        </span>
      </div>
      {skill.text && <p className="text-xs/relaxed text-muted-foreground">{skill.text}</p>}
    </div>
  )
}

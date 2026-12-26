import type { Skill } from "@/data/types"
import { loc } from "@/lib/game"
import type { Locale } from "@/lib/i18n"
import type { SkillCardView } from "@/lib/view-types"
import { skillText } from "@/lib/views"

// Data for the Digimon page (server only).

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

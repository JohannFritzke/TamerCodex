import type { Metadata } from "next"

import { TeamBuilder, type TeamDigimon } from "@/components/game/team-builder"
import { DAMAGE_KINDS, ROLE_KEYS, rolesOf } from "@/lib/analysis"
import { getDictionary, getLocale } from "@/lib/dictionaries"
import { animOf } from "@/lib/anims"
import { getGame, loc, resistArray, slugOf, statArray } from "@/lib/game"
import { lookupNames, miniOf, skillLite, skillsOf } from "@/lib/views"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary()
  return { title: t.nav.team }
}

export default async function TeamPage() {
  const locale = await getLocale()
  const t = await getDictionary()
  const pool: TeamDigimon[] = getGame().digimon.map((d) => {
    const skills = skillsOf(d).map(skillLite)
    const stats = statArray(d.stats99 ?? d.baseStats)!
    const roles = rolesOf(skills, stats)
    return {
      ...miniOf(d, locale),
      fg: d.fieldGuide,
      attr: d.attribute,
      nameAlt: loc(d.name, locale === "pt" ? "en" : "pt"),
      stats,
      res: resistArray(d),
      roles: ROLE_KEYS.filter((k) => roles[k]),
      anim: animOf(slugOf(d.key), d.generation),
      dot: getGame().images.dot.has(d.id),
      attack: [
        ...new Set(
          skills
            .filter((s) => DAMAGE_KINDS.has(s.kind) && s.element)
            .map((s) => s.element!)
        ),
      ],
    }
  })
  return (
    <TeamBuilder
      locale={locale}
      t={t}
      names={lookupNames(locale)}
      pool={pool}
    />
  )
}

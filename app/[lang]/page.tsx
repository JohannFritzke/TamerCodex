import Link from "next/link"
import {
  BookOpenIcon,
  ChevronRightIcon,
  TrophyIcon,
  UsersIcon,
  ZapIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { AttributeIcon, DotSprite } from "@/components/game/bits"
import { BigNumber, PanelSection, Screen } from "@/components/game/screen"
import { DigimonFigure, StageFloor } from "@/components/game/stage"
import { animOf } from "@/lib/anims"
import { MAIN_GENERATIONS } from "@/lib/constants"
import { getDictionary, getLocale } from "@/lib/dictionaries"
import { getGame, loc, slugOf } from "@/lib/game"
import { lookupNames, miniOf } from "@/lib/views"
import { cn } from "@/lib/utils"

// The featured Digimon changes every day: the page is static and regenerated at most once an hour.
export const revalidate = 3600

/** Days since 1970 (UTC): changes once a day */
function dayNumber() {
  return Math.floor(new Date().getTime() / 864e5)
}

export default async function HomePage() {
  const locale = await getLocale()
  const t = await getDictionary()
  const h = t.home
  const game = getGame()
  const { digimon, packs } = game
  const names = lookupNames(locale)
  // Spread over the Field Guide rather than walking it one by one
  const index = (dayNumber() * 7919) % digimon.length
  const featured = digimon[index]
  const mini = miniOf(featured, locale)
  const skillCount = game.skills.filter((s) => s.name).length

  const menu = [
    {
      href: "/digimon",
      icon: BookOpenIcon,
      label: h.tools.digimon,
      note: h.tools.digimonNote,
      count: digimon.length,
    },
    {
      href: "/skills",
      icon: ZapIcon,
      label: h.tools.skills,
      note: h.tools.skillsNote,
      count: skillCount,
    },
    {
      href: "/team",
      icon: UsersIcon,
      label: h.tools.team,
      note: h.tools.teamNote,
    },
    {
      href: "/ranking",
      icon: TrophyIcon,
      label: h.tools.ranking,
      note: h.tools.rankingNote,
    },
  ]

  const panel = (
    <>
      <div className="grid gap-1.5">
        <h2 className="font-heading text-3xl font-medium">{h.welcome}</h2>
        <p className="text-sm/relaxed text-muted-foreground">
          {t.tagline}. {h.contentNote}
        </p>
      </div>

      <PanelSection title={h.menu}>
        <nav className="grid gap-0.5 pt-1">
          {menu.map((m, i) => (
            <Link
              key={m.href}
              href={`/${locale}${m.href}`}
              className={cn(
                "group flex items-center gap-3.5 border-l-[3px] border-transparent px-3 py-2.5 transition-colors outline-none hover:border-highlight hover:bg-muted focus-visible:border-highlight focus-visible:bg-muted",
                i === 0 && "border-highlight bg-muted"
              )}
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted group-hover:bg-background">
                <m.icon className="size-[18px] text-highlight" />
              </span>
              <span className="grid min-w-0 flex-1 gap-0.5">
                <span className="font-medium">{m.label}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {m.note}
                </span>
              </span>
              {m.count != null ? (
                <span className="font-heading text-xl text-highlight tabular-nums">
                  {m.count}
                </span>
              ) : (
                <ChevronRightIcon className="size-4 text-muted-foreground" />
              )}
            </Link>
          ))}
        </nav>
      </PanelSection>

      <PanelSection title={h.browseByGen}>
        <div className="flex flex-wrap gap-1.5 py-2">
          {MAIN_GENERATIONS.map((g) => (
            <Button
              key={g}
              variant="secondary"
              size="sm"
              className="rounded-full"
              render={<Link href={`/${locale}/digimon?gen=${g}`} />}
              nativeButton={false}
            >
              {names.generations[g]}
            </Button>
          ))}
        </div>
      </PanelSection>

      <PanelSection title={h.content} className="mt-auto">
        <div className="grid gap-1 px-2 py-1.5 text-sm">
          {Object.entries(packs)
            .filter(([, p]) => p.digimonCount > 0 || p.source === "pending")
            .map(([id, p]) => (
              <span
                key={id}
                className={cn(
                  "flex justify-between gap-3",
                  p.source === "pending" && "text-muted-foreground"
                )}
              >
                <span className="truncate">
                  {loc(p.name, locale)}
                  {p.digimonCount > 0 && (
                    <span className="text-muted-foreground">
                      {" "}
                      · {p.digimonCount}
                    </span>
                  )}
                </span>
                <span
                  className={cn(
                    "shrink-0",
                    p.source !== "pending" && "text-highlight"
                  )}
                >
                  {p.source === "pending" ? h.pending : h.extracted}
                </span>
              </span>
            ))}
        </div>
      </PanelSection>
    </>
  )

  return (
    <Screen title={h.title} panel={panel} glow={mini.color}>
      {/* "Featured Digimon", outlined like the count on the other side */}
      <BigNumber
        value={h.featured}
        side="left"
        className="text-5xl 2xl:text-7xl"
      />
      <BigNumber value={String(digimon.length)} caption={h.countCaption} />

      {/* Stage */}
      <div className="relative min-h-0 flex-1">
        <StageFloor className="absolute bottom-20 left-1/2 h-20 w-[min(460px,90%)] -translate-x-1/2" />
        <DigimonFigure
          d={mini}
          anim={animOf(slugOf(featured.key), featured.generation)}
          dot={game.images.dot.has(featured.id)}
          dotSize={200}
          className="absolute inset-x-0 top-24 bottom-28"
        />
      </div>

      <div className="absolute bottom-0 left-0 z-10 grid gap-1">
        <span className="font-heading text-3xl font-medium">{mini.name}</span>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <AttributeIcon attr={featured.attribute} className="size-4" />
          {`Digimon ${names.attributes[featured.attribute]} / ${names.generations[featured.generation]}`}
        </span>
      </div>
      <div className="absolute right-0 bottom-0 z-10 flex flex-wrap justify-end gap-2">
        <Button
          variant="outline"
          size="lg"
          render={<Link href={`/${locale}/digimon/${mini.slug}`} />}
          nativeButton={false}
        >
          {h.openFeatured}
        </Button>
        <Button
          size="lg"
          render={<Link href={`/${locale}/team`} />}
          nativeButton={false}
        >
          {h.buildTeam}
        </Button>
      </div>
    </Screen>
  )
}

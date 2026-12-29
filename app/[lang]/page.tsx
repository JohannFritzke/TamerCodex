import Link from "next/link"
import {
  BookOpenIcon,
  ChevronRightIcon,
  TrophyIcon,
  UsersIcon,
  ZapIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { AttributeIcon, ElementIcon, Portrait } from "@/components/game/bits"
import { DigimonFigure, StageScene } from "@/components/game/stage"
import { animOf } from "@/lib/anims"
import { ELEMENTS, MAIN_GENERATIONS } from "@/lib/constants"
import { getDictionary, getLocale } from "@/lib/dictionaries"
import { getGame, loc, resistArray, slugOf } from "@/lib/game"
import { fmt } from "@/lib/i18n"
import { lookupNames, miniOf } from "@/lib/views"
import { cn } from "@/lib/utils"

// The featured Digimon changes every day: the page is static and regenerated at most once an hour.
export const revalidate = 3600

/** Days since 1970 (UTC): changes once a day */
function dayNumber() {
  return Math.floor(new Date().getTime() / 864e5)
}

/** The face on each generation chip: the Agumon line, where the game has it */
const GEN_FACES: Record<number, string> = {
  1: "kuramon",
  2: "koromon",
  3: "agumon",
  4: "greymon",
  5: "metalgreymon",
  6: "millenniummon",
  7: "chaosmon",
}

export default async function HomePage() {
  const locale = await getLocale()
  const t = await getDictionary()
  const h = t.home
  const game = getGame()
  const { digimon, packs } = game
  const names = lookupNames(locale)
  // Spread over the Digimon list rather than walking it one by one
  const featured = digimon[(dayNumber() * 7919) % digimon.length]
  const mini = miniOf(featured, locale)
  const res = resistArray(featured)
  const weak = ELEMENTS.filter((_, i) => res[i] > 1)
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

  const gens = MAIN_GENERATIONS.map((g) => {
    const of = digimon.filter((d) => d.generation === g)
    const face =
      of.find((d) => slugOf(d.key) === GEN_FACES[g]) ??
      of.find((d) => game.images.icon.has(d.id))
    return { g, count: of.length, face: face && slugOf(face.key) }
  })

  return (
    <div className="game-screen grid w-full gap-x-7 gap-y-6 px-4 pt-4 pb-8 lg:min-h-[calc(100svh-var(--header-h))] lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:grid-rows-[auto_auto_1fr] lg:px-8 lg:pt-6">
      <header className="grid gap-2">
        <h1 className="text-[30px] leading-[1.1] font-bold tracking-[-0.02em] lg:text-[40px] lg:leading-[1.05] lg:tracking-[-0.025em]">
          {t.meta.title}
        </h1>
        <p className="text-[15px]/normal text-muted-foreground">
          {t.tagline}. {h.contentNote}
        </p>
      </header>

      {/* The Digimon of the day; on the phone it comes right after the title */}
      <StageScene className="h-[460px] shrink-0 sm:h-[480px] lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:h-auto lg:min-h-[600px]">
        <div className="absolute inset-x-3.5 top-3 z-10 flex justify-between gap-3 text-xs text-muted-foreground lg:inset-x-[18px] lg:top-4 lg:text-sm">
          <span>{h.featured}</span>
          <span className="tabular-nums">
            {fmt(h.counts, { digimon: digimon.length, skills: skillCount })}
          </span>
        </div>
        <DigimonFigure
          d={mini}
          anim={animOf(slugOf(featured.key), featured.generation)}
          dot={game.images.dot.has(featured.id)}
          dotSize={200}
          className="absolute inset-x-[8%] top-10 bottom-44 lg:inset-x-[22%] lg:top-[60px] lg:bottom-[120px]"
        />
        <div className="absolute inset-x-4 bottom-4 z-10 flex flex-wrap items-end justify-between gap-x-4 gap-y-3 lg:inset-x-6 lg:bottom-6">
          <div className="grid min-w-0 gap-2">
            <span className="text-[30px] leading-none font-bold tracking-[-0.025em] lg:text-[40px]">
              {mini.name}
            </span>
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
              <AttributeIcon attr={featured.attribute} className="size-4" />
              {names.attributes[featured.attribute]}
              <span aria-hidden>·</span>
              {names.generations[featured.generation]}
              {weak.length > 0 && (
                <>
                  <span aria-hidden>·</span>
                  {t.common.weakTo}
                  {weak.map((e) => (
                    <ElementIcon key={e} element={e} className="size-4" />
                  ))}
                </>
              )}
            </span>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="h-10 px-4"
              render={<Link href={`/${locale}/digimon/${mini.slug}`} />}
              nativeButton={false}
            >
              {h.openFeatured}
            </Button>
            <Button
              className="h-10 px-4"
              render={<Link href={`/${locale}/team`} />}
              nativeButton={false}
            >
              {h.buildTeam}
            </Button>
          </div>
        </div>
      </StageScene>

      <nav aria-label={h.menu} className="grid gap-2 lg:col-start-1">
        {menu.map((m, i) => (
          <Link
            key={m.href}
            href={`/${locale}${m.href}`}
            className={cn(
              "grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border py-3 pr-4 pl-3 transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              i === 0
                ? "border-primary/50 bg-primary/14"
                : "border-border bg-card hover:bg-[#1f2430]"
            )}
          >
            <span className="grid size-10 place-items-center rounded-[10px] bg-[#232834] text-primary">
              <m.icon className="size-[19px]" />
            </span>
            <span className="grid min-w-0 gap-0.5">
              <span className="font-semibold">{m.label}</span>
              <span className="truncate text-[13px] text-muted-foreground">
                {m.note}
              </span>
            </span>
            {m.count != null ? (
              <span className="text-xl font-bold text-primary tabular-nums">
                {m.count}
              </span>
            ) : (
              <ChevronRightIcon className="size-[18px] text-muted-foreground" />
            )}
          </Link>
        ))}
      </nav>

      <div className="flex flex-col gap-6 lg:col-start-1">
        <section className="grid gap-2">
          <h2 className="text-[15px] font-semibold">{h.browseByGen}</h2>
          <div className="flex flex-wrap gap-1.5">
            {gens.map(({ g, count, face }) => (
              <Button
                key={g}
                variant="outline"
                className="h-8 gap-1.5 rounded-lg border-[#333a48] bg-transparent pr-2.5 pl-1.5 text-[13px] font-medium text-[#c6cdda] hover:bg-[#1f2430] max-lg:h-10"
                render={<Link href={`/${locale}/digimon?gen=${g}`} />}
                nativeButton={false}
              >
                {face && <Portrait slug={face} size={20} radius={5} />}
                {names.generations[g]}
                <span className="text-muted-foreground tabular-nums">
                  {count}
                </span>
              </Button>
            ))}
          </div>
        </section>

        <section className="grid gap-2 lg:mt-auto">
          <h2 className="text-[15px] font-semibold">{h.content}</h2>
          <div className="grid gap-1.5 text-[13px]">
            {Object.entries(packs)
              .filter(([, p]) => p.digimonCount > 0 || p.source === "pending")
              .map(([id, p]) => {
                const pending = p.source === "pending"
                return (
                  <div
                    key={id}
                    className={cn(
                      "flex justify-between gap-3",
                      pending && "text-muted-foreground"
                    )}
                  >
                    <span className="truncate">
                      {loc(p.name, locale)}
                      {p.digimonCount > 0 && ` · ${p.digimonCount}`}
                    </span>
                    <span
                      className={cn("shrink-0", !pending && "text-primary")}
                    >
                      {pending ? h.pending : h.extracted}
                    </span>
                  </div>
                )
              })}
          </div>
        </section>
      </div>
    </div>
  )
}

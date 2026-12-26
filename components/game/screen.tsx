import { cn } from "@/lib/utils"

// The frame of every page, after the Digimon screen of the in-game Digivice: a title, the info
// panel on the left and the stage on the right, all fitting the window on a large screen.

/** Pages with this frame fill the window under the header; the layout drops its padding for them */
export function Screen({
  title,
  panel,
  panelClassName,
  glow,
  children,
}: {
  /** Title over the panel; its first letter shows in the highlight colour */
  title: string
  panel: React.ReactNode
  /** Extra classes for the panel, e.g. to let it scroll */
  panelClassName?: string
  /** Colour of the light behind the stage */
  glow?: string
  /** The stage */
  children: React.ReactNode
}) {
  const [first, ...rest] = title
  return (
    <div className="game-screen relative isolate flex min-h-[calc(100svh-3.5rem-1px)] flex-col overflow-hidden bg-background text-foreground lg:[@media(min-height:800px)]:h-[calc(100svh-3.5rem-1px)]">
      {/* Scene: dark room, drifting data particles, a light behind the stage */}
      <div
        aria-hidden
        className="game-particles pointer-events-none absolute inset-0 -z-10"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background: `${glow ? `radial-gradient(ellipse 60% 55% at 68% 45%, ${glow}30, transparent 70%), ` : ""}radial-gradient(ellipse at 70% 100%, color-mix(in oklab, var(--brand) 18%, transparent) 0%, transparent 60%)`,
        }}
      />

      {/* On a large screen everything fits the window, without scrolling. Below 800px of height it
          can't, so the screen grows and the page scrolls instead of the panel */}
      <div className="grid flex-1 gap-6 p-4 sm:p-6 lg:min-h-0 lg:grid-cols-[minmax(0,520px)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-6 lg:p-6">
        <div className="flex min-w-0 flex-col gap-3 lg:min-h-0">
          <h1 className="flex items-center gap-3 font-heading text-4xl font-semibold tracking-tight">
            <span aria-hidden className="h-9 w-1 bg-brand" />
            <span>
              <span className="text-highlight">{first}</span>
              {rest.join("")}
            </span>
          </h1>
          <section
            className={cn(
              "relative flex flex-1 flex-col gap-3 bg-card p-4 pt-3 text-card-foreground shadow-xl ring-1 ring-border [clip-path:polygon(0_0,calc(100%-18px)_0,100%_18px,100%_100%,0_100%)] lg:min-h-0 lg:overflow-hidden",
              panelClassName
            )}
          >
            {panel}
          </section>
        </div>

        <div className="relative flex min-h-[420px] min-w-0 flex-col lg:min-h-0">
          {children}
        </div>
      </div>
    </div>
  )
}

/** A block of the panel under a brand-coloured bar, like the skill lists of the game */
export function PanelSection({
  title,
  aside,
  className,
  barClassName,
  children,
}: {
  title: React.ReactNode
  aside?: React.ReactNode
  className?: string
  barClassName?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn("grid gap-0.5", className)}>
      <div
        className={cn(
          "flex items-center justify-between gap-2 bg-brand px-2 py-0.5 text-sm font-medium text-brand-foreground",
          barClassName
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden
            className="size-2 shrink-0 rotate-45 border border-current"
          />
          <span className="truncate">{title}</span>
        </span>
        {aside != null && <span className="shrink-0">{aside}</span>}
      </div>
      {children}
    </div>
  )
}

/** The big outlined figure in the top right corner of the stage, with a caption under it */
export function BigNumber({
  value,
  caption,
  lang,
  side = "right",
  className,
}: {
  value: string
  caption?: string | null
  lang?: string
  /** Right: a figure screen readers skip (it is shown elsewhere too). Left: a title they read */
  side?: "left" | "right"
  /** Extra classes for the figure, e.g. a smaller size for a long text */
  className?: string
}) {
  return (
    <div
      className={cn(
        "pointer-events-none absolute top-0 z-10 grid gap-1 font-heading select-none",
        side === "right"
          ? "right-0 justify-items-end"
          : "left-0 justify-items-start"
      )}
    >
      <span
        aria-hidden={side === "right" || undefined}
        className={cn(
          "text-7xl leading-none font-black tracking-tighter text-transparent tabular-nums [-webkit-text-stroke:2px_color-mix(in_oklab,var(--muted-foreground)_45%,transparent)]",
          className
        )}
      >
        {value}
      </span>
      {caption && (
        <span
          lang={lang}
          className="text-xl font-semibold tracking-wide text-muted-foreground/70 uppercase"
        >
          {caption}
        </span>
      )}
    </div>
  )
}

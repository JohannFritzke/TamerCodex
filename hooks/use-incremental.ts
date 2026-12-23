"use client"

import * as React from "react"

/**
 * Renders a long list in batches: `count` grows by `step` when the sentinel element
 * scrolls into view. Changing `resetKey` (e.g. the filters) goes back to the first batch.
 */
export function useIncremental(total: number, step: number, resetKey: unknown) {
  const [state, setState] = React.useState({ key: resetKey, count: step })
  // Reset during render when the key changes (no effect needed)
  if (state.key !== resetKey) setState({ key: resetKey, count: step })

  // Callback ref kept in state, so the observer follows the element
  const [sentinel, setSentinel] = React.useState<HTMLElement | null>(null)
  const more = total > state.count

  React.useEffect(() => {
    if (!sentinel || !more) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setState((s) => ({ ...s, count: s.count + step }))
      },
      { rootMargin: "800px" }
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [sentinel, more, step, state.count])

  return {
    count: Math.min(state.count, total),
    more,
    showMore: () => setState((s) => ({ ...s, count: s.count + step })),
    sentinel: setSentinel,
  }
}

import { NextResponse, type NextRequest } from "next/server"

import { defaultLocale, isLocale, type Locale } from "@/lib/i18n"

// Sends paths without a language (/, /digimon/agumon) to /pt/... or /en/...,
// following the browser's Accept-Language. Portuguese is the default.
function preferredLocale(request: NextRequest): Locale {
  const header = request.headers.get("accept-language") ?? ""
  const langs = header
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=")
      return { tag: tag.toLowerCase(), q: q ? Number(q) : 1 }
    })
    .sort((a, b) => b.q - a.q)
  for (const { tag } of langs) {
    const base = tag.split("-")[0]
    if (isLocale(base)) return base
  }
  return defaultLocale
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const first = pathname.split("/")[1] ?? ""
  if (isLocale(first)) return
  request.nextUrl.pathname = `/${preferredLocale(request)}${pathname === "/" ? "" : pathname}`
  return NextResponse.redirect(request.nextUrl)
}

export const config = {
  // Skip Next internals, the API and files with an extension (favicon.ico, images)
  matcher: ["/((?!api|_next|.*\\..*).*)"],
}

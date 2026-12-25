import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        // Game images (animations, sprites, art, icons): big and rarely changed. The browser keeps
        // them a day without asking, then shows its copy while it checks for a new one for a week.
        // Not "immutable": the names carry no hash, so a remade file must still get through.
        source: "/digimon/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
    ]
  },
}

export default nextConfig

# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Players of the Digimon Story series, in Brazilian Portuguese first and English second. They use the site in a desktop browser next to the game and in a phone browser as a second screen while playing. The job is a quick lookup or plan in the middle of a play session: find a Digimon, see its stats, weaknesses, skills and evolutions, choose a skill, or put together and check a team.

## Product Purpose

Tamer Codex is a database and set of tools for the Digimon Story games, built from data extracted from the owner's own copies of the games. It exists as a personal solution and a college project, non-profit. Success is a player finding the answer faster than in the game's own menus or in English-only wikis.

## Positioning

Data comes straight from the game files, not from community transcription, and the site is native PT-BR with EN. It adds tools the game does not have: a team builder that checks coverage and shared weaknesses, a ranking by role, and an evolution map.

## Operating Context

- Used in a browser on PC and on phones, often with the game running at the same time.
- Each game is its own world: a game selector at the top switches the whole site (lists, skills, team builder, ranking) to that game.
- Covered games:
  - now: Digimon Story: Time Stranger (base game + Episode Pack 1);
  - planned: Digimon Story: Cyber Sleuth and Hacker's Memory;
  - planned: the DS Digimon Story games (Sunburst/Moonlight, Lost Evolution, Super Xros Wars).
- Episode Packs 2 and 3 of Time Stranger are not owned, so their data is missing; the site marks them as "coming soon".

## Capabilities and Constraints

- Stack: Next.js 16, React 19, TypeScript, Tailwind v4, shadcn/ui on Base UI, pnpm. One dark palette, no theme switching. Hosted on Vercel; large assets planned for Cloudflare R2.
- UI is built from shadcn components, never hand-styled look-alikes.
- Languages: PT-BR (default) and EN.
- Pages today: home, Digimon list (Field Guide), Digimon page, skills, team builder, ranking, evolution map.
- Assets vary by game. Time Stranger has 3D animations (rendered from the owner's game files), profile icons, card art and dot sprites. The older games will have different assets, possibly only sprites or icons, and the design must work with whatever a game provides.
- Animations keep 100% of their graphic quality: no lossy re-encoding or upscaling.
- Official Digimon art is not generated or bulk-downloaded from other sites; it is extracted from the owner's own game files.

## Brand Commitments

- Name: Tamer Codex.
- Logo: not decided yet. Explorations live in the "Tamer Codex · Logo" canvas; the favourite so far is the TC monogram whose C is a Mugendramon-shaped energy mantle (yellow→blue).
- The owner wants to keep, from the v2 prototype (prototypes/v2), the Digimon stage: the checkered perspective floor and the dotted background behind the Digimon.

## Evidence on Hand

- Game data for Time Stranger in the repo (data/ and lib/); raw extracts in data/raw (gitignored).
- Digimon assets in public/digimon (gitignored): anim, art, icon, dot.
- No user testimonials, traffic numbers or press: do not invent any.

## Product Principles

1. Faster than the game's menus: every page answers its question in one look.
2. One game at a time, one consistent frame: each game feels like its own world inside the same site.
3. True to the game files: show what the game says, mark what is missing instead of guessing.
4. Works on the phone beside the console as well as on the PC.
5. A fan project: respectful of the series, no monetisation.

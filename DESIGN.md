---
name: Tamer Codex
description: Database and tools for the Digimon Story games, styled as a calm in-game menu.
colors:
  ink-night: "#15181f"
  panel: "#181c24"
  panel-raised: "#1c2029"
  card-quiet: "#1a1e27"
  slate-active: "#232834"
  slate-track: "#2a303c"
  hairline: "#262b36"
  hairline-strong: "#333a48"
  frost-text: "#eef1f6"
  soft-text: "#dfe4ee"
  mist-text: "#a2abbd"
  stranger-gold: "#f2c94c"
  hp-green: "#5fd38d"
  sp-blue: "#6f9bff"
  weak-rose: "#fda4af"
  resist-sky: "#7dd3fc"
  tier-s: "#fca5a5"
  tier-a: "#fdba74"
typography:
  display:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.025em"
  hero:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "56px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.2
  section:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.3
  number:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.1
    fontFeature: "\"tnum\""
rounded:
  track: "3px"
  control: "8px"
  tile: "10px"
  card: "12px"
  stage: "14px"
  sheet: "16px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  page-x: "32px"
  page-x-mobile: "16px"
components:
  button-primary:
    backgroundColor: "{colors.stranger-gold}"
    textColor: "{colors.ink-night}"
    rounded: "{rounded.control}"
    height: "38px"
    padding: "0 14px"
  button-secondary:
    backgroundColor: "{colors.panel-raised}"
    textColor: "{colors.frost-text}"
    rounded: "{rounded.control}"
    height: "38px"
    padding: "0 14px"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.soft-text}"
    rounded: "{rounded.control}"
    height: "32px"
    padding: "0 10px"
  chip-selected:
    backgroundColor: "rgba(242,201,76,.14)"
    textColor: "#ffffff"
    rounded: "{rounded.control}"
  card:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.frost-text}"
    rounded: "{rounded.card}"
    padding: "12px"
  card-selected:
    backgroundColor: "rgba(242,201,76,.07)"
    rounded: "{rounded.card}"
  tab-active:
    backgroundColor: "{colors.slate-active}"
    textColor: "#ffffff"
    rounded: "{rounded.control}"
    padding: "8px 12px"
  stat-tile:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.frost-text}"
    typography: "{typography.number}"
    rounded: "{rounded.card}"
    padding: "14px 16px"
  portrait-frame:
    backgroundColor: "{colors.slate-active}"
    rounded: "{rounded.tile}"
---

# Design System: Tamer Codex

## Overview

**Creative North Star: "Menu de jogo"**

Tamer Codex reads like a well-made in-game menu opened beside the console: dark, calm, dense with numbers, and quick to scan. The Digimon is the only loud thing on the screen. It stands on a stage of a checkered perspective floor and a soft field of dots, and everything around it (panels, lists, filters) recedes into quiet blue-gray layers so the creature and the data read first.

The look borrows the clarity of a game's status screen, not its ornament. There are no fake bezels, no sci-fi frames, no glowing borders. Type is a plain modern sans in sentence case with tabular numbers, so stats line up in columns. One warm color, a Time Stranger gold, marks what is selected, active or primary; nothing else uses it.

Every page follows the same frame on PC: a narrow column of controls and data on the left, and a wide stage or grid on the right. On the phone the stage comes first, the lists stack under it, and wide filter rows scroll sideways.

**Key Characteristics:**
- The stage (perspective floor + dot field) is the signature; it appears on the Digimon page, Skills, the team builder and the ranking podium.
- Gold means "this one": selection, the active state and the primary button only.
- Quiet tonal layers instead of shadows; hairline borders separate panels.
- Numbers are tabular and bars are smooth, rounded and scaled to the game's maximum.
- Portraits sit in a rounded frame, because the game's profile art is cropped at the square's edge.

## Colors

A cool, low-chroma night palette with a single warm accent and a few functional colors that carry game meaning.

### Primary
- **Stranger Gold** (#f2c94c): the selected row, card or chip, the active tab marker, the primary button, rank numbers of the top 3 and the PE cost. Never decoration.

### Neutral
- **Ink Night** (#15181f): page background.
- **Panel** (#181c24): cards and panels on the page.
- **Panel Raised** (#1c2029): inputs, secondary buttons, segmented controls, popovers.
- **Card Quiet** (#1a1e27): grid cards and learner cards that sit on panels.
- **Slate Active** (#232834): the active nav tab, pills, the current neighbour, the portrait frame base.
- **Slate Track** (#2a303c): bar tracks and the selected segment.
- **Hairline** (#262b36) and **Hairline Strong** (#333a48): panel borders and control borders.
- **Frost Text** (#eef1f6), **Soft Text** (#dfe4ee), **Mist Text** (#a2abbd): primary text, secondary text, muted labels.

### Functional
- **HP Green** (#5fd38d) and **SP Blue** (#6f9bff): the PV and PE bars, always these two.
- **Resist Sky** (#7dd3fc on rgba(56,189,248,.18)) and **Weak Rose** (#fda4af on rgba(244,63,94,.18)): the multiplier seal under attribute and element icons (resists, weak to).
- **Tier S** (#fca5a5 on rgba(248,113,113,.12)) and **Tier A** (#fdba74 on rgba(251,146,60,.11)): ranking tier headers only.
- Attribute colors (Vacina #4f8cff, Dados #2fbf8a, Vírus #e5484d, Livre #e2a336, Variável #a78bfa, Desconhecida #94a3b8, Sem Dados #64748b) tint the attribute icon masks.

### Named Rules
**The One Gold Rule.** Gold marks one thing per group: the selected item, the active control or the single primary action. If two things on screen are gold for different reasons, one of them is wrong.

**The Game Meaning Rule.** Green, blue, sky and rose only ever mean PV, PE, resist and weak. They are never used as decoration.

## Typography

**Font:** Geist (system-ui, sans-serif fallback), one family for everything, sentence case, `font-variant-numeric: tabular-nums` on the page so stats align.

### Hierarchy
- **Hero** (700, 56px, line-height 1, -0.03em): the skill name on the Skills stage.
- **Display** (700, 40px, 1.05, -0.025em): page titles (Digimons, Ranking, Montador de time, a Digimon's name). 30px on the phone.
- **Title** (700, 18px): tier headers, card titles, the selected Digimon in a sheet.
- **Section** (600, 15px): section headings inside the left column (Status, Resistência ao Elemento, Skills aprendidas, Reserva).
- **Body** (400, 14px, 1.55): descriptions, list rows.
- **Label** (500, 13px): chips, tabs, muted captions in Mist Text.
- **Number** (700, 20 to 28px, tabular): scores, PE, stat tiles.

Stat names are the game's abbreviations: PV, PE, ATQ, DEF, INT, ESP, VEL.

## Layout

- **PC frame:** header (logo, game selector, nav tabs, global search with Ctrl K), then a main area with 24px top padding and 32px side padding, max width 1440px. Most pages split into a left column (flex 1 1 360px, max 420px) and a right area (flex 999 1 560px) with a 28px gap.
- **Full-width pages:** the ranking and skills put a wide stage on top and lists below it.
- **Phone (390px reference):** header 56px with logo, game selector and a search icon; a nav row below it. 16px page padding. The stage comes first, full width. Filter rows scroll sideways and bleed to the screen edge. A selected-item preview sits in a sheet fixed to the bottom of the screen. Touch targets are at least 44px.
- **Spacing rhythm:** 4, 8, 12, 16, 24px. Rows in lists are 32 to 46px tall on PC and 44 to 52px on the phone.

## Elevation & Depth

Flat, layered by tone. Panels separate from the page by a lighter surface and a hairline border, never by a drop shadow. Depth lives only in the stage: a radial glow (#232a3a fading to the page), the dot field and the perspective floor.

**Shadow Vocabulary:**
- Bottom sheet on the phone (`0 -12px 32px rgba(0,0,0,.45)`): the only shadow, so the sheet reads as floating over the scrolling grid.

**The Stage Rule.** The stage is the one place with depth: a dot field (1.2px dots every 14px, masked to a soft ellipse) behind a floor of 46px grid lines rotated 62° in perspective, faded at the edges. Digimon stand on the floor, anchored to its bottom; they never float in the middle.

## Shapes

- Bar tracks 3px radius, 6px tall.
- Controls (buttons, inputs, chips, tabs) 8px.
- Portrait frames 7 to 14px depending on size; stat tiles inside a stage 10px.
- Cards and list rows 12px; the stage 14px; the phone sheet 16px; pills fully round.
- Borders are 1px hairlines. Dashed borders mean "empty slot" (team reserve) or "current" (the neighbour strip outline in gold).

## Components

### Buttons
Quiet and solid. Primary is gold with Ink Night text (one per view: Adicionar ao time, Abrir página). Secondary is Panel Raised with a Hairline Strong border (Mapa de evolução, Limpar, Copiar link). 38px tall on PC, 44px on the phone. Hover lifts the surface one step (#1f2430).

### Chips and segmented tabs
Filter chips are outlined (Hairline Strong) with Soft Text; the selected chip gets the gold tint (rgba(242,201,76,.14)) and a gold border at 50%. Segmented tabs sit in a Panel Raised track; the selected segment is Slate Track with white text. Element filters are square 34 to 40px chips holding only the element icon.

### Selectable rows and cards
Lists (stats, skills) use full-row selection: the selected row gets the gold tint and a small gold caret on its left. Cards (Digimon grid, ranking, skill list) get a gold border at 45 to 55% and a faint gold fill when selected. Never a colored side bar.

### Status block (signature)
PV and PE as smooth bars (HP Green, SP Blue) with current/max values; the five stats as rows of abbreviation, bar and value, bars scaled to the game's maximum for that stat. Clicking a stat selects it.

### Resistance strip (signature)
Attribute icons (masked, tinted by attribute) and element icons in a row, each with a small multiplier seal below: rose for weak, sky for resist, nothing for neutral.

### Portrait frame
The game's square profile portrait in a rounded frame on a radial gradient (#3b4762 to #262d3d), `object-fit: cover`. Used in grids, neighbour strips, learners, team cards and ranking cards.

### Neighbour strip
Seven portraits (three before, the current one, three after) at the top of the Digimon stage, separated by dashes; the current one sits on Slate Active with a 1px dashed gold outline.

### Stage
The Digimon's idle animation standing on the floor. On Skills it shows the learner (one at a time, with a strip of learner portraits to switch); on the team builder the three active members; on the ranking the podium (first place larger, in the middle).

### Ranking tiers
Tier headers are a rounded band tinted with the tier color at low opacity; cards below show rank, portrait, name, generation and score.

## Do's and Don'ts

### Do:
- **Do** keep gold (#f2c94c) for selection, the active state and the single primary action.
- **Do** put every Digimon on the stage floor, anchored to the bottom.
- **Do** use the game's stat abbreviations (PV, PE, ATQ, DEF, INT, ESP, VEL) and tabular numbers.
- **Do** frame every portrait (rounded, radial gradient) because the game's art is cropped at the edge.
- **Do** keep animations at full quality: no lossy re-encoding, no upscaling.
- **Do** load only one animation per learner or Digimon shown; reserves and secondary lists use still portraits.

### Don't:
- **Don't** add drop shadows to panels or cards; layer by tone and hairlines.
- **Don't** use colored side bars on rounded cards, eyebrow labels above headings, emoji or unicode symbols as icons.
- **Don't** use green, blue, sky or rose for anything other than PV, PE, resist and weak.
- **Don't** offer palette or theme switching; the site has one palette for now.
- **Don't** imitate game UI chrome (bezels, glow borders, sci-fi frames); borrow the clarity, not the ornament.

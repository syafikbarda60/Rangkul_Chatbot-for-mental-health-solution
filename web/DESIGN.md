# Rangkul DESIGN.md

The design system for Rangkul's landing page and app, written in the DESIGN.md format
(github.com/VoltAgent/awesome-design-md) so people and coding agents build every screen the same way.
Tokens live in `src/app/globals.css`; this file says how to use them.

## Overview

Rangkul reads like **a student's notebook left out in a painted garden**. The ground is warm stone
paper, not white; controls are soft neumorphic shapes pressed into or raised from that paper; and the
feeling comes from the painted landscape (day, blue hour, night) and the blue slime who lives in it.
The mood is calm and on your side: never alarming, never clinical, never "productivity bro".

**Key characteristics**
- Warm stone paper (`--neu-bg` #e9e5de, with the `paper` grain utility) as the resting surface.
- Two voices: Mona Sans for facts, Instrument Serif for feeling (initials, leads, numerals).
- One decisive action colour, pen blue; highlighter yellow for "today", red ink only for overdue and crisis.
- Painted scenes carry the emotion; UI chrome stays quiet so the scenes and the slime can speak.
- The time of day is the mood: the landing's night falls as you scroll, the dashboard's greeting
  shows the sky as it is right now.

## Colors

### Brand and accent
- **Pen** `--pen` #3346d3: primary buttons, links, the active nav item, chapter eyebrows. Nothing decorative.
- **Pen deep** `--pen-deep` #2433a3: pressed and hover state of pen.
- **Stabilo** `--stabilo` #f5e663: today, the highlighted word ("*curhat*" on the hero), one at a time.
- **Mint** `--mint` #bfe6d3 / **mint deep** #1d6a49: done, calm, progress.
- **Red ink** `--redink` #b93a27: overdue, crisis, "Bantuan darurat". Never for decoration.

### Surface
- **Paper** `--neu-bg` #e9e5de: every page ground, cards included (depth comes from shadow, not fill).
- **Light** `--neu-hi` #ffffff and **shade** `--neu-lo` #cdc6ba: the two neumorphic light sources.
- **Night** #151b2b: the painted night, the dashboard greeting band, glass panels over paintings (at 45-80%).
- **Washes** (pen-wash, stabilo-wash, redink-wash, mint): the taped fact notes and status chips.

### Text
- **Ink** `--ink` #1b2333 for reading; **ink soft** `--ink-soft` #485063 (4.6:1) for secondary text.
  Never lighter than ink soft for body copy on paper.

## Typography

### Families
- **Mona Sans** (`font-sans`, variable width, headings at `font-stretch: 104%`): everything you read
  or tap: body, labels, buttons, numbers, h1-h3.
- **Instrument Serif** (`font-serif`, normal and italic): only for feeling, never for UI controls.

### The heading voice (landing and app alike)
- A page or chapter title opens with a **serif initial**: `<em class="font-serif text-[1.25em] font-normal">` on the
  first letter, the rest in Mona at weight 500, tracking -0.03em. (`PageHeader` in `components/kit.tsx`
  and `Head` in `app/page.tsx` do this; use them, don't restyle h1s by hand.)
- The **lead** under a title is serif, 18-24px, `leading-snug`, ink or ink soft.
- Section numbering uses **serif roman numerals** (I, II, III...), in pen at small size or huge and
  6% ink behind a chapter.
- Eyebrows: Mona, 12-14px, medium, pen or white/80 on paintings; uppercase + 0.2em tracking only on the hero.

### Scale
| Use | Size | Notes |
|---|---|---|
| Hero title | clamp(2.8rem, 7.2vw, 7.4rem) | two lines set apart, leading 0.92 |
| Chapter title (landing) | 2.3rem / 3rem | serif initial |
| Page title (app) | 2rem / 2.5rem | serif initial, via `PageHeader` |
| Dashboard greeting | 2.2rem / 3rem | serif initial, on the sky band |
| Lead | 18-24px serif | max ~60ch |
| Body | 14-16px Mona | 16px minimum on phones for paragraphs |
| Label / caption | 12-13px Mona | ink soft |

## Layout

- **Spacing**: 4px base; card padding 16-24px; gaps 20-24px between cards; 80-128px between landing chapters.
- **App frame**: a 264px raised sidebar strip (labels never wrap) that folds to a 92px icon rail
  (arrow button or `[`, remembered; `html[data-nav=slim]`, Tailwind variant `slim:`) + content `max-w-6xl`,
  40px side padding on desktop, 16px on phones with a floating bottom nav. Curhat fills the window instead
  (see Components).
- **Landing**: `.wrap` container (max 1600px, 20-80px gutters). Chapters are **asymmetric**: words and
  the app's screen swap sides each chapter, the screen pinned at a 1-1.5° tilt and drifting against the
  words on scroll (`Drift`). The fact notes sit at staggered angles and heights.
- 3D objects belong to the words column, above the heading. They never cover a card or a screen.

## Elevation and depth

| Level | Utility | Use |
|---|---|---|
| Raised | `neu-raised`, `neu-raised-sm` | anything you can press: cards that link, buttons, nav pills |
| Inset | `neu-inset`, `neu-inset-sm` | anything that holds or is filled in: inputs, the active nav item, meters |
| Pressed | `neu-pressed` | `:active` of raised things |
| Glass | `bg-[#151b2b]/45 backdrop-blur-[3px]` + white/25 border | text panels over a painting only |
| Paper note | 3px radius, warm drop shadow, tape strip | the landing fact notes |

## Shapes

Radius scale from `--radius` 0.75rem: chips and buttons full; cards `rounded-2xl`; painted bands and
tiles `rounded-3xl`; paper notes 3px. Don't mix a sharp card into a soft group.

## Motion

- Entrances rise and unblur once (`Reveal`); never loop UI.
- Scroll is the storyteller on the landing (night falls, the page tears); in the app, motion is
  limited to the slime and 150-300ms state changes.
- The splash is part of the landing: logo draws, its dot becomes the slime's droplet. Once per session.
- **The landing answers the visitor** (`components/landing/Play.tsx`): 3D objects lean toward the pointer;
  the fact notes can be dragged; the demo screens
  are live (tick a task, "Ratakan bebanku" spreads the heavy day, a tapped mood moves today's point).
  The hero painting slides with the mouse, each depth further the nearer it is; fireflies come out as
  night falls and scatter from the pointer.
  Transforms only, mouse-only where touch would lose its scroll, and still under reduced motion.
- Everything has a reduced-motion still state. Live WebGL is capped by the viewer's near-observer
  (35% margin), pixel ratio 1.5, 512px shadows: a page shows at most a few live 3D views at once.
- **Light on slow devices**: everything still plays. On a slow device (`lib/lite.ts`, `html[data-lite]`:
  4 cores or fewer, 4 GB or less, data saver) 3D draws at 1x and 30fps; anywhere, a view whose frames
  run long drops to 1x on its own. Never switch an effect off to save weight.
- Anything moved on scroll by JavaScript gets `will-change` (its own GPU layer) so a scroll frame moves
  it instead of repainting it; no full-screen blend modes over moving layers.

## Components

- **PageHeader** (`kit.tsx`): serif-initial title, serif lead, actions on the right.
- **Sky band** (dashboard): the painted sky for the hour (day before 16:00, blue hour to 19:00,
  night after), a night gradient from the left, the greeting, Rangkul's message in serif, and the slime.
- **Buttons**: primary = pen fill; secondary on paper = outline; on a painting = white/35 outline ghost.
- **Sidebar** (`AppShell`): the current page sits in a pressed groove that glides between items, its icon
  inked pen blue and its name underlined with a stabilo stroke. Folded, names show as dark tips on hover.
  The slime peeks over "Butuh bantuan" and waves on hover.
- **Curhat** (`app/(app)/curhat`): WhatsApp on the web. One window: the chat list (search, Semua /
  Berlangsung / Selesai, Rangkul's face for how each chat felt, last line, time), the conversation on a
  doodle wallpaper with tailed bubbles, time and ticks inside, and "Info Rangkul" (3D slime, mood meter,
  counselor) as a drawer from the header, open by default from 1536px. On a phone the conversation is
  full screen, the list and info open as sheets.
- **Page scrollbar** (`components/Scrollbar.tsx`, mouse and trackpad screens): a jelly thumb. Resting, a slim
  stone pill; while scrolling or hovered, glossy pen blue that squashes with speed and springs back.
  Scrolling stays native; the thumb is moved by transform only. Inner boxes keep the thin warm native bar
  (#c9c0b2 on a transparent track) or `no-scrollbar`; never OS grey.

## Do and don't

**Do**
- Start every page with `PageHeader`; let the serif carry the feeling and Mona carry the facts.
- Use paintings and the slime to set the mood; keep the UI around them quiet.
- Keep red ink for danger and overdue only, and show the crisis path in one tap from everywhere.

**Don't**
- Don't use pure white surfaces, grey OS scrollbars, or hard 1px boxes on paper.
- Don't set UI labels, buttons or numbers in the serif.
- Don't place a 3D object or a painting over text or an app screen.
- Don't copy another brand's art or layout; Rangkul's look comes from its own paintings.

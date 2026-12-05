# Rangkul landing page: full asset brief

Everything the landing page needs as pictures, textures, 3D models, video and brand files: what to make, its size and format, and where it is used. Use it as your production list. Make the files, drop them in the folders below, and Claude wires them in.

This replaces `hero-assets.md` (the hero part is section 3 here).

**The reference.** The Shopify Editions winter 2026 page is the reference for *feel and structure*:
- a pinned painted opener
- a chapter index that docks to the side
- painted textures behind product screens
- props floating beside the UI
- serif headings with a decorative first letter

It is not a template. Rangkul gets its own world, a calm tropical campus garden going from day to night and back to morning, and its own subjects: the slime and the objects.

---

## Contents

1. [The page and what each section needs](#1-the-page-and-what-each-section-needs)
2. [Global rules: style, colour, light, export](#2-global-rules)
3. [Opener (hero)](#3-opener-hero)
4. [Chapter I: Curhat (the slime)](#4-chapter-i-curhat)
5. [Chapters II-V: Tugas, Kalender, Jurnal, Ringkasan](#5-chapters-ii-v-feature-chapters)
6. [Chapter VI: Cara kerja (video)](#6-chapter-vi-cara-kerja)
7. [Chapter VII: Keamanan](#7-chapter-vii-keamanan)
8. [Closing call to action and footer](#8-closing-call-to-action-and-footer)
9. [3D models: specs for new and existing ones](#9-3d-models)
10. [Brand files: logo, favicon, share image](#10-brand-files)
11. [Generation prompts](#11-generation-prompts)
12. [Sources and licences](#12-sources-and-licences)
13. [Folder layout and naming](#13-folder-layout-and-naming)
14. [Checklist by priority](#14-checklist-by-priority)

Priority labels: **P1** the page needs it, **P2** makes it clearly better, **P3** nice extra.

---

## 1. The page and what each section needs

The story told by the backgrounds: **day → night (a heavy week) → paper (getting organised) → dawn (a lighter week ahead).**

| # | Section | Background | Main visual | Assets to make |
|---|---|---|---|---|
| 0 | Header | (over the hero) | Logo | Logo files (§10) |
| 1 | **Opener** (pinned, 2.6 screens) | Painted garden, day turning to night | Title card, 4 objects, slime | Sky day and night, tree layers, grain, sparkle, torn edge (§3) |
| 2 | Facts strip | Paper | 4 numbers | None |
| 3 | **I Curhat** | Paper | Live slime demo | Slime stage backdrop, slime still images (§4) |
| 4 | **II Tugas** | Paper | Task board + hourglass | Painted texture tile, screenshot (§5) |
| 5 | **III Kalender** | Paper | Week chart + calendar | Painted texture tile, screenshot (§5) |
| 6 | **IV Jurnal** | Paper | Mood chart + heart | Painted texture tile, screenshot (§5) |
| 7 | **V Ringkasan** | Paper | Weekly stats + plant | Painted texture tile, screenshot (§5) |
| 8 | **VI Cara kerja** | Paper | Remotion demo video | Optional screen recording, poster (§6) |
| 9 | **VII Keamanan** | Paper | Crisis card + promises | New 3D object (shield or umbrella), texture tile (§7) |
| 10 | **Closing call to action** | Painted dawn band | Slime waving | Dawn painting (§8) |
| 11 | Footer | Paper | Logo | Paper texture, credits |
| - | Shared | - | - | Paper texture, grain, share image, favicon (§3, §10) |

---

## 2. Global rules

### 2.1 Style: three materials, one world

| Material | Where | Feel |
|---|---|---|
| **Painted** (oil-painting texture) | Opener scenes, chapter texture tiles, dawn band | Soft visible brushwork, muted, slightly faded, 19th-century landscape mood with a tropical setting |
| **Neumorphic UI** (already built) | Cards, buttons, app screens | Stone surface, soft raised and pressed shadows |
| **Glossy 3D** (glbkit) | Slime and objects | Rounded, toy-like, clearcoat shine |

The grain overlay and the shared light direction (below) tie the three together.

### 2.2 Colour palette

Everything stays in this family: soft, a little desaturated, never neon.

| Role | Hex | Notes |
|---|---|---|
| Stone / paper | `#e9e5de` | Page background. Paper textures must average exactly this |
| Ink | `#1b2333` | Darkest tone anywhere. Never pure black |
| Ink soft | `#485063` | Secondary text |
| Night | `#151b2b` | Night sky base |
| Pen blue | `#3346d3` | Main accent: buttons, links, blue in the sky |
| Highlighter yellow | `#f5e663` | Stars, sunlight, "today" |
| Mint | `#bfe6d3` | Light leaves, calm |
| Mint deep | `#1d6a49` | Shadowed greens |
| Red ink | `#b93a27` | Crisis and overdue only; tiny accents in paintings |
| Course colours | `#3346d3` `#1f6e4c` `#b0548a` `#c77a12` | Basis Data, Statistika, Pemrograman Web, Organisasi |

Chapter accent colours, for the texture tiles in §5:

| Chapter | Accent family |
|---|---|
| Tugas | Warm sand and amber (`#c77a12` softened) |
| Kalender | Dusty blue (`#3346d3` softened) |
| Jurnal | Blush and rose (`#b0548a` softened) |
| Ringkasan | Sage and mint (`#1d6a49` softened) |
| Keamanan | Deep teal and night blue |

### 2.3 Light

**Light comes from the top left** everywhere: in paintings, 3D renders and photographed paper. The UI shadows already assume it.

### 2.4 Export rules

| Kind | Format | Notes |
|---|---|---|
| Paintings and photos | **WebP**, quality 75-82 | AVIF optional as a second copy |
| Anything with transparency | **WebP with alpha** | Prefer it over PNG; much smaller |
| Icons and simple shapes | **SVG** | Outlined text, no embedded bitmaps |
| 3D | **GLB** | Compressed (§9) |
| Video | **MP4 (H.264)** plus **WebM (VP9)** | No audio track |

- Colour profile: sRGB. Remove metadata (location, camera).
- Desktop sizes are 2× the display size; a separate mobile crop where noted.
- **Whole-page budget for images and video: about 6 MB**, loaded lazily section by section. The opener's first screen should be under 1 MB.

---

## 3. Opener (hero)

A pinned scene about 2.6 screens tall. While it is pinned:
- the title card fades away
- the objects drift apart
- the slime steps forward and waves
- day turns to night
- paper tears up from the bottom

### 3.1 Layers (back to front)

```
1   sky-day          sky, clouds, far hills         (slowest)
1b  sky-night        same framing, night            (crossfades in)
2   mid              back trees, transparent        (faster)
3   front            foreground leaves, transparent (fastest, opens outward)
    [3D objects and slime: live]
4   sparkle          glints around the slime        (burst, then twinkle)
5   grain            noise over everything, ~8%
6   title card       HTML (built)
7   torn-edge        paper rising at the end
```

### 3.2 Files

| File | Size | Format, size limit | Priority | Contents |
|---|---|---|---|---|
| `hero/sky-day.webp` | 2560×1440 | WebP, ≤400 KB | **P1** | Painted tropical campus garden at golden hour, without the foreground trees. **Calm, mid-dark centre** for white text |
| `hero/sky-night.webp` | 2560×1440 | WebP, ≤400 KB | P2 | **Exactly the same framing** at night: navy sky, a few yellow stars, warm lantern dots |
| `hero/mid.webp` | 2560×1440 | WebP+alpha, ≤300 KB | P2 | Middle-distance trees on the left, right and horizon. The rest is transparent |
| `hero/front.webp` | 2560×1440 | WebP+alpha, ≤300 KB | P2 | Big close leaves and frangipani entering from the bottom corners and sides only |
| `hero/mid-night.webp`, `hero/front-night.webp` | 2560×1440 | WebP+alpha | P3 | Night-lit versions. If missing, code tints the day layers blue |
| `hero/sky-day-mobile.webp`, `hero/sky-night-mobile.webp` | 1080×1920 | WebP, ≤250 KB | P2 | Portrait crops or repaints with the same calm centre |
| `hero/front-mobile.webp` | 1080×1920 | WebP+alpha, ≤200 KB | P3 | Leaves at the bottom only |
| `shared/grain.webp` | 512×512 **seamless** | WebP+alpha, ≤120 KB | **P1** | Fine monochrome noise on transparent |
| `shared/sparkle.svg` | 64×64 viewBox | SVG | P2 | A 4-point star ✦ in `#f5e663` with a white core |
| `hero/torn-edge.webp` | 2560×420 | WebP+alpha, ≤200 KB | **P1** | The top edge of torn cream paper (`#e9e5de`), solid paper below, a soft 25% shadow just above the tear, transparent above that |
| `hero/torn-edge-mobile.webp` | 1200×300 | WebP+alpha | P3 | Bigger, slower waves, so it doesn't look spiky on phones |

### 3.3 Composition of the sky images

```
+------------------------------------------------------------------+
|  header strip: low detail (top ~110 px)                           |
|  [interest]            +------------------+            [interest] |
|  clouds, birds         |   CALM CENTRE    |            tree tops, |
|                        |  title card and  |            light rays |
|  [interest]            |  slime go here   |            [interest] |
|                        |  ~1000 x 1100 px |                       |
|                        +------------------+                       |
|            horizon at about 55-60% of the height                  |
+------------------------------------------------------------------+
```

- Detail lives at the corners and edges, where the 3D objects float.
- No bright highlight behind the centre: white text sits there.
- Day and night must line up perfectly when stacked (same horizon, same tree shapes).

### 3.4 Torn edge

```
transparent  . . . . . . . . . . . . . . . . . . . . . . .
shadow       ░░░▒▒░░░░▒▒▒░░░░░▒░░░░▒▒░░░░░░▒▒░░░░░▒░░░░░
torn line    ~^~~^^~_~^~~~^~_~^^~~~^~~^_~~^~~~^^~_~^~~~^
paper        ███████████████████████████████████████████
```

- Irregular but gentle: big waves plus small fibres, no sharp zigzags.
- Best made by hand: tear real cream paper, scan it on black, cut it out.
- The bottom must equal the page background exactly, or there will be a visible seam.

---

## 4. Chapter I: Curhat

The live demo: the visitor types a feeling and the slime reacts. It is built already; these assets make it richer.

| File | Size | Format | Priority | Contents |
|---|---|---|---|---|
| `chapters/curhat-stage.webp` | 1400×1000 | WebP, ≤250 KB | P2 | A soft painted backdrop for the slime stage: a cosy desk by a window at dusk, out of focus, light and low-contrast (the slime must stand out). Nothing important in the centre |
| `slime/stills/<mood>.webp` | 800×800 each | WebP+alpha, ≤60 KB each | P2 | One still per emotion, transparent background, slime centred, for phones without WebGL and the share image. Moods: Idle, Greet, Listening, Thinking, Happy, Excited, Love, Shy, Sad, Empathy, Worried, Surprised, Sleepy, Calm_Breathing, Celebrate. **Claude can render these from the GLB on request** |
| `public/models/rangkul-slime.glb` | - | GLB | **P1 (exists)** | Compress it: 2.7 MB now, target under 1 MB (§9) |

Optional new slime clips for the GLB (P3):

| Clip | Use |
|---|---|
| `Wave_Bye` | Closing call to action and footer |
| `Reading` | Jurnal chapter: the slime looking at a little book |
| `Nod` | Curhat while the visitor types, as an alternative to Listening |
| `Hug` | When the visitor taps "Cerita dulu" |

---

## 5. Chapters II-V: feature chapters

Each chapter has words on the left, and on the right **an app screen sitting on a painted texture tile**, with the chapter's 3D object floating over its corner. The painted tile is the Shopify-like move: a UI card on a rich painted ground.

### 5.1 Painted texture tiles (P2)

| File | Size | Format | Feel |
|---|---|---|---|
| `chapters/tile-tugas.webp` | 1600×1200 | WebP, ≤250 KB | Warm sand and amber. Painted rattan or batik-inspired brush pattern, soft |
| `chapters/tile-kalender.webp` | 1600×1200 | WebP, ≤250 KB | Dusty blue. Painted sky with soft clouds, or blue ceramic glaze cracks |
| `chapters/tile-jurnal.webp` | 1600×1200 | WebP, ≤250 KB | Blush and rose. Painted petals or soft hand-made paper with flowers |
| `chapters/tile-ringkasan.webp` | 1600×1200 | WebP, ≤250 KB | Sage and mint. Painted leaves, as in a botanical study |
| `chapters/tile-keamanan.webp` | 1600×1200 | WebP, ≤250 KB | Deep teal and night blue. Calm water, or a night garden with one lantern |

Rules:
- **Low contrast in the middle 60%,** where the app card sits. Texture shows mostly at the edges.
- No text, no faces, no logos.
- Mobile uses the same file, cropped by code (keep the interest spread out, not only in one corner).

### 5.2 App screenshots (P3)

The chapters show live HTML copies of the app now. Real screenshots are an option for sharper detail or reuse in decks.

| File | Size | Contents |
|---|---|---|
| `chapters/shot-tugas.webp` | 1600×1000 | Tugas board, demo data |
| `chapters/shot-kalender.webp` | 1600×1000 | Calendar week view |
| `chapters/shot-jurnal.webp` | 1600×1000 | Jurnal with mood chart |
| `chapters/shot-ringkasan.webp` | 1600×1000 | Ringkasan mingguan |
| `chapters/shot-curhat.webp` | 1600×1000 | Curhat with the slime reacting |

Use demo data only (the seeded "Dina" account), never a real student's data. **Claude can capture all of these from the running app on request.**

### 5.3 3D objects (exist)

`hourglass.glb`, `desk-calendar.glb`, `heart.glb` and `plant-growth.glb` already exist. Compress each to under 500 KB (§9).

---

## 6. Chapter VI: Cara kerja

The Remotion video exists in code (a 12 s loop of the "tempel, lihat, terima" flow). Optional real-recording upgrade:

| File | Size | Format | Priority | Contents |
|---|---|---|---|---|
| `video/cara-kerja.mp4`, `video/cara-kerja.webm` | 1600×1000, 30 fps, 15-25 s | H.264 ≤3 MB, VP9 ≤2.5 MB, **no audio** | P3 | Screen recording of the real flow: paste an announcement → tasks appear → Thursday piles up on the calendar → Rangkul suggests blocks → accept. Smooth cursor, no typos, demo data |
| `video/cara-kerja-poster.webp` | 1600×1000 | WebP ≤150 KB | P3 (with the video) | The first frame, shown before the video plays |

Recording tips: a clean browser with no tabs or bookmarks bar, 125% zoom, the app's own colours, recorded at 60 fps then exported at 30.

---

## 7. Chapter VII: Keamanan

| File | Size | Format | Priority | Contents |
|---|---|---|---|---|
| `models/shield.glb` **or** `models/umbrella.glb` | - | GLB ≤500 KB | P2 | A new glbkit object for safety: a soft rounded shield with a small heart, or an umbrella (protection from rain). Same toy-like glossy style as the others. Clips: `Idle` (gentle float), `Protect` (shield glints or umbrella opens; tap), `Shine` (light sweep). See §9 |
| `chapters/tile-keamanan.webp` | 1600×1200 | WebP | P2 | See §5.1 |

The crisis card and the hotline numbers stay as HTML. No image of them.

---

## 8. Closing call to action and footer

The story ends at **dawn**: the week ahead is lighter.

| File | Size | Format | Priority | Contents |
|---|---|---|---|---|
| `closing/dawn.webp` | 2560×900 | WebP ≤300 KB | P2 | A wide painted band: the same garden at sunrise, peach and pale yellow sky, mist, birds. Calm left half for the headline; interest on the right where the slime stands |
| `closing/dawn-mobile.webp` | 1080×1200 | WebP ≤200 KB | P3 | Portrait crop |
| `shared/paper.webp` | 1024×1024 **seamless** | WebP ≤150 KB | P2 | Subtle cream paper fibres, averaging exactly `#e9e5de`. Very low contrast, so the neumorphic shadows still read |
| `credits.txt` | - | Text | **P1 if you use any public-domain or stock image** | Title, artist and link for each source |

The slime in the closing section uses the existing GLB (clip `Greet`, or `Wave_Bye` if added).

---

## 9. 3D models

### 9.1 Existing models (compress them, P1)

| File | Now | Target |
|---|---|---|
| `rangkul-slime.glb` | 2.7 MB | < 1 MB |
| `heart.glb` | 1.07 MB | < 400 KB |
| `plant-growth.glb` | 0.91 MB | < 400 KB |
| `hourglass.glb` | 0.44 MB | < 300 KB |
| `desk-calendar.glb` | 0.36 MB | < 300 KB |

How: in glbkit, lower the subdivision level (smooth shading hides it), then run:

```
npx @gltf-transform/cli optimize in.glb out.glb --compress meshopt --texture-compress webp
```

Meshopt keeps the animations. Tell Claude when you switch, because the viewer then needs the Meshopt decoder enabled (one line).

### 9.2 Specs for any new model

| Spec | Value |
|---|---|
| Tool | glbkit (same as the others), exported as GLB 2.0 |
| Scale and origin | About 1 unit tall, **origin at the base centre**, facing +Z (toward the camera) |
| Triangles | ≤ 30k (the slime ≤ 60k) |
| Materials | PBR, roughness 0.3-0.6, clearcoat allowed (KHR_materials_clearcoat). Colours from §2.2. **No image textures** if possible (vertex or material colours keep files small) |
| Animation clips | One clip per behaviour, named in English (`Idle`, `Tap`, …). Loops must start and end on the same pose. Full-pose clips (like the slime's emotions) must key **every** part they hide or show |
| File size | ≤ 500 KB after compression |
| Lighting | None baked in. The page lights it from the top left |

### 9.3 Ideas for more objects (P3)

| Object | Chapter | Idea |
|---|---|---|
| `paper-plane.glb` | Tugas or Cara kerja | Folds and flies: "pengumuman" arriving |
| `lantern.glb` | Opener night or Keamanan | Warm glow, a safe light in the dark |
| `book.glb` | Jurnal | Opens, pages flip |
| `mug.glb` | Curhat | Steam rising: a cosy chat |

---

## 10. Brand files

| File | Size | Format | Priority | Contents |
|---|---|---|---|---|
| `brand/logo-mark.svg` | 64×64 viewBox | SVG | **P1** | The current mark (blue tile, white "(•)" and yellow arc) as clean outlined SVG |
| `brand/logo-mark-white.svg` | 64×64 | SVG | P2 | One-colour white version, for the night opener |
| `brand/wordmark.svg` | - | SVG | P2 | "Rangkul" in Mona Sans Medium, outlined, `#1b2333` |
| `brand/wordmark-white.svg` | - | SVG | P2 | The same in white |
| `app/icon.svg` | 32×32 | SVG | **P1** | Favicon (Next.js picks it up from `app/`) |
| `app/apple-icon.png` | 180×180 | PNG | **P1** | iOS home screen: the mark on `#3346d3` with a 20% margin |
| `public/icon-192.png`, `public/icon-512.png` | 192, 512 | PNG | P2 | Android home screen and installable app |
| `app/opengraph-image.png` | **1200×630** | PNG ≤ 500 KB | **P1** | The share image for WhatsApp, LinkedIn and others: painted day sky, the slime (Happy), "Rangkul: planner tugas dan teman curhat" in white, logo bottom left. Keep text inside the middle 1000×530 |
| `app/twitter-image.png` | 1200×630 | PNG | P3 | Same as the share image |

Files in `web/src/app/` with these exact names are used by Next.js automatically.

---

## 11. Generation prompts

Use these with an AI image tool whose terms allow commercial use (keep a record of which one), or hand them to an illustrator as the art direction. Append to every painted prompt:

> *…oil painting, soft visible brushstrokes, muted pastel palette of cream, mint green, dusty blue and soft gold, 19th-century romantic landscape mood, gentle light from the upper left, no people, no text, no logos.*

**Opener, day sky** (`hero/sky-day`):
> A calm tropical university garden at golden hour, frangipani and banyan trees only at the far left and right edges, open quiet sky with soft peach clouds in the centre, distant green hills, a small pond reflecting the sky, wide 16:9, empty calm centre.

**Opener, night sky** (`hero/sky-night`):
> The same tropical university garden at night, deep navy sky with scattered soft yellow stars, gentle moon glow upper right, trees as dark blue silhouettes at the edges, a few warm lantern lights near the horizon, calm and safe mood, wide 16:9, empty calm centre.

**Opener, foreground** (`hero/front`, then remove the background):
> Large tropical leaves, monstera and frangipani flowers entering from the bottom corners of the frame, close-up, isolated on plain white background.

**Curhat stage** (`chapters/curhat-stage`):
> A cosy student desk by an open window at dusk, a mug and a few books, soft out-of-focus background, warm lamp light, very light and low contrast, empty centre.

**Texture tiles** (`chapters/tile-*`). One base prompt, change the colour and subject:
> Abstract painted texture, [warm sand and amber rattan weave / dusty blue sky with soft clouds / blush rose petals on handmade paper / sage and mint botanical leaves / deep teal calm water at night with one lantern reflection], soft brushwork, low contrast in the centre, richer texture at the edges, 4:3.

**Closing dawn band** (`closing/dawn`):
> The same tropical university garden at sunrise, peach and pale yellow sky, light morning mist, a few birds, hopeful calm mood, very wide panoramic 2.8:1, calm left half.

**Torn paper** (photograph it if you can):
> Top edge of a sheet of cream paper torn by hand, irregular soft fibres, flat on a black background, high detail, wide panoramic.

**Share image** (compose it yourself from the day sky and a slime still):
> Day sky painting as the background, the blue slime mascot centre right, headline text in white on the left (add the text in a design tool, not with AI).

---

## 12. Sources and licences

- **Public-domain paintings (free, commercial use allowed):**
  - Rijksmuseum (rijksmuseum.nl), which has many Dutch East Indies landscapes
  - The Met Open Access (metmuseum.org, filter "Open Access")
  - Art Institute of Chicago (artic.edu, filter "Public domain")
  - Wikimedia Commons (check each file's licence on its page)
  - Search ideas: *Raden Saleh*, *Java landscape*, *tropical landscape painting*, *romantic landscape dusk*. Crop, repaint and cut into layers in Photoshop or the free Photopea.
- **Illustrator:** the strongest option for a competition. Share this file as the brief.
- **AI generators:** only those whose terms allow commercial use. Keep the prompt and the tool name.
- **Never use:** Shopify's or anyone else's site artwork, stock images with watermarks, real students' faces or data, or copyrighted characters.
- **Credits:** list every outside source in `credits.txt`. Claude adds one credit line to the footer.

---

## 13. Folder layout and naming

```
web/
  public/
    landing/
      hero/        sky-day.webp, sky-night.webp, mid.webp, front.webp,
                   *-mobile.webp, *-night.webp, torn-edge.webp
      chapters/    curhat-stage.webp, tile-tugas.webp, tile-kalender.webp,
                   tile-jurnal.webp, tile-ringkasan.webp, tile-keamanan.webp,
                   shot-*.webp
      closing/     dawn.webp, dawn-mobile.webp
      shared/      grain.webp, paper.webp, sparkle.svg
      video/       cara-kerja.mp4, cara-kerja.webm, cara-kerja-poster.webp
      brand/       logo-mark.svg, logo-mark-white.svg, wordmark.svg, wordmark-white.svg
      slime/stills/ idle.webp, happy.webp, ... (one per emotion)
      credits.txt
    models/        rangkul-slime.glb, hourglass.glb, desk-calendar.glb,
                   heart.glb, plant-growth.glb, (shield.glb | umbrella.glb)
    icon-192.png, icon-512.png
  src/app/         icon.svg, apple-icon.png, opengraph-image.png, twitter-image.png
```

Names: lowercase, hyphens, no spaces, no version numbers (`sky-day.webp`, not `Sky Day v3 FINAL.webp`).

---

## 14. Checklist by priority

### P1: the page needs these

- [ ] `hero/sky-day.webp`: 2560×1440, calm centre, ≤400 KB
- [ ] `shared/grain.webp`: 512 seamless
- [ ] `hero/torn-edge.webp`: 2560×420, paper exactly `#e9e5de`
- [ ] Compressed GLBs: the slime < 1 MB, each object < 400 KB
- [ ] `brand/logo-mark.svg`, `app/icon.svg`, `app/apple-icon.png`
- [ ] `app/opengraph-image.png`: 1200×630
- [ ] `credits.txt`, if any outside source is used

### P2: makes it clearly better

- [ ] `hero/sky-night.webp` (same framing as day)
- [ ] `hero/mid.webp`, `hero/front.webp` (depth layers)
- [ ] `hero/sky-day-mobile.webp`, `hero/sky-night-mobile.webp`
- [ ] `shared/sparkle.svg`, `shared/paper.webp`
- [ ] `chapters/curhat-stage.webp`
- [ ] 5 texture tiles: tugas, kalender, jurnal, ringkasan, keamanan
- [ ] `models/shield.glb` or `models/umbrella.glb`
- [ ] `closing/dawn.webp`
- [ ] White logo and wordmark versions, Android icons
- [ ] Slime stills, one per emotion (Claude can render)

### P3: nice extras

- [ ] Night versions of the tree layers, `hero/front-mobile.webp`, `hero/torn-edge-mobile.webp`
- [ ] App screenshots (Claude can capture)
- [ ] Screen recording plus poster for Cara kerja
- [ ] New slime clips: Wave_Bye, Reading, Nod, Hug
- [ ] Extra objects: paper plane, lantern, book, mug
- [ ] `closing/dawn-mobile.webp`, `app/twitter-image.png`

### Before handing over

- [ ] White text is readable on every painted centre (day, night, dawn)
- [ ] Day and night skies line up when stacked
- [ ] `grain` and `paper` tile without visible seams
- [ ] Every file is within its size limit; first-screen total < 1 MB
- [ ] No text, logos, watermarks or real faces inside any image
- [ ] File names match section 13 exactly

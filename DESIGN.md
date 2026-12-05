---
name: Typecast
description: An antique typewriter on a plank floor in late-afternoon window light; type a word and it is sketched in pencil on an old sheet of paper beside the machine.
colors:
  wall: "#1d130c"
  ink: "#f1e9dc"
  ink-soft: "#cdbfa9"
  aged-paper: "#dcc79c"
  sheet-tint: "#e3d9c6"
  graphite: "#3a3a3a"
  ribbon-ink: "#2a2420"
  label-ink: "#5a4a3a"
  window-light: "#ffd9a0"
  warm-bounce: "#ffb870"
  room-fill: "#8fa4c0"
  floor-bounce: "#3a2414"
  plank-seam: "#1c120b"
  contact-shadow: "#120a05"
typography:
  wordmark:
    fontFamily: "Courier Prime, Courier New, monospace"
    fontSize: "0.95rem"
    fontWeight: 700
    letterSpacing: "0.32em"
  body:
    fontFamily: "Courier Prime, Courier New, monospace"
    fontSize: "0.8rem"
    fontWeight: 400
    lineHeight: 1.45
  credit:
    fontFamily: "Courier Prime, Courier New, monospace"
    fontSize: "0.68rem"
    fontWeight: 400
  label:
    fontFamily: "Courier Prime, Courier New, monospace"
    fontSize: "0.85rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.12em"
rounded:
  xs: "2px"
spacing:
  edge-top: "1.4rem"
  gutter: "clamp(1.25rem, 4vw, 3rem)"
  bottom: "1.2rem"
components:
  button-tap:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.wall}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
    padding: "0 1.4rem"
    height: "44px"
---

# Design System: Typecast

## Overview

**Creative North Star: "One Quiet Desk"**

The whole page is a single real-time 3D scene: a 1930s typewriter on worn floorboards, seen from above at a slight angle, with a stack of antique books, an ink bottle with a quill and one sheet of old paper. Late-afternoon sun falls through a window to the upper right, broken by the window frame and the leaves of a tree outside. There is no interface chrome around it. The machine is the input device: its keys press, its carriage slides, and its paper is where every reply is typed. The sheet beside it is where every sketch is drawn. HTML is reserved for a small masthead with the credits, an occasional status note, and an accessibility layer.

Age is carried by materials and textures, not by filters. The 3D models (Sketchfab, CC BY 4.0) bring their own worn textures; the paper is aged in code with seeded canvas drawing, so the same stains and creases appear on every render. The one typeface is Courier Prime, on screen and inside the scene alike.

**Key Characteristics:**
- One full-bleed WebGL scene; DOM text floats over it with `pointer-events: none`.
- One warm window light from the upper right, with leaf shadows; dim cool fill, so shadows stay long and brown-grey.
- Sketches are graphite lines drawn stroke by stroke, never filled shapes or colour.
- Courier Prime everywhere, including key legends and the typed paper.

## Colors

A warm dark-brown room lit by one amber window: wood, black enamel and yellowed paper, with cream ink for the few DOM words.

### Primary
- **Aged Paper** (aged-paper): the sketch sheet's base, yellowed, darker toward the edges, with foxing specks, coffee rings, crumples and a burnt, torn border. The 3D sheet is tinted with Sheet Tint (sheet-tint).
- **Graphite** (graphite): every sketch line. Each path is drawn twice, a main stroke and a fainter offset one, with a little wobble on every point, so it reads as pencil.

### Secondary
- **Ribbon Ink** (ribbon-ink): letters struck on the typewriter's paper, near black.
- **Label Ink** (label-ink): the sketch's name, written in italic at the sheet's foot once the drawing is finished, at half opacity.

### Light
- **Window Light** (window-light): the key spotlight, shaped by the window-and-tree map.
- **Warm Bounce** (warm-bounce): the strongest reflection source in the environment, from the left.
- **Room Fill** (room-fill) over **Floor Bounce** (floor-bounce): the faint hemisphere fill.
- **Contact Shadow** (contact-shadow): the ground shadow under objects.

### Neutral
- **Wall Umber** (wall): page background, WebGL clear colour and fog colour (fog from 22 to 40 units).
- **Cream Ink** (ink): the DOM wordmark, focus outline and phone tap button fill.
- **Faded Ink** (ink-soft): the masthead tagline, credits and status note.
- **Plank Seam** (plank-seam): the dark joints of the painted stand-in floor shown while the floor model loads.

### Named Rules
**The Material Not Filter Rule.** Age lives in the textures of individual objects: the models' own maps and the paper drawn in code. No sepia grading, screen-wide colour washes or distressed overlays.

**The Pencil Only Rule.** A sketch is graphite lines and hatching on paper. No fills, no colour, no gradients, whatever the reference picture shows.

## Typography

**Display Font:** Courier Prime (with Courier New, monospace)
**Body Font:** Courier Prime (with Courier New, monospace)

**Character:** One typewriter face for everything, self-hosted at 400 and 700. The machine prints with it, so the page and the scene speak with the same voice.

### Hierarchy
- **Wordmark** (700, 0.95rem, 0.32em tracking, uppercase): "Typecast" at top left.
- **Body** (400, 0.8rem, 1.45): the masthead tagline (max 36ch, right-aligned on wide screens) and status notes (max 52ch, centred).
- **Credit** (400, 0.68rem, 0.7 opacity): the one line of model and dataset credits under the tagline.
- **Label** (700, 0.85rem, 0.12em tracking, uppercase): the phone "Tap to type" button.
- **Typed paper** (700, canvas-rendered, 54px on wide screens and 80px on phones): the text on the machine's sheet. Each strike gets its own ink alpha (0.72 to 1) and a hair of vertical drift, so the ink reads uneven. The input hint prints faded.
- **Key legends** (700, canvas-rendered): crisp legends painted over the model's own, which blur at web texture sizes.

### Named Rules
**The Uneven Strike Rule.** Text on the paper is always drawn letter by letter with per-character ink weight and drift. Never render it as a uniform text block, and never use a distressed font to fake it.

## Layout

A single viewport (`100dvh`, overflow hidden) with the canvas absolutely filling it. The masthead sits on top in a flex row (wordmark left, tagline and credits right) with 1.4rem top padding and a fluid side gutter; below 640px it stacks and the tagline left-aligns. Status notes sit centred near the bottom edge.

The scene itself carries the responsive layout. Wide screens (aspect at or above 0.9): camera at `[0.9, 8.45, 3.55]` looking at `[0.9, 0.3, -0.05]`, the sketch on the floor to the right of the machine, books to the left, the ink bottle at the sheet's top right corner. Tall screens: camera at `[0.25, 19, 12.2]`, the sketch in front of the machine and slightly larger. The camera orbit is clamped (polar 0.25 to 1.2, azimuth -0.6 to 0.6), with no pan and no zoom. Phones also type fewer, larger characters per line (16 instead of 26).

## Elevation & Depth

Depth is physical, not shadowed DOM. One shadow-casting spotlight (intensity 8, 4096 px shadow map) from the window at the upper right gives long shadows and a broken pool of light; a dim hemisphere light fills; an environment of three rectangular light-formers provides the reflections on enamel and metal, the strongest warm one from the left. Contact shadows ground the objects. The sheet has a bump map from its crumples and curls up a little at two corners. A radial vignette over the whole scene darkens the corners like a lens. The DOM layer is flat: no box-shadows anywhere.

### Named Rules
**The One Window Rule.** The key light always comes from the window, warm and low, through the frame and leaves. Fill stays dim so the shadows keep their length.

## Motion

- Typing: each key tips on its own lever when struck, and the carriage slides one character.
- Waiting: the machine types dots while the AI draws.
- Replies: the machine types the sketch's name and note by itself, about 42 ms per letter.
- Sketch: strokes appear one by one over 1.6 to 4.5 s, depending on total line length. With `prefers-reduced-motion`, the finished sketch appears at once.

## Shapes

Machined, round and slightly worn on the typewriter; soft and crumpled on the paper. DOM shapes are nearly square: the one button has 2px corners.

## Components

### Typewriter (signature)
The page's input device: "1930s Style Typewriter (w/o branding)" by Kuba "Volant" Wójcik. Real keys press when struck by keyboard or click; the carriage slides with every letter; the machine types its own replies on its paper. It carries no maker's name.

### Sketch Sheet (signature)
A wrinkled paper model ("Wrinkled Piece Of Paper" by carrot_Stinky) carrying the aged-paper texture, with the graphite drawing and its italic name label drawn into the same canvas.

### Tap Button (phones only)
- **Character:** a small cream slip of paper, shown only on coarse pointers.
- **Shape:** 2px corners, 44px minimum height.
- **Colour:** cream ink fill, wall-umber text, label type.
- **Active:** drops 1px (`translate` 0.15s ease-out).

### Focus
A 1.5px dashed cream outline with 3px offset, like a pencil guide line.

### Status Note
Faded-ink body text, centred near the bottom, announced with `role="status"`. Plain words for visitors; technical detail goes to the console.

## Do's and Don'ts

### Do:
- **Do** keep every word, on screen or in the scene, in Courier Prime.
- **Do** keep the key light warm and coming through the window.
- **Do** draw new paper wear with seeded canvas code, so it is the same on every render.
- **Do** credit every third-party model and dataset on the page and in the README.
- **Do** keep DOM text over the scene non-interactive and minimal; the machine is the interface.

### Don't:
- **Don't** use sepia filters, distressed fonts, wax seals or screen-wide textures.
- **Don't** wrap the scene in a dark AI-demo shell: no text box, no glowing viewer, no panels.
- **Don't** colour or fill the sketches.
- **Don't** give the DOM layer box-shadows or rounded cards.

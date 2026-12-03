---
name: Typecast
description: An antique typewriter on oak floorboards; type a word and it is cast in old metal.
colors:
  wall: "#2a1d14"
  ink: "#f1e9dc"
  ink-soft: "#cdbfa9"
  paper: "#f2f2ef"
  typed-ink: "#1d1c1a"
  key-legend: "#d9ccab"
  gold-leaf: "#a88a4c"
  black-enamel: "#131210"
  oak: "#705032"
  plank-seam: "#1c120b"
  window-light: "#ffe9c9"
  contact-shadow: "#120a05"
  rust: "#6b3218"
  cast-iron: "#2a2927"
  brass: "#8c774a"
  verdigris: "#5d8f80"
  copper: "#a6593a"
  nickel: "#a39d90"
  bone: "#e2dac8"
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

The whole page is a single real-time 3D scene: an old black enamel typewriter on worn oak floorboards, seen from above at a slight angle in low afternoon window light. There is no interface chrome around it. The machine is the input device; its keys press, its carriage slides, and its paper is where every message is written. HTML is reserved for a small masthead, an occasional status note, and an accessibility layer.

Age is carried by material, not by filters. Every surface is a procedurally weathered PBR material (seeded, so the wear is identical on every render): enamel chipped through to rust, nickel tarnished and pitted, brass dulled, rubber cracked. The one typeface is Courier Prime, on screen and inside the scene alike.

**Key Characteristics:**
- One full-bleed WebGL scene; DOM text floats over it with `pointer-events: none`.
- Warm, low, single-direction light from the left; long soft shadows.
- All wear is painted into colour and roughness maps at the same spots, then reused as a bump map.
- Courier Prime everywhere, including key legends, the nameplate and the typed paper.
- Sculptures are cast only from the named aged-metal finishes.

## Colors

A warm dark-brown room lit by one amber window: oak, enamel and aged metals, with cream ink for the few DOM words.

### Primary
- **Black Enamel** (black-enamel): the typewriter body and key rims. A clearcoated physical material (clearcoat 0.55, clearcoat roughness 0.35) over a weathered map with rust-brown chip clusters and grey scuffs.
- **Worn Oak** (oak): the floorboard base, varied per plank by a 0.8-1.1 tone factor, with grain strokes, occasional knots and lighter varnish scuffs.

### Secondary
- **Tarnished Nickel** (nickel): key rings, stems, platen knobs and other bright-work. Fully metallic, pitted, with a little rust at the edges.
- **Dull Brass** (brass): accents on the machine (ribbon-spool hubs, paper rest) and a sculpture finish.
- **Gold Leaf** (gold-leaf): the rubbed-away nameplate lettering only.

### Tertiary (sculpture finishes)
- **Rust** (rust), **Cast Iron** (cast-iron), **Verdigris** (verdigris), **Copper** (copper), **Bone** (bone): the finishes the model may assign to a sculpture's primitives, alongside nickel, brass and black enamel. Unknown names fall back to cast iron.

### Neutral
- **Wall Umber** (wall): page background, WebGL clear colour, fog colour (fog starts at 22 and ends at 40 units), and the theme colour.
- **Cream Ink** (ink): DOM headline text, focus outline, the phone tap button fill.
- **Faded Ink** (ink-soft): secondary DOM text (masthead tagline, status note).
- **Paper White** (paper) and **Typed Ink** (typed-ink): the sheet in the machine and the letters struck on it.
- **Yellowed Legend** (key-legend): the letters on the key caps.
- **Plank Seam** (plank-seam): dark joints between floorboards.
- **Window Light** (window-light): the key directional light. **Contact Shadow** (contact-shadow): the ground shadow under objects.

### Named Rules
**The Material Not Filter Rule.** Age comes from weathered maps on individual materials. No sepia grading, parchment textures, coffee stains or screen-wide colour washes.

**The Finite Foundry Rule.** A sculpture may only be cast from the named finishes (rust, cast iron, brass, verdigris, copper, nickel, bone, black enamel). New finishes are added as presets in the material library, never as ad hoc colours.

## Typography

**Display Font:** Courier Prime (with Courier New, monospace)
**Body Font:** Courier Prime (with Courier New, monospace)

**Character:** One typewriter face for everything, self-hosted at 400 and 700. The world's own machine prints with it, so the page and the scene speak with the same voice.

### Hierarchy
- **Wordmark** (700, 0.95rem, 0.32em tracking, uppercase): the site name at top left, and the same spaced-out name on the machine's gold-leaf nameplate.
- **Body** (400, 0.8rem, 1.45): the masthead tagline (max 36ch, right-aligned on wide screens) and status notes (max 52ch, centred).
- **Label** (700, 0.85rem, 0.12em tracking, uppercase): the phone "Tap to type" button.
- **Typed paper** (700, canvas-rendered): the text on the sheet. Each strike gets its own ink alpha (0.66-0.95) and a sub-pixel vertical drift, so the ink reads uneven. The input hint on the paper prints at 0.32 alpha.

### Named Rules
**The Uneven Strike Rule.** Text on the paper is always drawn letter by letter with per-character ink weight and drift. Never render the paper as a uniform text block, and never use a distressed font to fake it.

## Layout

A single viewport (`100dvh`, overflow hidden) with the canvas absolutely filling it. The masthead sits on top in a flex row (wordmark left, tagline right) with 1.4rem top padding and a fluid side gutter; below 640px it stacks and the tagline left-aligns. Status notes sit centred near the bottom edge.

The scene itself carries the responsive layout. Wide screens (aspect at or above 0.9): camera at `[0.9, 10.2, 4.4]`, typewriter centred, the current sculpture on the floor to its right at 0.55 scale. Tall screens: camera at `[0, 15.5, 8.2]`, the sculpture behind the paper at 0.45 scale. The camera orbit is clamped (polar 0.25-1.2, azimuth +/-0.6), with no pan and no zoom.

## Elevation & Depth

Depth is physical, not shadowed DOM. One shadow-casting directional light (intensity 2.6, from the upper left) gives long shadows; a low hemisphere light fills; an environment of three rectangular light-formers provides the reflections on metal, the strongest from the window side. Contact shadows ground the objects. A radial vignette over the whole desk darkens the corners like a lens. The DOM layer is flat: no box-shadows anywhere.

### Named Rules
**The One Window Rule.** Key light always comes from the left, warm and low. Fill stays dim so the shadows keep their length.

## Shapes

Machined, round and slightly worn. Keys are round caps with a nickel ring; the body is built from boxes and cylinders. DOM shapes are nearly square: the one button has 2px corners.

## Components

### Tap Button (phones only)
- **Character:** a small cream slip of paper, shown only on coarse pointers.
- **Shape:** 2px corners, 44px minimum height.
- **Colour:** cream ink fill, wall-umber text, label type.
- **Active:** drops 1px (`translate` 0.15s ease-out).

### Focus
A 1.5px dashed cream outline with 3px offset, like a pencil guide line.

### Typewriter (signature)
The page's input device. Real keys press when struck by keyboard or click; the carriage slides with every letter; the machine types its own replies on the paper. Key caps carry yellowed Courier legends on black; a gold-leaf "TYPECAST" nameplate rubs away in spots. The name is the site's own, never a real maker's.

### Status Note
Faded-ink body text, centred near the bottom, announced with `role="status"`. Plain words for visitors; technical detail goes to the console.

## Do's and Don'ts

### Do:
- **Do** add new metals or finishes as seeded presets in the material library, painting colour and roughness at the same spots.
- **Do** keep every word, on screen or in the scene, in Courier Prime.
- **Do** keep the key light warm (window-light) and from the left.
- **Do** keep DOM text over the scene non-interactive and minimal; the machine is the interface.

### Don't:
- **Don't** use sepia filters, parchment, coffee stains, distressed fonts or wax seals.
- **Don't** wrap the scene in a dark AI-demo shell: no text box, no glowing viewer, no panels.
- **Don't** give the DOM layer box-shadows or rounded cards.

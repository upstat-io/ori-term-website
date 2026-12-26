# ori-term Design Guidelines

## Philosophy

Brutalist terminal aesthetic. Raw, structural, honest. Every element earns its place.
Not ugly-brutalism — intentional, high-craft brutalism with a terminal soul.

---

## Color Palette

```
--bg:             #0a0a0a    Near-black background
--bg-raised:      #111111    Elevated surfaces (cards, nav)
--bg-surface:     #1a1a1a    Hover states, active surfaces
--text:           #d4d4d4    Body text
--text-muted:     #aaaaaa    Secondary text, labels, comments
--text-bright:    #eeeeee    Headlines, emphasis
--accent:         #00ff41    Terminal green — the ONE color
--accent-dim:     #00cc33    Muted accent for subtle use
--border:         #2a2a2a    Structural borders (default)
--border-strong:  #444444    Emphasized borders
```

### Rules
- **One accent color only.** Terminal green `#00ff41`. No secondary palette, in made-up terminal windows either: done is green, in progress is bright, planned is gray. Exceptions: the pictures of the app, and the joke of the hero's window buttons.
- **Filled green is for getting the app**: the Install button of the bar, of the front page, and the installers. Nothing else is filled, so the way to it is found without reading.
- **No gradients.** Ever. Flat fills only.
- **No soft shadows.** If depth is needed, use borders or offset solids.
- Backgrounds step in increments: `#0a0a0a` → `#111111` → `#1a1a1a`. No in-between.

---

## Typography

**Font:** IBM Plex Mono — Regular (400), Medium (500), Bold (700).
Monospace everywhere. No sans-serif. No serif. One family.

### Hierarchy

| Element             | Size                              | Weight | Case      | Spacing     |
|---------------------|-----------------------------------|--------|-----------|-------------|
| Name, front page    | `clamp(2.75rem, 11vw, 6.5rem)`    | 700    | UPPERCASE | 0.06em      |
| H1                  | `clamp(2rem, 6vw, 4rem)`          | 700    | UPPERCASE | 0.05-0.06em |
| H2                  | `clamp(1.25rem, 2.5vw, 1.625rem)` | 700    | UPPERCASE | 0.05em      |
| H3                  | 1.0625rem                         | 700    | UPPERCASE | 0.05em      |
| Body                | 1rem                              | 400    | Normal    | Normal      |
| Text in columns     | `--copy` 0.9375rem                | 400    | Normal    | Normal      |
| Second line, tables | 0.875rem                          | 400    | Normal    | Normal      |
| Labels, side lists  | `--note` 0.8125rem                | 500    | Either    | 0.1-0.15em  |
| Smallest            | `--small` 0.75rem                 | 400    | Either    | 0-0.1em     |

The three headings are far enough apart that none is taken for another. Nothing that is read is below 12px:
gray on black in a typewriter font is not legible there.

### Rules
- All headings are UPPERCASE with letter-spacing.
- Section labels use `// LABEL` comment syntax: `// FEATURES`, `// INSTALL`.
- Body text max-width: `65ch` for readability.
- Line-height: 1.6 for body, 1.1 for headings.

---

## Layout

### Grid
- Max content width: `1200px`. Gutter: `24px`. Both come from `.container`, and everything on every page begins on
  its left edge. No part sets a width or a margin of its own.
- Every page but the front page begins with `PageHead.astro`, left aligned. The docs have the same parts beside their list.
- Cells that touch share their lines (`.cells`). Grids are chosen so that no cell is missing in the last row.
- Text keeps to 65ch. Where that leaves half a page empty, the heading stands beside its text, or two texts beside each other.

### Borders
- Default: `2px solid #2a2a2a`.
- Strong: `2px solid #444444`.
- Borders are structural — they expose the grid. Not decoration.
- No rounded corners. `border-radius: 0` everywhere.

### Spacing
- Dense but breathable. Tight padding (24–32px) inside cells.
- Generous vertical rhythm between sections (80–120px).
- No ornamental whitespace. Every gap has purpose.

---

## Animation

### Principles
- Use `steps()` timing, never `ease` or `ease-in-out`. Movement should snap.
- Animations are mechanical, not fluid. This is a machine, not water.
- Every animation serves a purpose: reveals content, provides feedback, reinforces identity.

### Approved Patterns

| Pattern           | Usage                                  | Timing               |
|-------------------|----------------------------------------|----------------------|
| **Glitch decode** | H1 on the **landing page only**. Text scrambles from random chars to real text, char by char. Only signs that the font has, as others are taller and run into the next line. No hover re-trigger. Not used on subpages. | ~40ms per char |
| **Typing**        | Hero terminal. Chars appear with human-like jitter (30–80ms variance). | Per-character |
| **Cursor blink**  | Terminal cursor. Hard on/off with `steps(1)`. | 1s cycle |
| **Hover snap**    | Background/color changes. Instant — no transition delay. | 0s |

Whatever moves stands in its final state in the page itself, so that nothing is missing without scripts, with less motion, or in a picture of the page.

One thing is outside these rules: the show behind the pi sign in the foot. It is a film, so its camera moves smoothly. It is fetched only on the click, uses the colors and the typeface of the site, and leaves the page as it was.

### Forbidden
- Content that comes in when it is scrolled to or loaded.
- Smooth easing (`ease`, `ease-in-out`, `cubic-bezier`).
- Parallax scrolling.
- Bounce or elastic effects.
- Fade-in without structure (no opacity-only fades).

---

## Components

### Terminal Window
`TermFrame.svelte`: tab bar, border frame, dark body, bar at the foot. It has window buttons only where they do
something, and tabs are buttons only where there are several. It is as tall as what is in it and never scrolls inside the page.

### Section Headers
`// SECTION_NAME` format in muted text, uppercase, wide letter-spacing, over a group of like things: pictures, tables, cells, rows.
A part that is read has a plain H2 instead, so that it is found while scrolling.

### Buttons / CTAs
No pill shapes. Bordered rectangles with monospace text.
Hover: background snaps to `--bg-surface`, text snaps to `--accent`.

### Links
In a text: accent color with a thin line under it, as color alone does not tell a link to everybody.
Standing alone, in rows and in cells: no line. Hover: `2px solid` underline snaps in (not transitions).
The way on at the end of a part: `.onward`, green capitals with an arrow. Feature and docs pages end with the next page (`Next.astro`).

### Cards / Feature Cells
Hard borders. No shadow. No rounded corners.
Hover: background snaps to `--bg-surface`, value text snaps to accent.
Small label, large value, muted detail.

---

## Words

All words come from the language model that the briefs of the website are sent to, and none is written here: no heading, label, title,
text for screen readers, nor a word in a script, a style or a drawing. The check of the built pages finds those that are not.

---

## Responsive

- Mobile: single column, same aesthetic. No design compromises.
- Breakpoints: 480px (phone), 768px (tablet), 1024px (desktop).
- Grid collapses: 3-col → 2-col → 1-col.
- Below 1060px the links of the bar fold behind a button with a word on it; Install stays outside. The docs fold their list the same way. Both are `<details>` and need no script.
- Pictures of the app are never scaled, as that blurs letters. A phone shows a part, and the whole when it is opened.

---

## Accessibility

Despite the raw aesthetic:
- All text meets WCAG AA contrast (4.5:1 minimum).
- The first Tab stop leads past the bar. What has the focus is outlined in green, everywhere.
- Decoration takes no Tab stop and is hidden from screen readers.
- Semantic HTML (`<nav>`, `<main>`, `<section>`, `<footer>`).
- `aria-label` on interactive elements.
- Keyboard navigable throughout.
- Reduced motion: respect `prefers-reduced-motion` — disable glitch/typing, show final state.
- Screen reader text via `.sr-only` for icon-only elements.

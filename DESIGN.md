---
name: Beaconlet
description: Monochrome signal-lamp interface. Light is white ground and black type; night is the inverse.
colors:
  bg: "#ffffff"
  fg: "#000000"
  line: "#000000"
  inverse: "#ffffff"
  bg-night: "#000000"
  fg-night: "#ffffff"
  line-night: "#ffffff"
  inverse-night: "#000000"
typography:
  display:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "clamp(3.2rem, 8vw, 6rem)"
    fontWeight: 700
    lineHeight: 0.92
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "clamp(2rem, 4vw, 3.4rem)"
    fontWeight: 700
    lineHeight: 0.95
    letterSpacing: "-0.04em"
  title:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "1.35rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "-0.03em"
  body:
    fontFamily: "Schibsted Grotesk, sans-serif"
    fontSize: "1.05rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "normal"
  lede:
    fontFamily: "Schibsted Grotesk, sans-serif"
    fontSize: "1.2rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "normal"
  label:
    fontFamily: "Schibsted Grotesk, sans-serif"
    fontSize: "1.05rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "normal"
  wordmark:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "1.15rem"
    fontWeight: 700
    lineHeight: 1.55
    letterSpacing: "-0.04em"
  price:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "3rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.04em"
rounded:
  none: "0"
spacing:
  xs: "6px"
  sm: "10px"
  md: "16px"
  lg: "18px"
  xl: "24px"
  2xl: "28px"
  3xl: "40px"
  4xl: "48px"
  5xl: "64px"
  6xl: "72px"
components:
  button-outline:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.fg}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 16px"
    height: "44px"
  button-outline-hover:
    backgroundColor: "{colors.fg}"
    textColor: "{colors.bg}"
    rounded: "{rounded.none}"
  button-solid:
    backgroundColor: "{colors.fg}"
    textColor: "{colors.bg}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 16px"
    height: "44px"
  button-solid-hover:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.fg}"
    rounded: "{rounded.none}"
  input:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.fg}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "0 12px"
    height: "46px"
  instrument:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.fg}"
    rounded: "{rounded.none}"
    padding: "18px"
  instrument-live:
    backgroundColor: "{colors.fg}"
    textColor: "{colors.bg}"
    rounded: "{rounded.none}"
    padding: "18px"
  price-cell:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.fg}"
    rounded: "{rounded.none}"
    padding: "28px"
---

# Design System: Beaconlet

## Overview

**Creative North Star: "The Signal Lamp"**

Beaconlet is a monochrome instrument. Day sits on pure white with black type. Night sits on pure black with white type. The only drawn structure is a 1px hairline in the foreground ink. There is no decorative color, no gray fog, and no lifted surface. Type is a spare grotesque pairing: Bricolage Grotesque for the tight display voice, Schibsted Grotesk for quiet reading.

The page is a ruled field. Header, bands, steps, prices, and the live three-line instrument are separated by the same hairline. Controls are sharp rectangles. Hover inverts fill and type. The live signal is shown by filling a row with ink and flipping the type, the same inversion the primary button already uses.

Light is the default. Night is a user choice stored as `beaconlet-theme` and applied as `data-theme` on the root. Both modes keep the same geometry, the same type, and the same hairline.

**Key Characteristics:**
- Pure white / pure black grounds; ink is the only other color
- 1px hairline rules as the sole structural device
- Bricolage Grotesque display, Schibsted Grotesk text
- Rectangular controls with hover inversion
- Light default, night as a full token swap
- Flat field: no shadow, no radius, no tonal gray

## Colors

The palette is two inks that swap with the theme. Every rule, fill, and glyph is either ground or foreground.

### Primary
- **Ink** (`{colors.fg}` / `{colors.fg-night}`): Type, hairlines, solid button fills, live instrument rows, meter fill, caret, selection ground, scrollbar thumb, and focus ring.

### Neutral
- **Ground** (`{colors.bg}` / `{colors.bg-night}`): Page field, outline button fill, input fill, inverted type on solid fills, selection type, scrollbar track.
- **Hairline** (`{colors.line}` / `{colors.line-night}`): Every 1px border. It tracks the foreground ink in both themes.
- **Inverse** (`{colors.inverse}` / `{colors.inverse-night}`): Token present on `:root` as the opposite of ink. Surfaces currently invert by swapping `{colors.bg}` and `{colors.fg}` rather than reading this token.

### Named Rules
**The Two Inks Rule.** A screen uses ground and ink only. Hairlines, fills, and type stay on that pair in both themes.

**The Night Swap Rule.** Night sets ground to black and ink to white. Geometry, type, and hairline weight stay the same.

## Typography

**Display Font:** Bricolage Grotesque (with sans-serif)
**Body Font:** Schibsted Grotesk (with sans-serif)

**Character:** Display is heavy, tight, and slightly condensed in tracking. Text is a quiet grotesque at a comfortable reading size. Both faces load from `next/font/google` as `--font-display` and `--font-text`.

### Hierarchy
- **Display** (700, `clamp(3.2rem, 8vw, 6rem)`, 0.92, −0.04em): Landing headline. Auth and dashboard titles reuse the display face at smaller clamps set inline.
- **Headline** (700, `clamp(2rem, 4vw, 3.4rem)`, 0.95, −0.04em): Band titles, max 16ch.
- **Title** (400, 1.35rem, −0.03em): Instrument row names.
- **Body** (400, 1.05rem, 1.55): Default reading text. Lede is the same face at 1.2rem, max 38rem.
- **Label** (400, 1.05rem): Buttons and field labels inherit body. Wordmark is display at 1.15rem / 700 / −0.04em.
- **Price** (700, 3rem, 1, −0.04em): Offer amounts.

Legal titles use display at `clamp(2.4rem, 5vw, 4rem)`. At `max-width: 860px`, landing display drops to `clamp(2.8rem, 14vw, 4.4rem)`.

### Named Rules
**The Tight Display Rule.** Display, headlines, wordmark, prices, and legal titles use Bricolage Grotesque at −0.04em. Instrument names sit at −0.03em. Body stays on Schibsted Grotesk with normal tracking.

## Layout

The shell is `min(1120px, calc(100% - 40px))`, centered. Auth panels use `min(560px, calc(100% - 40px))`. Legal articles use `min(720px, calc(100% - 40px))`.

The landing hero is a two-column grid (`1.15fr / 0.85fr`, gap 48px, padding 72px 0 56px, align end). Bands pad 64px 0 and open with a top hairline. The split band is `0.8fr / 1.2fr` with a 40px gap. Steps are `140px / 1fr`. Prices are two equal cells inside one hairline frame. Header padding is 28px 0 18px; footer padding is 28px 0 40px.

Rhythm clusters around 10px (action gaps), 16–18px (control and instrument padding), 24–28px (header, price, step), and 40–72px (section air). At `max-width: 860px`, hero, split, price row, and steps collapse to one column; instrument rows stack; the price divider moves from left to top.

## Elevation & Depth

The field is flat. Depth is inversion and hairline, never a shadow. A live instrument row, a solid button, and the last instrument row (the agent line) fill with ink and flip type to ground. Selection, caret, and scrollbar thumb use the same ink.

### Named Rules
**The Flat Field Rule.** Surfaces stay on the ground plane. State is shown by inverting fill and type, or by drawing a 1px hairline.

## Shapes

Every control, instrument, price frame, input, and meter is a sharp rectangle. Radius is 0. Borders are 1px solid hairline. The meter is a 10px-tall hairline track with an ink fill. No clipping masks, no pills, no rounded cards.

### Named Rules
**The Sharp Rectangle Rule.** Controls and frames keep square corners and a 1px hairline. Hover changes fill, never corner or stroke weight.

## Components

Controls are spare rectangles. Outline and solid share size and hairline; they differ only in rest fill. Hover always inverts.

### Buttons
- **Shape:** Sharp rectangle (0 radius), 1px solid hairline, min-height 44px, padding 0 16px.
- **Outline:** Ground fill, ink type. Used for secondary actions and the theme toggle.
- **Solid:** Ink fill, ground type. Used for the primary account and form actions.
- **Hover:** Outline fills with ink and flips type to ground. Solid fills with ground and flips type to ink.
- **Focus:** 2px solid ink outline, 3px offset.
- **Disabled:** Opacity 0.45, `not-allowed` cursor.

### Inputs / Fields
- **Style:** Sharp rectangle, 1px hairline, ground fill, min-height 46px, padding 0 12px. Labels stack with a 6px gap. Form stacks use a 14px gap.
- **Focus:** Same 2px ink outline, 3px offset.
- **Error / Disabled:** Errors are body notes in ink. Disabled buttons drop to 0.45 opacity.

### Navigation
- Header is a space-between row: wordmark left, theme toggle and solid Account button right, hairline underneath.
- Footer is a wrapping space-between row with a top hairline. Links inherit ink and keep a 0.18em underline offset.
- Mobile keeps the same header cluster; the shell gutter stays 20px each side.

### Signal Instrument
- Hairline frame, min-height 280px, three rows with 18px padding and hairline dividers.
- Rest rows sit on ground. The last row (Agent) is always inverted.
- A live Meta or LinkedIn row inverts the same way. Tabular numerals on the state column.
- Cycle is 1800ms. Reduced motion holds the LinkedIn beat and skips the interval.

### Price Frame
- One hairline rectangle split into two equal cells, 28px padding, vertical hairline between cells. Amounts use the price display style.

### Quota Meter
- 10px track, 1px hairline, ink fill whose width is the used ratio.

### Landing mockups
- Hairline frames of the watched Chrome tabs and the signed-in extension. No message text. The offer band stays a ruled list, without a mockup.
- Mock frames sit centered on the copy height. Adjacent bands change composition: copy then tabs, popup then steps, limits then a centered tab frame.
- A live tab or popup row inverts the same way as the instrument.
- A 2px lamp line at the top of the landing tracks scroll. Mock frames settle into place when their band enters view. After the first scroll, a solid Start free button stays fixed at the bottom right. Reduced motion keeps the lit end state and skips the travel.

### Named Rules
**The Hover Inversion Rule.** Outline and solid buttons swap ground and ink on hover. The hairline stays.

## Do's and Don'ts

### Do:
- **Do** keep day on `{colors.bg}` / `{colors.fg}` and night on `{colors.bg-night}` / `{colors.fg-night}`.
- **Do** draw structure with a 1px `{colors.line}` hairline.
- **Do** set display, headlines, wordmark, and prices in Bricolage Grotesque at −0.04em.
- **Do** set reading text, labels, and controls in Schibsted Grotesk.
- **Do** keep controls rectangular, 44px minimum height, with hover inversion.
- **Do** show a live signal by filling the row with ink and flipping the type.
- **Do** theme selection, caret, scrollbar, and focus from the same ink pair.

### Don't:
- **Don't** introduce a third hue, a gray fog, or a tinted surface.
- **Don't** round corners or add a shadow to lift a frame.
- **Don't** thicken the hairline to mark hierarchy.
- **Don't** set display type in the body face, or body type in the display face.
- **Don't** restyle hover as a tint; invert fill and type.
- **Don't** default the first visit to night; light is the default, night is a stored choice.

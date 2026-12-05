# Design System for Thoock

## Visual theme

A desktop workbench with softly lit surfaces, graphite controls, and muted green accents. Pricing uses a single raised surface divided into four equal offers. Reserve the green wash, inset top edge, and larger price for an active Lifetime launch offer.

## Color

| Role | Light | Dark |
| --- | --- | --- |
| Canvas | `#F4F8F5` | `#151E18` |
| Comparison surface | `#FCFEFD` | `#202A23` |
| Ink | `#17231C` | `#E2ECE5` |
| Supporting copy | `#607267` | `#A3B6A9` |
| Dividers | `#D7E2DA` | `#3A4A3F` |
| Green accent | `#007F57` | `#77D7A9` |
| Green wash | `#E6F5EE` | `#253F30` |

Primary controls use the shared graphite face from `#303833` to `#191F1B`, with a `#38413B` rim that remains visible under the face.

## Typography

Use Geist Variable. Set the pricing heading at 34–52px and tier names at 22px. Use tabular figures for 24–34px prices and increase the active Lifetime price to 28–40px. Set tier copy and access terms at 14px with 1.5 line height. Keep supporting paragraphs under 65 characters per line.

## Layout and components

- Pair a left-aligned heading with a short introduction above a two-by-two grid, up to 1120px wide. Arrange Trial and Weekly across the first row, with Monthly and Lifetime below. Align prices to the right and checkout controls below a divider.
- Below 768px, stack the offers and each plan's content in reading order. Fill the row width with the checkout control and keep its target at least 44px tall.
- Show the old price and launch discount next to the live price only for an active price reduction. State the Lifetime cap beside the price.
- Keep the shared graphite buttons with a stable hit target and a face that sinks on press. Show a visible focus outline. Communicate unavailable checkout in the action column.
- Match the loading skeleton to the two-by-two grid. Put the retry action and message in one surface spanning the grid.

## Motion

Keep pricing legible while comparing offers. Use the existing section reveal, a short stagger when offers load, tactile button feedback, and a slow opacity pulse during loading. Honor reduced motion for the skeleton and controls. Keep plan content static once loaded.

## Avoid

Avoid neon glows, pure black, extra accent colors, Inter, generic serifs, overlapping content, and redundant badges. Skip separate raised cards where dividers do the job. Use catalog prices and terms for all offer claims.

## Changelog

Set the left-aligned title at 42–68px above a 1000px journal. On desktop, give release versions and dates a 144px rail, with headings, screenshots, notes, and downloads in the adjacent column. On mobile, move release metadata above the notes. Use 14px body copy, 56px desktop padding above and below each release, with a 32px mobile minimum. Keep summaries and downloads visible. Group highlights and additional changes in a native disclosure with a 44px summary target, and the inset surface for installer links with 44px targets. Reserve the green accent for the latest-release marker and links. Use the quiet inset Beta badge on releases below 1.0 and keep the shared navbar free of release badges.

## Footer

Use the theme’s raised surface for the footer and the standard compact Thoock logo. Group Product and Support in separate columns with a 1px hairline between each heading and its links. Below 768px, stack the three groups. Link targets are 44px minimum. Keep the independence statement and back-to-top link in the bottom row.

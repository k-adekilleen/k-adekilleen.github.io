# Research briefs

Each page in `briefs/` is built from one text file. The repo is public, so keep the draft outside it until the page is approved.

## Steps

1. Find the current version of the study. Check every branch and the status line in its README, and stop if a draft is marked as not for circulation. Then collect the notes, data and links.
2. Write the draft in the format below. Put anything unconfirmed in double brackets, like `[[find a source for this price]]`. It shows up highlighted in the preview.
3. Preview: `python3 tools/build_brief.py DRAFT.md --preview /tmp/preview`
4. Edit until the page is approved and every `CHECK:` line is gone.
5. Publish: `python3 tools/build_brief.py DRAFT.md --publish`. This writes the page and updates the Projects list and sitemap. It stops if a flag is still open, a source has no link, or a citation doesn't match the source list.
6. Open a pull request. The page goes live when it is merged.

To change a published page, edit its draft and publish again.

## What goes in a brief

- A title that states the finding, not the topic.
- An opening of two paragraphs with the finding in it, a printed-ink picture beside it, and the most important chart full width below.
- Four or five sections. Use a chart wherever the numbers carry the point, and don't repeat in words what the chart already shows.
- Margin notes: Method, Biggest caveat, and Full paper only when a paper with the same argument exists. Otherwise say the page stands alone.
- A public, linked source for every outside number.

Aim for 600 to 900 words and five to seven visuals.

## How it should read

- Start from the actual study, its argument and its odd findings, not from a summary of the topic.
- Say what surprised, failed or had to be corrected. Answer the objection a skeptical reader would raise.
- Mix long and short sentences. No runs of short paired sentences, no slogans at the end of a section, no lists of three for rhythm, no em dashes.
- Never invent a feeling, a memory or an opinion for the author. If a line needs one, flag it.
- Open each cited page and check that the number is really there.

## How it should look

- Opening: words on the left, one large ink picture on the right, then the main chart across the full page.
- One object per page, cut out from its background, that a reader recognizes at a glance (a tank, a race car). A full-width photo further down works when it is dark and simple. Cluttered photos turn to mush in halftone.
- Only the site's colors: navy ink on pale blue, with the paler blues for everything secondary. No second accent.
- Every chart should be a different kind, and at least one should turn the main number into something you can picture: dots for drones, cars on a track drawn to scale.
- Chart titles are plain statements. Labels sit next to the data. Captions give the unit, the direction and anything a reader could misread.
- Check at 1360 and 390 pixels wide: no label collisions, no cut-off names, no sideways scrolling.

## Format

    ---
    title: The finding, in one sentence
    slug: short-name
    date: 2026-01-31
    topic: Defense economics
    status: Working analysis
    summary: One line for the Projects list and link previews.
    replaces: Title of a placeholder on the Projects page (optional)
    ---

    Opening paragraphs, then one chart. Cite sources like this [1].

    > Method: One or two sentences for the margin.

    ## Section heading

    Text with *italics* and [links](https://example.com).

    1. Publication, [Article title](https://example.com), Month Year

The numbered source list always goes last.

## Pictures

    ![Description for screen readers](tank.png) Caption, with the photo credit and license.

Put the PNG in `assets/SLUG/` next to the draft. The first one before any section heading becomes the opening picture. Publishing copies the files to `assets/briefs/SLUG/`. Use photos in the public domain or under a license that allows changes, and make them with:

    python3 tools/halftone.py photo.jpg out.png --cutout --width 1400

`--cutout` removes the background (needs `pip install rembg onnxruntime`). Leave it off to print the whole photo.

## Charts

A chart is a block that starts with ` ```chart ` and holds JSON. Every chart needs `type`, `title` and `caption`.

| Type | Use it for | Each row has |
| --- | --- | --- |
| `range` | low to high estimates | `label`, `text`, `from`, `to` |
| `bars` | comparing amounts | `label`, `text`, `value` |
| `pairs` | two values per item (add `key`: two names) | `label`, `text`, `a`, `b` |
| `scatter` | two measures for many items (`diagonal`: draw the line where they agree) | `points` with `label`, `x`, `y`, plus `show`, `side` (`left`, `right` or `above`) and `minor` for name labels |
| `intervals` | estimates with uncertainty, many rows (add `column`), or predictions against results (add `key`: two names) | `label`, `text`, `value`, `from`, `to`, plus `actual` for a result. `"long_names": true` makes room for wide labels |
| `timeline` | dated events of two kinds (add `key`) | `label`, `text`, `value` (year), `open` |
| `field` | one dot per unit | no rows: `id`, `total`, `inked`, `columns`, `columns_phone`, `key`, `alt` |
| `lines` | change over time, one small panel each | `label`, `text`, `values`, with `x` labels and a `y` range |
| `track` | distances between cars | `label`, `text`, `value`, `ghost`, `side`, with `car` length |
| `map` | places | `image`, `alt` and `points` with `label`, `text`, `left`, `top` (percent), `side` |

List tick labels in `minor` to hide them on phones. `axis` holds `min`, `max`, `ticks` as `[value, "label"]` pairs, and `"log": true` for a log scale. A scatter chart uses `x` and `y` in place of `axis`, each with a `name`, and needs `alt` text.

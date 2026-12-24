# Pages on the Work list

Each page in `briefs/` is built from one text file. The repo is public, so keep the draft outside it until the page is approved.

## Steps

1. Find the current version of the work. Check every branch and the status line in its README, and stop if a draft is marked as not for circulation.
2. Write the draft in the format below. Put anything unconfirmed in double brackets, like `[[find a source for this price]]`.
3. Get the text approved before building the page.
4. Preview: `python3 tools/build_brief.py DRAFT.md --preview /tmp/preview`
5. Fix every `CHECK:` line.
6. Build: `python3 tools/build_brief.py DRAFT.md --publish`. This writes the page and updates the Work list and sitemap. It stops if a check fails.
7. Nothing is pushed until the local preview is approved. The page goes live when its pull request is merged.

To change a page, edit its draft and build again. Set `date` to the day of the update.

## The Work list

One list at `/projects`. Each row has a small picture, a plain title, a type, one topic, and the month it was last updated. No summaries and no status labels.

- Types: `Tool`, `Article` or `Study`. Nothing else.
- One topic, one or two words: Space, Defense, Statistics.

## What goes on a page

1. A plain title that names the topic, not the finding. "Drone costs in modern war", not "Drones win on price".
2. Type, topic and date.
3. A picture or a recording.
4. What it is, in one or two short paragraphs.
5. For a tool people can open, the "Open the tool" button. Add `tool: /address/` to the header.
6. The findings. A tool or study uses the heading "What I found".
7. "What to keep in mind". Every page has it. Put the limits that matter here, as a short list.
8. Where the data comes from, or a numbered source list.

Keep the text to about 350 words, and never more than 500. Use two or three charts at most, and only where a chart is easier to follow than a sentence.

Do not use margin notes, an "About this page" note, status labels, or any consulting or marketing language.

## How it should read

- Short, simple sentences. No em dashes. No jargon. No selling.
- Say what was found and stop.
- When shortening, do not change a number, add a claim, or drop a limit that matters.
- Never invent a feeling, a memory or an opinion for the author. If a line needs one, flag it.
- Give a public link for every outside number, and open it to check that the number is there.

## How it should look

- One object per picture, cut out from its background, that a reader recognizes at a glance.
- Only the site's colors: navy ink on pale blue, with the paler blues for everything secondary.
- Chart titles are plain statements. Labels sit next to the data. Captions give the unit and anything a reader could misread.
- Check at 1360 and 390 pixels wide, in Chrome and Safari: no label collisions, no cut-off names, no sideways scrolling.

## Format

    ---
    title: The topic, in plain words
    slug: short-name
    date: 2026-01-31
    type: Article
    topic: Defense
    picture: list.png
    summary: One line for link previews. It does not show on the Work list.
    tool: /address/ (only for a tool people can open)
    ---

    Opening paragraphs, then one chart if it helps. Cite sources like this [1].

    ## Section heading

    Text with *italics*, [links](https://example.com) and [links inside the site](/about).

    ## What to keep in mind

    - One limit on each line.

    1. Publication, [Article title](https://example.com), Month Year

A numbered source list always goes last. Leave it out if the page has none.

## Pictures

    ![Description for screen readers](tank.png) Caption, with the photo credit and license.

Put the files in `assets/SLUG/` next to the draft. Building copies them to `assets/briefs/SLUG/`. The first picture before any section heading becomes the opening picture. `picture` in the header is the small one for the Work list. It shows at 104 by 72 pixels, so save it about 400 pixels wide.

Use photos in the public domain or under a license that allows changes, and make them with:

    python3 tools/halftone.py photo.jpg out.png --cutout --width 1400

`--cutout` removes the background (needs `pip install rembg onnxruntime`). Leave it off to print the whole photo.

## Recordings

    ![What happens in the recording, for screen readers](recording.mp4) Caption.

Use a silent recording for a tool, about 30 seconds long. `recording.jpg` is the still shown first. `recording-phone.mp4` and `recording-phone.jpg` are an optional closer crop for phones. It plays while on screen, and stays still for people who ask for less motion.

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

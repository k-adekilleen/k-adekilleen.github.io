# Research briefs

Each page in `briefs/` is built from one text file. The repo is public, so keep the draft outside it until the page is approved.

## Steps

1. Collect the notes, data and links for the topic.
2. Write the draft in the format below. Put anything unconfirmed in double brackets, like `[[find a source for this price]]`. It shows up highlighted in the preview.
3. Preview: `python3 tools/build_brief.py DRAFT.md --preview /tmp/preview`
4. Edit until the page is approved and every `CHECK:` line is gone.
5. Publish: `python3 tools/build_brief.py DRAFT.md --publish`. This writes the page and updates the Projects list and sitemap. It stops if a flag is still open, a source has no link, or a citation doesn't match the source list.
6. Open a pull request. The page goes live when it is merged.

To change a published page, edit its draft and publish again.

## What goes in a brief

- A title that states the finding, not the topic.
- An opening of two short paragraphs (the question, then the answer) and the most important chart.
- Three or four sections of two to four short paragraphs, with a chart wherever the numbers carry the point.
- Margin notes: Method, Biggest caveat, Full paper.
- A public, linked source for every outside number.

Aim for 400 to 700 words.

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

## Charts

A chart is a block that starts with ` ```chart ` and holds JSON. Every chart needs `type`, `title` and `caption`.

| Type | Use it for | Each row has |
| --- | --- | --- |
| `range` | low to high estimates | `label`, `text`, `from`, `to` |
| `bars` | comparing amounts | `label`, `text`, `value` |
| `pairs` | two values per item (add `key`: two names) | `label`, `text`, `a`, `b` |
| `scatter` | two measures for many items | `points` with `label`, `x`, `y`, plus `show`, `side` and `minor` for name labels |

`axis` holds `min`, `max`, `ticks` as `[value, "label"]` pairs, and `"log": true` for a log scale. A scatter chart uses `x` and `y` in place of `axis`, each with a `name`, and needs `alt` text.

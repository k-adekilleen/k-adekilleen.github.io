# Topic pages

The Research page shows three ongoing topics: Space (`space.html`), Defense (`defense.html`) and F1 (`f1.html`). Each is a page of charts with almost no writing.

## How they are built

- `topics/data/NAME.js` holds the numbers and says where they come from. Most updates only change this file.
- `topics/NAME.js` draws that page's charts, using the helpers in `topics/charts.js`.
- `topics/topics.css` holds the layout and the colors of the bands.
- After changing a script or stylesheet, raise its `?v=` number in the page so browsers load the new copy.

Pictures arrive as text characters and turn into prints. After adding or changing one, give its `<img>` an empty `data-cells=""`, add it to `ROWS` in `tools/cells.py` and run `python3 tools/cells.py`. The column, helmet, lighthouse and ship are made by the scripts in `tools/pictures/`.

The repo is public. Keep drafts and unapproved pages outside it, and preview changes before they are merged.

## Rules

- Charts, not articles. Text is limited to a title, one line on how to read it, a key and a source line.
- Titles read like figure titles in a paper: what is measured, for whom, over what years, and the unit or scale. No clever or vague titles.
- The first chart is always one people can explore.
- Vermilion marks the chosen or main data and links. Pictures are printed in navy and silver.
- One recognizable object per picture, always sharp.
- Every number comes from a source that was opened and checked. Name it under the chart.
- Check at 390, 768, 1360 and 1920 pixels wide: no overlapping labels and no sideways scrolling.

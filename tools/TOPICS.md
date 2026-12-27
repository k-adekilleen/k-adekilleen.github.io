# Topic pages

The Work page shows three ongoing topics: Space (`space.html`), Modern war (`modern-war.html`) and Formula 1 (`f1.html`). Each is a page of charts with almost no writing.

## How they are built

- `topics/data/NAME.js` holds the numbers and says where they come from. Most updates only change this file.
- `topics/NAME.js` draws that page's charts, using the helpers in `topics/charts.js`.
- `topics/topics.css` holds the layout and the colors of the bands.
- After changing a script or stylesheet, raise its `?v=` number in the page so browsers load the new copy.

The repo is public. Keep drafts and unapproved pages outside it, and preview changes before they are merged.

## Rules

- Charts, not articles. Text is limited to a short title, a unit or key, and a source line.
- The first chart is always one people can explore.
- Vermilion marks the chosen or main data and links. Pictures are printed in navy and silver.
- One recognizable object per picture, always sharp.
- Every number comes from a source that was opened and checked. Name it under the chart.
- Check at 390, 768, 1360 and 1920 pixels wide: no overlapping labels and no sideways scrolling.

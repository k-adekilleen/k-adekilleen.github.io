// Small helpers shared by the topic pages. Charts are plain SVG, redrawn when their width changes.
const $ = (sel, root = document) => root.querySelector(sel);
const MINUS = '\u2212';
const comma = (n) => n.toLocaleString('en-US');
const signed = (v, digits) => (v < 0 ? MINUS : '+') + Math.abs(v).toFixed(digits);

const svgEl = (tag, attrs = {}, text) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    if (text !== undefined) node.textContent = text;
    return node;
};
const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
};

// Calls draw(pen, width) now and again whenever the box changes width. Returns the redraw function.
// draw returns the height it used.
function chart(box, label, draw) {
    box = typeof box === 'string' ? $(box) : box;
    box.classList.add('chart');
    let last = 0;
    const redraw = () => {
        const w = Math.round(box.clientWidth);
        if (!w) return;
        last = w;
        const svg = svgEl('svg', { role: 'img', 'aria-label': typeof label === 'function' ? label() : label });
        const add = (tag, attrs, text) => svg.appendChild(svgEl(tag, attrs, text));
        const pen = {
            svg, add,
            line: (x1, y1, x2, y2, cls = 'grid') => add('line', { x1, y1, x2, y2, class: cls }),
            text: (x, y, s, attrs = {}) => add('text', { x, y, ...attrs }, s),
            path: (d, attrs) => add('path', { d, ...attrs }),
            // Many dots as one path: zero-length strokes with round ends.
            dots: (points, r, color = 'var(--fg)') => points.length && add('path', {
                d: points.map(([x, y]) => `M${x.toFixed(1)} ${y.toFixed(1)}h0`).join(''),
                class: 'dots', stroke: color, 'stroke-width': (2 * r).toFixed(2),
            }),
        };
        const h = Math.round(draw(pen, w));
        svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
        box.replaceChildren(svg);
    };
    new ResizeObserver(() => { if (Math.round(box.clientWidth) !== last) redraw(); }).observe(box);
    redraw();
    return redraw;
}

const polyline = (points) => 'M' + points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');

// Horizontal bars with the name above each bar and the figure at its end.
// at(value) gives the bar's length from 0 to 1; ticks are [value, label] pairs.
function bars(box, label, rows, at, ticks) {
    chart(box, label, (pen, w) => {
        const phone = w < 640, gap = phone ? 84 : 92, base = gap * rows.length, h = base + 24;
        const x = (v) => at(v) * (w - (phone ? 112 : 190));
        const every = phone && ticks.length > 4 ? 2 : 1;
        ticks.forEach(([v, s], i) => {
            if (i) pen.line(x(v), 0, x(v), base);
            if (i % every === 0) pen.text(x(v), h - 4, s, { 'text-anchor': x(v) ? 'middle' : 'start' });
        });
        rows.forEach((r, i) => {
            const y = gap * i + 34, tall = phone ? 30 : 38;
            pen.text(0, y - 11, r.name, { class: 'strong halo' });
            pen.add('rect', { x: 0, y, width: x(r.value), height: tall, fill: r.color || 'var(--mark)' });
            pen.text(x(r.value) + 12, y + tall / 2 + (phone ? 7 : 10), r.text, { class: 'big halo', style: `font-size: ${phone ? 21 : 32}px` });
        });
        return h;
    });
}

// A row or column of buttons where one is always chosen.
function picker(box, names, onPick, start = 0) {
    box = typeof box === 'string' ? $(box) : box;
    const buttons = names.map((name, i) => {
        const b = el('button', { type: 'button', textContent: name });
        b.addEventListener('click', () => choose(i));
        box.append(b);
        return b;
    });
    const choose = (i) => {
        buttons.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
        reveal(i, 'smooth');
        onPick(i);
    };
    // On phones the row scrolls sideways, so bring the chosen button into view.
    const reveal = (i, behavior) => box.scrollTo({ left: buttons[i].offsetLeft - box.offsetLeft - 24, behavior });
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', k === start));
    if (start) reveal(start, 'instant');
    return choose;
}

// Shows a vertical line and a label at the nearest step while the pointer is over a chart.
function readout(pen, { left, right, top, bottom, steps, label }) {
    const group = pen.add('g', { class: 'tip', visibility: 'hidden' });
    const rule = group.appendChild(svgEl('line', { y1: top, y2: bottom, stroke: 'var(--fg)' }));
    const text = group.appendChild(svgEl('text', { y: top + 12, class: 'strong halo' }));
    const area = pen.add('rect', { x: left, y: top, width: right - left, height: bottom - top, fill: 'transparent' });
    area.addEventListener('pointermove', (e) => {
        const box = area.getBoundingClientRect();
        const i = Math.max(0, Math.min(steps - 1, Math.round((e.clientX - box.left) / box.width * (steps - 1))));
        const x = left + i / (steps - 1) * (right - left);
        const flip = x > (left + right) / 2;
        rule.setAttribute('x1', x); rule.setAttribute('x2', x);
        text.setAttribute('x', x + (flip ? -8 : 8));
        text.setAttribute('text-anchor', flip ? 'end' : 'start');
        text.textContent = label(i);
        group.setAttribute('visibility', 'visible');
    });
    area.addEventListener('pointerleave', () => group.setAttribute('visibility', 'hidden'));
}

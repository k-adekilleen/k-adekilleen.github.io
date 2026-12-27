(() => {
    const { matchups, prices, ships, places } = DATA;

    // Opening: how many of the cheap thing the expensive thing would buy
    let match = matchups[0];
    const field = chart('#field', () => `${comma(match.count)} dots, one for each ${match.small[0]} the price of one ${match.big[0]} would buy`, (pen, w) => {
        const phone = w < 640;
        const cols = { 7680: phone ? 80 : 160, 1050: phone ? 35 : 75, 260: phone ? 20 : 40 }[match.count];
        const s = w / cols, at = (i, c) => [(i % c + .5) * s, (Math.floor(i / c) + .5) * s];
        pen.dots(Array.from({ length: match.count }, (_, i) => at(i, cols)), s * .32, 'var(--mid)');
        pen.dots(Array.from({ length: match.sent }, (_, i) => at(i, 8)), s * .42, 'var(--mark)');
        return Math.ceil(match.count / cols) * s;
    });
    const showMatch = (i) => {
        match = matchups[i];
        $('#big-price').textContent = match.big[1]; $('#big-name').textContent = match.big[0];
        $('#small-price').textContent = match.small[1]; $('#small-name').textContent = match.small[0];
        $('#count').textContent = comma(match.count);
        $('#count-name').textContent = `${match.small[0]}s at equal cost`;
        const sent = $('#sent');
        sent.hidden = !match.sent; sent.textContent = match.label;
        $('#match-source').textContent = 'Sources: ' + match.source;
        field();
    };
    picker('#matchups', matchups.map((m) => m.tab), showMatch);
    showMatch(0);

    // What things cost: pick one, see what the same money buys
    let item = prices[4];
    const short = (n) => n >= 1e6 ? +(n / 1e6).toPrecision(3) + 'M' : n >= 1e5 ? Math.round(n / 1e3) + 'K' : comma(Math.round(n));
    const buys = (a, b) => {
        const r = a / b;
        if (r >= 10) return short(r);
        if (r >= 1) return String(+r.toFixed(1));
        return '1/' + (r < .1 ? short(1 / r) : +(1 / r).toFixed(1));
    };
    const ladder = chart('#ladder', () => `Prices on a log scale. One ${item.name} costs ${item.text}.`, (pen, w) => {
        const phone = w < 640, h = phone ? 470 : 460, base = h - 28, gap = (h - 34) / prices.length;
        const x = (v) => (Math.log10(v) - 2.3) / 6.8 * (w - (phone ? 76 : 190));
        [[1e3, '$1K'], [1e4, '$10K'], [1e5, '$100K'], [1e6, '$1M'], [1e7, '$10M'], [1e8, '$100M']].forEach(([v, s], i) => {
            if (phone && i % 2 === 0) return;
            pen.line(x(v), 0, x(v), base);
            pen.text(x(v), h - 6, s, { 'text-anchor': 'middle' });
        });
        const px = x(item.usd);
        pen.add('line', { x1: px, x2: px, y1: 0, y2: base, stroke: 'var(--mark)', 'stroke-width': 1.5 });
        prices.forEach((p, i) => {
            const y = gap * (i + (phone ? .68 : .5)), chosen = p === item;
            pen.add('line', { x1: px, x2: x(p.usd), y1: y, y2: y, stroke: 'var(--mid)', 'stroke-width': phone ? 6 : 10 });
            pen.dots([[x(p.usd), y]], phone ? 6 : 8, chosen ? 'var(--mark)' : 'var(--fg)');
            const cheap = p.usd < 3e6;
            if (phone) pen.text(0, y - 14, p.name, { class: 'strong halo', style: 'font-size: 13px' });
            else pen.text(x(p.usd) + (cheap ? -6 : 6), y - 16, p.name, { class: 'strong halo', 'text-anchor': cheap ? 'start' : 'end' });
            pen.text(w, y + 8, buys(item.usd, p.usd), { class: 'big', 'text-anchor': 'end', style: `font-size: ${phone ? 22 : 30}px` });
        });
        return h;
    });
    const showItem = (i) => {
        item = prices[i];
        $('#item').textContent = item.name;
        $('#item-price').textContent = item.text;
        ladder();
    };
    picker('#prices', prices.map((p) => p.name), showItem, 4);
    showItem(4);

    // One dot per 1,000 drones
    [['#drones-ukraine', 3000, 'var(--mark)', 'Ukraine'], ['#drones-russia', 2000, 'var(--mid)', 'Russia']].forEach(([id, n, color, who]) => {
        chart(id, `${who}, ${n / 1000} million drones`, (pen, w) => {
            const cols = w < 500 ? 60 : 75, s = w / cols;
            pen.dots(Array.from({ length: n }, (_, i) => [(i % cols + .5) * s, (Math.floor(i / cols) + .5) * s]), s * .32, color);
            return Math.ceil(n / cols) * s;
        });
    });

    // Ships, drawn to one scale and linked to the map. Outlines are simplified, as fractions of ship length.
    const HULL = [[0, .055], [.02, 0], [.93, 0], [1, .085], [.8, .065]];
    const SHAPES = {
        'Submarine': [[0, .03], [.06, .075], [.42, .085], [.44, .17], [.58, .17], [.59, .085], [.9, .08], [.98, .05], [1, .02], [.95, 0], [.08, 0]],
        'Cruiser': [...HULL, [.7, .065], [.69, .12], [.62, .12], [.61, .2], [.58, .2], [.57, .13], [.5, .13], [.49, .09], [.45, .09], [.44, .17], [.41, .17], [.4, .09], [.26, .09], [.25, .12], [.18, .12], [.17, .055]],
        'Landing ship': [...HULL, [.6, .06], [.56, .06], [.55, .09], [.38, .09], [.37, .15], [.32, .15], [.31, .22], [.295, .22], [.29, .15], [.16, .15], [.15, .055]],
        'Patrol ship': [...HULL, [.7, .065], [.67, .13], [.6, .13], [.57, .24], [.54, .24], [.52, .14], [.3, .12], [.29, .055]],
        'Missile boat': [...HULL, [.68, .065], [.66, .14], [.56, .15], [.54, .27], [.51, .27], [.49, .15], [.36, .13], [.35, .08], [.14, .08], [.13, .055]],
    };
    const list = $('#ships'), map = $('#sea');
    places.forEach((p) => {
        const s = el('span', { className: 'place', textContent: p.name });
        s.style.left = p.x + '%'; s.style.top = p.y + '%';
        map.append(s);
    });
    const pairs = ships.map((s, i) => {
        const L = s.metres * 2.2, shape = SHAPES[s.type], H = Math.max(...shape.map((p) => p[1])) * L + 3;
        const svg = svgEl('svg', { viewBox: `0 0 ${L + 4} ${H}`, 'aria-hidden': 'true' });
        svg.style.width = s.metres / 186.4 * 78 + '%';
        svg.append(svgEl('path', { d: polyline(shape.map(([a, b]) => [2 + a * L, H - 1.5 - b * L])) + 'Z', 'stroke-linejoin': 'round' }));
        const cls = s.by === 'Missile' ? 'missile' : '';
        const row = el('button', { type: 'button', className: cls }, svg, el('span', { textContent: s.name }));
        const dot = el('button', { type: 'button', className: cls });
        row.setAttribute('aria-label', `${s.name}, ${s.type}, ${s.hit}`);
        dot.setAttribute('aria-label', `${s.name} on the map`);
        dot.style.left = s.x + '%'; dot.style.top = s.y + '%';
        [row, dot].forEach((b) => b.addEventListener('click', () => showShip(i)));
        list.append(row); map.append(dot);
        return [row, dot];
    });
    const showShip = (i) => {
        const s = ships[i];
        pairs.forEach((p, k) => p.forEach((b) => b.setAttribute('aria-pressed', k === i)));
        $('#ship').textContent = s.name;
        $('#ship-type').textContent = s.type;
        $('#ship-length').textContent = (s.length || s.metres) + ' m';
        $('#ship-hit').textContent = s.hit;
    };
    showShip(0);
})();

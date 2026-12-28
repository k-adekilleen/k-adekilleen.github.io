(() => {
    const YEAR0 = 1957;
    const { launched, countries, lowOrbit, breakups, sizes } = DATA;
    const sum = (list) => list.reduce((a, b) => a + b, 0);
    const running = (list) => { let t = 0; return list.map((v) => (t += v)); };
    countries.forEach((c) => {
        c.share = c.launched.map((v, i) => v / launched[i]);
        c.total = running(c.launched);
    });
    let now = countries[0];

    // Opening: one country at a time
    const share = chart('#share', () => `Share of all objects launched each year by ${now.name}, 1957 to 2025`, (pen, w) => {
        const phone = w < 500, h = phone ? 250 : 340, left = 46, base = h - 30;
        const x = (i) => left + i / 68 * (w - left), y = (v) => base - v * (h - 44);
        [0, .25, .5, .75, 1].forEach((v) => {
            pen.line(left, y(v), w, y(v));
            pen.text(left - 8, y(v) + 4, v * 100 + '%', { 'text-anchor': 'end' });
        });
        (phone ? [1960, 1990, 2020] : [1960, 1980, 2000, 2020]).forEach((yr) => pen.text(x(yr - YEAR0), h - 8, yr, { 'text-anchor': 'middle' }));
        const line = (c) => polyline(c.share.map((v, i) => [x(i), y(v)]));
        pen.path(`${line(now)}L${w} ${base}L${left} ${base}Z`, { fill: 'var(--mark)' });
        countries.slice(0, 3).forEach((c) => c !== now && pen.path(line(c), { class: 'quiet' }));
        readout(pen, { left, right: w, top: y(1), bottom: base, steps: 69, label: (i) => `${YEAR0 + i}: ${Math.round(now.share[i] * 100)}%, ${comma(now.launched[i])} of ${comma(launched[i])}` });
        return h;
    });

    const total = chart('#total', () => `Objects launched by ${now.name} since 1957, running total, log scale`, (pen, w) => {
        const h = w < 500 ? 300 : 340, left = 46, base = h - 30;
        const x = (i) => left + i / 68 * (w - left), y = (v) => base - Math.log10(v) / 4.2 * (h - 44);
        [1, 10, 100, 1000, 10000].forEach((v) => {
            pen.line(left, y(v), w, y(v));
            pen.text(left - 8, y(v) + 4, comma(v), { 'text-anchor': 'end' });
        });
        [1960, 1990, 2020].forEach((yr) => pen.text(x(yr - YEAR0), h - 8, yr, { 'text-anchor': 'middle' }));
        const line = (c) => polyline(c.total.map((v, i) => [x(i), v]).filter((p) => p[1]).map(([a, v]) => [a, y(v)]));
        countries.forEach((c) => c !== now && pen.path(line(c), { class: 'quiet' }));
        pen.path(line(now), { fill: 'none', stroke: 'var(--mark)', 'stroke-width': 3.5, 'stroke-linejoin': 'round' });
        readout(pen, { left, right: w, top: 0, bottom: base, steps: 69, label: (i) => `${YEAR0 + i}: ${comma(now.total[i])}` });
        return h;
    });

    const DECADES = [['1957 to 1969', 0, 13], ...[1970, 1980, 1990, 2000, 2010, 2020].map((y) => [y + 's', y - YEAR0, y - YEAR0 + 10])];
    const decades = chart('#decades', () => `Objects launched by ${now.name} in each decade, log scale`, (pen, w) => {
        const h = w < 500 ? 300 : 340, left = 104, base = h - 40;
        const x = (v) => left + Math.log10(v) / 4.2 * (w - left - 8);
        [1, 10, 100, 1000, 10000].forEach((v) => {
            pen.line(x(v), 0, x(v), base);
            pen.text(x(v), h - 20, comma(v), { 'text-anchor': 'middle' });
        });
        DECADES.forEach(([name, a, b], i) => {
            const y = base / 7 * (i + .5), count = (c) => sum(c.launched.slice(a, b));
            pen.text(0, y + 5, name);
            pen.dots(countries.filter((c) => c !== now && count(c)).map((c) => [x(count(c)), y]), 3, 'var(--mid)');
            if (count(now)) {
                pen.dots([[x(count(now)), y]], 7, 'var(--mark)');
                pen.svg.lastChild.append(svgEl('title', {}, `${now.name}, ${name}: ${comma(count(now))}`));
            }
        });
        return h;
    });

    const show = (i) => {
        now = countries[i];
        const last = now.share[68];
        $('#country').textContent = now.name;
        $('#since').textContent = comma(now.total[68]);
        $('#latest').textContent = comma(now.launched[68]);
        $('#latest-share').textContent = last < .01 ? 'Under 1%' : Math.round(last * 100) + '%';
        share(); total(); decades();
    };
    picker('#countries', countries.map((c) => c.name), show);
    show(0);

    // Satellites in low orbit
    chart('#low-orbit', 'Satellites in low orbit at the end of each year, rising from 1 in 1958 to 14,508 in 2025', (pen, w) => {
        const phone = w < 640, h = phone ? 300 : Math.min(660, w * .5), base = h - 28, top = 24;
        const x = (i) => i / 67 * w, y = (v) => base - v / 14508 * (base - top);
        pen.path(`M0 ${base}L${polyline(lowOrbit.map((v, i) => [x(i), y(v)])).slice(1)}L${w} ${base}Z`, { fill: 'var(--mark)' });
        const at = (yr, anchor) => pen.text(x(yr - 1958), h - 6, yr, { 'text-anchor': anchor });
        at(1958, 'start'); at(2025, 'end'); (phone ? [1990] : [1980, 2000]).forEach((yr) => at(yr, 'middle'));
        (phone ? [1990] : [1990, 2015]).forEach((yr) => {
            const v = lowOrbit[yr - 1958];
            pen.text(x(yr - 1958), y(v) - 12, comma(v), { 'text-anchor': 'middle', class: 'big', style: `font-size: ${phone ? 22 : 28}px` });
        });
        pen.text(w - (phone ? 30 : 48), top + (phone ? 12 : 16), '14,508', { 'text-anchor': 'end', class: 'big', style: `font-size: ${phone ? 26 : 44}px` });
        return h;
    });

    // Who runs them: 100 satellites, 64 of them SpaceX
    chart('#owners', '100 satellites, 64 of them run by SpaceX', (pen, w) => {
        const cols = w < 640 ? 10 : 25, s = w / cols;
        for (let i = 0; i < 100; i++) {
            pen.path('M2 11h8v8H2zM20 11h8v8h-8zM12 9h6v12h-6zM10 14.2h2v1.6h-2zM18 14.2h2v1.6h-2z', {
                transform: `translate(${(i % cols) * s} ${Math.floor(i / cols) * s}) scale(${s / 30})`,
                fill: i < 64 ? 'var(--mark)' : 'var(--mid)',
            });
        }
        return s * 100 / cols;
    });

    // Breakups: one dot for every five pieces, packed as a sunflower
    const BIGGEST = breakups[0].total / 5;
    breakups.forEach((b, i) => {
        const box = el('div');
        $('#breakups').append(el('div', {}, box, el('p', { textContent: b.name }, el('small', { textContent: b.what }), el('small', { textContent: `${comma(b.left)} of ${comma(b.total)} still in orbit` }))));
        chart(box, `${b.name}: ${comma(b.total)} pieces, ${comma(b.left)} still in orbit`, (pen, w) => {
            const perRow = innerWidth <= 700 ? 2 : 5, tallest = breakups[Math.floor(i / perRow) * perRow].total / 5;
            const k = w / 2 * .98 / Math.sqrt(BIGGEST), h = 2 * k * Math.sqrt(tallest) + 6;
            const points = Array.from({ length: Math.round(b.total / 5) }, (_, n) => {
                const r = k * Math.sqrt(n + .5), a = n * 2.399963;
                return [w / 2 + r * Math.cos(a), h / 2 + r * Math.sin(a)];
            });
            const left = Math.max(1, Math.round(b.left / 5));
            pen.dots(points.slice(left), k * .36, 'var(--mid)');
            pen.dots(points.slice(0, left), k * .36, 'var(--mark)');
            return h;
        });
    });

    // Estimated objects in orbit by size. Circle areas are in true proportion to the counts.
    chart('#sizes', 'Estimated objects in orbit: ' + sizes.map((s) => `${s.text} ${s.name.toLowerCase()}`).join(', '), (pen, w) => {
        const phone = w < 640, most = sizes[2].value, big = phone ? w * .4 : Math.min(230, w * .2), mid = big + 8;
        const radius = (s) => big * Math.sqrt(s.value / most);
        const label = (s, x, y, color) => {
            pen.text(x, y, s.text, { 'text-anchor': 'middle', class: 'big', style: `fill: ${color}; font-size: ${phone ? 26 : 44}px` });
            pen.text(x, y + (phone ? 20 : 26), s.name, { 'text-anchor': 'middle', class: 'strong', style: `fill: ${color}; font-size: ${phone ? 13 : 15}px` });
        };
        const top = phone ? 96 : 0;
        const spots = phone ? [[w * .2, 20], [w * .72, 20], [w / 2, top + mid]] : [[w * .1, mid], [w * .38, mid], [w - big - 2, mid]];
        sizes.forEach((s, i) => {
            const [x, y] = spots[i];
            pen.add('circle', { cx: x, cy: y, r: radius(s), fill: 'var(--mark)' });
            if (i < 2) label(s, x, y + (phone ? 46 : 76), 'var(--fg)');
            else label(s, x, y + 4, 'var(--on)');
        });
        return top + mid + big + 2;
    });
})();

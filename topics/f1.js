(() => {
    const { drivers, versions, pairs2026 } = DATA;
    const LAP = 50;                       // one percent of a 5 km lap, in metres
    const paceAt = (i) => -1.15 + i * .01;
    const pct = (v) => signed(v, 2) + '%';
    let now = drivers[0];
    const color = (d, other = 'var(--fg)') => d === now ? 'var(--mark)' : other;
    let choose;

    const curve = chart('#pace-curve', () => `Pace of ${now.name} against the other 30 drivers`, (pen, w) => {
        const phone = w < 500, h = phone ? 260 : 330, base = h - 30;
        const x = (v) => (v + 1.15) / 2.3 * w;
        [[-1, MINUS + '1%'], [-.5, MINUS + '0.5%'], [0, 'Average'], [.5, '+0.5%'], [1, '+1%']].forEach(([v, s]) => {
            pen.line(x(v), 0, x(v), base);
            pen.text(x(v), h - 8, s, { 'text-anchor': 'middle' });
        });
        const line = (d) => polyline(d.curve.map((k, i) => [x(paceAt(i)), base - k / 1000 * (h - 60)]).filter((p, i) => d.curve[i] > 1));
        drivers.forEach((d) => d !== now && pen.path(line(d), { class: 'quiet', style: 'stroke-width: 1' }));
        pen.path(line(now) + 'Z', { fill: 'var(--mark)' });
        return h;
    });

    const scatter = chart('#quali-race', () => `Qualifying pace against race pace for 31 drivers. ${now.name}: ${pct(now.quali)} in qualifying, ${pct(now.race)} in races.`, (pen, w) => {
        const h = w < 500 ? 342 : 380, l = 46, b = 40, pad = 14, lo = -.7, hi = 1;
        const x = (v) => l + (v - lo) / (hi - lo) * (w - l - pad), y = (v) => h - b - (v - lo) / (hi - lo) * (h - b - pad);
        [[-.5, MINUS + '0.5%'], [0, '0'], [.5, '+0.5%']].forEach(([v, s]) => {
            pen.line(x(v), pad, x(v), h - b); pen.line(l, y(v), w - pad, y(v));
            pen.text(x(v), h - b + 18, s, { 'text-anchor': 'middle' });
            pen.text(l - 6, y(v) + 4, s, { 'text-anchor': 'end' });
        });
        pen.text(w - pad, h - 4, 'Qualifying', { 'text-anchor': 'end' });
        pen.text(l + 4, pad + 10, 'Race');
        pen.line(x(lo), y(lo), x(hi), y(hi), 'quiet');
        pen.dots(drivers.filter((d) => d !== now).map((d) => [x(d.quali), y(d.race)]), 5, 'var(--mid)');
        pen.dots([[x(now.quali), y(now.race)]], 9, 'var(--mark)');
        const tip = pen.text(0, 0, '', { class: 'strong halo tip' });
        drivers.forEach((d, i) => {
            const dot = pen.add('circle', { cx: x(d.quali), cy: y(d.race), r: 9, class: 'hit' });
            const left = x(d.quali) > w * .7;
            dot.addEventListener('pointerenter', () => {
                tip.setAttribute('x', x(d.quali) + (left ? -14 : 14)); tip.setAttribute('y', y(d.race) + 5);
                tip.setAttribute('text-anchor', left ? 'end' : 'start'); tip.textContent = d.name;
            });
            dot.addEventListener('pointerleave', () => { tip.textContent = ''; });
            dot.addEventListener('click', () => choose(i));
        });
        return h;
    });

    const checks = chart('#versions', () => `${now.name} in nine versions of the model: ${now.runs.map(pct).join(', ')}`, (pen, w) => {
        const h = w < 500 ? 342 : 380, l = w < 500 ? 168 : 182, base = h - 40;
        const x = (v) => l + (v + 1.05) / 2.15 * (w - l - 6);
        [[-1, MINUS + '1%'], [0, '0'], [1, '+1%']].forEach(([v, s]) => {
            pen.line(x(v), 0, x(v), base);
            pen.text(x(v), h - 22, s, { 'text-anchor': 'middle' });
        });
        versions.forEach((name, i) => {
            const y = base / 9 * (i + .5);
            pen.text(0, y + 5, name);
            pen.dots(drivers.filter((d) => d !== now).map((d) => [x(d.runs[i]), y]), 2.5, 'var(--mid)');
            pen.dots([[x(now.runs[i]), y]], 7, 'var(--mark)');
        });
        return h;
    });

    // One lap in the same car: every driver's average gap after 5 km, with cars to scale
    const CAR = 'M0 3h5v14H0zM50 1h6v18h-6zM5 8l8-3h14l10 3h13v4H37l-10 3H13l-8-3zM7 0h9v5H7zM7 15h9v5H7zM38 1h8v4.5h-8zM38 14.5h8V19h-8z';
    const lap = chart('#lap', 'Cars on a track, spaced by average gap after one 5 km lap', (pen, w) => {
        const phone = w < 640, h = phone ? 1000 : 1060, base = h - 28, lane = (h - 34) / drivers.length;
        const x = (m) => (m + 42) / 86 * w;
        for (let m = -40; m <= 40; m += 10) {
            if (phone && m % 20) continue;
            pen.line(x(m), 0, x(m), base);
            pen.text(Math.min(Math.max(x(m), 16), w - 18), h - 6, m ? `${m < 0 ? MINUS : '+'}${Math.abs(m)} m` : '0 m', { 'text-anchor': 'middle' });
        }
        drivers.forEach((d, i) => {
            const m = d.pace * LAP, y = lane * (i + .5), s = Math.min((x(5.6) - x(0)) / 56, lane * .043);
            pen.path(CAR, { transform: `translate(${x(m) - 56 * s} ${y - 10 * s}) scale(${s})`, fill: color(d) });
            const before = m > -4;
            pen.text(before ? x(m) - 56 * s - 8 : x(m) + 8, y + 4.5, d.name, { class: 'strong', 'text-anchor': before ? 'end' : 'start', style: `font-size: ${phone ? 12 : 14}px` });
        });
        return h;
    });

    const ridges = chart('#ridges', 'Pace curves for all 31 drivers, fastest at the top', (pen, w) => {
        const phone = w < 640, h = phone ? 720 : 800, l = phone ? 96 : 150, r = phone ? 8 : 40, top = phone ? 70 : 120, bottom = 34;
        const x = (v) => l + (v + 1.15) / 2.3 * (w - l - r), gap = (h - top - bottom) / (drivers.length - 1), tall = gap * (phone ? 3.6 : 5.2);
        [[-1, MINUS + '1%'], [-.5, MINUS + '0.5%'], [0, 'Average'], [.5, '+0.5%'], [1, '+1%']].forEach(([v, s]) => {
            if (phone && Math.abs(v) === .5) return;
            pen.line(x(v), 20, x(v), h - bottom + 6);
            pen.text(x(v), h - 6, s, { 'text-anchor': 'middle' });
        });
        drivers.forEach((d, i) => {
            const y = top + i * gap;
            pen.path(polyline(d.curve.map((k, j) => [x(paceAt(j)), y - k / 1000 * tall])), {
                fill: color(d, 'var(--bg)'), stroke: 'var(--fg)', 'stroke-width': phone ? 1.2 : 1.6, 'stroke-linejoin': 'round',
            });
            pen.text(l - 10, y + 4, d.name, { 'text-anchor': 'end', style: `font-size: ${phone ? 12 : 14}px${d === now ? '; fill: var(--fg)' : ''}` });
        });
        return h;
    });

    choose = picker('#drivers', drivers.map((d) => d.name), (i) => show(i));
    const show = (i) => {
        now = drivers[i];
        const [a, b] = now.place;
        $('#driver').textContent = now.name;
        $('#pace').textContent = pct(now.pace);
        $('#place').textContent = a === b ? a : `${a} to ${b}`;
        $('#gap').textContent = `${Math.abs(Math.round(now.pace * LAP))} m ${now.pace >= 0 ? 'ahead' : 'behind'}`;
        [curve, scatter, checks, lap, ridges].forEach((draw) => draw());
    };
    show(0);

    chart('#season', 'Predicted and actual gaps between teammates in 2026 qualifying', (pen, w) => {
        const phone = w < 640, h = phone ? 620 : 560, l = phone ? 4 : 210, base = h - 28, gap = (h - 34) / pairs2026.length;
        const x = (v) => l + (v + .35) / 1.25 * (w - l - 10);
        [[-.3, MINUS + '0.3%'], [0, 'Level'], [.3, '+0.3%'], [.6, '+0.6%']].forEach(([v, s]) => {
            pen.line(x(v), 0, x(v), base);
            pen.text(Math.max(x(v), 20), h - 6, s, { 'text-anchor': 'middle' });
        });
        pairs2026.forEach((p, i) => {
            const y = gap * (i + (phone ? .68 : .5));
            pen.text(0, phone ? y - 13 : y + 5, p.pair, { class: 'strong halo', style: `font-size: ${phone ? 13 : 15}px` });
            pen.add('line', { x1: x(p.low), x2: x(p.high), y1: y, y2: y, stroke: 'var(--mid)', 'stroke-width': phone ? 6 : 8 });
            pen.add('circle', { cx: x(p.predicted), cy: y, r: 5, fill: 'var(--bg)', stroke: 'var(--fg)', 'stroke-width': 1.6 });
            pen.dots([[x(p.actual), y]], 7, 'var(--mark)');
        });
        return h;
    });
})();

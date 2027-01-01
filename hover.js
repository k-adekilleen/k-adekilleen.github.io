// The picture hover, on every print: characters follow the cursor, as the pictures arrived (main.js), then print themselves again.
// On top of that each object answers in its own way, set in KIND below. sea.js adds the lighthouse beam and the ship's wake.
// Pictures on Research can also turn into characters as a whole: research.js calls img.typed(0 or 1).
(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const RAMP = ' .,:;-=+*ox#%@', FONT = '"JetBrains Mono", Menlo, Consolas, monospace', INK = [20, 28, 69];
    const { min, max, floor, sin, cos, hypot, atan2, round, abs } = Math;
    const clamp = (v) => min(1, max(0, v)), ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
    const hash = (a, b) => { const s = sin(a * 127.1 + b * 311.7) * 43758.5453; return s - floor(s); };

    // All places are fractions of the picture. size: how wide the patch under the cursor is, in pixels or as a share of the height.
    // stream: where loosened characters go. rate per second, speed in picture widths per second, long in characters.
    const DRIFT = { rate: 34, long: [1, 1], float: true, speed: .1 };
    const KIND = {
        column: { flutes: 20 },                                                  // the patch runs along the grooves, each to its own length
        helmet: { crest: true },                                                 // a breeze, and the cursor brushes the hair
        lighthouse: { lamp: [.45, .178, .554, .232] },                           // the lamp lights up; the beam is in sea.js
        ship: { size: 46 },                                                      // gets under way, in sea.js
        t38: { size: 34, pad: .16, stream: { air: true, rate: 30, long: [5, 10], go: [-1, .138], speed: .3 } },    // air runs back over the skin; a few short wisps leave the trailing edges
        // no weight: characters drift away, the same on all three so that side stays calm
        satellite: { size: 38, pad: .24, stream: DRIFT }, tank: { size: 38, pad: .24, stream: DRIFT }, car: { size: 38, pad: .24, stream: DRIFT }
    };
    const CREST = [335 / 700, 610 / 1050], A0 = -.34, A1 = 2.52, LOCKS = 76;     // the helmet's crest: centre of its arc, its two ends, strands

    const attach = (img) => {
        const name = img.getAttribute('src').match(/([a-z0-9]+)\.(webp|png)/)[1], kind = KIND[name] || { size: 38 };   // a new picture gets the plain hover
        if (!img.dataset.cells) return;
        const [cols, rows, x0, y0, x1, y1, packed] = img.dataset.cells.split(' ').map((v, i) => i < 6 ? +v : v);
        const grid = packed.replace(/\((\d+)\)/g, (_, n) => '0'.repeat(+n)), cells = [], solid = new Map();
        for (let n = 0; n < grid.length; n++) {
            const v = parseInt(grid[n], 36), i = n % cols, j = floor(n / cols);
            if (!v) continue;
            const navy = (v >> 2) / 7, silver = (v & 3) / 3, dark = min(1, navy * 1.25), x = x0 + (i + .5) / cols * (x1 - x0), y = y0 + (j + .5) / rows * (y1 - y0);
            const c = { i, j, x, y, tone: navy * .92 + silver * .42 + .06, rgb: [128 - 108 * dark, 136 - 108 * dark, 176 - 107 * dark], h: hash(i, j), heat: 0, glow: 0, run: 0, k: false };
            c.lamp = !!kind.lamp && x > kind.lamp[0] && y > kind.lamp[1] && x < kind.lamp[2] && y < kind.lamp[3];
            // Which groove of the column it is in, and how far up and down the patch reaches there.
            if (kind.flutes) { const q = floor(Math.asin(max(-1, min(1, (x - .501) / (.204 + .033 * clamp((y - .212) / .788))))) * kind.flutes / 6.2832 + .5); c.long = y < .212 ? 1 : .85 + .75 * hash(q, 7); }
            cells.push(c); solid.set(j * 1000 + i, c);
        }

        const plate = img.classList.contains('plate'), host = plate ? img.offsetParent || img.parentElement : img.parentElement;
        const ratio = img.getAttribute('width') / img.getAttribute('height'), pad = kind.pad || .06;
        // Where the picture is drawn inside its box.
        const area = () => { const h = min(img.clientHeight, img.clientWidth / ratio), w = h * ratio; return { x: img.offsetLeft + img.clientWidth - w, y: img.offsetTop + img.clientHeight - h, w, h }; };
        let hit = host;
        if (plate) { hit = document.createElement('div'); hit.className = 'plate-hit'; host.append(hit); }
        const place = () => { if (!plate) return; const a = area(); Object.assign(hit.style, { left: a.x + x0 * a.w + 'px', top: a.y + y0 * a.h + 'px', width: (x1 - x0) * a.w + 'px', height: (min(y1, .95) - y0) * a.h + 'px' }); };

        let cv = null, ctx, sheet, at = null, soft = null, on = false, lit = 0, all = 0, goal = 0, clock = 0, last = 0, frame = 0, timer = 0;
        const close = () => { if (cv) cv.remove(); cv = null; sheet = null; host.classList.remove('is-typed'); };
        const open = () => {
            const a = area(), d = min(devicePixelRatio || 1, 2), p = a.w * pad;
            cv = document.createElement('canvas'); cv.className = 'typed'; cv.setAttribute('aria-hidden', 'true');
            cv.width = round((a.w + 2 * p) * d); cv.height = round((a.h + 2 * p) * d);
            // Pictures that change width while you point (Research) carry the canvas along.
            const box = plate ? [a.x - p, a.y - p, a.w + 2 * p, a.h + 2 * p].map((v) => v + 'px') : [-pad * 100, -p / a.h * 100, 100 + pad * 200, 100 + p / a.h * 200].map((v) => v + '%');
            Object.assign(cv.style, { left: box[0], top: box[1], width: box[2], height: box[3], opacity: getComputedStyle(img).opacity });
            ctx = cv.getContext('2d'); ctx.imageSmoothingQuality = 'high'; Object.assign(cv, { a, d, p });
            host.append(cv); host.classList.add('is-typed');
        };

        // Loosened characters, moving over the same grid the picture is typed on.
        const s = kind.stream, runs = new Map(); let drops = [], due = 0, made = 0;
        // In the air: how far back and how far across the flow each character sits, and which ones have nothing behind them.
        const aft = [];
        if (s && s.air) {
            const cw = (x1 - x0) / cols, cell = (y1 - y0) / rows / ratio / cw;                            // a cell's height in cell widths
            for (const c of cells) {
                c.back = c.i * s.go[0] + c.j * cell * s.go[1]; c.lane = floor((c.j * cell * -s.go[0] + c.i * s.go[1]) / cell + .5);
                let open = true;
                for (let q = 1; q < 7 && open; q++) open = !solid.has(floor(c.j + .5 + q * s.go[1] / cell) * 1000 + c.i - q);
                if (open) aft.push(c);
            }
        }
        const pour = (dt, a) => {
            const H = a.h / a.w, reach = (kind.size || .125 * a.h) / a.w;
            if (on && at && !still && all < .1) for (due += dt * s.rate; due > 1; due--) {
                const n = ++made, long = round(s.long[0] + (s.long[1] - s.long[0]) * hash(n, 4));
                let x = at[0] + (hash(n, 1) - .5) * 1.5 * reach, y = at[1] + (hash(n, 2) - .5) * 1.5 * reach / H;
                if (s.air) { const c = aft[floor(hash(n, 1) * aft.length)]; if (abs(c.y - at[1] - (at[0] - c.x) * s.go[1] / H) * H > reach * 1.5) continue; x = c.x; y = c.y; }   // only behind where you point
                if (!solid.has(floor((y - y0) / (y1 - y0) * rows) * 1000 + floor((x - x0) / (x1 - x0) * cols))) continue;
                const q = hash(n, 5) * 6.283, go = s.float ? [cos(q), sin(q)] : s.go;
                drops.push({ x, y, go, v: s.speed * (.7 + .6 * hash(n, 3)), long, age: 0 });
            }
            runs.clear();
            const cw = (x1 - x0) / cols, mark = (x, y, k) => { const i = floor((x - x0) / (x1 - x0) * cols), j = floor((y - y0) / (y1 - y0) * rows), id = (j + 400) * 2000 + i + 400, was = runs.get(id); if (!was || was.k < k) runs.set(id, { i, j, k }); };
            drops = drops.filter((p) => {
                p.age += dt;
                p.x += p.go[0] * p.v * dt; p.y += p.go[1] * p.v * dt / H;
                const life = s.float ? 2.6 : .45, fade = clamp((life - p.age) / (life * .5));
                for (let q = 0; q < p.long; q++) mark(p.x - p.go[0] * q * cw, p.y - p.go[1] * q * cw / H, fade * (s.air ? .62 : 1) * (1 - q / p.long * .75));
                return p.age < life;
            });
        };

        // The crest: each strand swings from the band and springs back.
        const hair = kind.crest ? Array.from({ length: LOCKS }, () => ({ w: 0, v: 0 })) : []; let was = null;
        const blow = (dt) => {
            let moving = 0, push = 0, ca = 0, near = 0;
            if (on && at) {
                const X = (at[0] - CREST[0]) * 700, Y = (CREST[1] - at[1]) * 1050;
                ca = atan2(Y, X); near = clamp((hypot(X, Y) - 150) / 70);
                if (was !== null) { let d = ca - was; if (d > 3) d -= 6.283; if (d < -3) d += 6.283; push = max(-9, min(9, d / max(dt, .008))); }
                was = ca;
            } else was = null;
            hair.forEach((h, n) => {
                const a = A0 + (n + .5) / LOCKS * (A1 - A0), g = near * Math.exp(-(((a - ca) / .3) ** 2)), breeze = ease(lit) * (.055 * sin(a * 2.6 + clock * 2.3) + .022 * sin(a * 7 + clock * 4.1) + .02);
                for (let q = 0; q < 2; q++) { h.v += ((breeze - h.w) * 95 + push * g * 58 - h.v * 6.5) * dt / 2; h.w = max(-.38, min(.38, h.w + h.v * dt / 2)); }
                moving = max(moving, abs(h.w), abs(h.v) * .1);
            });
            return moving > .004;
        };
        const sway = () => {
            if (!sheet) { sheet = document.createElement('canvas'); sheet.width = cv.width; sheet.height = cv.height; }
            const g = sheet.getContext('2d'); g.clearRect(0, 0, sheet.width, sheet.height); g.drawImage(cv, 0, 0);
            const { a, d, p } = cv, K = a.w / 700 * d, cx = (CREST[0] * a.w + p) * d, cy = (CREST[1] * a.h + p) * d, r0 = 216 * K, r1 = 400 * K, da = (A1 - A0) / LOCKS;
            const ring = (from, to, grow) => { ctx.beginPath(); ctx.arc(cx, cy, r0, -from, -to, true); ctx.arc(cx, cy, r1, -to - grow, -from + grow, false); ctx.closePath(); };
            ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.save(); ring(A0, A1, 0); ctx.clip(); ctx.clearRect(0, 0, cv.width, cv.height); ctx.restore();
            hair.forEach((h, n) => {
                const m = A0 + (n + .5) * da, px = cx + cos(m) * r0, py = cy - sin(m) * r0, o = da * .62 + .5 * max(abs(h.w - (hair[n - 1] || h).w), abs(h.w - (hair[n + 1] || h).w));
                ctx.save(); ctx.translate(px, py); ctx.rotate(-h.w); ctx.translate(-px, -py); ring(m - o, m + o, da * .1); ctx.clip(); ctx.drawImage(sheet, 0, 0); ctx.restore();
            });
        };

        const draw = (dt) => {
            const t = clock += dt, box = cv ? cv.a : area(), size = kind.size || .125 * box.h;
            let busy = on;
            lit = clamp(lit + (on ? dt / .6 : -dt / .8));
            all = still ? goal : goal > all ? min(goal, all + dt / .52) : max(goal, all - dt / .52);
            if (name === 'lighthouse' || name === 'ship') { img.dataset.lit = ease(lit).toFixed(3); if (at) img.dataset.aim = ((at[1] - .4) * .55).toFixed(3); }
            if (s) { pour(dt, box); if (drops.length) busy = true; }
            if (kind.crest && !still && blow(dt)) busy = true;
            // On the column the patch glides after the cursor instead of sitting on it.
            if (kind.flutes) { if (!on || !at) soft = soft && lit ? soft : null; else if (!soft || still) soft = [...at]; else { const q = 1 - Math.exp(-dt * 11); soft = [soft[0] + (at[0] - soft[0]) * q, soft[1] + (at[1] - soft[1]) * q]; } }
            for (const c of cells) {
                c.heat = max(0, c.heat - dt / 1.15);
                if (c.long) {
                    const g = on && soft ? clamp(1 - hypot((c.x - soft[0]) * box.w / .88, (c.y - soft[1]) * box.h / c.long) / size) * ease(lit * 2.4) : 0;
                    c.glow += (g - c.glow) * min(1, dt * 9);                       // heaviest under the cursor
                    if (g > .03 + .16 * c.h) c.heat = 1;
                } else
                if (on && at) {
                    let dx = (c.x - at[0]) * box.w, dy = (c.y - at[1]) * box.h;
                    if (s && s.air) { const back = dx * s.go[0] + dy * s.go[1]; dy = (dy * -s.go[0] + dx * s.go[1]) * 1.15; dx = back > 0 ? back * .5 : back * 1.2; }   // drawn out towards the tail
                    c.heat = max(c.heat, clamp(1.6 * (1 - hypot(dx, dy) / size)));
                }
                const k = max(c.heat, c.lamp ? lit * 1.2 : 0);
                c.k = k > c.h * .96 + .02 || c.h < all; c.run = 0;
                if (c.k) busy = true;
            }
            if (!busy && !lit && !all && !goal) { close(); return false; }
            if (!cv) open();
            const { a, d, p } = cv, cw = (x1 - x0) * a.w / cols, ch = (y1 - y0) * a.h / rows, ox = x0 * a.w, oy = y0 * a.h, loose = [];
            for (const r of runs.values()) { const c = solid.get(r.j * 1000 + r.i); if (c && r.i >= 0 && r.i < cols) { if (r.k > .12) { c.run = r.k; c.k = true; } } else loose.push(r); }
            ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.setTransform(d, 0, 0, d, p * d, p * d);
            ctx.drawImage(img, 0, 0, a.w, a.h); ctx.font = `700 ${cw * 1.66}px ${FONT}`; ctx.textBaseline = 'top';
            const snap = (v) => round((v + p) * d) / d - p, type = (v) => RAMP[max(1, min(13, floor(v * 13.99)))];
            for (const c of cells) if (c.k) { const X = snap(ox + c.i * cw), Y = snap(oy + c.j * ch); ctx.clearRect(X, Y, snap(ox + (c.i + 1) * cw) - X, snap(oy + (c.j + 1) * ch) - Y); }
            for (const c of cells) if (c.k) {
                let v = c.tone, [r, g, b] = c.rgb;
                if (!still && c.h >= all) v += s && s.air ? .2 * sin(c.back * .42 - t * 13 + hash(c.lane, 9) * 6.3) : .05 * sin(t * 5 + c.h * 40);   // streaks sliding back, each line in its own time
                if (c.long) {                                               // never so faint that the lit side looks rubbed out, and inked where the cursor is
                    const m = ease(c.glow * 1.5); v = max(v, .2) + (.16 + .1 * v) * m;
                    r += (INK[0] - r) * (.25 + .6 * m); g += (INK[1] - g) * (.25 + .6 * m); b += (INK[2] - b) * (.25 + .6 * m);
                }
                if (c.run > c.heat) { v = max(v, .25 + .6 * c.run); const m = c.run * .8; r += (INK[0] - r) * m; g += (INK[1] - g) * m; b += (INK[2] - b) * m; }
                if (c.lamp) { r = 217; g = 58; b = 18; v = .6 + .3 * sin(t * 4 + c.h * 6); }
                ctx.fillStyle = `rgb(${max(20, r) | 0},${max(28, g) | 0},${max(c.lamp ? 18 : 69, b) | 0})`;
                ctx.fillText(type(v), ox + c.i * cw, oy + c.j * ch);
            }
            ctx.fillStyle = `rgb(${INK})`;
            for (const r of loose) { ctx.globalAlpha = min(1, .15 + r.k); ctx.fillText(type(.25 + .6 * r.k), ox + r.i * cw, oy + r.j * ch); }
            ctx.globalAlpha = 1;
            if (kind.crest && !still) sway();
            return true;
        };
        const tick = (now) => { const dt = min(50, now - last) / 1000; last = now; frame = draw(dt) ? requestAnimationFrame(tick) : 0; };
        const wake = () => { if (!frame && img.classList.contains('printed')) { last = performance.now(); frame = requestAnimationFrame(tick); } };
        const point = (e) => { const b = host.getBoundingClientRect(), a = area(); at = [(e.clientX - b.left - a.x) / a.w, (e.clientY - b.top - a.y) / a.h]; };
        const leave = () => { on = false; wake(); };

        let touch = false;                                                       // remembered here because some browsers don't say it on the click itself
        hit.addEventListener('pointerenter', (e) => { touch = e.pointerType === 'touch'; place(); if (!touch) { on = true; point(e); wake(); } });
        hit.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; on = true; point(e); wake(); });
        hit.addEventListener('pointerleave', () => { if (!touch) leave(); });
        hit.addEventListener('click', (e) => { if (!touch || hit.closest('a')) return; on = true; point(e); wake(); clearTimeout(timer); timer = setTimeout(leave, 2600); });   // on phones links still open at once
        img.typed = (to) => { goal = to; wake(); };
        let settle;
        addEventListener('resize', () => { clearTimeout(settle); settle = setTimeout(() => { if (cv) { close(); wake(); } place(); }, 150); });
        addEventListener('pageshow', (e) => { if (e.persisted) leave(); });
        addEventListener('load', place);
        if (plate && window.ResizeObserver) new ResizeObserver(place).observe(host);
        place();
    };
    document.querySelectorAll('img[data-cells]').forEach(attach);
})();

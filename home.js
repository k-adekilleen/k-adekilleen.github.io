// Home page. "hi i'm kade" and the picture are drawn on canvas in the same silver and navy dots.
// Pointing at a menu link turns the column into that page's picture. A faint, still web sits behind the words, and a red spark crosses it now and then.
(() => {
    const INK = '#141C45', SILVER = '#9C9DA0', RED = '#D93A12';
    const GLYPH = {
        h: ['X...', 'X...', 'XXX.', 'X..X', 'X..X', 'X..X', 'X..X'], i: ['X', '.', 'X', 'X', 'X', 'X', 'X'], "'": ['X', 'X', '.', '.', '.', '.', '.'],
        m: ['.....', '.....', 'XXXX.', 'X.X.X', 'X.X.X', 'X.X.X', 'X.X.X'], k: ['X...', 'X...', 'X..X', 'X.X.', 'XX..', 'X.X.', 'X..X'],
        a: ['....', '....', '.XX.', '...X', '.XXX', 'X..X', '.XXX'], d: ['...X', '...X', '.XXX', 'X..X', 'X..X', 'X..X', '.XXX'],
        e: ['....', '....', '.XX.', 'X..X', 'XXXX', 'X...', '.XXX'], ' ': ['...']
    };
    const cellsOf = (text, row) => { const out = []; let x = 0; for (const ch of text) { GLYPH[ch].forEach((r, y) => [...r].forEach((c, i) => { if (c === 'X') out.push({ x: x + i, y: row + y, red: ch === 'k' && y === 6 && i === 3 }); })); x += GLYPH[ch][0].length + 1; } return out; };
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const inOut = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const main = document.querySelector('main'), slot = document.querySelector('.hello'), spot = document.querySelector('.picture');
    const canvas = z => { const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); c.style.cssText = `position:absolute;pointer-events:none;z-index:${z}`; main.append(c); return c; };
    const place = (c, x, y, w, h) => { c.width = w * dpr; c.height = h * dpr; Object.assign(c.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, -x * dpr, -y * dpr); return g; };
    const ink = (g, color, list) => { g.fillStyle = color; g.beginPath(); for (const d of list) if (d.r > .15) { g.moveTo(d.x + d.r, d.y); g.arc(d.x, d.y, d.r, 0, 6.2832); } g.fill(); };
    const mouse = { x: -999, y: -999 };

    // ---- The picture: read the dots back out of the printed PNGs ----
    const store = {};
    const read = name => store[name] ||= (async () => {
        const im = new Image(); im.src = '/assets/img/' + name + '.png'; await im.decode();
        const W = im.naturalWidth, H = im.naturalHeight, o = document.createElement('canvas'); o.width = W; o.height = H;
        const c = o.getContext('2d', { willReadFrequently: true }); c.drawImage(im, 0, 0); const px = c.getImageData(0, 0, W, H).data;
        const navy = new Float32Array((W + 1) * (H + 1)), silver = new Float32Array((W + 1) * (H + 1)); let l = W, t = H, r = 0, b = 0;
        for (let y = 0; y < H; y++) { let s = 0, v = 0; for (let x = 0; x < W; x++) {
            const p = (y * W + x) * 4, a = px[p + 3] / 255, n = clamp((156 - px[p]) / 136); s += a * n; v += a * (1 - n);
            if (a > .5) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
            const q = (y + 1) * (W + 1) + x + 1; navy[q] = navy[q - W - 1] + s; silver[q] = silver[q - W - 1] + v; } }
        const box = (S, x, y) => (S[(y + 3) * (W + 1) + x + 3] - S[(y - 3) * (W + 1) + x + 3] - S[(y + 3) * (W + 1) + x - 3] + S[(y - 3) * (W + 1) + x - 3]) / 36;
        const screen = (g, deg, f) => { const A = deg * Math.PI / 180, ca = Math.cos(A), sa = Math.sin(A), n = Math.ceil(Math.hypot(W, H) / g) + 2, out = [];
            for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) { const u = i + .5, v = j + .5, x = (u * ca - v * sa) * g, y = (u * sa + v * ca) * g; if (x < 4 || y < 4 || x >= W - 4 || y >= H - 4) continue; const m = f(x | 0, y | 0); if (m > .02) out.push({ x, y, r: g * Math.sqrt(m / Math.PI) }); }
            return out.sort((p, q) => (p.y / 60 | 0) - (q.y / 60 | 0) || p.x - q.x); };
        return { l, t, w: r - l, h: b - t, silver: screen(6.5, 45, (x, y) => { const room = 1 - box(navy, x, y); return room > .08 ? 1.25 * Math.min(1, box(silver, x, y) / room) : 0; }), navy: screen(6.2, 15, (x, y) => box(navy, x, y)) };
    })();
    let area, picG, picC = canvas(0), pic = { silver: [], navy: [] }, want = 'column', move = null, picBusy = false;
    const fit = p => { const s = Math.min(area.w / p.w, area.h / p.h, .62), ox = area.x + (area.w - p.w * s) / 2, oy = area.y + area.h - p.h * s, f = d => ({ x: ox + (d.x - p.l) * s, y: oy + (d.y - p.t) * s, r: d.r * s }); return { silver: p.silver.map(f), navy: p.navy.map(f) }; };
    const drawPic = now => {
        picG.clearRect(area.x - 60, area.y - 60, area.w + 120, area.h + 120);
        let on = false;
        for (const [k, color] of [['silver', SILVER], ['navy', INK]]) {
            let list = pic[k];
            if (move) list = move[k].map(d => { const t = clamp((now - move.t0 - d.w) / 950), e = inOut(t), s = Math.sin(t * Math.PI) * d.s; if (t < 1) on = true; return { x: d.a.x + (d.b.x - d.a.x) * e + s, y: d.a.y + (d.b.y - d.a.y) * e - s * .5, r: d.a.r + (d.b.r - d.a.r) * e }; });
            else if (Math.hypot(mouse.x - area.x - area.w / 2, mouse.y - area.y - area.h / 2) < area.h * .8) list = list.map(d => { const dx = d.x - mouse.x, dy = d.y - mouse.y, q = dx * dx + dy * dy; if (q > 16000) return d; const f = Math.exp(-q / 3200); return { x: d.x + dx * f * .22, y: d.y + dy * f * .22, r: d.r * (1 + .5 * f) }; });
            if (move) move['now' + k] = list;
            if (move && on) { picG.fillStyle = color; picG.beginPath(); for (const d of list) { const z = d.r * .89; picG.rect(d.x - z, d.y - z, z * 2, z * 2); } picG.fill(); } // squares while moving: far quicker, and too small to notice
            else ink(picG, color, list);
        }
        if (move && !on) { pic = move.to; move = null; }
        return on;
    };
    const change = async name => {
        if (want === name) return; want = name;
        const to = fit(await read(name)); if (want !== name) return;
        const from = move ? { silver: move.nowsilver, navy: move.nownavy } : pic, next = { to, t0: performance.now(), nowsilver: from.silver, nownavy: from.navy };
        for (const k of ['silver', 'navy']) { const A = from[k], B = to[k], n = Math.max(A.length, B.length); next[k] = Array.from({ length: n }, (_, i) => ({ a: A[i * A.length / n | 0], b: B[i * B.length / n | 0], w: still ? -2000 : Math.random() * 380, s: (Math.random() - .5) * 60 })); }
        move = next; run();
    };

    // ---- The words ----
    const dotSize = () => Math.min(slot.clientWidth / 20 * (innerWidth > 700 ? .84 : .94), Math.max(210, innerHeight * .385) / 16, 28);
    let G, C = canvas(1), box, p, dots = [], balls = [], edges = [], free = [], t0 = 0, settled = false, linked = 0, pulses = [], nextPulse = 0;
    const words = () => {
        const O = slot.offsetParent === main ? { x: slot.offsetLeft, y: slot.offsetTop } : (() => { const a = slot.getBoundingClientRect(), b = main.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top }; })();
        const room = slot.clientWidth, o = document.createElement('canvas'), q = 2, c = o.getContext('2d', { willReadFrequently: true }); let W, H, shade, red = () => false, cells = [];
        const open = () => { o.width = W * q; o.height = H * q; c.scale(q, q); };
        {
            p = dotSize(); W = p * 20; H = p * 16; open(); cells = [...cellsOf("hi i'm", 0), ...cellsOf('kade', 9)];
            for (const k of cells) { c.beginPath(); c.arc((k.x + .5) * p, (k.y + .5) * p, p * .53, 0, 7); c.fill(); }
            const R = cells.find(k => k.red); red = (x, y) => Math.hypot(x / p - R.x - .5, y / p - R.y - .5) < .66;
            shade = (x, y) => { const u = (x / p % 1) * 2 - 1, v = (y / p % 1) * 2 - 1, z = Math.sqrt(Math.max(0, 1 - u * u - v * v)); return 1.05 - .5 * Math.max(0, -.5 * u - .55 * v + .67 * z) ** 2.2; };
        }
        slot.style.height = H + 'px'; box = { x: O.x, y: O.y, w: W, h: H };
        const px = c.getImageData(0, 0, o.width, o.height).data, cover = (x, y, g) => { let m = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const X = Math.round((x + a * g * .3) * q), Y = Math.round((y + b * g * .3) * q); if (X >= 0 && Y >= 0 && X < o.width && Y < o.height) m += px[(Y * o.width + X) * 4 + 3] / 255; } return m / 9; };
        dots = [];
        const screen = (g, deg, col, amount) => { const A = deg * Math.PI / 180, ca = Math.cos(A), sa = Math.sin(A), n = Math.ceil((W + H) / g);
            for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) { const x = (i * ca - j * sa) * g, y = (i * sa + j * ca) * g; if (x < 0 || y < 0 || x >= W || y >= H) continue; const m = cover(x, y, g); if (m < .3) continue; const isRed = red(x, y); if (isRed && col !== INK) continue;
                const X = O.x + x, Y = O.y + y, a = Math.random() * 7, f = 40 + Math.random() * 190, s = { x: X + Math.cos(a) * f, y: Y + Math.sin(a) * f, r: 0 };
                dots.push({ X, Y, x: X, y: Y, R: g * Math.sqrt(Math.min(1, amount(x, y)) * m / Math.PI) * 1.08, r: 0, c: isRed ? RED : col, s, bend: (Math.random() - .7) * 40, w: Math.random() * 500 }); } };
        screen(3.5, 45, SILVER, () => .8); screen(3.3, 15, INK, shade);
        // each big dot becomes one small picture, so the settled words cost almost nothing to move
        balls = cells.map(k => { const X = O.x + (k.x + .5) * p, Y = O.y + (k.y + .5) * p, n = Math.ceil(p * 1.5), s = document.createElement('canvas'); s.width = s.height = n * dpr; const g = s.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, (n / 2 - X) * dpr, (n / 2 - Y) * dpr); return { X, Y, x: X, y: Y, s, n, g, mine: [] }; });
        if (balls.length) { for (const d of dots) { let b = balls[0], m = 1e9; for (const e of balls) { const z = (e.X - d.X) ** 2 + (e.Y - d.Y) ** 2; if (z < m) { m = z; b = e; } } b.mine.push({ x: d.X, y: d.Y, r: d.R, c: d.c }); } for (const b of balls) for (const col of [SILVER, INK, RED]) ink(b.g, col, b.mine.filter(d => d.c === col)); }
        // the network: an even web of points, each joined to its natural neighbours (no other point lies between them)
        edges = []; free = [];
        {
            const neighbours = (pts, max) => { for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) { const a = pts[i], b = pts[j], x = (a.X + b.X) / 2, y = (a.Y + b.Y) / 2, q = ((a.X - b.X) ** 2 + (a.Y - b.Y) ** 2) / 4; if (q < max * max / 4 && !pts.some(c => c !== a && c !== b && (c.X - x) ** 2 + (c.Y - y) ** 2 < q * .92)) edges.push({ a, b }); } };
            { // points spread evenly behind the words, fading out past their edges
                const right = Math.min(p * 6, Math.max(0, area.x - O.x - W)), up = p * 3.2, down = p * 1.6, left = Math.min(p * 3, O.x + 20);
                for (let k = 0; k < 5000; k++) { const X = O.x - left + Math.random() * (W + left + right), Y = O.y - up + Math.random() * (H + up + down); if (free.every(f => Math.hypot(f.X - X, f.Y - Y) > p * 2.5)) { const dx = Math.max(O.x - X, X - O.x - W, 0) / (X < O.x ? left + 1 : right + 1), dy = Math.max(O.y - Y, Y - O.y - H, 0) / (Y < O.y ? up : down); free.push({ X, Y, x: X, y: Y, fade: clamp(1 - Math.hypot(dx, dy)) ** .8 }); } }
                neighbours(free, p * 6);
            }
        }
        const x0 = Math.min(0, O.x) - 30, y0 = -90, x1 = main.clientWidth + Math.min(30, edge); G = place(C, x0, y0, x1 - x0, main.clientHeight + 130);
        view = [x0, y0, x1 - x0, main.clientHeight + 130]; settled = false; linked = 0; pulses = []; nextPulse = 0; t0 = performance.now();
    };
    let view = [0, 0, 1, 1], edge = 0, alarm = 0;
    const drawWords = now => {
        G.clearRect(...view); let on = false; const t = now - t0;
        if (!settled) {
            for (const d of dots) { const z = still ? 1 : clamp((t - d.w) / 900), e = inOut(z), b = Math.sin(z * Math.PI) * d.bend; if (z < 1) on = true; d.x = d.s.x + (d.X - d.s.x) * e; d.y = d.s.y + (d.Y - d.s.y) * e + b; d.r = z <= 0 ? 0 : d.R * clamp(z * 5); }
            if (!on) { settled = true; on = true; }
            for (const c of [SILVER, INK, RED]) ink(G, c, dots.filter(d => d.c === c)); return on;
        }
        if (edges.length) {
            linked = clamp(linked + (still ? 1 : .012)); if (linked < 1) on = true;
            G.strokeStyle = INK; G.lineWidth = .8;
            for (const e of edges) { G.globalAlpha = linked * .15 * Math.min(e.a.fade, e.b.fade); G.beginPath(); G.moveTo(e.a.x, e.a.y); G.lineTo(e.b.x, e.b.y); G.stroke(); }
            for (const f of free) { G.globalAlpha = linked * f.fade * .32; ink(G, INK, [{ x: f.x, y: f.y, r: 1.7 }]); } G.globalAlpha = 1;
            if (!still) {
                if (linked === 1 && now > nextPulse) { nextPulse = now + 9000; clearTimeout(alarm); alarm = setTimeout(run, 9050); const seen = edges.filter(e => Math.min(e.a.fade, e.b.fade) > .4); let at = seen[Math.random() * seen.length | 0].a, path = [at], last = null; for (let i = 0; i < 6; i++) { const o = seen.filter(e => (e.a === at || e.b === at) && e !== last); if (!o.length) break; last = o[Math.random() * o.length | 0]; at = last.a === at ? last.b : last.a; path.push(at); } if (path.length > 2) pulses.push({ path, t: now }); }
                if (pulses.length || linked < 1) on = true; // otherwise rest until the next spark
                pulses = pulses.filter(s => (now - s.t) / 450 < s.path.length - 1);
                for (const s of pulses) { const z = (now - s.t) / 450, i = z | 0, f = z - i, a = s.path[i], b = s.path[i + 1], x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f; G.strokeStyle = RED; G.lineWidth = 1.4; G.beginPath(); G.moveTo(a.x, a.y); G.lineTo(x, y); G.stroke(); ink(G, RED, [{ x, y, r: 2.6 }]); }
            }
        }
        for (const b of balls) G.drawImage(b.s, b.x - b.n / 2, b.y - b.n / 2, b.n, b.n);
        return on;
    };

    // ---- Clock ----
    let raf = 0, stir = true;
    const loop = now => { raf = 0; const a = picG && (move || stir || picBusy) && drawPic(now); picBusy = a; const b = G && drawWords(now); stir = false; if (a || b || move) run(); };
    const run = () => { if (!raf) raf = requestAnimationFrame(loop); };
    addEventListener('pointermove', e => { const b = main.getBoundingClientRect(); mouse.x = e.clientX - b.left; mouse.y = e.clientY - b.top; stir = true; run(); });
    document.addEventListener('pointerleave', () => { mouse.x = -999; stir = true; run(); });

    const start = async () => {
        slot.style.height = dotSize() * 16 + 'px';
        const a = spot.getBoundingClientRect(), b = main.getBoundingClientRect(); area = { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
        const column = await read('column');
        edge = document.documentElement.clientWidth - b.right; // room to the right before the page would scroll sideways
        picG = place(picC, area.x - 60, area.y - 60, area.w + 60 + Math.min(60, edge), area.h + 120);
        want = 'column'; move = null; pic = fit(column); words(); stir = true; run();
    };
    // If anything fails, drop back to the plain heading and the printed image.
    start().then(() => {
        const pages = { '/about': 'helmet', '/research': 'mechanism', '/contact': 'lighthouse' }, order = ['column', ...Object.values(pages)];
        for (const link of document.querySelectorAll('.site-nav a')) {
            const name = pages[link.getAttribute('href')]; if (!name) continue;
            link.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') change(name); });
            link.addEventListener('focus', () => change(name));
            for (const off of ['pointerleave', 'blur']) link.addEventListener(off, () => change('column'));
        }
        spot.addEventListener('click', () => change(order[(order.indexOf(want) + 1) % order.length]));
        let width = innerWidth; addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; start(); } });
        setTimeout(() => order.forEach(read), 1500);
    }).catch(() => { document.documentElement.classList.remove('js'); picC.remove(); C.remove(); });
})();

// The one hover effect for printed pictures: the home page's faint web fades in behind the picture
// and a single red spark crosses it. The picture itself never moves.
window.webBehind = (() => {
    const INK = '#141C45', RED = '#D93A12';
    const off = matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(hover: hover)').matches;
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const all = [], mouse = { x: -1e4, y: -1e4 };

    // Points spread evenly, each joined to its natural neighbours (no other point lies between them).
    const spin = (w, h) => {
        const step = clamp(Math.sqrt(w * h) / 7, 34, 66), m = step * .95, free = [], edges = [];
        for (let k = 0; k < 2500; k++) {
            const x = -m + Math.random() * (w + 2 * m), y = -m + Math.random() * (h + 2 * m);
            if (free.some(f => Math.hypot(f.x - x, f.y - y) <= step)) continue;
            const u = Math.abs(x - w / 2) / (w / 2 + m), v = Math.abs(y - h / 2) / (h / 2 + m);
            free.push({ x, y, fade: clamp(1.35 * (1 - Math.max(u, v) ** 3)) });
        }
        free.forEach((a, i) => free.slice(i + 1).forEach(b => {
            const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, q = ((a.x - b.x) ** 2 + (a.y - b.y) ** 2) / 4;
            if (q < step * step * 1.5 && !free.some(c => c !== a && c !== b && (c.x - x) ** 2 + (c.y - y) ** 2 < q * .92)) edges.push([a, b]);
        }));
        return { step, m, free, edges };
    };
    // The spark starts on the mouse's side of the picture and works its way across.
    const route = ({ free, edges }, x, y, w) => {
        const way = x < w / 2 ? 1 : -1, far = f => f.x * way + Math.abs(f.y - y) * .6;
        let at = free.filter(f => f.fade > .3).reduce((a, b) => far(b) < far(a) ? b : a, free[0]); const path = [at];
        for (let i = 0; i < 9; i++) {
            const next = edges.filter(e => e.includes(at)).map(e => e[0] === at ? e[1] : e[0]).filter(n => !path.includes(n) && n.fade > .2 && (n.x - at.x) * way > -4);
            if (!next.length) break;
            path.push(at = next[Math.random() * next.length | 0]);
        }
        return path;
    };

    // box() gives the picture's inked area relative to its host; the host keeps the web behind its own contents.
    const add = (host, box) => {
        if (off) return;
        host.style.isolation = 'isolate'; if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
        const s = { on: 0, to: 0, raf: 0 };
        const stop = () => { s.c.remove(); s.c = null; s.on = 0; look(); };
        const frame = now => {
            s.raf = 0; const { g, web, path } = s, { m, free, edges } = web;
            s.on = clamp(s.on + (s.to ? 1 : -1) * Math.min(40, now - s.last) / 420); s.last = now;
            if (!s.to && !s.on) return stop();
            const e = s.on * s.on * (3 - 2 * s.on), z = (now - s.t0 - 250) / (web.step * 5), i = Math.floor(z);
            g.clearRect(-m, -m, s.w + 2 * m, s.h + 2 * m);
            g.strokeStyle = g.fillStyle = INK; g.lineWidth = .8;
            for (const [a, b] of edges) { g.globalAlpha = e * .24 * Math.min(a.fade, b.fade); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
            for (const f of free) { g.globalAlpha = e * .5 * f.fade; g.beginPath(); g.arc(f.x, f.y, 1.8, 0, 7); g.fill(); }
            if (z > 0 && i < path.length - 1) {
                const a = path[i], b = path[i + 1], x = a.x + (b.x - a.x) * (z - i), y = a.y + (b.y - a.y) * (z - i);
                g.globalAlpha = e; g.strokeStyle = g.fillStyle = RED; g.lineWidth = 1.5; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(x, y); g.stroke(); g.beginPath(); g.arc(x, y, 2.8, 0, 7); g.fill();
            }
            if (s.on < 1 || !s.to || i < path.length - 1) run(); // otherwise rest
        };
        const run = () => { if (!s.raf) { s.raf = requestAnimationFrame(frame); } };
        const look = () => {
            const b = box(); if (!b || !b.w) return;
            const r = host.getBoundingClientRect(), x = mouse.x - r.left - b.x, y = mouse.y - r.top - b.y, key = [b.x, b.y, b.w, b.h].map(Math.round).join();
            const over = x >= 0 && y >= 0 && x <= b.w && y <= b.h && (!s.c || s.key === key);
            if (over === !!s.to) return;
            s.to = over ? 1 : 0; s.last = performance.now();
            if (over) {
                if (!s.web || s.key !== key) { s.web = spin(b.w, b.h); s.key = key; s.w = b.w; s.h = b.h; }
                if (!s.c) {
                    const m = s.web.m, w = Math.min(b.w + 2 * m, document.documentElement.clientWidth - r.left - b.x + m), h = b.h + 2 * m, dpr = Math.min(devicePixelRatio || 1, 2), c = s.c = document.createElement('canvas');
                    c.setAttribute('aria-hidden', 'true'); c.width = w * dpr; c.height = h * dpr;
                    c.style.cssText = `position:absolute;z-index:-1;pointer-events:none;left:${b.x - m}px;top:${b.y - m}px;width:${w}px;height:${h}px`;
                    s.g = c.getContext('2d'); s.g.setTransform(dpr, 0, 0, dpr, m * dpr, m * dpr); host.append(c);
                }
                if (s.on < .3) { s.path = route(s.web, x, y, b.w); s.t0 = s.last; }
            }
            run();
        };
        all.push(look);
    };
    if (!off) {
        const check = () => all.forEach(f => f());
        addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; mouse.x = e.clientX; mouse.y = e.clientY; check(); });
        document.documentElement.addEventListener('pointerleave', () => { mouse.x = -1e4; check(); });
        addEventListener('scroll', check, { passive: true });
    }

    // Every printed cutout except the one on the home page, which home.js draws and registers itself.
    for (const img of document.querySelectorAll('.plate, .objects img, .tank, .orbit img, .track > img')) {
        const host = img.closest('.wrap') || document.querySelector('main'); let ink;
        const read = () => { // where the ink is, so empty paper around the object does not count
            const n = 120, h = Math.round(n * img.naturalHeight / img.naturalWidth), c = document.createElement('canvas'); c.width = n; c.height = h;
            const g = c.getContext('2d'); g.drawImage(img, 0, 0, n, h); const px = g.getImageData(0, 0, n, h).data; let l = n, t = h, r = 0, b = 0;
            for (let i = 3; i < px.length; i += 4) if (px[i] > 60) { const x = (i >> 2) % n, y = (i >> 2) / n | 0; l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1); }
            ink = { l: l / n, t: t / h, w: (r - l) / n, h: (b - t) / h };
        };
        add(host, () => {
            if (!img.complete || !img.naturalWidth) return null; if (!ink) read();
            const a = img.getBoundingClientRect(), o = host.getBoundingClientRect(), k = Math.min(a.width / img.naturalWidth, a.height / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
            const [px, py] = getComputedStyle(img).objectPosition.split(' ').map(v => parseFloat(v) / 100);
            return { x: a.left - o.left + (a.width - w) * px + ink.l * w, y: a.top - o.top + (a.height - h) * py + ink.t * h, w: ink.w * w, h: ink.h * h };
        });
    }
    return add;
})();

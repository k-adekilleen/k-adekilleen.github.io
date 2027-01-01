// Research: point at one side and the other turns into the text characters its pictures arrived as (see main.js).
(() => {
    const stage = document.querySelector('.sides');
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const RAMP = ' .,:;-=+*ox#%@', TIME = 520;
    const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

    const pictures = [...stage.querySelectorAll('.pic')].map((pic) => {
        const img = pic.querySelector('img');
        const [cols, rows, x0, y0, x1, y1, packed] = img.dataset.cells.split(' ').map((v, i) => i < 6 ? +v : v);
        const grid = packed.replace(/\((\d+)\)/g, (_, n) => '0'.repeat(+n)), cells = [];
        for (let n = 0; n < grid.length; n++) {
            const v = parseInt(grid[n], 36), i = n % cols, j = Math.floor(n / cols);
            if (v) cells.push({ i, j, navy: (v >> 2) / 7, silver: (v & 3) / 3, order: hash(i, j) });
        }
        let cv = null, ctx, now = 0, goal = 0, frame = 0, last = 0;  // now: 0 is the print, 1 is all characters

        const open = () => {
            const w = pic.clientWidth, h = img.clientHeight;
            cv = document.createElement('canvas');
            cv.className = 'typed';
            cv.setAttribute('aria-hidden', 'true');
            cv.width = Math.round((x1 - x0) * w * 2);
            cv.height = Math.round((y1 - y0) * h * 2);
            Object.assign(cv.style, { left: x0 * 100 + '%', top: y0 * 100 + '%', width: (x1 - x0) * 100 + '%', height: (y1 - y0) * 100 + '%' });
            ctx = cv.getContext('2d');
            ctx.font = `700 ${cv.width / cols * 1.66}px "JetBrains Mono", Menlo, Consolas, monospace`;
            ctx.textBaseline = 'top';
            pic.append(cv);
        };
        const draw = () => {
            pic.classList.toggle('is-typed', now > 0);
            if (!now) { if (cv) cv.remove(); cv = null; return; }
            if (!cv) open();
            const W = img.naturalWidth, H = img.naturalHeight, cw = cv.width / cols, ch = cv.height / rows;
            const sx = (x1 - x0) * W / cv.width, sy = (y1 - y0) * H / cv.height;
            ctx.clearRect(0, 0, cv.width, cv.height);
            for (const { i, j, navy, silver, order } of cells) {
                if (order >= now) {
                    const x = Math.floor(i * cw), y = Math.floor(j * ch), a = Math.ceil((i + 1) * cw) - x, b = Math.ceil((j + 1) * ch) - y;
                    ctx.drawImage(img, x0 * W + x * sx, y0 * H + y * sy, a * sx, b * sy, x, y, a, b);
                } else {
                    const dark = Math.min(1, navy * 1.25);
                    ctx.fillStyle = `rgb(${128 - 108 * dark | 0},${136 - 108 * dark | 0},${176 - 107 * dark | 0})`;
                    ctx.fillText(RAMP[Math.min(13, Math.floor((navy * 0.92 + silver * 0.42 + 0.06) * 13.99))], i * cw, j * ch);
                }
            }
        };
        const step = (t) => {
            const by = calm ? 1 : Math.min(50, t - last) / TIME;
            last = t;
            now = goal > now ? Math.min(goal, now + by) : Math.max(goal, now - by);
            draw();
            frame = now === goal ? 0 : requestAnimationFrame(step);
        };
        return {
            side: pic.closest('.side-work') ? 'work' : 'own',
            arrived: new Promise((next) => img.classList.contains('printed') ? next() : img.addEventListener('printed', next, { once: true })),
            go: (to) => { goal = to; if (!frame && now !== goal) { last = performance.now(); frame = requestAnimationFrame(step); } },
            resize: () => { if (cv) { cv.remove(); cv = null; draw(); } }
        };
    });

    let side = '', ready = false;
    const show = () => {
        if (!ready) return;
        if (side) stage.dataset.side = side; else delete stage.dataset.side;
        pictures.forEach((p) => p.go(side && p.side !== side ? 1 : 0));
    };
    const set = (to) => { if (side !== to) { side = to; show(); } };

    stage.querySelectorAll('.side').forEach((el) => {
        const name = el.classList.contains('side-work') ? 'work' : 'own';
        el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') set(name); });
        el.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) set(name); });
        el.addEventListener('click', (e) => { if (!e.target.closest('a')) set(name); });   // taps on phones; links still open at once
    });
    stage.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') set(''); });
    stage.addEventListener('focusout', (e) => { if (!stage.contains(e.relatedTarget) && !stage.matches(':hover')) set(''); });
    addEventListener('resize', () => pictures.forEach((p) => p.resize()));
    addEventListener('pageshow', (e) => { if (e.persisted) set(''); });

    // Wait until every picture has finished arriving, so the two effects never overlap.
    Promise.all(pictures.map((p) => p.arrived)).then(() => { ready = true; show(); });
})();

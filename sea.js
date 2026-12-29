// Contact: a strip of the 404 page's sea under the lighthouse, with its light sweeping and the cargo ship
// sailing past. The ship is a link to the full scene (sea.html).
(() => {
    const cv = document.querySelector('.sea-strip'), link = document.querySelector('.ship');
    const tower = document.querySelector('.plate'), foot = document.querySelector('.site-footer');
    if (!cv || !tower) return;
    const ctx = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const RAMP = ' .,:;-=+*ox#%@', FONT = '"JetBrains Mono", Menlo, Consolas, monospace';
    const NAVY = '#141C45', MID = '#4A5588', PALE = '#8690BE', RED = '#D93A12', LIGHT = '#F7F8FF';
    const BOXES = [NAVY, RED, PALE, MID, NAVY, PALE];
    const { sin, cos, round, floor } = Math;
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const hash = (a, b) => { const s = sin(a * 127.1 + b * 311.7) * 43758.5453; return s - floor(s); };
    const LENGTH = 45, HULL = 4;

    let W = 0, H = 0, cw = 6, ch = 8, cols = 0, line = 0, deep = 0, lamp = null, reach = 0;
    const size = () => {
        const dpr = Math.min(devicePixelRatio || 1, 2);
        W = cv.clientWidth; H = cv.clientHeight;
        cv.width = round(W * dpr); cv.height = round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        cw = clamp(W / 190, 4.4, 7); ch = cw * 1.32; cols = Math.ceil(W / cw);
        ctx.font = `700 ${cw * 1.66}px ${FONT}`; ctx.textBaseline = 'top';
        const page = cv.getBoundingClientRect(), t = tower.getBoundingClientRect(), f = foot.getBoundingClientRect();
        const h = Math.min(t.height, t.width * 1.5), w = h / 1.5, left = t.right - page.left - w, top = t.bottom - page.top - h;
        line = round((top + h * .915) / ch);                      // the row where water meets the tower
        deep = Math.max(6, floor((f.top - page.top) / ch) - line);
        lamp = { x: left + w * .5, y: top + h * .175 };
        const copy = document.querySelector('.inner-copy').getBoundingClientRect().right - page.left; // the light stops short of the words
        reach = (lamp.x - (copy < lamp.x - 60 ? copy + 12 : 10)) / cw;
        // Leave a tap area at least 44 pixels high on small screens.
        link.style.width = LENGTH * cw + 'px'; link.style.height = Math.max(44, 15 * ch) + 'px';
    };

    const put = (k, i, j, color) => { ctx.fillStyle = color; ctx.fillText(k, i * cw, j * ch); };
    const wave = (i, t) => line + round(.9 * sin(i * .085 + t * .9) + .6 * sin(i * .19 - t * 1.2));

    const ship = (at, base, t) => {
        const top = base - HULL;
        for (let i = 0; i < LENGTH; i++) {
            const x = at + i;
            for (let j = 0; j < HULL; j++) if (i >= j * .8 && i <= LENGTH - 1 - j * 1.1) put(j === 0 ? '@' : j === HULL - 1 ? '=' : '#', x, top + j, j === HULL - 1 ? RED : NAVY);
            if (i > 8 && i < LENGTH - 5 && (i - 9) % 4 !== 3) {   // containers
                const stack = floor((i - 9) / 4), high = 2 + floor(hash(stack, 7) * 2.99);
                for (let j = 0; j < high * 2; j++) put(j % 2 ? '=' : '#', x, top - 1 - j, BOXES[floor(hash(stack * 3 + 1, (j >> 1) * 5 + 2) * 6)]);
            }
            if (i > 1 && i < 7) for (let j = 1; j < 8; j++) put(j === 6 ? '-' : 'x', x, top - j, j === 6 ? RED : MID);
        }
        put('|', at + 4, top - 8, NAVY); put('|', at + 4, top - 9, NAVY);
        put(still || sin(t * 3) > -.2 ? 'o' : '.', at + 4, top - 10, RED);
    };

    const draw = (t) => {
        ctx.clearRect(0, 0, W, H);
        // The light: loose characters that thin out with distance
        if (tower.classList.contains('printed') && !document.querySelector('.is-apart')) {
            const angle = Math.PI + sin(t * .45) * .5;
            for (let r = 7; r < reach; r++) for (let k = -2; k <= 2; k++) {
                const a = angle + k * .028, i = round(lamp.x / cw + cos(a) * r), j = round((lamp.y - sin(a) * r * cw * .55) / ch), f = 1 - r / reach;
                if (hash(i, j + floor(t * 4)) < f * .75) put(f > .6 ? '+' : f > .3 ? '-' : '.', i, j, LIGHT);
            }
        }
        const at = still ? round(cols * .12) : round((t * 2.1 + cols * .12) % (cols + LENGTH + 12)) - (t * 2.1 + cols * .12 >= cols + LENGTH + 12 ? LENGTH : 0);
        const base = wave(at + LENGTH / 2, t);
        ship(at, base, t);
        link.style.transform = `translate(${at * cw}px, ${base * ch - link.offsetHeight}px)`;
        // Water, thinning toward the bottom
        for (let i = 0; i < cols; i++) {
            const top = wave(i, t);
            ctx.clearRect(i * cw, top * ch, cw + .5, H);
            put('x', i, top, NAVY);
            for (let j = top + 1; j < line + deep; j++) {
                const d = j - line, fade = (d / deep) ** 2;
                if (hash(i, j) < fade) continue;
                const v = .42 + .34 * sin(i * .3 / (1 + d * .12) + t * 1.1 + sin(d * 1.7 - t) * 1.5) + .16 * sin(d * 2.3 + t);
                const k = RAMP[clamp(floor(v * 10), 0, 9)];
                if (k !== ' ') put(k, i, j, v > .62 && fade < .5 ? MID : PALE);
            }
        }
    };

    let last = 0, clock = 0;
    const tick = (now) => {
        requestAnimationFrame(tick);
        if (now - last < 70) return;
        clock += Math.min(now - last, 140) / 1000;                // a hidden tab doesn't make the ship jump
        last = now;
        draw(clock);
    };
    const again = () => { size(); draw(clock); };
    again();
    new ResizeObserver(again).observe(cv);
    addEventListener('load', again);
    if (still) tower.addEventListener('printed', again); else requestAnimationFrame(tick);
})();

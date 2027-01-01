// Contact: the lighthouse and cargo ship are prints, standing in water made of the 404 page's moving characters.
// The canvas lies over both pictures: it covers their feet with water and reflects them in the site's own ink.
// The ship is a link to the full scene (sea.html).
(() => {
    const cv = document.querySelector('.sea-strip'), link = document.querySelector('.ship');
    const tower = { img: document.querySelector('.plate'), line: .944, left: .178, right: .833 };   // line: where the water meets each print
    if (!cv || !link || !tower.img) return;
    const ship = { img: link.querySelector('img'), line: .86, left: .044, right: .93 };
    const ctx = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const RAMP = ' .,:;-=+*ox#%@', FONT = '"JetBrains Mono", Menlo, Consolas, monospace', PAPER = '#D5DAEF', LIGHT = '#F9FAFF';
    const { sin, cos, round, floor, ceil, PI, min, max } = Math;
    const clamp = (v, a, b) => min(b, max(a, v));
    const hash = (a, b) => { const s = sin(a * 127.1 + b * 311.7) * 43758.5453; return s - floor(s); };
    const steps = (ink) => Array.from({ length: 17 }, (_, k) => `rgb(${[213, 218, 239].map((v, n) => round(v + (ink[n] - v) * k / 16)).join()})`);
    const NAVY = steps([20, 28, 69]), RED = steps([217, 58, 18]);

    let W = 0, H = 0, cw = 5, ch = 7, cols = 0, rows = 0, sky = 0, foot = 0, reach = 0, small = false;

    // How much ink a print has under each character: this is what the water reflects.
    const measure = (o) => {
        o.cols = max(1, round(o.w / cw)); o.rows = max(1, round(o.h / ch)); o.ink = null;
        if (!o.img.complete || !o.img.naturalWidth) return;
        const c = document.createElement('canvas'); c.width = o.cols; c.height = o.rows;
        const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(o.img, 0, 0, o.cols, o.rows);
        const d = g.getImageData(0, 0, o.cols, o.rows).data;
        o.ink = Float32Array.from({ length: o.cols * o.rows }, (_, k) => d[k * 4 + 3] < 90 ? 0 : .3 + .7 * clamp((190 - d[k * 4]) / 150, 0, 1) * d[k * 4 + 3] / 255);
    };
    const size = () => {
        const dpr = min(devicePixelRatio || 1, 2);
        W = cv.clientWidth; H = cv.clientHeight; small = W <= 1000;
        cv.width = round(W * dpr); cv.height = round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        cw = clamp(W / 220, 4, 6); ch = cw * 1.32; cols = ceil(W / cw); rows = ceil(H / ch);
        ctx.font = `700 ${cw * 1.66}px ${FONT}`; ctx.textBaseline = 'top';
        const page = cv.getBoundingClientRect(), t = tower.img.getBoundingClientRect();
        tower.h = min(t.height, t.width * 1.5); tower.w = tower.h / 1.5;
        tower.x = t.right - page.left - tower.w; tower.y = t.bottom - page.top - tower.h;
        foot = (tower.y + tower.h * tower.line) / ch; sky = foot - 3;
        const room = tower.x + tower.w * tower.left - (small ? 12 : 40);
        const air = foot * ch - (document.querySelector('.contact-list').getBoundingClientRect().bottom - page.top) - 12;  // stays below the links
        ship.w = min(room * (small ? 1 : .7), 510, max(120, air / ship.line / .44)); ship.h = ship.w * .44; ship.x = small ? 4 : max(24, room * .24);
        link.style.width = ship.w + 'px';
        measure(tower); measure(ship);
        const words = document.querySelector('.inner-copy').getBoundingClientRect(), lamp = tower.x + tower.w * .47;   // the light stops short of the words
        reach = (lamp - (words.right - page.left < lamp - 60 ? words.right - page.left + 12 : 10)) / cw;
    };

    const put = (k, i, j, color) => { ctx.fillStyle = color; ctx.fillText(k, i * cw, j * ch); };
    const at = (o, x, y) => y < 0 || y >= o.rows || x < 0 || x >= o.cols || !o.ink ? 0 : o.ink[y * o.cols + x];
    const mirror = (o, left, squeeze, i, d, t) => at(o, i - left + round(sin(d * .95 - t * 1.5) * (.4 + d * .11) + sin(d * .41 + t * .7) * d * .05), round(o.line * o.rows - d * squeeze));
    const seen = (o, t) => { if (o.img.classList.contains('printed') && o.ink) o.since ??= t; return still ? 1 : o.since === undefined ? 0 : min(1, (t - o.since) / 1.2); };

    const water = (i, j, t) => {
        const d = (j - sky) / (rows - sky), n = j - foot, f = 1 / (.35 + d * .62);
        const w = sin(i * cw / 330 * 9 * f + t * 1.1 + sin(d * 16 - t * .9) * 1.6) * sin(d * 25 * f + t * 1.3);
        const out = clamp((1 - d) / .62, 0, 1);                   // fades into the paper, as the column does
        if (hash(i, j) > out * 1.5) return;
        let v = .13 + .22 * w, c = .3, red = false;
        if (n >= 0 && sin(j * 2.1 + t * 1.2 + sin(i * .22) * 1.2) < .74) {
            let p = hash(j, i) < ship.seen ? mirror(ship, ship.i, .95, i, n, t) : 0;
            if (!p && hash(j, i) < tower.seen) {
                const q = tower.h * .93 / (H * 1.02 - foot * ch), up = tower.line - n * q / tower.rows;
                p = mirror(tower, tower.i, q, i, n, t);
                red = p > 0 && up > .175 && up < .235 && Math.abs(i * cw - tower.x - tower.w * .502) < tower.w * .05;   // the lamp
            }
            if (p) { v = red ? .8 : .16 + .62 * p + .13 * w; c = red ? 1 : .42 + .55 * p; }
        }
        const k = RAMP[clamp(floor(v * 13.99), 0, 13)];
        if (k !== ' ') put(k, i, j, (red ? RED : NAVY)[round(16 * c * (.25 + .75 * out))]);
    };
    // Behind the pictures: open water between the horizon and their feet stays off the prints.
    const behind = (i, j) => [ship, tower].some((o) => {
        const x = i - o.i, y = round(o.line * o.rows + j - foot);
        return o.ink ? at(o, x, y) || at(o, x + 1, y) || at(o, x - 1, y) || at(o, x, y + 1) : x >= o.left * o.cols - 1 && x <= o.right * o.cols + 1;
    });
    // In front: water closes over the foot of a print.
    const lap = (o, x, t) => {
        const from = max(0, floor((x + o.w * o.left) / cw) - 1), to = min(cols - 1, ceil((x + o.w * o.right) / cw) + 1), end = ceil(foot + o.h * (1 - o.line) / ch) + 2;
        for (let i = from; i <= to; i++) {
            const y = foot + .42 * sin(i * .27 - t * 1.7) + .3 * sin(i * .11 + t);
            ctx.fillStyle = PAPER; ctx.fillRect(floor(i * cw), y * ch, ceil(cw) + 1, (end - y) * ch);
            put(hash(i, floor(t * 3)) > .35 ? 'x' : '*', i, y, NAVY[13]);
            for (let j = ceil(y + .8); j < end; j++) water(i, j, t);
        }
        return [from + 1, to - 1];
    };

    let seenAt = 0, way = 3;                                                  // how far the ship has come, which grows faster while you point at it
    const draw = (t) => {
        ctx.clearRect(0, 0, W, H);
        way += max(0, min(.15, t - seenAt)) * (1 + 1.1 * (+ship.img.dataset.lit || 0)); seenAt = t;
        const x = ship.x + (still ? 0 : sin(t * .11) * (small ? 3 : 8));
        ship.i = round(x / cw); tower.i = round(tower.x / cw); ship.seen = seen(ship, t); tower.seen = seen(tower, t);
        link.style.transform = `translate(${x}px, ${foot * ch - ship.h * ship.line + sin(t * .9) * 1.4}px) rotate(${sin(t * .7) * .34}deg)`;
        // The light: loose characters that thin out with distance
        if (tower.img.classList.contains('printed')) {
            // Pointing at the tower (hover.js) turns the light up: a wider beam that swings further.
            const lit = +tower.img.dataset.lit || 0, wide = 2 + round(lit * 5);
            const angle = PI + .06 + sin(t * .4) * .14 * (1 - lit) + lit * (tower.img.dataset.aim ? +tower.img.dataset.aim + sin(t * .9) * .05 : sin(t * .9) * .17 - .02), lx = (tower.x + tower.w * .47) / cw, ly = (tower.y + tower.h * .208) / ch;
            const from = tower.w * .06 / cw;
            if (lit < .02) for (let r = from; r < reach; r++) for (let k = -2; k <= 2; k++) {
                const a = angle + k * .03, i = round(lx + cos(a) * r), j = round(ly - sin(a) * r * .75), f = 1 - r / reach;
                if (hash(i, j + floor(t * 4)) < f * .7) put(f > .6 ? '+' : f > .3 ? '-' : '.', i, j, LIGHT);
            } else for (let i = floor(lx - reach); i < lx - from; i++) {
                const r = lx - i, f = 1 - r / reach, mid = ly + Math.tan(angle) * r * .75, w = .6 + r * (.045 + .075 * lit);
                for (let j = floor(mid - w); j <= mid + w; j++) {
                    const s = 1 - Math.abs(j - mid) / (w + .5), v = s * (.35 + .75 * f) * (.55 + .6 * lit);
                    if (hash(i, j + floor(t * 4) * 7) < v * 1.25) put(v > .62 ? '#' : v > .45 ? '*' : v > .3 ? '+' : v > .15 ? '-' : '.', i, j, LIGHT);
                }
            }
        }
        for (let i = 0; i < cols; i++) {
            const y = sky + .45 * sin(i * .085 + t * .8) + .3 * sin(i * .19 - t);
            if (!behind(i, floor(y))) put('-', i, y, NAVY[7]);
            for (let j = ceil(y + .8); j < rows; j++) if (j > foot + 1 || !behind(i, j)) water(i, j, t);
        }
        const going = +ship.img.dataset.lit || 0;                 // 0 at rest, 1 under way (hover.js)
        lap(tower, tower.x, t);
        const [stern, bow] = lap(ship, x, t);
        for (let n = 0; n < 8 + round(going * 14); n++) {         // bow wave, then wake
            const f = (way * .8 + hash(n, 9) * (n > 7) + n / 8) % 1, big = 1 + going * (n > 7 ? 1.5 : .7);
            put(f < .4 ? '*' : f < .75 ? '+' : '.', round(bow + f * 4 * big), foot - round(sin(f * PI) * 1.4 * big - f * 1.2), NAVY[12]);
        }
        for (let n = 0; n < 34 + round(going * 50); n++) {
            const f = (way * .14 + hash(n, 3)) % 1, i = round(stern - 1 - f * (small ? 14 : 40)), j = foot + round((hash(n, 5) - .3) * (3.2 + going * 1.6) * f);
            if (i >= 0 && hash(n, floor(t * 3)) > f * .7) put(f < .3 ? 'x' : f < .6 ? '+' : '-', i, j, NAVY[f < .5 ? 10 : 6]);
        }
        if (going) for (let n = 0; n < 80; n++) {                 // smoke from the funnel, left behind as it thins
            const f = (way * .16 + hash(n, 13)) % 1, rise = Math.sqrt(f) * ship.h * .44 / ch, spread = (hash(n, 17) - .5) * (1.5 + f * 11);
            const i = round((x + ship.w * .115) / cw - f * ship.w * (small ? .1 : .30) / cw + spread), j = round(foot - ship.h * (ship.line - .385) / ch - rise + spread * .35 + sin(f * 7 + t) * .8);
            if (i >= 0 && hash(n, 19) < going * 1.1) put(f < .22 ? '#' : f < .42 ? 'x' : f < .62 ? '+' : f < .82 ? '-' : '.', i, j, NAVY[round((11 - 8 * f) * going)]);
        }
    };

    let last = 0, clock = 3;
    const tick = (now) => {
        requestAnimationFrame(tick);
        if (now - last < 66) return;
        clock += min(now - last, 130) / 1000;                     // a hidden tab doesn't make the sea jump
        last = now;
        draw(clock);
    };
    const again = () => { size(); draw(clock); };
    again();
    new ResizeObserver(again).observe(cv);
    addEventListener('load', again);
    for (const o of [tower, ship]) o.img.addEventListener('load', again);
    if (!still) requestAnimationFrame(tick);
})();

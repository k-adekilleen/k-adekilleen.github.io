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
        column: { twist: true },                                                 // the cursor turns the shaft; the grooves wind up and spring back
        helmet: { crest: true },                                                 // a breeze, and the cursor brushes the hair
        lighthouse: { lamp: [.45, .178, .554, .232] },                           // the lamp lights up; the beam is in sea.js
        ship: { size: 46 },                                                      // gets under way, in sea.js
        t38: { size: 38, pad: .24, stream: { rate: 70, long: [10, 30], go: [-1, .138], speed: .85 } },    // air tears them off towards the tail
        // no weight: characters drift away, the same on all three so that side stays calm
        satellite: { size: 38, pad: .24, stream: DRIFT }, tank: { size: 38, pad: .24, stream: DRIFT }, car: { size: 38, pad: .24, stream: DRIFT }
    };
    const CREST = [335 / 700, 610 / 1050], A0 = -.34, A1 = 2.52, LOCKS = 76;     // the helmet's crest: centre of its arc, its two ends, strands

    // The column's shaft, printed again while it is twisted: the geometry and the two ink screens of tools/pictures/column.py, in a shader.
    // The dots stay where they are and only the grooves move, so it reads as the same print.
    const shaft = () => {
        const N = 64, TOP = 318, END = 1452, CX = 501, half = (y) => 204 + 33 * Math.pow(clamp((y - TOP) / 1182), 1.15);
        const turn = new Float32Array(N), speed = new Float32Array(N); let gl, lost = false, loc, blend, shown = 0, size = 0, was = null;
        const cv = document.createElement('canvas');
        const start = () => {
            gl = cv.getContext('webgl', { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
            if (!gl) { lost = true; return; }
            const program = gl.createProgram(), add = (type, source) => { const o = gl.createShader(type); gl.shaderSource(o, source); gl.compileShader(o); gl.attachShader(program, o); };
            add(gl.VERTEX_SHADER, 'attribute vec3 a; varying vec2 at; varying float turn; void main() { at = a.xy; turn = a.z; gl_Position = vec4((a.x - 250.) / 250. - 1., 1. - (a.y - 318.) / 567., 0, 1); }');
            add(gl.FRAGMENT_SHADER, `precision highp float; varying vec2 at; varying float turn; uniform float px, on;
                float ink(float tone, float cell, float c, float s, float gain) {
                    vec2 p = at * 1.4, q = vec2(p.x * c + p.y * s, p.y * c - p.x * s) / cell;
                    float d = clamp((sqrt(max(tone, 0.) / 3.14159) * gain - length(q - floor(q + .5))) * cell * px + .5, 0., 1.);
                    return mix(d, 1., smoothstep(.80, .985, tone)) * smoothstep(.0, .06, tone);
                }
                void main() {
                    float u = (at.x - 501.) / (204. + 33. * pow(clamp((at.y - 318.) / 1182., 0., 1.), 1.15));
                    if (abs(u) >= .992) discard;
                    float th = asin(u), q = (th - turn) * 3.18310 + .5, p = fract(q) * 2. - 1., end = smoothstep(320., 348., at.y + 10. * p * p), na = th - p * .95 * end;
                    float lit = clamp(dot(vec2(sin(na), cos(na)), vec2(-.62, .66)) / .99879, 0., 1.);
                    float t = 1.02 - 1.22 * pow(lit, 1.05) + .16 * smoothstep(.1, 1.1, u) + .1 * end * (1. - p * p) - (u < .55 ? .22 * end * exp(-pow((abs(p) - 1.) / .07, 2.)) : 0.) + .35 * exp(-pow((at.y - 318.) / 14., 2.));
                    t = clamp(t, .015, 1.);
                    float fade = 1. - smoothstep(860., 1452., at.y), navy = ink(t * fade, 6., .96593, .25882, 1.14), silver = ink(clamp(t * 1.9 + .06, 0., .97) * fade, 6.3, .70711, .70711, 1.2);
                    vec3 c = mix(mix(vec3(213., 218., 239.), vec3(156., 157., 160.), silver), vec3(20., 28., 69.), navy) / 255.;
                    gl_FragColor = vec4(c * on, on);
                }`);
            gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { lost = true; return; }
            gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
            const a = gl.getAttribLocation(program, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 0, 0); loc = gl.getUniformLocation(program, 'px'); blend = gl.getUniformLocation(program, 'on');
            cv.addEventListener('webglcontextlost', () => { lost = true; });
        };
        const row = (y) => (y * 1500 - TOP) / (END - TOP) * (N - 1), angle = (x, y) => Math.asin(max(-.95, min(.95, (x * 1000 - CX) / half(y * 1500))));
        const at = (y) => { const r = max(0, min(N - 1.001, row(y))), i = floor(r); return turn[i] + (turn[i + 1] - turn[i]) * (r - i); };
        return {
            turn(dt, p) {
                let drag = 0, r = 0, most = 0;
                if (p) { const a = angle(p[0], p[1]); r = row(p[1]); if (was !== null) drag = max(-14, min(14, (a - was) / max(dt, .008))); was = a; } else was = null;
                for (let q = 0; q < 4; q++) {                                    // a wave of torsion runs along the stone, held at the capital
                    const h = dt / 4;
                    for (let i = 1; i < N; i++) {
                        const next = i < N - 1 ? turn[i + 1] : turn[i - 1], g = Math.exp(-(((i - r) / 6) ** 2));
                        speed[i] += ((turn[i - 1] + next - 2 * turn[i]) * 1500 - turn[i] * 16 - speed[i] * 2.4 + (abs(drag) > .2 ? (drag - speed[i]) * g * 16 : 0)) * h;
                    }
                    for (let i = 1; i < N; i++) { turn[i] = max(-1.5, min(1.5, turn[i] + speed[i] * h)); most = max(most, abs(turn[i]), abs(speed[i]) * .1); }
                }
                if (most < .004) { turn.fill(0); speed.fill(0); }
                shown = ease((most - .004) / .05);                                // the whole shaft changes over together, so no seam shows
                return most > .004;
            },
            nudge(p) { const r = row(p[1]); for (let i = 1; i < N; i++) speed[i] += 9 * Math.exp(-(((i - r) / 9) ** 2)); },
            print(ctx, a, d) {
                if (!gl && !lost) start();
                if (lost) return;
                const w = round(a.w * .5 * d), h = round(a.h * .756 * d);
                if (size !== w * 1e4 + h) { cv.width = w; cv.height = h; size = w * 1e4 + h; gl.viewport(0, 0, w, h); gl.uniform1f(loc, a.w * d / 1400); }
                gl.uniform1f(blend, shown);
                const v = []; for (let i = 0; i < N; i++) { const y = TOP + (END - TOP) * i / (N - 1); v.push(250, y, turn[i], 750, y, turn[i]); }
                gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, N * 2);
                ctx.drawImage(cv, .25 * a.w, .212 * a.h, .5 * a.w, .756 * a.h);
            },
            tone(x, y) {                                                         // the same shading, for the characters
                const Y = y * 1500, u = (x * 1000 - CX) / half(Y), w = y > .215 && y < .968 ? at(y) : 0;
                if (lost || abs(w) < .004 || abs(u) > .99) return null;
                const th = Math.asin(u), q = (th - w) * 3.1831 + .5, p = (q - floor(q)) * 2 - 1, na = th - p * .95, lit = clamp((-.62 * sin(na) + .66 * cos(na)) / .99879);
                return { v: clamp(1.02 - 1.22 * lit + .16 * ease((u - .1))) * (1 - ease((Y - 860) / 592)) + .06, k: clamp(abs(w) / .03) };
            }
        };
    };

    const attach = (img) => {
        const name = img.getAttribute('src').match(/([a-z0-9]+)\.(webp|png)/)[1], kind = KIND[name] || { size: 38 };   // a new picture gets the plain hover
        if (!img.dataset.cells) return;
        const [cols, rows, x0, y0, x1, y1, packed] = img.dataset.cells.split(' ').map((v, i) => i < 6 ? +v : v);
        const grid = packed.replace(/\((\d+)\)/g, (_, n) => '0'.repeat(+n)), cells = [], solid = new Map();
        for (let n = 0; n < grid.length; n++) {
            const v = parseInt(grid[n], 36), i = n % cols, j = floor(n / cols);
            if (!v) continue;
            const navy = (v >> 2) / 7, silver = (v & 3) / 3, dark = min(1, navy * 1.25), x = x0 + (i + .5) / cols * (x1 - x0), y = y0 + (j + .5) / rows * (y1 - y0);
            const c = { i, j, x, y, tone: navy * .92 + silver * .42 + .06, rgb: [128 - 108 * dark, 136 - 108 * dark, 176 - 107 * dark], h: hash(i, j), heat: 0, run: 0, k: false };
            c.lamp = !!kind.lamp && x > kind.lamp[0] && y > kind.lamp[1] && x < kind.lamp[2] && y < kind.lamp[3];
            cells.push(c); solid.set(j * 1000 + i, c);
        }

        const plate = img.classList.contains('plate'), host = plate ? img.offsetParent || img.parentElement : img.parentElement;
        const ratio = img.getAttribute('width') / img.getAttribute('height'), pad = kind.pad || .06;
        // Where the picture is drawn inside its box.
        const area = () => { const h = min(img.clientHeight, img.clientWidth / ratio), w = h * ratio; return { x: img.offsetLeft + img.clientWidth - w, y: img.offsetTop + img.clientHeight - h, w, h }; };
        let hit = host;
        if (plate) { hit = document.createElement('div'); hit.className = 'plate-hit'; host.append(hit); }
        const place = () => { if (!plate) return; const a = area(); Object.assign(hit.style, { left: a.x + x0 * a.w + 'px', top: a.y + y0 * a.h + 'px', width: (x1 - x0) * a.w + 'px', height: (min(y1, .95) - y0) * a.h + 'px' }); };

        let cv = null, ctx, sheet, at = null, on = false, lit = 0, all = 0, goal = 0, clock = 0, last = 0, frame = 0, timer = 0;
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
        const pour = (dt, a) => {
            const H = a.h / a.w, reach = (kind.size || .125 * a.h) / a.w;
            if (on && at && !still && all < .1) for (due += dt * s.rate; due > 1; due--) {
                const n = ++made, long = round(s.long[0] + (s.long[1] - s.long[0]) * hash(n, 4));
                const x = at[0] + (hash(n, 1) - .5) * 1.5 * reach, y = at[1] + (hash(n, 2) - .5) * 1.5 * reach / H;
                if (!solid.has(floor((y - y0) / (y1 - y0) * rows) * 1000 + floor((x - x0) / (x1 - x0) * cols))) continue;
                const q = hash(n, 5) * 6.283, go = s.float ? [cos(q), sin(q)] : s.go;
                drops.push({ x, y, go, v: s.speed * (.7 + .6 * hash(n, 3)), long, age: 0 });
            }
            runs.clear();
            const cw = (x1 - x0) / cols, mark = (x, y, k) => { const i = floor((x - x0) / (x1 - x0) * cols), j = floor((y - y0) / (y1 - y0) * rows), id = (j + 400) * 2000 + i + 400, was = runs.get(id); if (!was || was.k < k) runs.set(id, { i, j, k }); };
            drops = drops.filter((p) => {
                p.age += dt;
                p.x += p.go[0] * p.v * dt; p.y += p.go[1] * p.v * dt / H;
                const life = s.float ? 2.6 : 1.2, fade = clamp((life - p.age) / (life * .5));
                for (let q = 0; q < p.long; q++) mark(p.x - p.go[0] * q * cw, p.y - p.go[1] * q * cw / H, fade * (1 - q / p.long * .75));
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

        const twist = kind.twist && !still ? shaft() : null;

        const draw = (dt) => {
            const t = clock += dt, box = cv ? cv.a : area(), size = kind.size || .125 * box.h;
            let busy = on;
            lit = clamp(lit + (on ? dt / .6 : -dt / .8));
            all = still ? goal : goal > all ? min(goal, all + dt / .52) : max(goal, all - dt / .52);
            if (name === 'lighthouse' || name === 'ship') { img.dataset.lit = ease(lit).toFixed(3); if (at) img.dataset.aim = ((at[1] - .4) * .55).toFixed(3); }
            if (s) { pour(dt, box); if (drops.length) busy = true; }
            if (kind.crest && !still && blow(dt)) busy = true;
            if (twist && twist.turn(dt, on ? at : null)) busy = true;
            for (const c of cells) {
                c.heat = max(0, c.heat - dt / 1.15);
                if (on && at) c.heat = max(c.heat, clamp(1.6 * (1 - hypot((c.x - at[0]) * box.w, (c.y - at[1]) * box.h) / size)));
                const k = max(c.heat, c.lamp ? lit * 1.2 : 0);
                c.k = k > c.h * .96 + .02 || c.h < all; c.run = 0;
                if (c.k) busy = true;
            }
            if (!busy && !lit && !all && !goal) { close(); return false; }
            if (!cv) open();
            const { a, d, p } = cv, cw = (x1 - x0) * a.w / cols, ch = (y1 - y0) * a.h / rows, ox = x0 * a.w, oy = y0 * a.h, loose = [];
            for (const r of runs.values()) { const c = solid.get(r.j * 1000 + r.i); if (c && r.i >= 0 && r.i < cols) { if (r.k > .12) { c.run = r.k; c.k = true; } } else loose.push(r); }
            ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.setTransform(d, 0, 0, d, p * d, p * d);
            ctx.drawImage(img, 0, 0, a.w, a.h); if (twist) twist.print(ctx, a, d); ctx.font = `700 ${cw * 1.66}px ${FONT}`; ctx.textBaseline = 'top';
            const snap = (v) => round((v + p) * d) / d - p, type = (v) => RAMP[max(1, min(13, floor(v * 13.99)))];
            for (const c of cells) if (c.k) { const X = snap(ox + c.i * cw), Y = snap(oy + c.j * ch); ctx.clearRect(X, Y, snap(ox + (c.i + 1) * cw) - X, snap(oy + (c.j + 1) * ch) - Y); }
            for (const c of cells) if (c.k) {
                let v = c.tone, [r, g, b] = c.rgb;
                if (!still && c.h >= all) v += .05 * sin(t * 5 + c.h * 40);
                if (twist) { const w = twist.tone(c.x, c.y); if (w) { v += (w.v - v) * w.k; const q = min(1, w.v * 1.25); r += (128 - 108 * q - r) * w.k; g += (136 - 108 * q - g) * w.k; b += (176 - 107 * q - b) * w.k; } }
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
        hit.addEventListener('click', (e) => { if (!touch || hit.closest('a')) return; on = true; point(e); if (twist) twist.nudge(at); wake(); clearTimeout(timer); timer = setTimeout(leave, 2600); });   // on phones links still open at once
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

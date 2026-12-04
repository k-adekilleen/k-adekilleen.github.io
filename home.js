// Home hero: a temple rising out of a line-drawn sea.
// Plain 2D canvas, no libraries. Waves are drawn back-to-front and each one is
// filled underneath, so nearer swells hide the ones (and the temple) behind them.
// Moving the cursor through the sea leaves a wake: a dip under the cursor and
// small ripples shed along its path. Rendering pauses when the hero is off screen.
// The sky follows the clock in Austin: after dark there's a moon and a few stars.
// Type "ithaca" (or tap the temple three times) and a boat heads for home.
(() => {
    const canvas = document.getElementById('sea');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const hero = canvas.parentElement;

    const BLUE = '#1D31B4';
    const CREAM = '238, 233, 222';
    const SIGNAL = '#E8552A';
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let w = 0, h = 0, dpr = 1, small = false;
    let horizon = 0, lines = 0, step = 8;
    let temple = null;

    const mouse = { x: -9999, y: -9999, inside: false, sx: -9999, sy: -9999, presence: 0 };
    const ripples = [];           // {x, y, t0, amp}
    const RIPPLE_LIFE = 1700;     // ms
    const RIPPLE_SPEED = 0.11;    // px per ms
    const MAX_RIPPLES = 48;
    let lastDrop = null;
    const start = performance.now();

    function resize() {
        const r = hero.getBoundingClientRect();
        w = Math.max(1, Math.round(r.width));
        h = Math.max(1, Math.round(r.height));
        small = w < 720;
        dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        horizon = h * (small ? 0.74 : 0.68);
        lines = small ? 26 : 42;
        step = small ? 9 : 7;

        const tw = small ? Math.min(w * 0.72, 340) : Math.min(w * 0.36, 540);
        temple = {
            cx: small ? w * 0.5 : w * 0.72,
            w: tw,
            base: horizon + tw * 0.035,
        };
        if (reduceMotion) draw(performance.now());
    }

    // ---- Temple (front elevation, hexastyle) ----
    function drawTemple(rise, t) {
        const T = temple;
        const tw = T.w;
        const colN = 6;
        const colH = tw * 0.4;
        const stepH = tw * 0.022;
        const entH = tw * 0.075;
        const pedH = tw * 0.16;
        const yOff = (1 - rise) * (colH + entH + pedH) * 0.9;

        const left = T.cx - tw / 2;
        const right = T.cx + tw / 2;
        const stylobate = T.base - stepH * 3 + yOff;
        const colTop = stylobate - colH;
        const entTop = colTop - entH;
        const apex = entTop - pedH;

        ctx.save();
        ctx.lineWidth = 1.25;
        ctx.strokeStyle = `rgba(${CREAM}, 0.92)`;
        ctx.fillStyle = BLUE;

        // body fill so the sky graticule doesn't show through
        ctx.beginPath();
        ctx.moveTo(left - tw * 0.03, T.base + yOff);
        ctx.lineTo(left - tw * 0.03, entTop);
        ctx.lineTo(T.cx, apex);
        ctx.lineTo(right + tw * 0.03, entTop);
        ctx.lineTo(right + tw * 0.03, T.base + yOff);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        // steps
        for (let s = 0; s < 3; s++) {
            const y = T.base + yOff - stepH * s;
            const inset = tw * 0.012 * s;
            ctx.moveTo(left - tw * 0.03 + inset, y);
            ctx.lineTo(right + tw * 0.03 - inset, y);
        }
        ctx.moveTo(left - tw * 0.03 + tw * 0.024, stylobate);
        ctx.lineTo(right + tw * 0.03 - tw * 0.024, stylobate);

        // columns with flutes
        const span = tw * 0.92;
        const colW = span / colN * 0.42;
        for (let i = 0; i < colN; i++) {
            const cx = T.cx - span / 2 + span / colN * (i + 0.5);
            const x0 = cx - colW / 2, x1 = cx + colW / 2;
            // shaft (slight taper)
            ctx.moveTo(x0, stylobate);
            ctx.lineTo(x0 + colW * 0.06, colTop + entH * 0.32);
            ctx.moveTo(x1, stylobate);
            ctx.lineTo(x1 - colW * 0.06, colTop + entH * 0.32);
            // flutes
            for (let f = 1; f < 4; f++) {
                const fx = x0 + (colW / 4) * f;
                ctx.moveTo(fx, stylobate - 2);
                ctx.lineTo(fx + (cx - fx) * 0.06, colTop + entH * 0.4);
            }
            // capital (echinus + abacus)
            ctx.moveTo(x0 - colW * 0.18, colTop);
            ctx.lineTo(x1 + colW * 0.18, colTop);
            ctx.moveTo(x0 - colW * 0.18, colTop);
            ctx.lineTo(x0 - colW * 0.18, colTop + entH * 0.16);
            ctx.lineTo(x1 + colW * 0.18, colTop + entH * 0.16);
            ctx.lineTo(x1 + colW * 0.18, colTop);
            ctx.moveTo(x0 - colW * 0.1, colTop + entH * 0.16);
            ctx.quadraticCurveTo(cx, colTop + entH * 0.5, x1 + colW * 0.1, colTop + entH * 0.16);
        }

        // entablature: architrave, frieze with triglyphs, cornice
        const eL = left - tw * 0.02, eR = right + tw * 0.02;
        ctx.moveTo(eL, colTop); ctx.lineTo(eR, colTop);
        ctx.moveTo(eL, colTop - entH * 0.38); ctx.lineTo(eR, colTop - entH * 0.38);
        ctx.moveTo(eL, entTop + entH * 0.12); ctx.lineTo(eR, entTop + entH * 0.12);
        ctx.moveTo(eL - tw * 0.012, entTop); ctx.lineTo(eR + tw * 0.012, entTop);
        ctx.moveTo(eL, colTop); ctx.lineTo(eL, entTop);
        ctx.moveTo(eR, colTop); ctx.lineTo(eR, entTop);
        const tri = 13;
        for (let i = 0; i <= tri; i++) {
            const x = eL + (eR - eL) * (i / tri);
            const y0 = colTop - entH * 0.38, y1 = entTop + entH * 0.12;
            ctx.moveTo(x - tw * 0.006, y0); ctx.lineTo(x - tw * 0.006, y1);
            ctx.moveTo(x + tw * 0.006, y0); ctx.lineTo(x + tw * 0.006, y1);
        }

        // pediment
        ctx.moveTo(eL - tw * 0.012, entTop);
        ctx.lineTo(T.cx, apex);
        ctx.lineTo(eR + tw * 0.012, entTop);
        ctx.moveTo(eL + tw * 0.04, entTop - pedH * 0.12);
        ctx.lineTo(T.cx, apex + pedH * 0.24);
        ctx.lineTo(eR - tw * 0.04, entTop - pedH * 0.12);
        ctx.closePath();
        ctx.stroke();

        // acroterion beacon at the apex (a nod to a mast light)
        const blink = 0.55 + 0.45 * Math.sin(t * 0.0025);
        ctx.fillStyle = SIGNAL;
        ctx.globalAlpha = rise * blink;
        ctx.beginPath();
        ctx.arc(T.cx, apex - 6, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.restore();

        return { apex, cx: T.cx, top: entTop };
    }

    // ---- Astrolabe ring behind the temple ----
    function drawRing(t, rise) {
        const T = temple;
        const r = T.w * 0.56;
        const cy = horizon - T.w * 0.3;
        const rot = reduceMotion ? 0 : t * 0.00002;
        ctx.save();
        ctx.translate(T.cx, cy);
        ctx.globalAlpha = 0.55 * rise;
        ctx.strokeStyle = `rgba(${CREAM}, 0.55)`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([1, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.rotate(rot);
        ctx.beginPath();
        for (let i = 0; i < 120; i++) {
            const a = (i / 120) * Math.PI * 2;
            const len = i % 10 === 0 ? 14 : i % 5 === 0 ? 9 : 5;
            ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            ctx.lineTo(Math.cos(a) * (r + len), Math.sin(a) * (r + len));
        }
        ctx.stroke();

        ctx.restore();
    }

    // ---- Night sky (Austin local time) ----
    function austinHour() {
        try {
            const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
            return +parts.find((p) => p.type === 'hour').value;
        } catch (e) { return new Date().getHours(); }
    }
    const isNight = () => { const hr = austinHour(); return hr >= 19 || hr < 6; };
    let night = isNight();
    setInterval(() => { night = isNight(); }, 60000);

    // fixed star field so it doesn't reshuffle on resize
    const stars = [];
    let seed = 2026;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 46; i++) stars.push({ x: rnd(), y: rnd(), r: rnd() < 0.15 ? 1.4 : 0.8, p: rnd() * 6.28 });

    function drawSky(t) {
        if (!night) return;
        ctx.save();
        for (const s of stars) {
            const tw = reduceMotion ? 0.7 : 0.45 + 0.35 * Math.sin(t * 0.0012 + s.p);
            ctx.fillStyle = `rgba(${CREAM}, ${tw.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(s.x * w, s.y * (horizon - 40), s.r, 0, Math.PI * 2);
            ctx.fill();
        }
        // crescent moon, up and to the left of the temple
        const mx = small ? w * 0.82 : temple.cx - temple.w * 0.75;
        const my = small ? horizon * 0.42 : horizon * 0.26;
        const mr = small ? 14 : 20;
        ctx.fillStyle = `rgba(${CREAM}, 0.9)`;
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = BLUE;
        ctx.beginPath();
        ctx.arc(mx + mr * 0.42, my - mr * 0.22, mr * 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // ---- A boat bound for Ithaca ----
    let voyage = null;   // start time
    const VOYAGE = 14000;
    function sail() { if (voyage === null) { voyage = performance.now() - start; play(); } }
    function drawBoat(t) {
        if (voyage === null) return;
        const k = (t - voyage) / VOYAGE;
        if (k >= 1) { voyage = null; return; }
        const x = w + 60 - (w + 120) * k;
        const bob = Math.sin(t * 0.004) * 1.6;
        const y = horizon + (h - horizon) * 0.32 + bob;
        const sc = small ? 1 : 1.5;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(sc, sc);
        ctx.strokeStyle = `rgba(${CREAM}, 0.95)`;
        ctx.fillStyle = BLUE;
        ctx.lineWidth = 1.25;
        ctx.beginPath();                       // hull, bow to the left
        ctx.moveTo(-30, -6); ctx.lineTo(26, -6); ctx.lineTo(18, 2); ctx.lineTo(-22, 2); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.beginPath();                       // mast and square sail
        ctx.moveTo(0, -6); ctx.lineTo(0, -44);
        ctx.moveTo(-14, -40); ctx.lineTo(14, -40); ctx.lineTo(12, -14); ctx.lineTo(-12, -14); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.beginPath();                       // oars
        for (let i = 0; i < 4; i++) { ctx.moveTo(-16 + i * 9, -2); ctx.lineTo(-20 + i * 9, 8); }
        ctx.stroke();
        ctx.fillStyle = SIGNAL;                // eye on the bow
        ctx.beginPath(); ctx.arc(-24, -2, 1.6, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    // ---- Sea ----
    function waveY(x, i, t, baseY, k) {
        const s = t * 0.001;
        const freq = 1 / (0.35 + k * 1.4);
        const amp = 1.5 + 22 * Math.pow(k, 1.6);
        let v =
            Math.sin(x * 0.011 * freq + s * 0.9 + i * 0.43) * 0.55 +
            Math.sin(x * 0.027 * freq - s * 1.3 + i * 0.21) * 0.3 +
            Math.sin(x * 0.004 * freq + s * 0.35 + i * 0.07) * 0.6;
        let y = baseY + v * amp;

        // wake: ripples shed along the cursor's path (only those near this line)
        const near = lineRipples;
        let wake = 0;
        for (let p = 0; p < near.length; p++) {
            const rp = near[p];
            const age = t - rp.t0;
            const radius = 6 + age * RIPPLE_SPEED;
            const dx = x - rp.x;
            if (dx > radius + 40 || dx < -radius - 40) continue;
            const dy = (baseY - rp.y) * 2.4;
            const off = Math.sqrt(dx * dx + dy * dy) - radius;
            if (off > 44 || off < -44) continue;
            const fade = 1 - age / RIPPLE_LIFE;
            wake += Math.exp(-(off * off) / 520) * Math.cos(off * 0.13) * fade * fade * rp.amp;
        }
        if (wake) {
            const cap = 1.6;
            wake = wake > cap ? cap : wake < -cap ? -cap : wake;
            y -= wake * (3 + 11 * k);
        }
        // the hull: water pressed down right under the cursor, piled up around it
        if (mouse.presence > 0.01) {
            const dx = x - mouse.sx;
            const dy = (baseY - mouse.sy) * 2.4;
            const d2 = dx * dx + dy * dy;
            if (d2 < 9000) {
                const d = Math.sqrt(d2);
                y += mouse.presence * (4 + 10 * k) * (Math.exp(-d2 / 450) - 0.45 * Math.exp(-((d - 34) * (d - 34)) / 220));
            }
        }
        return y;
    }

    const lineRipples = [];
    function drawSea(t) {
        for (let p = ripples.length - 1; p >= 0; p--) if (t - ripples[p].t0 > RIPPLE_LIFE) ripples.splice(p, 1);
        const depth = h - horizon + 24;
        for (let i = 0; i < lines; i++) {
            const k = i / (lines - 1);
            const baseY = horizon + depth * Math.pow(k, 1.75);
            lineRipples.length = 0;
            for (let p = 0; p < ripples.length; p++) {
                const rp = ripples[p];
                const reach = 6 + (t - rp.t0) * RIPPLE_SPEED + 40;
                if (Math.abs(baseY - rp.y) * 2.4 < reach) lineRipples.push(rp);
            }
            ctx.beginPath();
            ctx.moveTo(-10, waveY(-10, i, t, baseY, k));
            for (let x = -10 + step; x <= w + 10; x += step) {
                ctx.lineTo(x, waveY(x, i, t, baseY, k));
            }
            ctx.lineTo(w + 10, h + 10);
            ctx.lineTo(-10, h + 10);
            ctx.closePath();
            ctx.fillStyle = BLUE;
            ctx.fill();
            ctx.strokeStyle = `rgba(${CREAM}, ${(0.18 + 0.62 * Math.pow(k, 0.8)).toFixed(3)})`;
            ctx.lineWidth = i === 0 ? 1.1 : 1;
            ctx.stroke();
        }
    }

    function draw(now) {
        const t = now - start;
        const rise = reduceMotion ? 1 : Math.min(1, Math.max(0, (t - 250) / 2600));
        const eased = 1 - Math.pow(1 - rise, 3);


        const overSea = mouse.inside && mouse.y > horizon - 6;
        mouse.presence += ((overSea ? 1 : 0) - mouse.presence) * 0.08;
        if (mouse.sx < -999) { mouse.sx = mouse.x; mouse.sy = mouse.y; }
        mouse.sx += (mouse.x - mouse.sx) * 0.25;
        mouse.sy += (Math.max(mouse.y, horizon) - mouse.sy) * 0.25;

        ctx.fillStyle = BLUE;
        ctx.fillRect(0, 0, w, h);
        drawSky(t);
        drawRing(t, eased);
        drawTemple(eased, t);
        drawSea(reduceMotion ? 0 : t);
        drawBoat(t);
    }

    // ---- Loop control ----
    let raf = 0, visible = true;
    function loop(now) {
        draw(now);
        if (reduceMotion && voyage === null) { raf = 0; return; }
        raf = requestAnimationFrame(loop);
    }
    function play() { if (!raf && (!reduceMotion || voyage !== null) && visible && !document.hidden) raf = requestAnimationFrame(loop); }
    function pause() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }

    if ('IntersectionObserver' in window) {
        new IntersectionObserver(([e]) => {
            visible = e.isIntersecting;
            visible ? play() : pause();
        }).observe(hero);
    }
    document.addEventListener('visibilitychange', () => (document.hidden ? pause() : play()));

    // ---- Pointer: hover only, so scrolling and tapping are never affected ----
    hero.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
        const r = canvas.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        mouse.x = x; mouse.y = y; mouse.inside = true;
        if (reduceMotion || y < horizon - 6) { lastDrop = null; return; }
        const now = performance.now() - start;
        if (!lastDrop) { lastDrop = { x, y, t: now }; return; }
        const dist = Math.hypot(x - lastDrop.x, y - lastDrop.y);
        if (dist >= 22) {
            const speed = dist / Math.max(16, now - lastDrop.t); // px per ms
            ripples.push({ x, y: Math.max(y, horizon + 4), t0: now, amp: Math.min(1, 0.3 + speed * 0.6) });
            if (ripples.length > MAX_RIPPLES) ripples.shift();
            lastDrop = { x, y, t: now };
        }
    });
    hero.addEventListener('pointerleave', () => { mouse.inside = false; lastDrop = null; });

    // ---- Easter egg triggers ----
    let typed = '';
    document.addEventListener('keydown', (e) => {
        if (e.key.length !== 1 || e.metaKey || e.ctrlKey) return;
        typed = (typed + e.key.toLowerCase()).slice(-6);
        if (typed === 'ithaca') sail();
    });
    let taps = [];
    canvas.addEventListener('click', (e) => {
        const r = canvas.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        const T = temple;
        if (Math.abs(x - T.cx) > T.w * 0.55 || y > T.base || y < T.base - T.w * 0.75) return;
        const now = performance.now();
        taps = taps.filter((n) => now - n < 1500).concat(now);
        if (taps.length >= 3) { taps = []; sail(); }
    });

    let rt = 0;
    window.addEventListener('resize', () => {
        clearTimeout(rt);
        rt = setTimeout(resize, 120);
    });

    resize();
    if (reduceMotion) {
        draw(performance.now());
        if (document.fonts) document.fonts.ready.then(() => draw(performance.now()));
    } else {
        play();
    }
})();

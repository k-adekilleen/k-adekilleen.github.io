// Shared behaviour: the printed object "develops" in, and a note for anyone reading the source.
(() => {
    const root = document.documentElement;
    const img = document.querySelector('.plate');
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const show = () => { if (img) img.classList.add('developed'); };

    if (!img || reduce || !window.requestAnimationFrame) { show(); }
    else {
        const develop = () => {
            const W = img.naturalWidth, H = img.naturalHeight;
            if (!W || !H) return show();
            let alpha;
            try {
                const off = document.createElement('canvas');
                off.width = W; off.height = H;
                const octx = off.getContext('2d');
                octx.drawImage(img, 0, 0);
                alpha = octx.getImageData(0, 0, W, H).data;
            } catch (e) { return show(); }

            // Integral image of ink coverage, so each dot can read the mean of its cell.
            const S = new Float32Array((W + 1) * (H + 1));
            for (let y = 0; y < H; y++) {
                let row = 0;
                for (let x = 0; x < W; x++) {
                    row += alpha[(y * W + x) * 4 + 3] / 255;
                    S[(y + 1) * (W + 1) + x + 1] = S[y * (W + 1) + x + 1] + row;
                }
            }
            const box = (x0, y0, x1, y1) => S[y1 * (W + 1) + x1] - S[y0 * (W + 1) + x1] - S[y1 * (W + 1) + x0] + S[y0 * (W + 1) + x0];

            // Same 15-degree screen the images were printed with.
            const cell = 6.2, a = 15 * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
            const dots = [];
            const R = Math.ceil(Math.hypot(W, H) / cell) + 2;
            for (let i = -R; i < R; i++) {
                for (let j = -R; j < R; j++) {
                    const u = i + 0.5, v = j + 0.5;
                    const x = (u * ca - v * sa) * cell, y = (u * sa + v * ca) * cell;
                    if (x < 3 || y < 3 || x >= W - 3 || y >= H - 3) continue;
                    const m = box(Math.floor(x - 3), Math.floor(y - 3), Math.floor(x + 3), Math.floor(y + 3)) / 36;
                    if (m > 0.02) dots.push(x, y, cell * Math.sqrt(m / Math.PI), Math.random());
                }
            }

            // Overlay a canvas exactly on the image's drawn area; it stays after the
            // develop-in so the loupe can redraw the dots under the cursor.
            const parent = img.offsetParent || img.parentElement;
            const cv = document.createElement('canvas');
            cv.className = 'plate-ink';
            cv.setAttribute('aria-hidden', 'true');
            parent.appendChild(cv);
            const ctx = cv.getContext('2d');
            let scale = 1;
            const layout = () => {
                img.classList.remove('inked');
                const bw = img.clientWidth, bh = img.clientHeight;
                img.classList.add('inked');
                if (!bw || !bh) return;
                scale = Math.min(bw / W, bh / H);
                const dw = W * scale, dh = H * scale;
                const pos = getComputedStyle(img).objectPosition || '100% 100%';
                const atRight = !/^(0(%|px)?|left)\b/.test(pos);
                const dpr = Math.min(window.devicePixelRatio || 1, 2);
                cv.width = Math.round(dw * dpr); cv.height = Math.round(dh * dpr);
                Object.assign(cv.style, {
                    left: img.offsetLeft + (atRight ? bw - dw : (bw - dw) / 2) + 'px',
                    top: img.offsetTop + (bh - dh) + 'px',
                    width: dw + 'px', height: dh + 'px'
                });
                ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
            };
            cv.style.opacity = getComputedStyle(img).opacity;
            img.classList.add('inked');
            layout();

            // Loupe: dots near the pointer swell and push gently outward.
            const lens = { x: -1e4, y: -1e4, tx: -1e4, ty: -1e4, s: 0, ts: 0 };
            const SIG = 95, AMP = 1.5, MAXR = 4.6, CUT = 9 * SIG * SIG, S2 = 2 * SIG * SIG;
            const DUR = 1600, GROW = 420, n = dots.length / 4;
            const ease = (t) => 1 - Math.pow(1 - t, 3);
            let start = 0, running = false;
            const draw = (now) => {
                if (!start) start = now;
                const t = now - start;
                lens.x += (lens.tx - lens.x) * 0.25; lens.y += (lens.ty - lens.y) * 0.25;
                lens.s += (lens.ts - lens.s) * 0.12;
                ctx.clearRect(0, 0, W, H);
                ctx.fillStyle = 'rgb(28,40,104)';
                ctx.beginPath();
                const on = lens.s > 0.002;
                for (let k = 0; k < n; k++) {
                    const p = (t - dots[4 * k + 3] * (DUR - GROW)) / GROW;
                    if (p <= 0) continue;
                    let x = dots[4 * k], y = dots[4 * k + 1], r = dots[4 * k + 2] * ease(Math.min(p, 1));
                    if (on) {
                        const dx = x - lens.x, dy = y - lens.y, q = dx * dx + dy * dy;
                        if (q < CUT) {
                            const f = lens.s * Math.exp(-q / S2);
                            r = Math.min(r * (1 + AMP * f), MAXR);
                            x += dx * 0.28 * f; y += dy * 0.28 * f;
                        }
                    }
                    if (r < 0.15) continue;
                    ctx.moveTo(x + r, y);
                    ctx.arc(x, y, r, 0, 6.2832);
                }
                ctx.fill();
                const settling = Math.abs(lens.ts - lens.s) > 0.004 || Math.hypot(lens.tx - lens.x, lens.ty - lens.y) > 0.5;
                if (t < DUR || settling) requestAnimationFrame(draw); else running = false;
            };
            const kick = () => { if (!running) { running = true; requestAnimationFrame(draw); } };
            const aim = (e) => {
                const r = cv.getBoundingClientRect();
                lens.tx = (e.clientX - r.left) / r.width * W;
                lens.ty = (e.clientY - r.top) / r.height * H;
                if (lens.s < 0.01) { lens.x = lens.tx; lens.y = lens.ty; }
                lens.ts = 1; kick();
            };
            const release = () => { lens.ts = 0; kick(); };
            cv.addEventListener('pointermove', aim);
            cv.addEventListener('pointerdown', aim);
            cv.addEventListener('pointerleave', release);
            cv.addEventListener('pointercancel', release);
            cv.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') release(); });

            let rt;
            window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { layout(); kick(); }, 120); });
            kick();
        };
        if (img.complete && img.naturalWidth) develop();
        else { img.addEventListener('load', develop, { once: true }); img.addEventListener('error', show, { once: true }); }
    }

    // Recordings: a closer crop on phones, and play only while on screen and if motion is welcome.
    document.querySelectorAll('.demo video').forEach((v) => {
        if (v.dataset.phonePoster && matchMedia('(max-width: 600px)').matches) v.poster = v.dataset.phonePoster;
        // Our own button sits under the picture, so controls never cover the captions in the recording.
        const button = document.createElement('button');
        button.type = 'button';
        const label = () => { button.textContent = v.paused ? 'Play' : 'Pause'; };
        let held = reduce;
        button.addEventListener('click', () => { held = !v.paused; if (held) v.pause(); else v.play().catch(() => {}); });
        v.addEventListener('play', label);
        v.addEventListener('pause', label);
        label();
        v.removeAttribute('controls');
        v.after(button);
        if (!window.IntersectionObserver) return;
        new IntersectionObserver(([e]) => {
            if (!e.isIntersecting) v.pause();
            else if (!held) v.play().catch(() => {});
        }, { threshold: 0.4 }).observe(v);
    });

    if (window.console && !window.__kkHello) {
        window.__kkHello = true;
        console.log('%cHello there.', 'font: 500 18px Georgia, serif; color: #141C45;');
        console.log('Thanks for looking under the hood. Every image here is a halftone, printed in one navy ink.\nIf you want to talk: kadekilleen23@gmail.com');
    }
})();

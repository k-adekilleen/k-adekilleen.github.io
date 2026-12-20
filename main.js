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

            // Overlay a canvas exactly on the image's drawn area.
            const parent = img.offsetParent || img.parentElement;
            const bw = img.clientWidth, bh = img.clientHeight;
            const scale = Math.min(bw / W, bh / H);
            const dw = W * scale, dh = H * scale;
            const fit = getComputedStyle(img).objectPosition || '100% 100%';
            const right = !/^0(%|px)?\b|left/.test(fit);
            const left = img.offsetLeft + (right ? bw - dw : (bw - dw) / 2);
            const top = img.offsetTop + (bh - dh);
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const cv = document.createElement('canvas');
            cv.className = 'plate-ink';
            cv.setAttribute('aria-hidden', 'true');
            cv.width = Math.round(dw * dpr); cv.height = Math.round(dh * dpr);
            Object.assign(cv.style, { left: left + 'px', top: top + 'px', width: dw + 'px', height: dh + 'px', opacity: getComputedStyle(img).opacity });
            parent.appendChild(cv);
            const ctx = cv.getContext('2d');
            ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
            ctx.fillStyle = 'rgb(28,40,104)';

            const DUR = 1600, GROW = 420, n = dots.length / 4;
            const ease = (t) => 1 - Math.pow(1 - t, 3);
            let start = 0;
            const frame = (now) => {
                if (!start) start = now;
                const t = now - start;
                ctx.clearRect(0, 0, W, H);
                ctx.beginPath();
                for (let k = 0; k < n; k++) {
                    const p = (t - dots[4 * k + 3] * (DUR - GROW)) / GROW;
                    if (p <= 0) continue;
                    const r = dots[4 * k + 2] * ease(Math.min(p, 1));
                    if (r < 0.15) continue;
                    const x = dots[4 * k], y = dots[4 * k + 1];
                    ctx.moveTo(x + r, y);
                    ctx.arc(x, y, r, 0, 6.2832);
                }
                ctx.fill();
                if (t < DUR) requestAnimationFrame(frame);
                else {
                    show();
                    cv.style.transition = 'opacity .35s ease';
                    requestAnimationFrame(() => { cv.style.opacity = '0'; });
                    setTimeout(() => cv.remove(), 450);
                }
            };
            requestAnimationFrame(frame);
        };
        if (img.complete && img.naturalWidth) develop();
        else { img.addEventListener('load', develop, { once: true }); img.addEventListener('error', show, { once: true }); }
    }

    if (window.console && !window.__kkHello) {
        window.__kkHello = true;
        console.log('%cHello there.', 'font: 500 18px Georgia, serif; color: #141C45;');
        console.log('Thanks for looking under the hood. Every image here is a halftone, printed in one navy ink.\nIf you want to talk: kadekilleen23@gmail.com');
    }
})();

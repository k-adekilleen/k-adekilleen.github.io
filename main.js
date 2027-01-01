// Shared behaviour: pictures arrive as characters and turn into prints, and a note for anyone reading the source.
(() => {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Pictures arrive as text characters, drawn at once from the small grid in data-cells (tools/cells.py),
    // then each cell flips to the finished print, one time only. The image itself takes over at the end.
    const RAMP = ' .,:;-=+*ox#%@';
    const FONT = '"JetBrains Mono", Menlo, Consolas, monospace';
    const HOLD = 420, FLIP = 850;
    const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

    const arrive = (img) => {
        const done = () => { img.classList.add('printed'); img.dispatchEvent(new Event('printed')); };
        const [cols, rows, x0, y0, x1, y1, packed] = img.dataset.cells.split(' ').map((v, i) => i < 6 ? +v : v);
        const boxW = img.clientWidth, boxH = img.clientHeight;
        if (!packed || !boxW || !boxH) return done();
        const grid = packed.replace(/\((\d+)\)/g, (_, n) => '0'.repeat(+n));

        // Lay a canvas exactly over the printed part of the picture.
        const fullW = +img.getAttribute('width'), fullH = +img.getAttribute('height');
        const scale = Math.min(boxW / fullW, boxH / fullH), w = fullW * scale, h = fullH * scale;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
        cv.className = 'print-cells';
        cv.setAttribute('aria-hidden', 'true');
        cv.width = Math.round((x1 - x0) * w * dpr);
        cv.height = Math.round((y1 - y0) * h * dpr);
        Object.assign(cv.style, {
            left: img.offsetLeft + boxW - w + x0 * w + 'px', top: img.offsetTop + boxH - h + y0 * h + 'px',
            width: (x1 - x0) * w + 'px', height: (y1 - y0) * h + 'px'
        });
        (img.offsetParent || img.parentElement).append(cv);
        img.classList.add('printing');

        const cw = cv.width / cols, ch = cv.height / rows, queue = [];
        for (let n = 0; n < grid.length; n++) {
            const v = parseInt(grid[n], 36);
            if (!v) continue;
            const i = n % cols, j = Math.floor(n / cols), navy = (v >> 2) / 7, silver = (v & 3) / 3;
            const far = Math.min(1, Math.hypot(i / cols * 2 - 1, j / rows * 2 - 1) / 1.42);
            queue.push({ i, j, navy, silver, order: 0.55 * hash(i, j) + 0.45 * far });
        }
        queue.sort((a, b) => a.order - b.order);
        ctx.font = `700 ${cw * 1.66}px ${FONT}`;
        ctx.textBaseline = 'top';

        let over = false;
        const finish = () => { if (over) return; over = true; cv.remove(); removeEventListener('resize', finish); done(); };
        addEventListener('resize', finish);
        const pass = (time, act) => new Promise((next) => {
            let at = 0, start = 0;
            const frame = (now) => {
                if (over) return;
                start = start || now;
                const to = Math.min(queue.length, Math.ceil((now - start) / time * queue.length));
                for (; at < to; at++) act(queue[at]);
                if (at < queue.length) requestAnimationFrame(frame); else next();
            };
            requestAnimationFrame(frame);
        });
        const loaded = new Promise((next) => {
            if (img.complete) return next();
            img.addEventListener('load', next, { once: true });
            img.addEventListener('error', next, { once: true });
        }).then(() => img.decode ? img.decode().catch(() => {}) : 0);

        pass(240, ({ i, j, navy, silver }) => {
            const k = RAMP[Math.min(13, Math.floor((navy * 0.92 + silver * 0.42 + 0.06) * 13.99))];
            const dark = Math.min(1, navy * 1.25);
            ctx.fillStyle = `rgb(${128 - 108 * dark | 0},${136 - 108 * dark | 0},${176 - 107 * dark | 0})`;
            ctx.fillText(k, i * cw, j * ch);
        }).then(() => Promise.all([loaded, new Promise((next) => setTimeout(next, HOLD))])).then(() => {
            const W = img.naturalWidth, H = img.naturalHeight;
            if (!W || over) return finish();
            const sx = (x1 - x0) * W / cv.width, sy = (y1 - y0) * H / cv.height;
            return pass(FLIP, ({ i, j }) => {
                const x = Math.floor(i * cw), y = Math.floor(j * ch), a = Math.ceil((i + 1) * cw) - x, b = Math.ceil((j + 1) * ch) - y;
                ctx.clearRect(x, y, a, b);
                ctx.drawImage(img, x0 * W + x * sx, y0 * H + y * sy, a * sx, b * sy, x, y, a, b);
            }).then(finish);
        });
    };

    const pictures = [...document.querySelectorAll('img[data-cells]')];
    if (reduce || !window.IntersectionObserver) pictures.forEach((img) => img.classList.add('printed'));
    else {
        const onScreen = new IntersectionObserver((entries) => entries.forEach((e) => {
            if (!e.isIntersecting) return;
            onScreen.unobserve(e.target);
            arrive(e.target);
        }), { threshold: 0.05 });
        pictures.forEach((img) => { img.classList.add('waiting'); onScreen.observe(img); });
    }

    // About: swap Experience for Off the clock, and back.
    const tabs = [...document.querySelectorAll('.list-tabs button')], lists = document.querySelector('.lists');
    tabs.forEach((tab, n) => tab.addEventListener('click', () => {
        lists.classList.toggle('off', n === 1);
        tabs.forEach((t) => t.setAttribute('aria-pressed', t === tab));
    }));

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
        console.log('Thanks for looking under the hood. Every image here is a halftone, printed in navy and silver ink.\nIf you want to talk: kadekilleen23@gmail.com');
    }
})();

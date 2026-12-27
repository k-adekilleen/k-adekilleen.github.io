// The one picture hover, on Home, About and Contact: the printed object comes slightly apart,
// like the drums of a column. The lighthouse also lights up.
(() => {
    const img = document.querySelector('.plate');
    if (!img) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const name = img.getAttribute('src').match(/([a-z]+)\.png/)[1];

    // ink: the printed area, in fractions of the picture (left, top, right, bottom).
    // parts: an outline in percent of the picture, then how far it moves right and up, counted in gaps.
    const slab = (top, bottom) => [[0, top], [100, top], [100, bottom], [0, bottom]];
    const crest = [[25.8, 40.2], [29.8, 40.4], [34.7, 39], [41.1, 38.1], [49.2, 37.7], [57.3, 38.6], [64.5, 41], [70.2, 44.5], [73.9, 48.8], [75.5, 53.7], [75.5, 60.1], [75.8, 65.5]];
    const object = {
        column: { ink: [.198, .1, .802, .975], parts: [[slab(0, 21.3), 0, 3], [slab(21.3, 41.5), 0, 2], [slab(41.5, 62.5), 0, 1], [slab(62.5, 100), 0, 0]] },
        helmet: { ink: [.049, .223, .947, .953], parts: [[[[0, 0], [0, 40.2], ...crest, [100, 65.5], [100, 0]], 1, 1.6], [[[0, 40.2], ...crest, [100, 65.5], [100, 100], [0, 100]], 0, 0]] },
        lighthouse: { ink: [.185, .02, .815, .935], parts: [[slab(0, 23.1), 0, 2], [slab(23.1, 39.2), 0, 1], [slab(39.2, 100), 0, 0]], lamp: [.5, .09] }
    }[name];
    if (!object) return;

    const host = img.offsetParent || img.parentElement;
    const hit = document.createElement('div');
    hit.className = 'plate-hit';
    host.append(hit);

    // Where the picture is drawn inside its box. main.js usually redraws it on a canvas of exactly that size.
    const printed = () => host.querySelector('.plate-ink');
    const area = () => {
        const cv = printed();
        if (cv && cv.offsetWidth) return { x: cv.offsetLeft, y: cv.offsetTop, w: cv.offsetWidth, h: cv.offsetHeight };
        const s = Math.min(img.clientWidth / 1000, img.clientHeight / 1500), w = 1000 * s, h = 1500 * s;
        return { x: img.offsetLeft + img.clientWidth - w, y: img.offsetTop + img.clientHeight - h, w, h };
    };
    const place = () => {
        const a = area(), [l, t, r, b] = object.ink;
        Object.assign(hit.style, { left: a.x + l * a.w + 'px', top: a.y + t * a.h + 'px', width: (r - l) * a.w + 'px', height: (b - t) * a.h + 'px' });
    };

    let open = false, stage = null, closing = 0;
    const build = () => {
        const a = area(), cv = printed(), gap = Math.max(2.5, a.h * .0095);
        stage = document.createElement('div');
        stage.className = 'plate-parts';
        stage.setAttribute('aria-hidden', 'true');
        Object.assign(stage.style, { left: a.x + 'px', top: a.y + 'px', width: a.w + 'px', height: a.h + 'px', opacity: cv ? cv.style.opacity : getComputedStyle(img).opacity });
        if (object.lamp) {
            const lamp = document.createElement('div'), size = a.h * 1.15, lift = object.parts[0][2] * gap;
            lamp.className = 'lamp';
            Object.assign(lamp.style, { width: size + 'px', height: size + 'px', left: object.lamp[0] * a.w - size / 2 + 'px', top: object.lamp[1] * a.h - lift - size / 2 + 'px' });
            stage.append(lamp);
        }
        for (const [outline, x, y] of object.parts) {
            let part;
            if (cv) { part = document.createElement('canvas'); part.width = cv.width; part.height = cv.height; part.getContext('2d').drawImage(cv, 0, 0); }
            else { part = new Image(); part.src = img.src; part.alt = ''; }
            part.className = 'part';
            part.style.clipPath = `polygon(${outline.map(([u, v]) => u + '% ' + v + '%').join()})`;
            part.style.setProperty('--move', `translate(${x * gap}px, ${-y * gap}px)`);
            stage.append(part);
        }
        host.append(stage);
    };
    const clear = () => { clearTimeout(closing); if (stage) stage.remove(); stage = null; open = false; host.classList.remove('is-apart'); };
    const start = () => {
        if (open) return;
        clearTimeout(closing);
        if (!stage) build();
        open = true;
        host.classList.add('is-apart');
        stage.getBoundingClientRect(); // so the parts start together, then move
        stage.classList.add('open');
    };
    const end = () => {
        if (!open) return;
        open = false;
        stage.classList.remove('open');
        closing = setTimeout(clear, still ? 0 : 750);
    };
    let touch = false; // remembered here because some browsers don't say it on the click itself
    hit.addEventListener('pointerenter', e => { touch = e.pointerType === 'touch'; place(); if (!touch) start(); });
    hit.addEventListener('pointerleave', () => { if (!touch) end(); });
    hit.addEventListener('click', () => { if (touch) open ? end() : start(); });

    let timer;
    const settle = () => { clear(); place(); };
    addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(settle, 180); });
    addEventListener('load', place);
    if (window.ResizeObserver) new ResizeObserver(place).observe(host);
    place();
})();

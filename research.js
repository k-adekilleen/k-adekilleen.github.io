// Research: point at one side and the other turns into the text characters its pictures arrived as. hover.js draws them.
(() => {
    const stage = document.querySelector('.sides');
    const pictures = [...stage.querySelectorAll('.pic img')].map((img) => ({
        img, side: img.closest('.side-work') ? 'work' : 'own',
        arrived: new Promise((next) => img.classList.contains('printed') ? next() : img.addEventListener('printed', next, { once: true }))
    }));

    let side = '', ready = false;
    const show = () => {
        if (!ready) return;
        if (side) stage.dataset.side = side; else delete stage.dataset.side;
        pictures.forEach((p) => p.img.typed(side && p.side !== side ? 1 : 0));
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
    addEventListener('pageshow', (e) => { if (e.persisted) set(''); });

    // Wait until every picture has finished arriving, so the two effects never overlap.
    Promise.all(pictures.map((p) => p.arrived)).then(() => { ready = true; show(); });
})();

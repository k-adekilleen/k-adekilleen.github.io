// Shared behaviour for every page: mobile nav, scroll reveals, line-art
// draw-in, the live UTC clock in the HUD labels, and the contact-page clock.
(() => {
    // ---- Mobile nav ----
    const toggle = document.querySelector('.nav-toggle');
    const navLinks = document.querySelector('.nav-links');
    if (toggle && navLinks) {
        toggle.addEventListener('click', () => {
            const isOpen = navLinks.classList.toggle('open');
            toggle.setAttribute('aria-expanded', String(isOpen));
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && navLinks.classList.contains('open')) {
                navLinks.classList.remove('open');
                toggle.setAttribute('aria-expanded', 'false');
                toggle.focus();
            }
        });
    }

    // ---- Line-art: measure each stroke so it can "draw" itself ----
    document.querySelectorAll('.draw').forEach((svg) => {
        svg.querySelectorAll('path, line, circle, rect, polyline, ellipse').forEach((el) => {
            if (el.getAttribute('stroke-dasharray')) return; // keep intentional dashes
            try {
                const len = Math.ceil(el.getTotalLength()) + 2;
                el.style.setProperty('--len', len);
            } catch (e) { /* not measurable: leave solid */ }
        });
    });

    // ---- Reveal on scroll ----
    const reveals = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('in');
                    io.unobserve(entry.target);
                }
            }
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
        reveals.forEach((el) => io.observe(el));
    } else {
        reveals.forEach((el) => el.classList.add('in'));
    }

    // ---- Live UTC clock ----
    const clocks = document.querySelectorAll('[data-utc]');
    if (clocks.length) {
        const pad = (n) => String(n).padStart(2, '0');
        const tick = () => {
            const d = new Date();
            const t = `UTC ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
            clocks.forEach((c) => { c.textContent = t; });
        };
        tick();
        setInterval(tick, 1000);
    }

    // ---- Contact: the astrolabe needle is an hour hand set to Austin time ----
    const needle = document.querySelector('.astrolabe .needle');
    if (needle) {
        const setHand = () => {
            let h = 0, m = 0;
            try {
                const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
                h = +parts.find((p) => p.type === 'hour').value;
                m = +parts.find((p) => p.type === 'minute').value;
            } catch (e) { const d = new Date(); h = d.getHours(); m = d.getMinutes(); }
            needle.style.transform = `rotate(${((h % 12) + m / 60) * 30}deg)`;
        };
        setHand();
        setInterval(setHand, 30000);
    }

    // ---- For anyone reading the source ----
    if (window.console && !window.__kkHello) {
        window.__kkHello = true;
        console.log('%cHello there.', 'font: 600 18px Georgia, serif;');
        console.log('Thanks for looking under the hood. Try typing "ithaca" on the home page.\nIf you want to talk, kadekilleen23@gmail.com');
    }
})();

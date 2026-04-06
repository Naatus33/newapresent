const Presentation = (() => {
    let overlay, slideContainer, progressBar, counter;
    let slides = [];
    let currentIndex = 0;
    let active = false;
    let cursorTimer = null;

    function init() {
        overlay = document.getElementById('presentation-overlay');
        slideContainer = document.getElementById('presentation-slide');
        progressBar = document.getElementById('presentation-progress');
        counter = document.getElementById('presentation-counter');

        document.addEventListener('keydown', onKey);
        overlay.addEventListener('click', onOverlayClick);
        overlay.addEventListener('mousemove', onMouseMove);

        overlay.addEventListener('touchstart', handleTouchStart, { passive: true });
        overlay.addEventListener('touchend', handleTouchEnd, { passive: true });
    }

    let touchStartX = 0;

    function handleTouchStart(e) {
        touchStartX = e.changedTouches[0].screenX;
    }

    function handleTouchEnd(e) {
        const dx = e.changedTouches[0].screenX - touchStartX;
        if (Math.abs(dx) > 50) {
            if (dx < 0) next();
            else prev();
        }
    }

    async function start() {
        const slideData = SlideManager.getSlides();
        if (!slideData.length) return;

        slides = [];
        for (const s of slideData) {
            try {
                const res = await fetch(`/api/slides/${s.name}`);
                const data = await res.json();
                slides.push(Templates.injectCssVars(data.html));
            } catch (e) {
                slides.push('<div style="display:flex;align-items:center;justify-content:center;width:1280px;height:720px;background:#fff;"><p>Erro ao carregar</p></div>');
            }
        }

        currentIndex = 0;
        active = true;
        overlay.classList.add('active');
        showSlide(currentIndex);

        try {
            await document.documentElement.requestFullscreen();
        } catch (e) {
            // fullscreen may not be available
        }
    }

    function stop() {
        active = false;
        overlay.classList.remove('active');
        slideContainer.innerHTML = '';

        if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
        }
    }

    function showSlide(idx) {
        if (idx < 0 || idx >= slides.length) return;
        currentIndex = idx;

        const parser = new DOMParser();
        const doc = parser.parseFromString(slides[idx], 'text/html');

        const styles = doc.querySelectorAll('style');
        let cssText = '';
        styles.forEach(s => { cssText += s.textContent; });

        const container = doc.querySelector('.slide-container');
        if (!container) {
            slideContainer.innerHTML = '<p style="color:#fff;text-align:center;">Slide inválido</p>';
            return;
        }

        const styleEl = document.createElement('style');
        styleEl.textContent = cssText;

        slideContainer.innerHTML = '';
        slideContainer.appendChild(styleEl);
        slideContainer.appendChild(container);

        fitSlide(container);

        updateProgress();
        updateCounter();
        showCursor();
    }

    function fitSlide(container) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const sw = 1280;
        const sh = 720;
        const scale = Math.min(vw / sw, vh / sh);

        container.style.transform = `scale(${scale})`;
        container.style.transformOrigin = 'center center';
        container.style.width = sw + 'px';
        container.style.height = sh + 'px';
        container.style.position = 'relative';
    }

    function next() {
        if (currentIndex < slides.length - 1) {
            showSlide(currentIndex + 1);
        }
    }

    function prev() {
        if (currentIndex > 0) {
            showSlide(currentIndex - 1);
        }
    }

    function updateProgress() {
        const pct = ((currentIndex + 1) / slides.length) * 100;
        progressBar.style.width = pct + '%';
    }

    function updateCounter() {
        counter.textContent = `${currentIndex + 1} / ${slides.length}`;
    }

    function showCursor() {
        overlay.classList.add('show-cursor');
        clearTimeout(cursorTimer);
        cursorTimer = setTimeout(() => {
            overlay.classList.remove('show-cursor');
        }, 2000);
    }

    function onKey(e) {
        if (!active) return;

        switch (e.key) {
            case 'Escape':
                e.preventDefault();
                stop();
                break;
            case 'ArrowRight':
            case 'ArrowDown':
            case ' ':
            case 'Enter':
                e.preventDefault();
                next();
                break;
            case 'ArrowLeft':
            case 'ArrowUp':
            case 'Backspace':
                e.preventDefault();
                prev();
                break;
            case 'Home':
                e.preventDefault();
                showSlide(0);
                break;
            case 'End':
                e.preventDefault();
                showSlide(slides.length - 1);
                break;
        }
    }

    function onOverlayClick(e) {
        if (!active) return;
        const x = e.clientX;
        const mid = window.innerWidth / 2;
        if (x > mid) next();
        else prev();
    }

    function onMouseMove() {
        if (!active) return;
        showCursor();
    }

    function isActive() {
        return active;
    }

    return { init, start, stop, isActive };
})();

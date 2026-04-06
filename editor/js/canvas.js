const Canvas = (() => {
    const SLIDE_W = 1280;
    const SLIDE_H = 720;
    let canvasArea, canvasWrapper, slideCanvas;
    let scale = 1;
    let userZoomed = false;
    let onReady = null;

    function init(readyCallback) {
        canvasArea = document.getElementById('canvas-area');
        canvasWrapper = document.getElementById('canvas-wrapper');
        slideCanvas = document.getElementById('slide-canvas');
        onReady = readyCallback;

        fitToView();
        window.addEventListener('resize', onWindowResize);
    }

    function onWindowResize() {
        if (userZoomed) return;
        fitToView();
    }

    function fitToView() {
        userZoomed = false;
        if (!canvasArea) return;
        const rect = canvasArea.getBoundingClientRect();
        const pad = 40;
        const availW = rect.width - pad * 2;
        const availH = rect.height - pad * 2;
        scale = Math.min(availW / SLIDE_W, availH / SLIDE_H, 1.5);
        applyScale();
    }

    function setZoom(z) {
        userZoomed = true;
        scale = Math.max(0.2, Math.min(3, z));
        applyScale();
    }

    function getZoom() {
        return scale;
    }

    function zoomIn() {
        userZoomed = true;
        setZoom(scale + 0.1);
    }

    function zoomOut() {
        userZoomed = true;
        setZoom(scale - 0.1);
    }

    function applyScale() {
        if (!canvasWrapper) return;
        canvasWrapper.style.transform = `scale(${scale})`;
        const zl = document.getElementById('zoom-level');
        if (zl) zl.textContent = Math.round(scale * 100) + '%';
    }

    function renderSlide(html) {
        if (!slideCanvas) return;

        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');

        const container = doc.querySelector('.slide-container');
        if (!container) {
            slideCanvas.innerHTML = '<p style="padding:40px;color:#999;">Slide inválido</p>';
            return;
        }

        const styles = doc.querySelectorAll('style');
        let cssText = '';
        styles.forEach(s => { cssText += s.textContent; });

        slideCanvas.style.cssText = '';
        slideCanvas.style.width = SLIDE_W + 'px';
        slideCanvas.style.height = SLIDE_H + 'px';
        slideCanvas.style.position = 'relative';
        slideCanvas.style.overflow = 'hidden';
        slideCanvas.style.background = '#fff';

        let bgFromDoc = null;
        const attrStyle = container.getAttribute('style') || '';
        const inlineBg = attrStyle.match(/background(?:-color)?\s*:\s*([^;]+)/i);
        if (inlineBg) {
            bgFromDoc = inlineBg[1].trim();
        }
        if (!bgFromDoc) {
            const bgMatch = cssText.match(/\.slide-container\s*\{[^}]*background(?:-color)?\s*:\s*([^;]+)/);
            if (bgMatch) bgFromDoc = bgMatch[1].trim();
        }
        if (!bgFromDoc) {
            const bodyBg = cssText.match(/body\s*\{[^}]*background(?:-color)?\s*:\s*([^;]+)/);
            if (bodyBg) bgFromDoc = bodyBg[1].trim();
        }
        if (bgFromDoc) {
            slideCanvas.style.backgroundColor = bgFromDoc;
        }

        slideCanvas.innerHTML = container.innerHTML;

        if (onReady) onReady();
    }

    function getSlideHtml() {
        if (!slideCanvas) return '';
        const clone = slideCanvas.cloneNode(true);
        clone.querySelectorAll('.resize-handle').forEach(h => h.remove());
        clone.querySelectorAll('.snap-guide').forEach(g => g.remove());
        clone.querySelectorAll('.selected').forEach(el => el.classList.remove('selected'));
        clone.querySelectorAll('.editing').forEach(el => el.classList.remove('editing'));
        clone.querySelectorAll('[contenteditable]').forEach(el => el.removeAttribute('contenteditable'));
        return clone.innerHTML;
    }

    function injectBrandStyleInHead(doc, hex) {
        let el = doc.getElementById('editor-brand-vars');
        if (!el) {
            el = doc.createElement('style');
            el.id = 'editor-brand-vars';
            el.setAttribute('data-editor-brand', '1');
            doc.head.appendChild(el);
        }
        el.textContent = EditorUtils.brandRootStyleBlock(hex);
    }

    function buildFullHtml(originalHtml, newInnerHtml, opts) {
        opts = opts || {};
        const parser = new DOMParser();
        const doc = parser.parseFromString(originalHtml, 'text/html');
        const container = doc.querySelector('.slide-container');
        if (container) {
            container.innerHTML = newInnerHtml;
            if (opts.slideBackgroundColor) {
                container.style.backgroundColor = opts.slideBackgroundColor;
            }
        }
        const brandHex = opts.brandHex != null ? opts.brandHex : null;
        if (brandHex) {
            injectBrandStyleInHead(doc, brandHex);
        }
        return '<!DOCTYPE html>\n' + doc.documentElement.outerHTML;
    }

    function getSlideCanvasBackgroundColor() {
        if (!slideCanvas) return '#ffffff';
        const bg = slideCanvas.style.backgroundColor;
        if (bg) return EditorUtils.rgbToHex(bg);
        return '#ffffff';
    }

    function setSlideCanvasBackgroundColor(hex) {
        if (!slideCanvas) return;
        const h = EditorUtils.normalizeHex(hex);
        slideCanvas.style.backgroundColor = h;
    }

    function getElement() {
        return slideCanvas;
    }

    function getScale() {
        return scale;
    }

    return {
        init, fitToView, setZoom, getZoom, zoomIn, zoomOut, renderSlide, getSlideHtml, buildFullHtml,
        getElement, getScale, SLIDE_W, SLIDE_H,
        getSlideCanvasBackgroundColor, setSlideCanvasBackgroundColor
    };
})();

const Selection = (() => {
    let selectedEl = null;
    let handles = [];
    let isDragging = false;
    let isResizing = false;
    let resizeDir = '';
    let startX, startY, startLeft, startTop, startW, startH;
    let dragNormalized = false;
    let onChange = null;
    let onSelect = null;
    let onDeselect = null;
    let clipboard = null;
    const SNAP = 5;
    const guides = [];

    function getSlidePixelPosition(el) {
        const canvas = Canvas.getElement();
        const scr = canvas.getBoundingClientRect();
        const er = el.getBoundingClientRect();
        if (scr.width <= 0 || scr.height <= 0) return { x: 0, y: 0 };
        const sx = (er.left - scr.left) * (Canvas.SLIDE_W / scr.width);
        const sy = (er.top - scr.top) * (Canvas.SLIDE_H / scr.height);
        return { x: Math.round(sx), y: Math.round(sy) };
    }

    function prepareForNumericPosition(el) {
        stripCenteringTransform(el);
    }

    function stripCenteringTransform(el) {
        let t = el.style.transform || '';
        if (!t) return;
        t = t.replace(/translateX\(\s*-50%\s*\)/gi, '')
            .replace(/translateY\(\s*-50%\s*\)/gi, '')
            .replace(/translate\(\s*-50%\s*,\s*-50%\s*\)/gi, '')
            .replace(/translate\(\s*-50%\s*,\s*-50%\s*\)/gi, '')
            .replace(/\s+/g, ' ')
            .trim();
        if (!t) el.style.removeProperty('transform');
        else el.style.transform = t;
    }

    function commitPixelPosition(el) {
        const pos = getSlidePixelPosition(el);
        stripCenteringTransform(el);
        el.style.left = pos.x + 'px';
        el.style.top = pos.y + 'px';
        if (el.style.right) el.style.removeProperty('right');
        if (el.style.bottom) el.style.removeProperty('bottom');
        return pos;
    }

    function clearGuides() {
        guides.forEach(g => g.remove());
        guides.length = 0;
    }

    function showGuide(orientation, pos) {
        const canvas = Canvas.getElement();
        const g = document.createElement('div');
        g.className = 'snap-guide ' + orientation;
        if (orientation === 'vertical') {
            g.style.left = pos + 'px';
            g.style.top = '0';
            g.style.width = '1px';
            g.style.height = Canvas.SLIDE_H + 'px';
        } else {
            g.style.top = pos + 'px';
            g.style.left = '0';
            g.style.height = '1px';
            g.style.width = Canvas.SLIDE_W + 'px';
        }
        canvas.appendChild(g);
        guides.push(g);
    }

    function collectSnapTargets(exclude) {
        const canvas = Canvas.getElement();
        const targets = { vx: [0, Canvas.SLIDE_W / 2, Canvas.SLIDE_W], hy: [0, Canvas.SLIDE_H / 2, Canvas.SLIDE_H] };
        canvas.querySelectorAll('[data-object="true"]').forEach(el => {
            if (el === exclude) return;
            const l = parseInt(el.style.left, 10);
            const t = parseInt(el.style.top, 10);
            const w = parseInt(el.style.width, 10) || el.offsetWidth;
            const h = parseInt(el.style.height, 10) || el.offsetHeight;
            if (isFinite(l)) {
                targets.vx.push(l, l + w / 2, l + w);
            }
            if (isFinite(t)) {
                targets.hy.push(t, t + h / 2, t + h);
            }
        });
        return targets;
    }

    function snapMove(el, left, top, w, h) {
        clearGuides();
        const targets = collectSnapTargets(el);
        let nx = left;
        let ny = top;
        const edgesX = [left, left + w / 2, left + w];
        const edgesY = [top, top + h / 2, top + h];

        for (const tx of targets.vx) {
            for (let i = 0; i < edgesX.length; i++) {
                if (Math.abs(edgesX[i] - tx) <= SNAP) {
                    nx = left + (tx - edgesX[i]);
                    showGuide('vertical', tx);
                    break;
                }
            }
        }
        for (const ty of targets.hy) {
            for (let i = 0; i < edgesY.length; i++) {
                if (Math.abs(edgesY[i] - ty) <= SNAP) {
                    ny = top + (ty - edgesY[i]);
                    showGuide('horizontal', ty);
                    break;
                }
            }
        }
        return { x: Math.round(nx), y: Math.round(ny) };
    }

    function init(callbacks) {
        onChange = callbacks.onChange;
        onSelect = callbacks.onSelect;
        onDeselect = callbacks.onDeselect;

        const canvas = Canvas.getElement();
        canvas.addEventListener('mousedown', onCanvasMouseDown);
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
        document.addEventListener('keydown', onKeyDown);
    }

    function getTopObjectAtPoint(clientX, clientY) {
        const canvas = Canvas.getElement();
        const candidates = [];
        canvas.querySelectorAll('[data-object="true"]').forEach(el => {
            const r = el.getBoundingClientRect();
            if (
                clientX >= r.left &&
                clientX <= r.right &&
                clientY >= r.top &&
                clientY <= r.bottom
            ) {
                candidates.push(el);
            }
        });
        if (!candidates.length) return null;
        sortByStackOrder(candidates);
        return candidates[candidates.length - 1];
    }

    function getOrderedObjects() {
        const canvas = Canvas.getElement();
        const all = [...canvas.querySelectorAll('[data-object="true"]')];
        sortByStackOrder(all);
        return all;
    }

    function onCanvasMouseDown(e) {
        if (TextEditor && TextEditor.isEditing()) return;

        const canvas = Canvas.getElement();
        const cr = canvas.getBoundingClientRect();
        if (
            e.clientX < cr.left ||
            e.clientX > cr.right ||
            e.clientY < cr.top ||
            e.clientY > cr.bottom
        ) {
            return;
        }

        const obj = getTopObjectAtPoint(e.clientX, e.clientY);

        if (!obj || !canvas.contains(obj)) {
            deselect();
            return;
        }

        e.preventDefault();
        e.stopPropagation();
        select(obj);

        const pos = getSlidePixelPosition(obj);
        dragNormalized = false;
        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;
        startLeft = pos.x;
        startTop = pos.y;
    }

    function onMouseMove(e) {
        if (!selectedEl) return;
        const scale = Canvas.getScale();

        if (isDragging && !isResizing) {
            if (!dragNormalized) {
                dragNormalized = true;
                const pos = commitPixelPosition(selectedEl);
                startLeft = pos.x;
                startTop = pos.y;
                startX = e.clientX;
                startY = e.clientY;
            }

            const dx = (e.clientX - startX) / scale;
            const dy = (e.clientY - startY) / scale;
            const w = parseInt(selectedEl.style.width, 10) || selectedEl.offsetWidth;
            const h = parseInt(selectedEl.style.height, 10) || selectedEl.offsetHeight;
            let nl = Math.round(startLeft + dx);
            let nt = Math.round(startTop + dy);
            const snapped = snapMove(selectedEl, nl, nt, w, h);
            selectedEl.style.left = snapped.x + 'px';
            selectedEl.style.top = snapped.y + 'px';
        }

        if (isResizing) {
            const dx = (e.clientX - startX) / scale;
            const dy = (e.clientY - startY) / scale;

            let newLeft = startLeft;
            let newTop = startTop;
            let newW = startW;
            let newH = startH;

            if (resizeDir.includes('e')) newW = Math.max(20, startW + dx);
            if (resizeDir.includes('w')) { newW = Math.max(20, startW - dx); newLeft = startLeft + dx; }
            if (resizeDir.includes('s')) newH = Math.max(20, startH + dy);
            if (resizeDir.includes('n')) { newH = Math.max(20, startH - dy); newTop = startTop + dy; }

            clearGuides();
            selectedEl.style.left = Math.round(newLeft) + 'px';
            selectedEl.style.top = Math.round(newTop) + 'px';
            selectedEl.style.width = Math.round(newW) + 'px';
            selectedEl.style.height = Math.round(newH) + 'px';
        }
    }

    function onMouseUp() {
        clearGuides();
        if ((isDragging || isResizing) && selectedEl) {
            if (onChange) onChange();
        }
        isDragging = false;
        isResizing = false;
        resizeDir = '';
    }

    function onKeyDown(e) {
        if (TextEditor && TextEditor.isEditing()) return;
        if (!selectedEl) return;

        const step = e.shiftKey ? 10 : 1;

        switch (e.key) {
            case 'Delete':
            case 'Backspace':
                e.preventDefault();
                deleteSelected();
                break;
            case 'ArrowLeft':
                e.preventDefault();
                if (!dragNormalized) commitPixelPosition(selectedEl);
                dragNormalized = true;
                selectedEl.style.left = (parseInt(selectedEl.style.left, 10) || 0) - step + 'px';
                if (onChange) onChange();
                break;
            case 'ArrowRight':
                e.preventDefault();
                if (!dragNormalized) commitPixelPosition(selectedEl);
                dragNormalized = true;
                selectedEl.style.left = (parseInt(selectedEl.style.left, 10) || 0) + step + 'px';
                if (onChange) onChange();
                break;
            case 'ArrowUp':
                e.preventDefault();
                if (!dragNormalized) commitPixelPosition(selectedEl);
                dragNormalized = true;
                selectedEl.style.top = (parseInt(selectedEl.style.top, 10) || 0) - step + 'px';
                if (onChange) onChange();
                break;
            case 'ArrowDown':
                e.preventDefault();
                if (!dragNormalized) commitPixelPosition(selectedEl);
                dragNormalized = true;
                selectedEl.style.top = (parseInt(selectedEl.style.top, 10) || 0) + step + 'px';
                if (onChange) onChange();
                break;
            case 'c':
                if (e.ctrlKey || e.metaKey) {
                    clipboard = selectedEl.outerHTML;
                }
                break;
            case 'v':
                if ((e.ctrlKey || e.metaKey) && clipboard) {
                    e.preventDefault();
                    pasteElement();
                }
                break;
        }
    }

    function select(el) {
        if (selectedEl === el) return;
        deselect();
        selectedEl = el;
        el.classList.add('selected');
        dragNormalized = false;
        createHandles();
        if (onSelect) onSelect(el);
    }

    function deselect() {
        if (!selectedEl) return;
        selectedEl.classList.remove('selected');
        removeHandles();
        clearGuides();
        const old = selectedEl;
        selectedEl = null;
        if (onDeselect) onDeselect(old);
    }

    function getSelected() {
        return selectedEl;
    }

    function createHandles() {
        removeHandles();
        if (!selectedEl) return;

        const dirs = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
        dirs.forEach(dir => {
            const h = document.createElement('div');
            h.className = `resize-handle ${dir}`;
            h.addEventListener('mousedown', (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                const pos = commitPixelPosition(selectedEl);
                isResizing = true;
                isDragging = false;
                resizeDir = dir;
                startX = ev.clientX;
                startY = ev.clientY;
                startLeft = pos.x;
                startTop = pos.y;
                startW = parseInt(selectedEl.style.width, 10) || selectedEl.offsetWidth;
                startH = parseInt(selectedEl.style.height, 10) || selectedEl.offsetHeight;
            });
            selectedEl.appendChild(h);
            handles.push(h);
        });
    }

    function removeHandles() {
        handles.forEach(h => h.remove());
        handles = [];
    }

    function updateHandles() {}

    function deleteSelected() {
        if (!selectedEl) return;
        const el = selectedEl;
        deselect();
        el.remove();
        if (onChange) onChange();
    }

    function pasteElement() {
        if (!clipboard) return;
        const canvas = Canvas.getElement();
        const temp = document.createElement('div');
        temp.innerHTML = clipboard;
        const newEl = temp.firstElementChild;
        if (newEl) {
            const offset = 20;
            newEl.style.left = (parseInt(newEl.style.left, 10) || 0) + offset + 'px';
            newEl.style.top = (parseInt(newEl.style.top, 10) || 0) + offset + 'px';
            newEl.classList.remove('selected');
            canvas.appendChild(newEl);
            select(newEl);
            if (onChange) onChange();
        }
    }

    function getObjectZIndex(el) {
        const inline = parseInt(el.style.zIndex, 10);
        if (isFinite(inline)) return inline;
        const c = window.getComputedStyle(el).zIndex;
        if (c === 'auto') return 0;
        const n = parseInt(c, 10);
        return isFinite(n) ? n : 0;
    }

    function sortByStackOrder(arr) {
        arr.sort((a, b) => {
            const za = getObjectZIndex(a);
            const zb = getObjectZIndex(b);
            if (za !== zb) return za - zb;
            const pos = a.compareDocumentPosition(b);
            if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
            if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
            return 0;
        });
    }

    function bringForward() {
        if (!selectedEl) return;
        const canvas = Canvas.getElement();
        const all = [...canvas.querySelectorAll('[data-object="true"]')];
        if (all.length < 2) return;
        sortByStackOrder(all);
        const i = all.indexOf(selectedEl);
        if (i < 0) return;
        if (i < all.length - 1) {
            const above = all[i + 1];
            selectedEl.style.zIndex = String(getObjectZIndex(above) + 1);
        } else {
            const maxZ = Math.max(...all.map(getObjectZIndex));
            selectedEl.style.zIndex = String(maxZ + 1);
        }
        if (onChange) onChange();
    }

    function sendBackward() {
        if (!selectedEl) return;
        const canvas = Canvas.getElement();
        const all = [...canvas.querySelectorAll('[data-object="true"]')];
        if (all.length < 2) return;
        sortByStackOrder(all);
        const i = all.indexOf(selectedEl);
        if (i <= 0) return;
        const below = all[i - 1];
        const zBelow = getObjectZIndex(below);
        const zSel = getObjectZIndex(selectedEl);
        if (zSel > zBelow + 1) {
            selectedEl.style.zIndex = String(zSel - 1);
        } else {
            selectedEl.style.zIndex = String(Math.max(0, zBelow - 1));
            canvas.insertBefore(selectedEl, below);
        }
        if (onChange) onChange();
    }

    return {
        init, select, deselect, getSelected, deleteSelected, bringForward, sendBackward,
        getSlidePixelPosition, commitPixelPosition, prepareForNumericPosition,
        getTopObjectAtPoint, getOrderedObjects
    };
})();

const LayersPanel = (() => {
    let onReorder = null;
    let dragFromIndex = -1;

    const TYPE_ICONS = {
        textbox: 'fa-font',
        shape: 'fa-square',
        image: 'fa-image',
        icon: 'fa-icons'
    };

    function typeLabel(type) {
        const m = {
            textbox: 'Texto',
            shape: 'Forma',
            image: 'Imagem',
            icon: 'Ícone'
        };
        return m[type] || type || 'Elemento';
    }

    function shortPreview(el) {
        const t = el.getAttribute('data-object-type') || '';
        if (t === 'textbox') {
            const tx = el.textContent || '';
            const s = tx.replace(/\s+/g, ' ').trim().slice(0, 42);
            return s ? `"${s}${s.length >= 42 ? '…' : ''}"` : 'Texto';
        }
        if (t === 'image') {
            const img = el.querySelector('img');
            if (img?.alt) return img.alt.slice(0, 36);
            return 'Imagem';
        }
        if (t === 'icon') {
            const ic = el.querySelector('i[class*="fa-"]');
            if (ic) return ic.className.replace(/^.*\b(fa-[a-z0-9-]+)\b.*$/i, '$1');
            return 'Ícone';
        }
        return typeLabel(t);
    }

    function applyOrderFrontFirst(frontFirst) {
        const canvas = Canvas.getElement();
        const n = frontFirst.length;
        frontFirst.forEach((el, i) => {
            el.style.zIndex = String(n - i);
        });
        const backFirst = [...frontFirst].reverse();
        backFirst.forEach(el => canvas.appendChild(el));
    }

    function getFrontFirstOrder() {
        const back = Selection.getOrderedObjects();
        return [...back].reverse();
    }

    function refresh() {
        const list = document.getElementById('layers-list');
        if (!list) return;
        list.innerHTML = '';

        const frontFirst = getFrontFirstOrder();
        if (!frontFirst.length) {
            const empty = document.createElement('p');
            empty.className = 'layers-empty';
            empty.textContent = 'Nenhum elemento neste slide.';
            list.appendChild(empty);
            return;
        }

        frontFirst.forEach((el, index) => {
            const type = el.getAttribute('data-object-type') || 'shape';
            const icon = TYPE_ICONS[type] || 'fa-vector-square';

            const row = document.createElement('div');
            row.className = 'layers-item';
            row.draggable = true;
            row.dataset.index = String(index);

            row.innerHTML = `
                <span class="layers-grip" title="Arrastar para reordenar"><i class="fas fa-grip-vertical" aria-hidden="true"></i></span>
                <span class="layers-type-icon"><i class="fas ${icon}" aria-hidden="true"></i></span>
                <div class="layers-item-body">
                    <span class="layers-type-tag">${typeLabel(type)}</span>
                    <span class="layers-preview">${escapeHtml(shortPreview(el))}</span>
                </div>
                <div class="layers-item-actions">
                    <button type="button" class="layers-mini-btn" data-act="up" title="Uma camada à frente"><i class="fas fa-arrow-up"></i></button>
                    <button type="button" class="layers-mini-btn" data-act="down" title="Uma camada atrás"><i class="fas fa-arrow-down"></i></button>
                </div>`;

            row.querySelector('.layers-item-body')?.addEventListener('click', (e) => {
                e.stopPropagation();
                Selection.select(el);
                Properties.show(el);
                Toolbar.updateForSelection(el);
                highlightActiveRow(el);
            });

            row.querySelectorAll('.layers-mini-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    Selection.select(el);
                    if (btn.dataset.act === 'up') Selection.bringForward();
                    else Selection.sendBackward();
                    refresh();
                    highlightActiveRow(Selection.getSelected());
                });
            });

            row.addEventListener('dragstart', (e) => {
                dragFromIndex = index;
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', String(index));
                row.classList.add('layers-item-dragging');
            });

            row.addEventListener('dragend', () => {
                row.classList.remove('layers-item-dragging');
                list.querySelectorAll('.layers-item').forEach(r => r.classList.remove('layers-drop-target'));
                dragFromIndex = -1;
            });

            row.addEventListener('dragover', (e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                row.classList.add('layers-drop-target');
            });

            row.addEventListener('dragleave', () => {
                row.classList.remove('layers-drop-target');
            });

            row.addEventListener('drop', (e) => {
                e.preventDefault();
                row.classList.remove('layers-drop-target');
                const from = parseInt(e.dataTransfer.getData('text/plain'), 10);
                const to = index;
                if (!isFinite(from) || from === to) return;

                const order = getFrontFirstOrder();
                const [moved] = order.splice(from, 1);
                order.splice(to, 0, moved);
                applyOrderFrontFirst(order);
                if (onReorder) onReorder();
                refresh();
                highlightActiveRow(Selection.getSelected());
            });

            list.appendChild(row);
        });

        highlightActiveRow(Selection.getSelected());
    }

    function escapeHtml(s) {
        const d = document.createElement('div');
        d.textContent = s;
        return d.innerHTML;
    }

    function highlightActiveRow(selected) {
        document.querySelectorAll('.layers-item').forEach(row => {
            row.classList.remove('layers-item-active');
        });
        if (!selected) return;
        const frontFirst = getFrontFirstOrder();
        const idx = frontFirst.indexOf(selected);
        if (idx < 0) return;
        const list = document.getElementById('layers-list');
        const rows = list?.querySelectorAll('.layers-item');
        if (rows && rows[idx]) rows[idx].classList.add('layers-item-active');
    }

    function open() {
        document.getElementById('sidebar')?.classList.remove('open');
        document.getElementById('layers-panel')?.classList.add('open');
        refresh();
        syncDrawerOverlay();
    }

    function close() {
        document.getElementById('layers-panel')?.classList.remove('open');
        syncDrawerOverlay();
    }

    function toggle() {
        const p = document.getElementById('layers-panel');
        if (!p) return;
        p.classList.toggle('open');
        if (p.classList.contains('open')) {
            document.getElementById('sidebar')?.classList.remove('open');
            refresh();
        }
        syncDrawerOverlay();
    }

    function isOpen() {
        return document.getElementById('layers-panel')?.classList.contains('open') || false;
    }

    function syncDrawerOverlay() {
        const overlay = document.getElementById('drawer-overlay');
        if (!overlay) return;
        const layers = document.getElementById('layers-panel')?.classList.contains('open');
        const props = document.getElementById('props-panel')?.classList.contains('open');
        const sidebar = document.getElementById('sidebar')?.classList.contains('open');
        overlay.classList.toggle('visible', !!(layers || props || sidebar));
    }

    function init(callbacks) {
        onReorder = callbacks.onReorder;

        document.getElementById('btn-layers')?.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            toggle();
        });

        document.getElementById('layers-close')?.addEventListener('click', () => close());
    }

    function onSelectionChanged() {
        if (!isOpen()) return;
        highlightActiveRow(Selection.getSelected());
    }

    return {
        init, open, close, toggle, isOpen, refresh, syncDrawerOverlay, onSelectionChanged
    };
})();

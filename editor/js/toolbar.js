const Toolbar = (() => {
    let onAddElement = null;
    let onSave = null;

    const COMMON_ICONS = [
        'fas fa-star', 'fas fa-heart', 'fas fa-check', 'fas fa-times', 'fas fa-plus',
        'fas fa-minus', 'fas fa-arrow-right', 'fas fa-arrow-left', 'fas fa-arrow-up', 'fas fa-arrow-down',
        'fas fa-home', 'fas fa-user', 'fas fa-users', 'fas fa-cog', 'fas fa-search',
        'fas fa-envelope', 'fas fa-phone', 'fas fa-map-marker-alt', 'fas fa-globe', 'fas fa-globe-americas',
        'fas fa-chart-line', 'fas fa-chart-bar', 'fas fa-chart-pie', 'fas fa-database', 'fas fa-server',
        'fas fa-lock', 'fas fa-unlock', 'fas fa-key', 'fas fa-shield-alt', 'fas fa-eye',
        'fas fa-bolt', 'fas fa-fire', 'fas fa-leaf', 'fas fa-gem', 'fas fa-crown',
        'fas fa-trophy', 'fas fa-medal', 'fas fa-flag', 'fas fa-bell', 'fas fa-bookmark',
        'fas fa-calendar', 'fas fa-clock', 'fas fa-hourglass', 'fas fa-stopwatch', 'fas fa-sync',
        'fas fa-download', 'fas fa-upload', 'fas fa-share', 'fas fa-link', 'fas fa-paperclip',
        'fas fa-file', 'fas fa-file-alt', 'fas fa-folder', 'fas fa-folder-open', 'fas fa-copy',
        'fas fa-edit', 'fas fa-trash', 'fas fa-save', 'fas fa-print', 'fas fa-camera',
        'fas fa-image', 'fas fa-video', 'fas fa-music', 'fas fa-headphones', 'fas fa-microphone',
        'fas fa-play', 'fas fa-pause', 'fas fa-stop', 'fas fa-forward', 'fas fa-backward',
        'fas fa-truck', 'fas fa-plane', 'fas fa-car', 'fas fa-ship', 'fas fa-rocket',
        'fas fa-building', 'fas fa-industry', 'fas fa-store', 'fas fa-warehouse', 'fas fa-hospital',
        'fas fa-graduation-cap', 'fas fa-book', 'fas fa-lightbulb', 'fas fa-brain', 'fas fa-microscope',
        'fas fa-tools', 'fas fa-wrench', 'fas fa-hammer', 'fas fa-screwdriver', 'fas fa-paint-brush',
        'fas fa-palette', 'fas fa-pen', 'fas fa-pencil-alt', 'fas fa-marker', 'fas fa-highlighter',
        'fas fa-dollar-sign', 'fas fa-euro-sign', 'fas fa-coins', 'fas fa-wallet', 'fas fa-credit-card',
        'fas fa-handshake', 'fas fa-thumbs-up', 'fas fa-thumbs-down', 'fas fa-comment', 'fas fa-comments',
        'fas fa-wifi', 'fas fa-signal', 'fas fa-battery-full', 'fas fa-plug', 'fas fa-solar-panel',
        'fas fa-tachometer-alt', 'fas fa-bullseye', 'fas fa-crosshairs', 'fas fa-map', 'fas fa-compass',
        'fas fa-sun', 'fas fa-moon', 'fas fa-cloud', 'fas fa-umbrella', 'fas fa-snowflake',
        'fas fa-box', 'fas fa-boxes', 'fas fa-cube', 'fas fa-cubes', 'fas fa-sitemap',
        'fas fa-project-diagram', 'fas fa-network-wired', 'fas fa-code', 'fas fa-terminal', 'fas fa-laptop',
        'fas fa-desktop', 'fas fa-mobile-alt', 'fas fa-tablet-alt', 'fas fa-keyboard', 'fas fa-mouse-pointer',
        'fas fa-dumbbell', 'fas fa-running', 'fas fa-swimming-pool', 'fas fa-biking', 'fas fa-hiking',
        'fas fa-utensils', 'fas fa-coffee', 'fas fa-glass-martini', 'fas fa-pizza-slice', 'fas fa-apple-alt',
        'fas fa-seedling', 'fas fa-tree', 'fas fa-mountain', 'fas fa-water', 'fas fa-wind',
        'fas fa-paw', 'fas fa-cat', 'fas fa-dog', 'fas fa-fish', 'fas fa-dove',
        'fas fa-truck-monster', 'fas fa-plane-up', 'fas fa-dolly-flatbed', 'fas fa-charging-station',
        'fas fa-cogs', 'fas fa-tshirt', 'fas fa-file-contract', 'fas fa-map-marked-alt',
        'fas fa-chart-area', 'fas fa-percentage', 'fas fa-balance-scale', 'fas fa-gavel',
        'fas fa-briefcase', 'fas fa-shopping-cart', 'fas fa-shopping-bag', 'fas fa-tags', 'fas fa-tag',
        'fas fa-exclamation-triangle', 'fas fa-info-circle', 'fas fa-question-circle',
        'fas fa-check-circle', 'fas fa-times-circle', 'fas fa-plus-circle', 'fas fa-minus-circle',
        'fas fa-circle', 'fas fa-square', 'fas fa-rectangle-list'
    ];

    function init(callbacks) {
        onAddElement = callbacks.onAddElement;
        onSave = callbacks.onSave;

        document.getElementById('btn-add-text').addEventListener('click', addTextBox);
        initShapeMenu();
        document.getElementById('btn-add-image').addEventListener('click', addImage);
        document.getElementById('btn-add-image-url')?.addEventListener('click', addImageFromUrl);
        document.getElementById('btn-add-icon').addEventListener('click', showIconPicker);

        document.getElementById('slide-bg-color')?.addEventListener('input', onSlideBackgroundColor);

        document.getElementById('btn-save').addEventListener('click', () => { if (onSave) onSave(); });
        document.getElementById('btn-undo').addEventListener('click', () => App.undo());
        document.getElementById('btn-redo').addEventListener('click', () => App.redo());

        document.getElementById('btn-layer-down')?.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            Selection.sendBackward();
        });
        document.getElementById('btn-delete-el').addEventListener('click', () => Selection.deleteSelected());

        document.getElementById('bg-color').addEventListener('input', onBgColor);
        document.getElementById('border-color').addEventListener('input', onBorderColor);
        document.getElementById('opacity-input').addEventListener('change', onOpacity);

        document.getElementById('btn-present').addEventListener('click', () => Presentation.start());

        document.getElementById('zoom-in').addEventListener('click', () => Canvas.zoomIn());
        document.getElementById('zoom-out').addEventListener('click', () => Canvas.zoomOut());
        document.getElementById('zoom-fit').addEventListener('click', () => Canvas.fitToView());

        initIconModal();

        const overlay = document.getElementById('drawer-overlay');
        document.getElementById('toggle-sidebar')?.addEventListener('click', () => {
            const sb = document.getElementById('sidebar');
            const open = sb.classList.toggle('open');
            document.getElementById('props-panel')?.classList.remove('open');
            document.getElementById('layers-panel')?.classList.remove('open');
            if (overlay) overlay.classList.toggle('visible', open);
            LayersPanel.syncDrawerOverlay();
        });
        document.getElementById('toggle-props')?.addEventListener('click', () => {
            const pp = document.getElementById('props-panel');
            const open = pp.classList.toggle('open');
            document.getElementById('sidebar')?.classList.remove('open');
            document.getElementById('layers-panel')?.classList.remove('open');
            if (overlay) overlay.classList.toggle('visible', open);
            LayersPanel.syncDrawerOverlay();
        });
    }

    function initShapeMenu() {
        const btn = document.getElementById('btn-add-shape');
        const menu = document.getElementById('shape-menu');
        if (!btn || !menu) return;

        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            menu.classList.toggle('visible');
        });

        menu.querySelectorAll('[data-shape]').forEach(item => {
            item.addEventListener('click', (e) => {
                e.stopPropagation();
                const kind = item.getAttribute('data-shape');
                menu.classList.remove('visible');
                if (kind === 'rect') addShapeRect();
                else if (kind === 'circle') addShapeCircle();
                else if (kind === 'line') addShapeLine();
            });
        });

        document.addEventListener('click', (ev) => {
            if (!menu.classList.contains('visible')) return;
            const wrap = btn.closest('.toolbar-menu-wrap');
            if (wrap && (wrap.contains(ev.target))) return;
            menu.classList.remove('visible');
        });
    }

    function addTextBox() {
        const el = document.createElement('div');
        el.setAttribute('data-object', 'true');
        el.setAttribute('data-object-type', 'textbox');
        el.style.cssText = 'position:absolute;top:300px;left:400px;width:400px;height:80px;z-index:10;';
        el.innerHTML = `<p style="margin:0;font-family:'Open Sans',sans-serif;font-size:18px;color:#333;">Duplo clique para editar</p>`;
        appendElement(el);
    }

    function addShapeRect() {
        const el = document.createElement('div');
        el.setAttribute('data-object', 'true');
        el.setAttribute('data-object-type', 'shape');
        el.style.cssText = 'position:absolute;top:250px;left:400px;width:300px;height:200px;background-color:#F0F0F0;border-radius:8px;z-index:1;';
        appendElement(el);
    }

    function addShapeCircle() {
        const el = document.createElement('div');
        el.setAttribute('data-object', 'true');
        el.setAttribute('data-object-type', 'shape');
        el.style.cssText = 'position:absolute;top:250px;left:400px;width:200px;height:200px;background-color:#F0F0F0;border-radius:50%;z-index:1;';
        appendElement(el);
    }

    function addShapeLine() {
        const el = document.createElement('div');
        el.setAttribute('data-object', 'true');
        el.setAttribute('data-object-type', 'shape');
        el.style.cssText = 'position:absolute;top:360px;left:400px;width:320px;height:4px;background-color:#333333;border-radius:2px;z-index:1;';
        appendElement(el);
    }

    function addImage() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (ev) => {
                const el = document.createElement('div');
                el.setAttribute('data-object', 'true');
                el.setAttribute('data-object-type', 'image');
                el.style.cssText = 'position:absolute;top:200px;left:400px;width:300px;height:200px;z-index:5;display:flex;justify-content:center;align-items:center;';
                el.innerHTML = `<img src="${ev.target.result}" style="max-width:100%;max-height:100%;object-fit:contain;" alt="Imagem"/>`;
                appendElement(el);
            };
            reader.readAsDataURL(file);
        };
        input.click();
    }

    function addImageFromUrl() {
        const def = typeof Preferences !== 'undefined' ? Preferences.getDefaultLogoUrl() : '';
        const url = window.prompt('URL da imagem:', def || 'https://');
        if (!url || !url.trim()) return;
        const safe = url.trim().replace(/"/g, '');
        const el = document.createElement('div');
        el.setAttribute('data-object', 'true');
        el.setAttribute('data-object-type', 'image');
        el.style.cssText = 'position:absolute;top:200px;left:400px;width:300px;height:200px;z-index:5;display:flex;justify-content:center;align-items:center;';
        el.innerHTML = `<img src="${safe}" style="max-width:100%;max-height:100%;object-fit:contain;" alt="Imagem"/>`;
        appendElement(el);
    }

    function onSlideBackgroundColor(e) {
        Canvas.setSlideCanvasBackgroundColor(e.target.value);
        if (onAddElement) onAddElement();
    }

    function syncSlideBackgroundPicker() {
        const inp = document.getElementById('slide-bg-color');
        if (!inp) return;
        inp.value = Canvas.getSlideCanvasBackgroundColor();
    }

    function appendElement(el) {
        const canvas = Canvas.getElement();
        canvas.appendChild(el);
        Selection.select(el);
        if (onAddElement) onAddElement();
    }

    function onBgColor(e) {
        const sel = Selection.getSelected();
        if (sel) {
            sel.style.backgroundColor = e.target.value;
            if (onAddElement) onAddElement();
        }
    }

    function onBorderColor(e) {
        const sel = Selection.getSelected();
        if (sel) {
            sel.style.border = `2px solid ${e.target.value}`;
            if (onAddElement) onAddElement();
        }
    }

    function onOpacity(e) {
        const sel = Selection.getSelected();
        if (sel) {
            sel.style.opacity = parseInt(e.target.value) / 100;
            if (onAddElement) onAddElement();
        }
    }

    function initIconModal() {
        const modal = document.getElementById('icon-modal');
        const grid = document.getElementById('icon-grid');
        const search = document.getElementById('icon-search');
        const closeBtn = document.getElementById('icon-modal-close');

        closeBtn.addEventListener('click', () => modal.classList.remove('visible'));
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.classList.remove('visible');
        });

        search.addEventListener('input', () => {
            filterIcons(search.value.toLowerCase());
        });

        renderIcons();
    }

    function renderIcons(filter) {
        const grid = document.getElementById('icon-grid');
        grid.innerHTML = '';
        COMMON_ICONS.forEach(cls => {
            if (filter && !cls.includes(filter)) return;
            const btn = document.createElement('button');
            btn.className = 'icon-picker-item';
            btn.innerHTML = `<i class="${cls}"></i>`;
            btn.title = cls.replace('fas fa-', '');
            btn.addEventListener('click', () => insertIcon(cls));
            grid.appendChild(btn);
        });
    }

    function filterIcons(q) {
        renderIcons(q);
    }

    function showIconPicker() {
        document.getElementById('icon-search').value = '';
        renderIcons();
        document.getElementById('icon-modal').classList.add('visible');
    }

    function insertIcon(cls) {
        document.getElementById('icon-modal').classList.remove('visible');
        const el = document.createElement('div');
        el.setAttribute('data-object', 'true');
        el.setAttribute('data-object-type', 'icon');
        el.style.cssText = 'position:absolute;top:300px;left:600px;width:60px;height:60px;display:flex;justify-content:center;align-items:center;z-index:5;';
        el.innerHTML = `<i class="${cls}" style="font-size:32px;color:#333;"></i>`;
        appendElement(el);
    }

    function updateForSelection(el) {
        if (!el) return;
        const cs = window.getComputedStyle(el);
        const bgColor = EditorUtils.rgbToHex(cs.backgroundColor);
        if (bgColor !== '#000000' || cs.backgroundColor !== 'rgba(0, 0, 0, 0)') {
            document.getElementById('bg-color').value = bgColor;
        }
        document.getElementById('opacity-input').value = Math.round(parseFloat(cs.opacity) * 100);
    }

    return { init, updateForSelection, syncSlideBackgroundPicker };
})();

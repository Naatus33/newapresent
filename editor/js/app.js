const App = (() => {
    let originalHtml = '';
    let saveTimeout = null;

    async function init() {
        Preferences.applyToDocument();
        Canvas.init(onCanvasReady);

        Selection.init({
            onChange: () => { onElementChange(); updateUndoRedoButtons(); },
            onSelect: onElementSelect,
            onDeselect: onElementDeselect
        });

        TextEditor.init(() => { onElementChange(); updateUndoRedoButtons(); });

        Toolbar.init({
            onAddElement: () => { onElementChange(); updateUndoRedoButtons(); },
            onSave: save
        });

        LayersPanel.init({
            onReorder: onElementChange
        });

        Properties.init(() => { onElementChange(); updateUndoRedoButtons(); });

        SlidePanel.init({
            onSelectSlide: loadSlide,
            onNewSlide: showNewSlideModal
        });

        Presentation.init();

        initKeyboard();
        initNewSlideModal();
        initPreferencesModal();
        initToolbarBrandPicker();
        initEditorThemeToggle();
        initDrawerOverlay();
        initBeforeUnload();

        document.getElementById('btn-empty-create')?.addEventListener('click', () => {
            createFirstSlideFromEmpty();
        });

        try {
            const slides = await SlideManager.loadList();
            if (slides.length > 0) {
                hideEmptyState();
                SlidePanel.render(slides, slides[0].name);
                await loadSlide(slides[0].name);
            } else {
                showEmptyState();
                SlidePanel.render([], null);
                Canvas.getElement().innerHTML = '';
            }
        } catch (e) {
            toast('Erro ao carregar slides: ' + (e.message || 'rede'), 'error');
            showEmptyState();
        }

        updateStatus();
        updateUndoRedoButtons();
        updateDirtyIndicator();
    }

    function initDrawerOverlay() {
        const overlay = document.getElementById('drawer-overlay');
        if (!overlay) return;
        overlay.addEventListener('click', () => {
            overlay.classList.remove('visible');
            document.getElementById('sidebar')?.classList.remove('open');
            document.getElementById('props-panel')?.classList.remove('open');
            document.getElementById('layers-panel')?.classList.remove('open');
            LayersPanel.syncDrawerOverlay();
        });
    }

    function initBeforeUnload() {
        window.addEventListener('beforeunload', (e) => {
            if (SlideManager.isDirty()) {
                e.preventDefault();
                e.returnValue = '';
            }
        });
    }

    function showEmptyState() {
        const el = document.getElementById('empty-state');
        if (el) el.classList.add('visible');
    }

    function hideEmptyState() {
        const el = document.getElementById('empty-state');
        if (el) el.classList.remove('visible');
    }

    async function loadSlide(name) {
        try {
            if (SlideManager.isDirty()) {
                await save();
            }

            const data = await SlideManager.loadSlide(name);
            History.clear(name);
            originalHtml = data.html;

            const htmlWithVars = Templates.injectCssVars(data.html);
            Canvas.renderSlide(htmlWithVars);
            Toolbar.syncSlideBackgroundPicker();

            SlidePanel.setActive(name);
            Selection.deselect();
            Properties.clear();
            hideEmptyState();
            updateStatus();
            updateUndoRedoButtons();
            updateDirtyIndicator();
            if (LayersPanel.isOpen()) LayersPanel.refresh();
        } catch (e) {
            toast('Erro ao carregar slide', 'error');
        }
    }

    function onCanvasReady() {}

    function onElementChange() {
        History.push(SlideManager.getCurrent(), SlideManager.getCurrentHtml());

        const innerHtml = Canvas.getSlideHtml();
        const fullHtml = Canvas.buildFullHtml(originalHtml, innerHtml, {
            slideBackgroundColor: Canvas.getSlideCanvasBackgroundColor(),
            brandHex: Preferences.get().brandPrimary
        });
        SlideManager.setHtml(fullHtml);

        scheduleSave();
        updateDirtyIndicator();
        if (LayersPanel.isOpen()) LayersPanel.refresh();
    }

    function onElementSelect(el) {
        Properties.show(el);
        Toolbar.updateForSelection(el);
        LayersPanel.onSelectionChanged();
    }

    function onElementDeselect() {
        Properties.clear();
    }

    function scheduleSave() {
        clearTimeout(saveTimeout);
        saveTimeout = setTimeout(save, 3000);
    }

    async function save() {
        clearTimeout(saveTimeout);
        if (!SlideManager.isDirty()) return;

        try {
            const success = await SlideManager.save();
            if (success) {
                toast('Salvo', 'success');
                SlidePanel.refreshThumb(SlideManager.getCurrent());
            }
            updateDirtyIndicator();
        } catch (e) {
            toast(e.message || 'Erro ao salvar', 'error');
        }
    }

    function undo() {
        const name = SlideManager.getCurrent();
        const html = History.undo(name, SlideManager.getCurrentHtml());
        if (html) {
            originalHtml = html;
            SlideManager.setHtml(html);
            Canvas.renderSlide(Templates.injectCssVars(html));
            Selection.deselect();
            Properties.clear();
            updateUndoRedoButtons();
            updateDirtyIndicator();
            if (LayersPanel.isOpen()) LayersPanel.refresh();
        }
    }

    function redo() {
        const name = SlideManager.getCurrent();
        const html = History.redo(name, SlideManager.getCurrentHtml());
        if (html) {
            originalHtml = html;
            SlideManager.setHtml(html);
            Canvas.renderSlide(Templates.injectCssVars(html));
            Selection.deselect();
            Properties.clear();
            updateUndoRedoButtons();
            updateDirtyIndicator();
            if (LayersPanel.isOpen()) LayersPanel.refresh();
        }
    }

    function updateUndoRedoButtons() {
        const name = SlideManager.getCurrent();
        const u = document.getElementById('btn-undo');
        const r = document.getElementById('btn-redo');
        if (u) {
            u.disabled = !name || !History.canUndo(name);
            u.classList.toggle('disabled', u.disabled);
        }
        if (r) {
            r.disabled = !name || !History.canRedo(name);
            r.classList.toggle('disabled', r.disabled);
        }
    }

    function updateDirtyIndicator() {
        const dirty = SlideManager.isDirty();
        const btn = document.getElementById('btn-save');
        const mark = document.getElementById('status-dirty');
        if (btn) btn.classList.toggle('save-dirty', dirty);
        if (mark) mark.style.display = dirty ? 'inline' : 'none';
    }

    function initKeyboard() {
        document.addEventListener('keydown', (e) => {
            if (Presentation.isActive()) return;
            if (TextEditor.isEditing()) return;

            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                e.preventDefault();
                save();
            }
            if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
                e.preventDefault();
                undo();
            }
            if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
                e.preventDefault();
                redo();
            }
        });
    }

    function showNewSlideModal() {
        document.getElementById('new-slide-modal').classList.add('visible');
    }

    function initEditorThemeToggle() {
        const btn = document.getElementById('btn-editor-theme');
        if (!btn) return;

        function updateIcon() {
            const t = Preferences.get().editorTheme;
            const i = btn.querySelector('i');
            if (i) {
                i.className = t === 'light' ? 'fas fa-moon' : 'fas fa-sun';
            }
            btn.title = t === 'light' ? 'Usar tema escuro' : 'Usar tema claro';
        }
        updateIcon();

        btn.addEventListener('click', () => {
            const next = Preferences.get().editorTheme === 'light' ? 'dark' : 'light';
            Preferences.set({ editorTheme: next });
            updateIcon();
            const sel = document.getElementById('pref-theme');
            if (sel) sel.value = next;
        });
    }

    function refreshSlidePanelLayout() {
        const slides = SlideManager.getSlides();
        const cur = SlideManager.getCurrent();
        SlidePanel.render(slides, cur);
    }

    function syncToolbarBrandColor() {
        const el = document.getElementById('toolbar-brand-color');
        if (el) el.value = EditorUtils.normalizeHex(Preferences.get().brandPrimary);
    }

    function initToolbarBrandPicker() {
        syncToolbarBrandColor();
        document.getElementById('toolbar-brand-color')?.addEventListener('input', (e) => {
            Preferences.set({ brandPrimary: e.target.value });
            const prefBrand = document.getElementById('pref-brand');
            if (prefBrand) prefBrand.value = EditorUtils.normalizeHex(e.target.value);
        });
    }

    function openPrefsModal() {
        const modal = document.getElementById('prefs-modal');
        if (!modal) return;
        const p = Preferences.get();
        const theme = document.getElementById('pref-theme');
        const brand = document.getElementById('pref-brand');
        const side = document.getElementById('pref-sidebar');
        const props = document.getElementById('pref-props');
        const thumb = document.getElementById('pref-thumb');
        const logo = document.getElementById('pref-logo-url');
        if (theme) theme.value = p.editorTheme;
        if (brand) brand.value = EditorUtils.normalizeHex(p.brandPrimary);
        if (side) {
            side.value = String(p.sidebarWidth);
            const v = document.getElementById('pref-sidebar-val');
            if (v) v.textContent = p.sidebarWidth + 'px';
        }
        if (props) {
            props.value = String(p.propsWidth);
            const v = document.getElementById('pref-props-val');
            if (v) v.textContent = p.propsWidth + 'px';
        }
        if (thumb) {
            thumb.value = String(Math.round(p.thumbScale * 100));
            const v = document.getElementById('pref-thumb-val');
            if (v) v.textContent = Math.round(p.thumbScale * 100) + '%';
        }
        if (logo) logo.value = p.defaultLogoUrl || '';
        syncToolbarBrandColor();
        modal.classList.add('visible');
    }

    function closePrefsModal() {
        document.getElementById('prefs-modal')?.classList.remove('visible');
    }

    function initPreferencesModal() {
        const modal = document.getElementById('prefs-modal');
        if (!modal) return;

        document.getElementById('btn-prefs')?.addEventListener('click', () => openPrefsModal());
        document.getElementById('prefs-modal-close')?.addEventListener('click', () => closePrefsModal());
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closePrefsModal();
        });

        document.getElementById('pref-save-close')?.addEventListener('click', () => closePrefsModal());

        document.getElementById('pref-theme')?.addEventListener('change', (e) => {
            Preferences.set({ editorTheme: e.target.value });
            const btn = document.getElementById('btn-editor-theme');
            const i = btn?.querySelector('i');
            if (i) i.className = e.target.value === 'light' ? 'fas fa-moon' : 'fas fa-sun';
        });

        document.getElementById('pref-brand')?.addEventListener('input', (e) => {
            Preferences.set({ brandPrimary: e.target.value });
            syncToolbarBrandColor();
        });

        document.getElementById('pref-sidebar')?.addEventListener('input', (e) => {
            const w = Number(e.target.value);
            Preferences.set({ sidebarWidth: w });
            const v = document.getElementById('pref-sidebar-val');
            if (v) v.textContent = w + 'px';
        });

        document.getElementById('pref-props')?.addEventListener('input', (e) => {
            const w = Number(e.target.value);
            Preferences.set({ propsWidth: w });
            const v = document.getElementById('pref-props-val');
            if (v) v.textContent = w + 'px';
        });

        document.getElementById('pref-thumb')?.addEventListener('input', (e) => {
            const scale = Number(e.target.value) / 100;
            Preferences.set({ thumbScale: scale });
            const v = document.getElementById('pref-thumb-val');
            if (v) v.textContent = Math.round(scale * 100) + '%';
            refreshSlidePanelLayout();
        });

        document.getElementById('pref-logo-url')?.addEventListener('input', (e) => {
            Preferences.set({ defaultLogoUrl: e.target.value });
        });

        document.getElementById('pref-reset')?.addEventListener('click', () => {
            Preferences.reset();
            syncToolbarBrandColor();
            openPrefsModal();
            refreshSlidePanelLayout();
            const btn = document.getElementById('btn-editor-theme');
            const i = btn?.querySelector('i');
            if (i) i.className = 'fas fa-sun';
            toast('Preferências repostas nos valores padrão', 'info');
        });
    }

    function initNewSlideModal() {
        const modal = document.getElementById('new-slide-modal');
        const grid = document.getElementById('template-grid');
        const closeBtn = document.getElementById('modal-close');

        closeBtn.addEventListener('click', () => modal.classList.remove('visible'));
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.classList.remove('visible');
        });

        const templates = Templates.getAll();
        templates.forEach(t => {
            const card = document.createElement('div');
            card.className = 'template-card';
            card.innerHTML = `
                <i class="${t.icon}"></i>
                <h4>${t.name}</h4>
                <p>${t.desc}</p>`;
            card.addEventListener('click', () => createSlide(t.id));
            grid.appendChild(card);
        });
    }

    async function createSlide(templateId) {
        document.getElementById('new-slide-modal').classList.remove('visible');

        const html = Templates.build(templateId);
        if (!html) return;

        try {
            const result = await SlideManager.createSlide(html);
            if (result.success) {
                toast('Slide criado', 'success');
                hideEmptyState();
                await refreshAll(result.name);
            }
        } catch (e) {
            toast(e.message || 'Erro ao criar slide', 'error');
        }
    }

    async function duplicateSlide(name) {
        try {
            const result = await SlideManager.duplicateSlide(name);
            if (result.success) {
                toast('Slide duplicado', 'success');
                await refreshAll(result.name);
            }
        } catch (e) {
            toast(e.message || 'Erro ao duplicar', 'error');
        }
    }

    async function deleteSlide(name) {
        if (!confirm('Excluir este slide?')) return;

        try {
            const result = await SlideManager.deleteSlide(name);
            if (result.success) {
                toast('Slide excluído', 'info');
                History.clearAll();
                const slides = await SlideManager.loadList();
                if (slides.length > 0) {
                    const newActive = slides[0].name;
                    SlidePanel.render(slides, newActive);
                    await loadSlide(newActive);
                } else {
                    SlidePanel.render([], null);
                    Canvas.getElement().innerHTML = '';
                    showEmptyState();
                }
                updateUndoRedoButtons();
                updateDirtyIndicator();
            }
        } catch (e) {
            toast(e.message || 'Erro ao excluir', 'error');
        }
    }

    async function refreshAll(activeName) {
        const slides = await SlideManager.loadList();
        SlidePanel.render(slides, activeName || SlideManager.getCurrent());
        if (activeName) {
            await loadSlide(activeName);
        }
        updateStatus();
        updateUndoRedoButtons();
    }

    async function afterSlideReorder(preferredIndex) {
        History.clearAll();
        try {
            const slides = await SlideManager.loadList();
            const idx = Math.max(0, Math.min(preferredIndex, slides.length - 1));
            const name = slides[idx]?.name;
            SlidePanel.render(slides, name);
            if (name) {
                await loadSlide(name);
            }
            toast('Ordem atualizada', 'success');
        } catch (e) {
            toast(e.message || 'Erro ao atualizar lista', 'error');
        }
        updateUndoRedoButtons();
    }

    async function createFirstSlideFromEmpty() {
        showNewSlideModal();
    }

    function updateStatus() {
        const slides = SlideManager.getSlides();
        const current = SlideManager.getCurrent();
        const idx = slides.findIndex(s => s.name === current);
        const title = slides[idx]?.title || '';
        const el = document.getElementById('status-slide');
        if (el) {
            el.textContent = slides.length
                ? `Slide ${idx + 1} / ${slides.length}${title ? ' — ' + title : ''}`
                : 'Nenhum slide';
        }
    }

    function toast(msg, type = 'info') {
        const container = document.getElementById('toast-container');
        const el = document.createElement('div');
        el.className = `toast ${type}`;

        const icon = type === 'success' ? 'fa-check-circle' :
                     type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle';
        el.innerHTML = `<i class="fas ${icon}"></i> ${msg}`;

        container.appendChild(el);
        setTimeout(() => {
            el.style.opacity = '0';
            el.style.transform = 'translateX(100%)';
            el.style.transition = 'all 0.3s';
            setTimeout(() => el.remove(), 300);
        }, 2500);
    }

    document.addEventListener('DOMContentLoaded', init);

    return {
        undo, redo, save, duplicateSlide, deleteSlide, toast,
        afterSlideReorder, createFirstSlideFromEmpty, updateUndoRedoButtons, updateDirtyIndicator,
        openPrefsModal, refreshSlidePanelLayout
    };
})();

const Preferences = (() => {
    const STORAGE_KEY = 'slideEditorPrefs';
    const VERSION = 1;

    const DEFAULTS = {
        editorTheme: 'dark',
        brandPrimary: '#C8102E',
        sidebarWidth: 220,
        propsWidth: 280,
        thumbScale: 0.15,
        defaultLogoUrl: ''
    };

    function clamp(n, min, max) {
        return Math.max(min, Math.min(max, n));
    }

    function loadRaw() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return null;
            const o = JSON.parse(raw);
            if (!o || o.v !== VERSION) return null;
            return o.data || null;
        } catch {
            return null;
        }
    }

    function get() {
        const stored = loadRaw();
        return { ...DEFAULTS, ...stored };
    }

    function set(partial) {
        const next = { ...get(), ...partial };
        if (next.sidebarWidth !== undefined) {
            next.sidebarWidth = clamp(Number(next.sidebarWidth) || DEFAULTS.sidebarWidth, 180, 320);
        }
        if (next.propsWidth !== undefined) {
            next.propsWidth = clamp(Number(next.propsWidth) || DEFAULTS.propsWidth, 220, 400);
        }
        if (next.thumbScale !== undefined) {
            next.thumbScale = clamp(Number(next.thumbScale) || DEFAULTS.thumbScale, 0.12, 0.2);
        }
        if (next.editorTheme !== undefined && next.editorTheme !== 'light' && next.editorTheme !== 'dark') {
            next.editorTheme = DEFAULTS.editorTheme;
        }
        const data = {
            editorTheme: next.editorTheme,
            brandPrimary: next.brandPrimary,
            sidebarWidth: next.sidebarWidth,
            propsWidth: next.propsWidth,
            thumbScale: next.thumbScale,
            defaultLogoUrl: String(next.defaultLogoUrl || '')
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ v: VERSION, data }));
        applyToDocument();
        return data;
    }

    function reset() {
        localStorage.removeItem(STORAGE_KEY);
        applyToDocument();
        return { ...DEFAULTS };
    }

    function applyBrandVarsToRoot(rootEl) {
        const hex = get().brandPrimary;
        EditorUtils.applyBrandVarsToElement(rootEl, hex);
    }

    function applyToDocument() {
        const p = get();
        const html = document.documentElement;
        html.setAttribute('data-editor-theme', p.editorTheme);
        html.style.setProperty('--sidebar-w', p.sidebarWidth + 'px');
        html.style.setProperty('--props-w', p.propsWidth + 'px');
        applyBrandVarsToRoot(html);
    }

    function getThumbScale() {
        return get().thumbScale;
    }

    function getDefaultLogoUrl() {
        const u = get().defaultLogoUrl;
        return u && u.trim() ? u.trim() : '';
    }

    return {
        get,
        set,
        reset,
        applyToDocument,
        applyBrandVarsToRoot,
        getThumbScale,
        getDefaultLogoUrl,
        DEFAULTS,
        STORAGE_KEY
    };
})();

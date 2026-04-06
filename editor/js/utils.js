const EditorUtils = (() => {
    function rgbToHex(rgb) {
        if (!rgb || rgb === 'transparent' || rgb === 'rgba(0, 0, 0, 0)') return '#ffffff';
        if (rgb.startsWith('#')) {
            if (rgb.length === 4) {
                return '#' + rgb[1] + rgb[1] + rgb[2] + rgb[2] + rgb[3] + rgb[3];
            }
            return rgb.slice(0, 7);
        }
        const match = rgb.match(/(\d+)/g);
        if (!match || match.length < 3) return '#000000';
        return '#' + match.slice(0, 3).map(n => parseInt(n, 10).toString(16).padStart(2, '0')).join('');
    }

    function normalizeFontWeight(w) {
        if (w === 'bold' || w === 'bolder') return '700';
        if (w === 'normal' || w === 'lighter') return '400';
        const n = parseInt(w, 10);
        return String(isFinite(n) ? n : 400);
    }

    function lineHeightRatioFromComputed(cs) {
        if (!cs || cs.lineHeight === 'normal' || cs.lineHeight === '') return 1.2;
        const lh = parseFloat(cs.lineHeight);
        const fs = parseFloat(cs.fontSize) || 16;
        if (!isFinite(lh) || !isFinite(fs) || fs === 0) return 1.2;
        return Math.round((lh / fs) * 10) / 10;
    }

    function parseLetterSpacingPx(cs) {
        const ls = cs.letterSpacing;
        if (!ls || ls === 'normal') return 0;
        const n = parseFloat(ls);
        return isFinite(n) ? n : 0;
    }

    function normalizeHex(hex) {
        if (!hex || typeof hex !== 'string') return '#C8102E';
        let h = hex.trim();
        if (!h.startsWith('#')) h = '#' + h;
        if (h.length === 4) {
            h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3];
        }
        if (!/^#[0-9A-Fa-f]{6}$/.test(h)) return '#C8102E';
        return h.toUpperCase();
    }

    function hexToRgb(hex) {
        const h = normalizeHex(hex).slice(1);
        const r = parseInt(h.slice(0, 2), 16);
        const g = parseInt(h.slice(2, 4), 16);
        const b = parseInt(h.slice(4, 6), 16);
        return { r, g, b };
    }

    function darkenRgb(r, g, b, factor) {
        return {
            r: Math.round(r * factor),
            g: Math.round(g * factor),
            b: Math.round(b * factor)
        };
    }

    function rgbToHexStr(r, g, b) {
        return '#' + [r, g, b].map(x => Math.max(0, Math.min(255, x)).toString(16).padStart(2, '0')).join('');
    }

    function brandCssVarsFromHex(hex) {
        const { r, g, b } = hexToRgb(hex);
        const dark = darkenRgb(r, g, b, 0.78);
        return {
            '--brand-primary': normalizeHex(hex),
            '--brand-primary-a10': `rgba(${r},${g},${b},0.1)`,
            '--brand-primary-tint-bg': `rgba(${r},${g},${b},0.05)`,
            '--brand-primary-dark': rgbToHexStr(dark.r, dark.g, dark.b)
        };
    }

    function applyBrandVarsToElement(el, hex) {
        if (!el || !el.style) return;
        const vars = brandCssVarsFromHex(hex);
        Object.entries(vars).forEach(([k, v]) => el.style.setProperty(k, v));
    }

    function brandRootStyleBlock(hex) {
        const vars = brandCssVarsFromHex(hex);
        const lines = Object.entries(vars).map(([k, v]) => `    ${k}: ${v};`).join('\n');
        return `:root {\n${lines}\n}`;
    }

    function getCssVarsStringForTemplates(hex) {
        const vars = brandCssVarsFromHex(hex);
        const lines = Object.entries(vars).map(([k, v]) => `            ${k}: ${v};`).join('\n');
        return `\n        :root {\n${lines}\n        }`;
    }

    return {
        rgbToHex,
        normalizeFontWeight,
        lineHeightRatioFromComputed,
        parseLetterSpacingPx,
        normalizeHex,
        brandCssVarsFromHex,
        applyBrandVarsToElement,
        brandRootStyleBlock,
        getCssVarsStringForTemplates
    };
})();

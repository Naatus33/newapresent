const SlideManager = (() => {
    const API = '/api/slides';
    let slides = [];
    let currentSlide = null;
    let currentHtml = '';
    let dirty = false;

    async function loadList() {
        const res = await fetch(API);
        if (!res.ok) {
            const t = await res.text();
            throw new Error(t || `HTTP ${res.status}`);
        }
        const data = await res.json();
        if (!Array.isArray(data)) throw new Error('Resposta inválida da API');
        slides = data;
        return slides;
    }

    function getSlides() {
        return slides;
    }

    function getCurrent() {
        return currentSlide;
    }

    function getCurrentHtml() {
        return currentHtml;
    }

    function isDirty() {
        return dirty;
    }

    function markDirty() {
        dirty = true;
    }

    async function loadSlide(name) {
        if (dirty && currentSlide) {
            await save();
        }
        const res = await fetch(`${API}/${encodeURIComponent(name)}`);
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.error || `HTTP ${res.status}`);
        }
        const data = await res.json();
        currentSlide = data.name;
        currentHtml = data.html;
        dirty = false;
        return data;
    }

    function setHtml(html) {
        currentHtml = html;
        dirty = true;
    }

    async function save() {
        if (!currentSlide || !currentHtml) return false;
        const res = await fetch(`${API}/${encodeURIComponent(currentSlide)}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ html: currentHtml })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            throw new Error(data.error || `HTTP ${res.status}`);
        }
        if (data.success) {
            dirty = false;
            return true;
        }
        return false;
    }

    async function createSlide(html) {
        const res = await fetch(API, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ html })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        return data;
    }

    async function deleteSlide(name) {
        const res = await fetch(`${API}/${encodeURIComponent(name)}`, { method: 'DELETE' });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        return data;
    }

    async function duplicateSlide(name) {
        const res = await fetch(`${API}/${encodeURIComponent(name)}/duplicate`, { method: 'POST' });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        return data;
    }

    async function reorderSlides(order) {
        const res = await fetch(`${API}/reorder`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ order })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        return data;
    }

    return {
        loadList, getSlides, getCurrent, getCurrentHtml, isDirty, markDirty,
        loadSlide, setHtml, save, createSlide, deleteSlide, duplicateSlide, reorderSlides
    };
})();

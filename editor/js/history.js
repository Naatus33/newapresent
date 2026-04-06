const History = (() => {
    const MAX_STATES = 50;
    const stacks = {};

    function _key(slideName) {
        return slideName || '__default__';
    }

    function _ensure(slideName) {
        const k = _key(slideName);
        if (!stacks[k]) {
            stacks[k] = { undo: [], redo: [] };
        }
        return stacks[k];
    }

    function push(slideName, html) {
        const s = _ensure(slideName);
        s.undo.push(html);
        if (s.undo.length > MAX_STATES) s.undo.shift();
        s.redo = [];
    }

    function undo(slideName, currentHtml) {
        const s = _ensure(slideName);
        if (s.undo.length === 0) return null;
        s.redo.push(currentHtml);
        return s.undo.pop();
    }

    function redo(slideName, currentHtml) {
        const s = _ensure(slideName);
        if (s.redo.length === 0) return null;
        s.undo.push(currentHtml);
        return s.redo.pop();
    }

    function canUndo(slideName) {
        const s = _ensure(slideName);
        return s.undo.length > 0;
    }

    function canRedo(slideName) {
        const s = _ensure(slideName);
        return s.redo.length > 0;
    }

    function clear(slideName) {
        const k = _key(slideName);
        delete stacks[k];
    }

    function clearAll() {
        for (const k of Object.keys(stacks)) {
            delete stacks[k];
        }
    }

    return { push, undo, redo, canUndo, canRedo, clear, clearAll };
})();

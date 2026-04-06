const TextEditor = (() => {
    let editing = false;
    let editTarget = null;
    let toolbar = null;
    let onChange = null;

    const TEXT_TAGS = ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'P', 'SPAN', 'STRONG', 'EM', 'A', 'LI'];

    function init(changeCallback) {
        onChange = changeCallback;
        toolbar = document.getElementById('text-toolbar');

        const canvas = Canvas.getElement();
        canvas.addEventListener('dblclick', onDoubleClick);

        document.getElementById('tt-bold').addEventListener('click', () => execCmd('bold'));
        document.getElementById('tt-italic').addEventListener('click', () => execCmd('italic'));
        document.getElementById('tt-underline').addEventListener('click', () => execCmd('underline'));
        document.getElementById('tt-align-left').addEventListener('click', () => setAlign('left'));
        document.getElementById('tt-align-center').addEventListener('click', () => setAlign('center'));
        document.getElementById('tt-align-right').addEventListener('click', () => setAlign('right'));

        document.getElementById('tt-font').addEventListener('change', (e) => {
            if (editTarget) {
                editTarget.style.fontFamily = e.target.value;
                triggerChange();
            }
        });

        document.getElementById('tt-size').addEventListener('change', (e) => {
            if (editTarget) {
                editTarget.style.fontSize = e.target.value + 'px';
                triggerChange();
            }
        });

        document.getElementById('tt-color').addEventListener('input', (e) => {
            if (editTarget) {
                editTarget.style.color = e.target.value;
                triggerChange();
            }
        });

        document.getElementById('tt-transform').addEventListener('change', (e) => {
            if (editTarget) {
                editTarget.style.textTransform = e.target.value;
                triggerChange();
            }
        });

        const ttHeading = document.getElementById('tt-heading');
        if (ttHeading) {
            ttHeading.addEventListener('change', () => changeHeadingTag(ttHeading.value));
        }

        const ttLh = document.getElementById('tt-lineheight');
        if (ttLh) {
            ttLh.addEventListener('change', () => {
                if (editTarget) {
                    editTarget.style.lineHeight = ttLh.value;
                    triggerChange();
                }
            });
        }

        const ttLs = document.getElementById('tt-letterspacing');
        if (ttLs) {
            ttLs.addEventListener('change', () => {
                if (editTarget) {
                    editTarget.style.letterSpacing = ttLs.value + 'px';
                    triggerChange();
                }
            });
        }

        document.addEventListener('mousedown', onDocClick);
    }

    function changeHeadingTag(newTag) {
        if (!editTarget) return;
        const tag = newTag.toLowerCase();
        const allowed = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p'];
        if (!allowed.includes(tag)) return;

        const el = editTarget;
        if (el.tagName.toLowerCase() === tag) return;

        el.removeEventListener('input', onInput);
        el.removeEventListener('keydown', onEditKeyDown);

        const neo = document.createElement(tag);
        neo.innerHTML = el.innerHTML;
        for (const attr of el.attributes) {
            if (attr.name !== 'contenteditable') neo.setAttribute(attr.name, attr.value);
        }
        neo.style.cssText = el.style.cssText;
        el.parentNode.replaceChild(neo, el);
        editTarget = neo;
        neo.contentEditable = 'true';
        neo.focus();
        neo.addEventListener('input', onInput);
        neo.addEventListener('keydown', onEditKeyDown);
        updateToolbarState();
        triggerChange();
    }

    function onDoubleClick(e) {
        const obj = e.target.closest('[data-object="true"]');
        if (!obj) return;

        const type = obj.getAttribute('data-object-type');
        if (type !== 'textbox') {
            const textEl = findTextElement(obj);
            if (!textEl) return;
        }

        e.preventDefault();
        e.stopPropagation();

        let target = findTextElement(e.target) || findTextElement(obj);
        if (!target) return;

        startEditing(target, obj);
    }

    function findTextElement(el) {
        if (!el) return null;
        if (TEXT_TAGS.includes(el.tagName)) return el;

        for (const tag of TEXT_TAGS) {
            const found = el.querySelector(tag.toLowerCase());
            if (found) return found;
        }
        return null;
    }

    function startEditing(target, parentObj) {
        stopEditing();

        editTarget = target;
        editing = true;

        target.contentEditable = 'true';
        target.focus();

        if (parentObj) {
            parentObj.classList.add('editing');
            parentObj.classList.remove('selected');
        }

        Selection.deselect();
        showToolbar();
        updateToolbarState();

        target.addEventListener('input', onInput);
        target.addEventListener('keydown', onEditKeyDown);

        const range = document.createRange();
        range.selectNodeContents(target);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
    }

    function stopEditing() {
        if (!editTarget) return;

        editTarget.contentEditable = 'false';
        editTarget.removeEventListener('input', onInput);
        editTarget.removeEventListener('keydown', onEditKeyDown);

        const parentObj = editTarget.closest('[data-object="true"]');
        if (parentObj) {
            parentObj.classList.remove('editing');
        }

        editTarget = null;
        editing = false;
        hideToolbar();
        triggerChange();
    }

    function onInput() {
        positionToolbar();
    }

    function onEditKeyDown(e) {
        if (e.key === 'Escape') {
            e.preventDefault();
            stopEditing();
        }
        e.stopPropagation();
    }

    function onDocClick(e) {
        if (!editing) return;
        if (toolbar.contains(e.target)) return;
        if (editTarget && editTarget.contains(e.target)) return;
        if (e.target === editTarget) return;

        stopEditing();
    }

    function execCmd(cmd) {
        document.execCommand(cmd, false, null);
        updateToolbarState();
        triggerChange();
    }

    function setAlign(align) {
        if (!editTarget) return;
        const parent = editTarget.closest('[data-object="true"]') || editTarget.parentElement;
        if (parent) parent.style.textAlign = align;
        editTarget.style.textAlign = align;
        updateToolbarState();
        triggerChange();
    }

    function showToolbar() {
        toolbar.classList.add('visible');
        positionToolbar();
    }

    function hideToolbar() {
        toolbar.classList.remove('visible');
    }

    function positionToolbar() {
        if (!editTarget || !toolbar) return;
        toolbar.style.position = 'fixed';
        const rect = editTarget.getBoundingClientRect();
        const tbW = toolbar.offsetWidth || 320;
        const tbH = toolbar.offsetHeight || 44;

        let top = rect.top - tbH - 8;
        let left = rect.left + (rect.width / 2) - (tbW / 2);

        if (top < 8) top = rect.bottom + 8;
        if (top + tbH > window.innerHeight - 8) top = Math.max(8, window.innerHeight - tbH - 8);
        left = Math.max(8, Math.min(left, window.innerWidth - tbW - 8));

        toolbar.style.top = top + 'px';
        toolbar.style.left = left + 'px';
    }

    function updateToolbarState() {
        if (!editTarget) return;

        const cs = window.getComputedStyle(editTarget);

        const fontFamily = cs.fontFamily;
        const fontSelect = document.getElementById('tt-font');
        for (let i = 0; i < fontSelect.options.length; i++) {
            if (fontFamily.includes(fontSelect.options[i].text)) {
                fontSelect.selectedIndex = i;
                break;
            }
        }

        document.getElementById('tt-size').value = parseInt(cs.fontSize, 10) || 16;
        document.getElementById('tt-color').value = EditorUtils.rgbToHex(cs.color);

        const transform = cs.textTransform || 'none';
        document.getElementById('tt-transform').value = transform;

        const ttHeading = document.getElementById('tt-heading');
        if (ttHeading) {
            const t = editTarget.tagName.toLowerCase();
            const opt = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p'].includes(t) ? t : 'p';
            ttHeading.value = opt;
        }

        const ttLh = document.getElementById('tt-lineheight');
        if (ttLh) {
            const ratio = EditorUtils.lineHeightRatioFromComputed(cs);
            ttLh.value = String(ratio);
        }

        const ttLs = document.getElementById('tt-letterspacing');
        if (ttLs) {
            ttLs.value = String(EditorUtils.parseLetterSpacingPx(cs));
        }
    }

    function isEditing() {
        return editing;
    }

    function triggerChange() {
        if (onChange) onChange();
    }

    return { init, isEditing, stopEditing, startEditing, findTextElement };
})();

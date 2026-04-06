const Properties = (() => {
    let propsContent = null;
    let currentEl = null;
    let onChange = null;

    function init(changeCallback) {
        propsContent = document.getElementById('props-content');
        onChange = changeCallback;
    }

    function show(el) {
        currentEl = el;
        if (!el) {
            clear();
            return;
        }

        const type = el.getAttribute('data-object-type') || 'shape';
        const cs = window.getComputedStyle(el);

        let html = '';

        html += buildPositionSection(el);
        html += buildSizeSection(el);
        html += buildAppearanceSection(el, cs);

        if (type === 'textbox') {
            html += buildTextSection(el);
        }

        if (type === 'icon') {
            html += buildIconSection(el);
        }

        if (type === 'image') {
            html += buildImageSection(el);
        }

        propsContent.innerHTML = html;
        bindInputs();
    }

    function clear() {
        currentEl = null;
        propsContent.innerHTML = `
            <div class="props-empty">
                <i class="fas fa-mouse-pointer"></i>
                Selecione um elemento para<br/>editar suas propriedades
            </div>`;
    }

    function buildPositionSection(el) {
        const pos = Selection.getSlidePixelPosition(el);
        return `
        <div class="props-section">
            <div class="props-section-title"><i class="fas fa-arrows-alt"></i> Posição</div>
            <div class="props-row">
                <span class="props-label">X</span>
                <input type="number" class="props-input" data-prop="left" value="${pos.x}"/>
            </div>
            <div class="props-row">
                <span class="props-label">Y</span>
                <input type="number" class="props-input" data-prop="top" value="${pos.y}"/>
            </div>
        </div>`;
    }

    function buildSizeSection(el) {
        const w = parseInt(el.style.width, 10) || el.offsetWidth;
        const h = parseInt(el.style.height, 10) || el.offsetHeight;
        return `
        <div class="props-section">
            <div class="props-section-title"><i class="fas fa-expand-arrows-alt"></i> Tamanho</div>
            <div class="props-row">
                <span class="props-label">L</span>
                <input type="number" class="props-input" data-prop="width" value="${w}"/>
            </div>
            <div class="props-row">
                <span class="props-label">A</span>
                <input type="number" class="props-input" data-prop="height" value="${h}"/>
            </div>
        </div>`;
    }

    function buildAppearanceSection(el, cs) {
        const bg = EditorUtils.rgbToHex(cs.backgroundColor);
        const opacity = Math.round(parseFloat(cs.opacity) * 100);
        const radius = parseInt(cs.borderRadius, 10) || 0;
        const zIndex = parseInt(cs.zIndex, 10) || 0;
        const bw = parseInt(cs.borderWidth, 10) || 0;
        const bs = cs.borderStyle && cs.borderStyle !== 'none' ? cs.borderStyle : 'solid';
        const bc = EditorUtils.rgbToHex(cs.borderColor);
        const shadow = el.style.boxShadow || '';

        return `
        <div class="props-section">
            <div class="props-section-title"><i class="fas fa-palette"></i> Aparência</div>
            <div class="props-row">
                <span class="props-label">Cor</span>
                <input type="color" class="props-input" data-prop="backgroundColor" value="${bg}"/>
            </div>
            <div class="props-row">
                <span class="props-label">Opac.</span>
                <input type="number" class="props-input" data-prop="opacity" min="0" max="100" value="${opacity}"/>
            </div>
            <div class="props-row">
                <span class="props-label">Raio</span>
                <input type="number" class="props-input" data-prop="borderRadius" min="0" value="${radius}"/>
            </div>
            <div class="props-row">
                <span class="props-label">Z</span>
                <input type="number" class="props-input" data-prop="zIndex" value="${zIndex}"/>
            </div>
            <div class="props-row">
                <span class="props-label">Borda</span>
                <input type="number" class="props-input" data-border-part="width" min="0" max="40" value="${bw}" title="Espessura px"/>
            </div>
            <div class="props-row">
                <span class="props-label">Est.</span>
                <select class="props-select" data-border-part="style">
                    <option value="none" ${bs === 'none' ? 'selected' : ''}>Nenhuma</option>
                    <option value="solid" ${bs === 'solid' ? 'selected' : ''}>Sólida</option>
                    <option value="dashed" ${bs === 'dashed' ? 'selected' : ''}>Tracejada</option>
                    <option value="dotted" ${bs === 'dotted' ? 'selected' : ''}>Pontilhada</option>
                </select>
            </div>
            <div class="props-row">
                <span class="props-label">Cor B.</span>
                <input type="color" class="props-input" data-border-part="color" value="${bc}"/>
            </div>
            <div class="props-row">
                <span class="props-label">Sombra</span>
                <input type="text" class="props-input" data-prop="boxShadow" value="${escapeAttr(shadow)}" placeholder="0 4px 12px rgba(0,0,0,0.1)" style="font-size:11px"/>
            </div>
        </div>`;
    }

    function escapeAttr(s) {
        return String(s).replace(/"/g, '&quot;').replace(/</g, '');
    }

    function buildTextSection(el) {
        const textEl = el.querySelector('h1, h2, h3, h4, h5, h6, p, span');
        if (!textEl) return '';

        const cs = window.getComputedStyle(textEl);
        const fontSize = parseInt(cs.fontSize, 10) || 16;
        const fw = EditorUtils.normalizeFontWeight(cs.fontWeight);
        const color = EditorUtils.rgbToHex(cs.color);
        const lineHeight = EditorUtils.lineHeightRatioFromComputed(cs);
        const letterSpacing = EditorUtils.parseLetterSpacingPx(cs);

        return `
        <div class="props-section">
            <div class="props-section-title"><i class="fas fa-font"></i> Texto</div>
            <div class="props-row">
                <span class="props-label">Font</span>
                <select class="props-select" data-text-prop="fontFamily">
                    <option value="'Montserrat', sans-serif" ${cs.fontFamily.includes('Montserrat') ? 'selected' : ''}>Montserrat</option>
                    <option value="'Open Sans', sans-serif" ${cs.fontFamily.includes('Open Sans') ? 'selected' : ''}>Open Sans</option>
                    <option value="'Inter', sans-serif" ${cs.fontFamily.includes('Inter') ? 'selected' : ''}>Inter</option>
                    <option value="Arial, sans-serif" ${cs.fontFamily.includes('Arial') ? 'selected' : ''}>Arial</option>
                </select>
            </div>
            <div class="props-row">
                <span class="props-label">Tam.</span>
                <input type="number" class="props-input" data-text-prop="fontSize" value="${fontSize}" min="8" max="200"/>
            </div>
            <div class="props-row">
                <span class="props-label">Peso</span>
                <select class="props-select" data-text-prop="fontWeight">
                    <option value="400" ${fw === '400' ? 'selected' : ''}>Normal</option>
                    <option value="600" ${fw === '600' ? 'selected' : ''}>Semi-bold</option>
                    <option value="700" ${fw === '700' ? 'selected' : ''}>Bold</option>
                    <option value="800" ${fw === '800' ? 'selected' : ''}>Extra-bold</option>
                </select>
            </div>
            <div class="props-row">
                <span class="props-label">Cor</span>
                <input type="color" class="props-input" data-text-prop="color" value="${color}"/>
            </div>
            <div class="props-row">
                <span class="props-label">Alt.</span>
                <input type="number" class="props-input" data-text-prop="lineHeight" value="${lineHeight.toFixed(1)}" step="0.1" min="0.5" max="4"/>
            </div>
            <div class="props-row">
                <span class="props-label">Esp.</span>
                <input type="number" class="props-input" data-text-prop="letterSpacing" value="${letterSpacing}" step="0.5"/>
            </div>
        </div>`;
    }

    function buildIconSection(el) {
        const icon = el.querySelector('i');
        if (!icon) return '';

        const cs = window.getComputedStyle(icon);
        const size = parseInt(cs.fontSize, 10) || 32;
        const color = EditorUtils.rgbToHex(cs.color);

        return `
        <div class="props-section">
            <div class="props-section-title"><i class="fas fa-icons"></i> Ícone</div>
            <div class="props-row">
                <span class="props-label">Tam.</span>
                <input type="number" class="props-input" data-icon-prop="fontSize" value="${size}" min="8" max="200"/>
            </div>
            <div class="props-row">
                <span class="props-label">Cor</span>
                <input type="color" class="props-input" data-icon-prop="color" value="${color}"/>
            </div>
        </div>`;
    }

    function buildImageSection(el) {
        const img = el.querySelector('img');
        if (!img) return '';

        return `
        <div class="props-section">
            <div class="props-section-title"><i class="fas fa-image"></i> Imagem</div>
            <div class="props-row">
                <span class="props-label">Src</span>
                <input type="text" class="props-input" data-img-prop="src" value="${escapeAttr(img.src)}" style="font-size:10px"/>
            </div>
            <div class="props-row">
                <span class="props-label">Alt</span>
                <input type="text" class="props-input" data-img-prop="alt" value="${escapeAttr(img.alt || '')}"/>
            </div>
            <div class="props-row">
                <span class="props-label">Fit</span>
                <select class="props-select" data-img-prop="objectFit">
                    <option value="contain" ${img.style.objectFit === 'contain' ? 'selected' : ''}>Contain</option>
                    <option value="cover" ${img.style.objectFit === 'cover' ? 'selected' : ''}>Cover</option>
                    <option value="fill" ${img.style.objectFit === 'fill' ? 'selected' : ''}>Fill</option>
                </select>
            </div>
        </div>`;
    }

    function applyBorderFromParts(el) {
        const w = propsContent.querySelector('[data-border-part="width"]')?.value ?? '0';
        const st = propsContent.querySelector('[data-border-part="style"]')?.value ?? 'none';
        const c = propsContent.querySelector('[data-border-part="color"]')?.value ?? '#000000';
        if (st === 'none' || parseInt(w, 10) === 0) {
            el.style.border = 'none';
        } else {
            el.style.border = `${parseInt(w, 10)}px ${st} ${c}`;
        }
    }

    function bindInputs() {
        propsContent.querySelectorAll('[data-prop]').forEach(input => {
            input.addEventListener('change', () => {
                if (!currentEl) return;
                const prop = input.dataset.prop;
                let val = input.value;

                if (prop === 'opacity') {
                    currentEl.style.opacity = parseInt(val, 10) / 100;
                } else if (prop === 'borderRadius') {
                    currentEl.style.borderRadius = val + 'px';
                } else if (prop === 'backgroundColor') {
                    currentEl.style.backgroundColor = val;
                } else if (prop === 'zIndex') {
                    currentEl.style.zIndex = val;
                } else if (prop === 'boxShadow') {
                    currentEl.style.boxShadow = val.trim() || 'none';
                } else {
                    if (prop === 'left' || prop === 'top') {
                        Selection.prepareForNumericPosition(currentEl);
                    }
                    currentEl.style[prop] = val + 'px';
                }

                if (onChange) onChange();
            });
        });

        propsContent.querySelectorAll('[data-border-part]').forEach(input => {
            input.addEventListener('change', () => {
                if (!currentEl) return;
                applyBorderFromParts(currentEl);
                if (onChange) onChange();
            });
        });

        propsContent.querySelectorAll('[data-text-prop]').forEach(input => {
            input.addEventListener('change', () => {
                if (!currentEl) return;
                const textEl = currentEl.querySelector('h1, h2, h3, h4, h5, h6, p, span');
                if (!textEl) return;

                const prop = input.dataset.textProp;
                let val = input.value;

                if (prop === 'fontSize') val += 'px';
                if (prop === 'letterSpacing') val += 'px';
                if (prop === 'lineHeight') {
                    textEl.style.lineHeight = val;
                } else {
                    textEl.style[prop] = val;
                }
                if (onChange) onChange();
            });
        });

        propsContent.querySelectorAll('[data-icon-prop]').forEach(input => {
            input.addEventListener('change', () => {
                if (!currentEl) return;
                const icon = currentEl.querySelector('i');
                if (!icon) return;

                const prop = input.dataset.iconProp;
                let val = input.value;
                if (prop === 'fontSize') val += 'px';

                icon.style[prop] = val;
                if (onChange) onChange();
            });
        });

        propsContent.querySelectorAll('[data-img-prop]').forEach(input => {
            input.addEventListener('change', () => {
                if (!currentEl) return;
                const img = currentEl.querySelector('img');
                if (!img) return;

                const prop = input.dataset.imgProp;
                if (prop === 'src') {
                    img.src = input.value;
                } else if (prop === 'alt') {
                    img.alt = input.value;
                } else if (prop === 'objectFit') {
                    img.style.objectFit = input.value;
                }

                if (onChange) onChange();
            });
        });
    }

    return { init, show, clear };
})();

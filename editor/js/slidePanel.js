const SlidePanel = (() => {
    let slideList = null;
    let onSelectSlide = null;
    let onNewSlide = null;
    let contextTarget = null;

    function init(callbacks) {
        onSelectSlide = callbacks.onSelectSlide;
        onNewSlide = callbacks.onNewSlide;

        slideList = document.getElementById('slide-list');
        document.getElementById('btn-new-slide').addEventListener('click', () => {
            if (onNewSlide) onNewSlide();
        });

        initContextMenu();
    }

    function render(slides, activeName) {
        slideList.innerHTML = '';
        const thumbScale = Preferences.getThumbScale();

        slides.forEach((slide, idx) => {
            const thumb = document.createElement('div');
            thumb.className = 'slide-thumb' + (slide.name === activeName ? ' active' : '');
            thumb.dataset.name = slide.name;

            const w = 1280 * thumbScale;
            const h = 720 * thumbScale;

            thumb.style.width = w + 'px';
            thumb.style.height = h + 'px';

            const number = document.createElement('span');
            number.className = 'slide-thumb-number';
            number.textContent = idx + 1;
            thumb.appendChild(number);

            const iframe = document.createElement('iframe');
            iframe.style.transform = `scale(${thumbScale})`;
            iframe.style.width = '1280px';
            iframe.style.height = '720px';
            iframe.sandbox = 'allow-same-origin';
            iframe.scrolling = 'no';
            thumb.appendChild(iframe);

            const actions = document.createElement('div');
            actions.className = 'slide-thumb-actions';
            actions.innerHTML = `
                <button class="dup-btn" title="Duplicar"><i class="fas fa-copy"></i></button>
                <button class="del-btn" title="Excluir"><i class="fas fa-trash"></i></button>`;
            thumb.appendChild(actions);

            actions.querySelector('.dup-btn').addEventListener('click', async (e) => {
                e.stopPropagation();
                await App.duplicateSlide(slide.name);
            });

            actions.querySelector('.del-btn').addEventListener('click', async (e) => {
                e.stopPropagation();
                await App.deleteSlide(slide.name);
            });

            thumb.addEventListener('click', () => {
                if (onSelectSlide) onSelectSlide(slide.name);
            });

            thumb.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                contextTarget = slide.name;
                showContextMenu(e.clientX, e.clientY);
            });

            thumb.setAttribute('draggable', 'true');
            thumb.addEventListener('dragstart', (e) => {
                e.dataTransfer.setData('text/plain', slide.name);
                e.dataTransfer.effectAllowed = 'move';
                thumb.classList.add('dragging');
            });
            thumb.addEventListener('dragend', () => {
                thumb.classList.remove('dragging');
                slideList.querySelectorAll('.slide-thumb').forEach(t => t.classList.remove('drag-over'));
            });
            thumb.addEventListener('dragover', (e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                thumb.classList.add('drag-over');
            });
            thumb.addEventListener('dragleave', () => {
                thumb.classList.remove('drag-over');
            });
            thumb.addEventListener('drop', async (e) => {
                e.preventDefault();
                thumb.classList.remove('drag-over');
                const draggedName = e.dataTransfer.getData('text/plain');
                if (!draggedName || draggedName === thumb.dataset.name) return;

                const items = [...slideList.querySelectorAll('.slide-thumb')];
                const from = items.findIndex(t => t.dataset.name === draggedName);
                const to = items.indexOf(thumb);
                if (from < 0 || to < 0) return;

                const order = items.map(t => t.dataset.name);
                const [moved] = order.splice(from, 1);
                order.splice(to, 0, moved);

                try {
                    await SlideManager.reorderSlides(order);
                    await App.afterSlideReorder(to);
                } catch (err) {
                    App.toast(err.message || 'Erro ao reordenar', 'error');
                }
            });

            slideList.appendChild(thumb);

            loadThumbContent(iframe, slide.name);
        });
    }

    async function loadThumbContent(iframe, name) {
        try {
            const res = await fetch(`/api/slides/${encodeURIComponent(name)}`);
            if (!res.ok) return;
            const data = await res.json();
            let html = Templates.injectCssVars(data.html);
            const doc = iframe.contentDocument || iframe.contentWindow.document;
            doc.open();
            doc.write(html);
            doc.close();
        } catch (e) {
            // silently fail for thumbnails
        }
    }

    function refreshThumb(name) {
        const thumb = [...slideList.children].find(t => t.dataset.name === name);
        if (!thumb) return;
        const iframe = thumb.querySelector('iframe');
        if (iframe) loadThumbContent(iframe, name);
    }

    function setActive(name) {
        slideList.querySelectorAll('.slide-thumb').forEach(t => {
            t.classList.toggle('active', t.dataset.name === name);
        });
    }

    async function moveSlideRelative(name, delta) {
        const slides = SlideManager.getSlides();
        const idx = slides.findIndex(s => s.name === name);
        const newIdx = idx + delta;
        if (idx < 0 || newIdx < 0 || newIdx >= slides.length) return;

        const order = slides.map(s => s.name);
        const [item] = order.splice(idx, 1);
        order.splice(newIdx, 0, item);

        try {
            await SlideManager.reorderSlides(order);
            await App.afterSlideReorder(newIdx);
        } catch (err) {
            App.toast(err.message || 'Erro ao mover slide', 'error');
        }
    }

    function initContextMenu() {
        const menu = document.getElementById('context-menu');

        document.addEventListener('click', () => {
            menu.classList.remove('visible');
        });

        menu.querySelectorAll('.context-menu-item').forEach(item => {
            item.addEventListener('click', async () => {
                menu.classList.remove('visible');
                if (!contextTarget) return;

                const action = item.dataset.action;
                switch (action) {
                    case 'duplicate':
                        await App.duplicateSlide(contextTarget);
                        break;
                    case 'delete':
                        await App.deleteSlide(contextTarget);
                        break;
                    case 'move-up':
                        await moveSlideRelative(contextTarget, -1);
                        break;
                    case 'move-down':
                        await moveSlideRelative(contextTarget, 1);
                        break;
                }
            });
        });
    }

    function showContextMenu(x, y) {
        const menu = document.getElementById('context-menu');
        menu.style.left = x + 'px';
        menu.style.top = y + 'px';
        menu.classList.add('visible');
    }

    return { init, render, refreshThumb, setActive };
})();

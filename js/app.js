// app.js — Initialization, toolbar, palette, keyboard shortcuts, event routing

const App = (() => {
    let currentTool = 'select'; // 'select','wire','line','rect','circle','text','note'
    let dragGhost = null;
    let dragCatalogUid = null;

    function init() {
        CanvasCore.init();
        LibraryManager.init();
        EquipmentDB.init();
        PropertiesPanel.init();
        ProjectExplorer.init();
        ProjectManager.init();
        renderPalette();
        bindToolbar();
        bindCanvasEvents();
        bindKeyboard();
        ContextMenus.init();
        setStatus('Ready');
    }

    // === Palette ===
    function renderPalette() {
        const list = document.getElementById('palette-list');
        list.innerHTML = '';

        COMPONENT_DATA.filter(c => c.active).forEach(comp => {
            const item = document.createElement('div');
            item.className = 'palette-item';
            item.dataset.uid = comp.uid;
            item.dataset.componentName = comp.name;
            item.dataset.pinCount = comp.attachPoints.length;

            const thumb = document.createElement('div');
            thumb.className = 'thumb';
            const svgEl = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svgEl.setAttribute('viewBox', `0 0 ${comp.width} ${comp.height}`);
            svgEl.setAttribute('width', '40');
            svgEl.setAttribute('height', '40');
            svgEl.innerHTML = comp.svgContent;
            thumb.appendChild(svgEl);

            const info = document.createElement('div');
            info.className = 'info';
            info.innerHTML = `<div class="name">${comp.name}</div><div class="pins">${comp.attachPoints.length} pin${comp.attachPoints.length !== 1 ? 's' : ''}</div>`;

            item.appendChild(thumb);
            item.appendChild(info);
            item.addEventListener('mousedown', (e) => onPaletteDragStart(e, comp));
            list.appendChild(item);
        });

        document.getElementById('palette-search').addEventListener('input', (e) => {
            const query = e.target.value.toLowerCase();
            list.querySelectorAll('.palette-item').forEach(item => {
                const name = item.querySelector('.name').textContent.toLowerCase();
                item.style.display = name.includes(query) ? '' : 'none';
            });
        });
    }

    function onPaletteDragStart(e, comp) {
        if (e.button !== 0) return;
        e.preventDefault();
        dragCatalogUid = comp.uid;
        dragGhost = document.createElement('div');
        dragGhost.id = 'drag-ghost';
        const svgEl = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svgEl.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        svgEl.setAttribute('viewBox', `0 0 ${comp.width} ${comp.height}`);
        svgEl.setAttribute('width', comp.width);
        svgEl.setAttribute('height', comp.height);
        svgEl.innerHTML = comp.svgContent;
        dragGhost.appendChild(svgEl);
        dragGhost.style.left = (e.clientX - comp.width / 2) + 'px';
        dragGhost.style.top = (e.clientY - comp.height / 2) + 'px';
        document.body.appendChild(dragGhost);
        document.addEventListener('mousemove', onPaletteDragMove);
        document.addEventListener('mouseup', onPaletteDragEnd);
    }

    function onPaletteDragMove(e) {
        if (!dragGhost) return;
        const comp = COMPONENT_DATA.find(c => c.uid === dragCatalogUid);
        if (!comp) return;
        dragGhost.style.left = (e.clientX - comp.width / 2) + 'px';
        dragGhost.style.top = (e.clientY - comp.height / 2) + 'px';
    }

    function onPaletteDragEnd(e) {
        document.removeEventListener('mousemove', onPaletteDragMove);
        document.removeEventListener('mouseup', onPaletteDragEnd);
        if (dragGhost) { dragGhost.remove(); dragGhost = null; }
        const wrapper = document.getElementById('canvas-wrapper');
        const rect = wrapper.getBoundingClientRect();
        if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
            UndoManager.pushState('Place component');
            const canvasPos = CanvasCore.screenToCanvas(e.clientX, e.clientY);
            ComponentManager.placeComponent(dragCatalogUid, canvasPos.x, canvasPos.y);
            ProjectManager.markDirty();
        }
        dragCatalogUid = null;
    }

    // === Canvas Events ===
    function bindCanvasEvents() {
        const svg = CanvasCore.getSvg();

        svg.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return;
            if (CanvasCore.isPanningNow()) return;
            const target = e.target;
            const canvasPos = CanvasCore.screenToCanvas(e.clientX, e.clientY);

            // Attach point click — start wire
            if (target.classList.contains('attach-point')) {
                e.stopPropagation();
                const instId = target.getAttribute('data-instance-id');
                const attachIdx = parseInt(target.getAttribute('data-index'));
                const pos = ComponentManager.getAttachPointAbsolute(instId, attachIdx);
                if (pos) WireManager.startDrawing(instId, attachIdx, pos);
                return;
            }

            // Drawing tools
            if (['line', 'rect', 'circle', 'text', 'note'].includes(currentTool)) {
                e.stopPropagation();
                DrawingTools.startDraw(currentTool, canvasPos.x, canvasPos.y);
                return;
            }

            // Marquee selection on empty canvas
            if (currentTool === 'select' && (target === svg || target.id === 'grid-bg' || target.closest('#grid-bg'))) {
                if (!e.shiftKey) ComponentManager.clearSelection();
                AdvancedEditing.startMarquee(canvasPos.x, canvasPos.y);
                return;
            }

            // Click empty canvas — deselect
            if (target === svg || target.id === 'grid-bg') {
                if (!e.shiftKey) { ComponentManager.clearSelection(); DrawingTools.clearSelection(); }
            }
        });

        svg.addEventListener('mousemove', (e) => {
            const canvasPos = CanvasCore.screenToCanvas(e.clientX, e.clientY);

            if (WireManager.isDrawing()) {
                const snapTarget = findNearestAttachPoint(e.clientX, e.clientY, 15);
                if (snapTarget) WireManager.updateDrawing(snapTarget.pos.x, snapTarget.pos.y, e.shiftKey);
                else WireManager.updateDrawing(canvasPos.x, canvasPos.y, e.shiftKey);
            }
            if (DrawingTools.isDrawing()) {
                DrawingTools.updateDraw(canvasPos.x, canvasPos.y, e.shiftKey);
            }
            if (AdvancedEditing.isMarqueeActive()) {
                AdvancedEditing.updateMarquee(canvasPos.x, canvasPos.y);
            }
        });

        svg.addEventListener('mouseup', (e) => {
            const canvasPos = CanvasCore.screenToCanvas(e.clientX, e.clientY);

            if (WireManager.isDrawing()) {
                const target = e.target;
                if (target.classList.contains('attach-point')) {
                    UndoManager.pushState('Connect wire');
                    WireManager.finishDrawing(target.getAttribute('data-instance-id'), parseInt(target.getAttribute('data-index')));
                } else {
                    const snapTarget = findNearestAttachPoint(e.clientX, e.clientY, 15);
                    if (snapTarget) { UndoManager.pushState('Connect wire'); WireManager.finishDrawing(snapTarget.instId, snapTarget.attachIdx); }
                    else { WireManager.cancelDrawing(); setStatus('Wire cancelled — must end on an attach point'); }
                }
            }
            if (DrawingTools.isDrawing()) {
                DrawingTools.finishDraw(canvasPos.x, canvasPos.y, e.shiftKey);
            }
            if (AdvancedEditing.isMarqueeActive()) {
                AdvancedEditing.finishMarquee(canvasPos.x, canvasPos.y, e.shiftKey);
            }
        });
    }

    function findNearestAttachPoint(screenX, screenY, maxDistPx) {
        const attachPoints = document.querySelectorAll('.attach-point');
        let best = null, bestDist = maxDistPx;
        attachPoints.forEach(circle => {
            const instId = circle.getAttribute('data-instance-id');
            const attachIdx = parseInt(circle.getAttribute('data-index'));
            const pos = ComponentManager.getAttachPointAbsolute(instId, attachIdx);
            if (!pos) return;
            const screenPos = CanvasCore.canvasToScreen(pos.x, pos.y);
            const dist = Math.sqrt((screenPos.x - screenX) ** 2 + (screenPos.y - screenY) ** 2);
            if (dist < bestDist) { bestDist = dist; best = { instId, attachIdx, pos }; }
        });
        return best;
    }

    // === Toolbar ===
    function bindToolbar() {
        // Tool buttons
        document.getElementById('btn-select').addEventListener('click', () => setTool('select'));
        document.getElementById('btn-wire').addEventListener('click', () => setTool('wire'));
        document.getElementById('btn-line').addEventListener('click', () => setTool('line'));
        document.getElementById('btn-rect').addEventListener('click', () => setTool('rect'));
        document.getElementById('btn-circle').addEventListener('click', () => setTool('circle'));
        document.getElementById('btn-text').addEventListener('click', () => setTool('text'));
        document.getElementById('btn-note').addEventListener('click', () => setTool('note'));

        // Undo/Redo
        document.getElementById('btn-undo').addEventListener('click', () => UndoManager.undo());
        document.getElementById('btn-redo').addEventListener('click', () => UndoManager.redo());

        // Zoom
        document.getElementById('btn-zoom-in').addEventListener('click', () => CanvasCore.zoomIn());
        document.getElementById('btn-zoom-out').addEventListener('click', () => CanvasCore.zoomOut());
        document.getElementById('btn-zoom-fit').addEventListener('click', () => CanvasCore.zoomFit(ComponentManager.getBounds()));

        // Grid/Snap
        document.getElementById('btn-grid').addEventListener('click', () => {
            const on = CanvasCore.toggleGrid();
            document.getElementById('btn-grid').classList.toggle('active', on);
        });
        document.getElementById('btn-snap').addEventListener('click', () => {
            const on = CanvasCore.toggleSnap();
            document.getElementById('btn-snap').classList.toggle('active', on);
        });

        // File operations
        document.getElementById('btn-save').addEventListener('click', () => ProjectManager.saveToFile());
        document.getElementById('btn-load').addEventListener('click', () => ProjectManager.loadFromFile());
        document.getElementById('btn-export').addEventListener('click', () => ExportManager.showExportDialog());
        document.getElementById('btn-import').addEventListener('click', () => ImportExport.showImportDialog());

        // Data views
        document.getElementById('btn-bom').addEventListener('click', () => BOMGenerator.showBOM());
        document.getElementById('btn-wirelist').addEventListener('click', () => BOMGenerator.showWireList());

        // Panels
        document.getElementById('btn-props').addEventListener('click', () => PropertiesPanel.toggle());
        document.getElementById('btn-library').addEventListener('click', () => LibraryManager.openManager());
        document.getElementById('btn-equipment').addEventListener('click', () => EquipmentDB.openManager());
        document.getElementById('btn-config').addEventListener('click', openConfigModal);
        document.getElementById('btn-help').addEventListener('click', () => ContextMenus.showShortcutHelp());

        // Tabs
        document.getElementById('btn-add-tab').addEventListener('click', () => ProjectManager.addDiagram());
    }

    function setTool(tool) {
        currentTool = tool;
        // Update active states on all tool buttons
        ['select', 'wire', 'line', 'rect', 'circle', 'text', 'note'].forEach(t => {
            const btn = document.getElementById('btn-' + t);
            if (btn) btn.classList.toggle('active', t === tool);
        });
        const svg = CanvasCore.getSvg();
        svg.style.cursor = ['wire', 'line', 'rect', 'circle'].includes(tool) ? 'crosshair' : (tool === 'text' || tool === 'note') ? 'text' : '';
        const toolNames = { select: 'Select', wire: 'Wire — drag from pin to pin', line: 'Line — click and drag',
            rect: 'Rectangle — click and drag', circle: 'Ellipse — click and drag', text: 'Text — click to place', note: 'Note — click to place' };
        setStatus(toolNames[tool] || 'Select');
    }

    // === Config Modal ===
    function openConfigModal() {
        const modal = document.getElementById('config-modal');
        const tabsEl = document.getElementById('config-tabs');
        const descEl = document.getElementById('config-description');
        const contentEl = document.getElementById('config-content');
        modal.querySelector('.modal-header h2').textContent = 'Configuration Files';
        tabsEl.style.display = '';
        descEl.style.display = '';
        contentEl.style.display = '';

        tabsEl.innerHTML = '';
        CONFIG_FILES.forEach((file, i) => {
            const tab = document.createElement('div');
            tab.className = 'config-tab' + (i === 0 ? ' active' : '');
            tab.textContent = file.name;
            tab.addEventListener('click', () => {
                tabsEl.querySelectorAll('.config-tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                descEl.textContent = CONFIG_FILES[i].description;
                contentEl.textContent = CONFIG_FILES[i].content;
            });
            tabsEl.appendChild(tab);
        });
        descEl.textContent = CONFIG_FILES[0].description;
        contentEl.textContent = CONFIG_FILES[0].content;
        modal.style.display = '';
        modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
    }

    // === Keyboard ===
    function bindKeyboard() {
        document.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

            const ctrl = e.ctrlKey || e.metaKey;

            // Ctrl combos
            if (ctrl) {
                switch (e.key.toLowerCase()) {
                    case 'z': e.preventDefault(); UndoManager.undo(); return;
                    case 'y': e.preventDefault(); UndoManager.redo(); return;
                    case 'c': e.preventDefault(); AdvancedEditing.copy(); return;
                    case 'v': e.preventDefault(); AdvancedEditing.paste(); return;
                    case 'd': e.preventDefault(); AdvancedEditing.duplicate(); return;
                    case 'a': e.preventDefault(); ComponentManager.selectAll(); return;
                    case 'f': e.preventDefault(); AdvancedEditing.showFindDialog(); return;
                    case 's': e.preventDefault(); ProjectManager.saveToFile(); return;
                    case 'o': e.preventDefault(); ProjectManager.loadFromFile(); return;
                }
            }

            switch (e.key) {
                case 'v': case 'V': setTool('select'); break;
                case 'w': case 'W': setTool('wire'); break;
                case 'l': case 'L': setTool('line'); break;
                case 't': setTool('text'); break;
                case 'n': setTool('note'); break;
                case 'Delete': case 'Backspace':
                    UndoManager.pushState('Delete');
                    if (WireManager.getSelectedWireId()) WireManager.deleteSelected();
                    else if (DrawingTools.getSelectedId()) DrawingTools.deleteSelected();
                    else ComponentManager.deleteSelected();
                    break;
                case 'Escape':
                    WireManager.cancelDrawing();
                    DrawingTools.cancelDraw();
                    ComponentManager.clearSelection();
                    DrawingTools.clearSelection();
                    setTool('select');
                    break;
                case 'r': case 'R':
                    UndoManager.pushState('Rotate');
                    ComponentManager.rotateSelected();
                    break;
                case 'g': if (!ctrl) { const on = CanvasCore.toggleGrid(); document.getElementById('btn-grid').classList.toggle('active', on); } break;
                case 's': if (!ctrl) { const on = CanvasCore.toggleSnap(); document.getElementById('btn-snap').classList.toggle('active', on); } break;
                case 'p': case 'P': PropertiesPanel.toggle(); break;
                case '+': case '=': CanvasCore.zoomIn(); break;
                case '-': CanvasCore.zoomOut(); break;
                case 'f': case 'F': if (!ctrl) CanvasCore.zoomFit(ComponentManager.getBounds()); break;
                case '?': ContextMenus.showShortcutHelp(); break;
            }
        });
    }

    function setStatus(text) {
        const el = document.getElementById('status-text');
        if (el) el.textContent = text;
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();

    return { setTool, renderPalette };
})();

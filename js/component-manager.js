// component-manager.js — Placing, selecting, moving, deleting, rotating components

const ComponentManager = (() => {
    const SVG_NS = 'http://www.w3.org/2000/svg';

    let instances = []; // All placed component instances
    let selectedIds = new Set();
    let dragState = null; // { id, startCanvasPos, startComponentPos }
    let isDragging = false;

    const componentLayer = () => document.getElementById('component-layer');

    function generateId() {
        return 'inst-' + Math.random().toString(36).substr(2, 9);
    }

    // Get catalog entry by uid
    function getCatalogEntry(uid) {
        return COMPONENT_DATA.find(c => c.uid === uid);
    }

    // Place a new component on the canvas
    function placeComponent(catalogUid, x, y) {
        const catalog = getCatalogEntry(catalogUid);
        if (!catalog) return null;

        const pos = CanvasCore.snapPoint(x - catalog.width / 2, y - catalog.height / 2);
        const instance = {
            id: generateId(),
            componentUid: catalogUid,
            x: pos.x,
            y: pos.y,
            rotation: 0,
            label: catalog.name,
            width: catalog.width,
            height: catalog.height
        };

        instances.push(instance);
        renderComponent(instance);
        setStatus(`Placed ${catalog.name}`);
        return instance;
    }

    function renderComponent(inst) {
        const catalog = getCatalogEntry(inst.componentUid);
        if (!catalog) return;

        // Remove existing element if re-rendering
        const existing = document.getElementById(inst.id);
        if (existing) existing.remove();

        const g = CanvasCore.createSvgElement('g', {
            id: inst.id,
            class: 'component-group',
            transform: getTransformString(inst),
            'data-component-type': catalog.name,
            'data-component-uid': catalog.uid,
            'data-component-label': inst.label,
            'data-x': inst.x,
            'data-y': inst.y,
            'data-rotation': inst.rotation,
            'data-pin-count': catalog.attachPoints.length
        });

        // SVG content
        const svgG = CanvasCore.createSvgElement('g', { class: 'component-svg' });
        svgG.innerHTML = catalog.svgContent;
        g.appendChild(svgG);

        // Hit area (transparent rect for easier clicking)
        g.appendChild(CanvasCore.createSvgElement('rect', {
            class: 'hit-area',
            x: 0, y: 0,
            width: catalog.width,
            height: catalog.height,
            fill: 'transparent',
            stroke: 'none'
        }));

        // Selection outline
        g.appendChild(CanvasCore.createSvgElement('rect', {
            class: 'selection-outline',
            x: -2, y: -2,
            width: catalog.width + 4,
            height: catalog.height + 4,
            rx: 2
        }));

        // Attach points
        const rotatedPoints = getRotatedAttachPoints(inst);
        catalog.attachPoints.forEach((pt, i) => {
            const rp = rotatedPoints[i];
            const labelData = catalog.labels.find(l => l.index === i + 1);
            const circle = CanvasCore.createSvgElement('circle', {
                class: 'attach-point',
                cx: rp.localX,
                cy: rp.localY,
                r: 4,
                'data-index': i,
                'data-instance-id': inst.id,
                'data-pin-label': labelData ? labelData.label : '',
                'data-pin-index': i
            });
            g.appendChild(circle);

            // Label
            if (labelData) {
                const text = CanvasCore.createSvgElement('text', {
                    class: 'attach-label',
                    x: rp.localX + 8,
                    y: rp.localY + 3,
                    'font-size': '9'
                });
                text.textContent = labelData.label;
                g.appendChild(text);
            }
        });

        // Component label (below)
        const labelText = CanvasCore.createSvgElement('text', {
            class: 'component-label',
            x: catalog.width / 2,
            y: catalog.height + 14
        });
        labelText.textContent = inst.label;
        g.appendChild(labelText);

        // Event handlers
        g.addEventListener('mousedown', (e) => onComponentMouseDown(e, inst.id));
        g.addEventListener('dblclick', (e) => onComponentDblClick(e, inst.id));

        componentLayer().appendChild(g);
    }

    function getTransformString(inst) {
        const catalog = getCatalogEntry(inst.componentUid);
        if (!catalog) return `translate(${inst.x}, ${inst.y})`;
        if (inst.rotation === 0) {
            return `translate(${inst.x}, ${inst.y})`;
        }
        const cx = catalog.width / 2;
        const cy = catalog.height / 2;
        return `translate(${inst.x}, ${inst.y}) rotate(${inst.rotation}, ${cx}, ${cy})`;
    }

    // Get attach points in absolute canvas coordinates
    function getAttachPointAbsolute(instId, pointIndex) {
        const inst = instances.find(i => i.id === instId);
        if (!inst) return null;
        const rotated = getRotatedAttachPoints(inst);
        if (pointIndex >= rotated.length) return null;
        return { x: rotated[pointIndex].absX, y: rotated[pointIndex].absY };
    }

    function getRotatedAttachPoints(inst) {
        const catalog = getCatalogEntry(inst.componentUid);
        if (!catalog) return [];
        const cx = catalog.width / 2;
        const cy = catalog.height / 2;
        const rad = (inst.rotation * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);

        return catalog.attachPoints.map(pt => {
            // Rotate around component center
            const dx = pt.x - cx;
            const dy = pt.y - cy;
            const rx = dx * cos - dy * sin + cx;
            const ry = dx * sin + dy * cos + cy;
            return {
                localX: rx,
                localY: ry,
                absX: inst.x + rx,
                absY: inst.y + ry
            };
        });
    }

    function onComponentMouseDown(e, id) {
        if (CanvasCore.isPanningNow()) return;
        if (e.button !== 0) return;
        // Don't start drag if clicking an attach point (wire tool or wire mode)
        if (e.target.classList.contains('attach-point')) return;

        e.stopPropagation();

        const canvasPos = CanvasCore.screenToCanvas(e.clientX, e.clientY);
        const inst = instances.find(i => i.id === id);
        if (!inst) return;

        // Selection logic
        if (!e.shiftKey && !selectedIds.has(id)) {
            clearSelection();
        }
        selectComponent(id);

        // Start drag
        dragState = {
            id,
            startCanvasX: canvasPos.x,
            startCanvasY: canvasPos.y,
            origPositions: [...selectedIds].map(sid => {
                const si = instances.find(i => i.id === sid);
                return { id: sid, x: si.x, y: si.y };
            })
        };
        isDragging = false;

        document.addEventListener('mousemove', onDragMove);
        document.addEventListener('mouseup', onDragEnd);
    }

    function onDragMove(e) {
        if (!dragState) return;
        const canvasPos = CanvasCore.screenToCanvas(e.clientX, e.clientY);
        const dx = canvasPos.x - dragState.startCanvasX;
        const dy = canvasPos.y - dragState.startCanvasY;

        if (!isDragging && (Math.abs(dx) > 2 || Math.abs(dy) > 2)) {
            isDragging = true;
        }
        if (!isDragging) return;

        dragState.origPositions.forEach(orig => {
            const inst = instances.find(i => i.id === orig.id);
            if (!inst) return;
            const snapped = CanvasCore.snapPoint(orig.x + dx, orig.y + dy);
            inst.x = snapped.x;
            inst.y = snapped.y;
            const el = document.getElementById(inst.id);
            if (el) el.setAttribute('transform', getTransformString(inst));
        });

        // Update connected wires
        WireManager.updateWiresForComponents([...selectedIds]);
    }

    function onDragEnd(e) {
        document.removeEventListener('mousemove', onDragMove);
        document.removeEventListener('mouseup', onDragEnd);
        if (isDragging) {
            ProjectManager.markDirty();
        }
        dragState = null;
        isDragging = false;
    }

    function onComponentDblClick(e, id) {
        e.stopPropagation();
        const inst = instances.find(i => i.id === id);
        if (!inst) return;

        const newLabel = prompt('Component label:', inst.label);
        if (newLabel !== null && newLabel !== inst.label) {
            inst.label = newLabel;
            const el = document.getElementById(id);
            if (el) {
                const text = el.querySelector('.component-label');
                if (text) text.textContent = newLabel;
            }
            ProjectManager.markDirty();
        }
    }

    function selectComponent(id) {
        selectedIds.add(id);
        const el = document.getElementById(id);
        if (el) el.classList.add('selected');
    }

    function deselectComponent(id) {
        selectedIds.delete(id);
        const el = document.getElementById(id);
        if (el) el.classList.remove('selected');
    }

    function clearSelection() {
        selectedIds.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.classList.remove('selected');
        });
        selectedIds.clear();
        WireManager.clearSelection();
    }

    function selectAll() {
        instances.forEach(inst => selectComponent(inst.id));
    }

    function deleteSelected() {
        if (selectedIds.size === 0) return;
        const toDelete = [...selectedIds];
        toDelete.forEach(id => {
            // Remove connected wires
            WireManager.removeWiresForComponent(id);
            // Remove DOM element
            const el = document.getElementById(id);
            if (el) el.remove();
            // Remove from instances
            instances = instances.filter(i => i.id !== id);
        });
        selectedIds.clear();
        ProjectManager.markDirty();
        setStatus(`Deleted ${toDelete.length} component(s)`);
    }

    function rotateSelected() {
        selectedIds.forEach(id => {
            const inst = instances.find(i => i.id === id);
            if (!inst) return;
            inst.rotation = (inst.rotation + 90) % 360;
            renderComponent(inst);
            if (selectedIds.has(id)) {
                document.getElementById(id)?.classList.add('selected');
            }
        });
        WireManager.updateWiresForComponents([...selectedIds]);
        ProjectManager.markDirty();
    }

    function getInstances() { return instances; }
    function setInstances(data) { instances = data; }
    function getSelectedIds() { return selectedIds; }
    function getInstance(id) { return instances.find(i => i.id === id); }

    function renderAll() {
        componentLayer().innerHTML = '';
        instances.forEach(inst => renderComponent(inst));
    }

    function clearAll() {
        instances = [];
        selectedIds.clear();
        componentLayer().innerHTML = '';
    }

    function getBounds() {
        if (instances.length === 0) return null;
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        instances.forEach(inst => {
            const catalog = getCatalogEntry(inst.componentUid);
            if (!catalog) return;
            minX = Math.min(minX, inst.x);
            minY = Math.min(minY, inst.y);
            maxX = Math.max(maxX, inst.x + catalog.width);
            maxY = Math.max(maxY, inst.y + catalog.height);
        });
        return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
    }

    function setStatus(text) {
        const el = document.getElementById('status-text');
        if (el) el.textContent = text;
    }

    return {
        placeComponent, selectComponent, deselectComponent, clearSelection,
        selectAll, deleteSelected, rotateSelected, getAttachPointAbsolute,
        getInstances, setInstances, getInstance, getSelectedIds,
        renderAll, clearAll, getBounds, getCatalogEntry, generateId, renderComponent
    };
})();

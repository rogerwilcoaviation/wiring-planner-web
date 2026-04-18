// advanced-editing.js — Multi-select, copy/paste, collision detection, find/replace, alignment

const AdvancedEditing = (() => {
    let clipboard = null; // { components: [], wires: [] }
    let marqueeState = null; // { startX, startY, rect }

    // === Copy / Paste ===
    function copy() {
        const selIds = ComponentManager.getSelectedIds();
        if (selIds.size === 0) return;
        const components = [...selIds].map(id => {
            const inst = ComponentManager.getInstance(id);
            return inst ? JSON.parse(JSON.stringify(inst)) : null;
        }).filter(Boolean);

        // Copy wires between selected components
        const wires = WireManager.getWires().filter(w =>
            selIds.has(w.startComponentId) && selIds.has(w.endComponentId)
        ).map(w => JSON.parse(JSON.stringify(w)));

        clipboard = { components, wires };
        setStatus(`Copied ${components.length} component(s)`);
    }

    function paste() {
        if (!clipboard || clipboard.components.length === 0) return;
        UndoManager.pushState('Paste');
        ComponentManager.clearSelection();

        const offset = 30;
        const idMap = {};

        clipboard.components.forEach(c => {
            const oldId = c.id;
            c.id = 'inst-' + Math.random().toString(36).substr(2, 9);
            c.x += offset;
            c.y += offset;
            idMap[oldId] = c.id;
            ComponentManager.getInstances().push({ ...c });
            ComponentManager.renderComponent(c);
            ComponentManager.selectComponent(c.id);
        });

        clipboard.wires.forEach(w => {
            w.id = 'wire-' + Math.random().toString(36).substr(2, 9);
            w.startComponentId = idMap[w.startComponentId] || w.startComponentId;
            w.endComponentId = idMap[w.endComponentId] || w.endComponentId;
            WireManager.getWires().push({ ...w });
        });
        WireManager.renderAll();

        // Update clipboard offsets for next paste
        clipboard.components.forEach(c => { c.x += offset; c.y += offset; });
        ProjectManager.markDirty();
        setStatus(`Pasted ${clipboard.components.length} component(s)`);
    }

    function duplicate() {
        copy();
        paste();
    }

    // === Alignment ===
    function align(direction) {
        const selIds = [...ComponentManager.getSelectedIds()];
        if (selIds.length < 2) return;
        UndoManager.pushState('Align ' + direction);

        const instances = selIds.map(id => ComponentManager.getInstance(id)).filter(Boolean);
        const xs = instances.map(i => i.x);
        const ys = instances.map(i => i.y);
        const widths = instances.map(i => { const c = ComponentManager.getCatalogEntry(i.componentUid); return c ? c.width : 0; });
        const heights = instances.map(i => { const c = ComponentManager.getCatalogEntry(i.componentUid); return c ? c.height : 0; });

        switch (direction) {
            case 'left': { const minX = Math.min(...xs); instances.forEach(i => { i.x = minX; }); break; }
            case 'right': { const maxR = Math.max(...instances.map((i, idx) => i.x + widths[idx])); instances.forEach((i, idx) => { i.x = maxR - widths[idx]; }); break; }
            case 'top': { const minY = Math.min(...ys); instances.forEach(i => { i.y = minY; }); break; }
            case 'bottom': { const maxB = Math.max(...instances.map((i, idx) => i.y + heights[idx])); instances.forEach((i, idx) => { i.y = maxB - heights[idx]; }); break; }
            case 'centerH': { const avg = instances.reduce((s, i, idx) => s + i.x + widths[idx] / 2, 0) / instances.length; instances.forEach((i, idx) => { i.x = avg - widths[idx] / 2; }); break; }
            case 'centerV': { const avg = instances.reduce((s, i, idx) => s + i.y + heights[idx] / 2, 0) / instances.length; instances.forEach((i, idx) => { i.y = avg - heights[idx] / 2; }); break; }
            case 'distributeH': {
                instances.sort((a, b) => a.x - b.x);
                const minX = instances[0].x, maxX = instances[instances.length - 1].x;
                const step = (maxX - minX) / (instances.length - 1);
                instances.forEach((inst, i) => { inst.x = minX + step * i; });
                break;
            }
            case 'distributeV': {
                instances.sort((a, b) => a.y - b.y);
                const minY = instances[0].y, maxY = instances[instances.length - 1].y;
                const step = (maxY - minY) / (instances.length - 1);
                instances.forEach((inst, i) => { inst.y = minY + step * i; });
                break;
            }
        }
        instances.forEach(i => { ComponentManager.renderComponent(i); });
        WireManager.updateWiresForComponents(selIds);
        ProjectManager.markDirty();
    }

    // === Marquee Selection ===
    function startMarquee(canvasX, canvasY) {
        const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        rect.classList.add('selection-marquee');
        rect.setAttribute('x', canvasX); rect.setAttribute('y', canvasY);
        rect.setAttribute('width', 0); rect.setAttribute('height', 0);
        document.getElementById('interaction-layer').appendChild(rect);
        marqueeState = { startX: canvasX, startY: canvasY, rect };
    }

    function updateMarquee(canvasX, canvasY) {
        if (!marqueeState) return;
        const { startX, startY, rect } = marqueeState;
        rect.setAttribute('x', Math.min(startX, canvasX));
        rect.setAttribute('y', Math.min(startY, canvasY));
        rect.setAttribute('width', Math.abs(canvasX - startX));
        rect.setAttribute('height', Math.abs(canvasY - startY));
    }

    function finishMarquee(canvasX, canvasY, addToSelection) {
        if (!marqueeState) return;
        const { startX, startY, rect } = marqueeState;
        rect.remove();
        const x1 = Math.min(startX, canvasX), y1 = Math.min(startY, canvasY);
        const x2 = Math.max(startX, canvasX), y2 = Math.max(startY, canvasY);

        if (!addToSelection) ComponentManager.clearSelection();

        ComponentManager.getInstances().forEach(inst => {
            const cat = ComponentManager.getCatalogEntry(inst.componentUid);
            if (!cat) return;
            const cx = inst.x + cat.width / 2, cy = inst.y + cat.height / 2;
            if (cx >= x1 && cx <= x2 && cy >= y1 && cy <= y2) {
                ComponentManager.selectComponent(inst.id);
            }
        });
        marqueeState = null;
    }

    function isMarqueeActive() { return marqueeState !== null; }

    // === Collision Detection ===
    function checkCollisions(instanceId) {
        const inst = ComponentManager.getInstance(instanceId);
        if (!inst) return [];
        const cat = ComponentManager.getCatalogEntry(inst.componentUid);
        if (!cat) return [];
        const collisions = [];
        ComponentManager.getInstances().forEach(other => {
            if (other.id === instanceId) return;
            const otherCat = ComponentManager.getCatalogEntry(other.componentUid);
            if (!otherCat) return;
            if (inst.x < other.x + otherCat.width && inst.x + cat.width > other.x &&
                inst.y < other.y + otherCat.height && inst.y + cat.height > other.y) {
                collisions.push(other.id);
            }
        });
        return collisions;
    }

    // === Find ===
    function find(query) {
        const q = query.toLowerCase();
        const results = [];
        ComponentManager.getInstances().forEach(inst => {
            const cat = ComponentManager.getCatalogEntry(inst.componentUid);
            const name = (inst.label || '').toLowerCase();
            const type = cat ? cat.name.toLowerCase() : '';
            const pn = inst.properties?.partNumber?.toLowerCase() || '';
            if (name.includes(q) || type.includes(q) || pn.includes(q)) {
                results.push({ type: 'component', id: inst.id, label: inst.label, componentType: cat?.name, x: inst.x, y: inst.y });
            }
        });
        return results;
    }

    function findAndSelect(query) {
        const results = find(query);
        ComponentManager.clearSelection();
        results.forEach(r => ComponentManager.selectComponent(r.id));
        if (results.length > 0) {
            // Zoom to first result
            const first = ComponentManager.getInstance(results[0].id);
            if (first) {
                const cat = ComponentManager.getCatalogEntry(first.componentUid);
                if (cat) {
                    CanvasCore.zoomFit({ x: first.x - 50, y: first.y - 50, width: cat.width + 100, height: cat.height + 100 });
                }
            }
        }
        setStatus(`Found ${results.length} match(es) for "${query}"`);
        return results;
    }

    function showFindDialog() {
        const query = prompt('Find components (by name, type, or part number):');
        if (query) findAndSelect(query);
    }

    function setStatus(text) {
        const el = document.getElementById('status-text');
        if (el) el.textContent = text;
    }

    return {
        copy, paste, duplicate, align,
        startMarquee, updateMarquee, finishMarquee, isMarqueeActive,
        checkCollisions, find, findAndSelect, showFindDialog
    };
})();

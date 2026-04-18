// drawing-tools.js — Lines, rectangles, circles, text boxes, notes on canvas

const DrawingTools = (() => {
    const SVG_NS = 'http://www.w3.org/2000/svg';
    let drawings = [];
    let selectedDrawingId = null;
    let drawState = null; // { tool, startX, startY, previewEl }
    let currentTool = null; // 'line', 'rect', 'circle', 'text', 'note'
    let drawingDefaults = { stroke: '#333333', strokeWidth: 1.5, fill: 'none', fontSize: 14, fontColor: '#333333', noteColor: '#fffde7' };

    const drawingLayer = () => {
        let layer = document.getElementById('drawing-layer');
        if (!layer) {
            layer = document.createElementNS(SVG_NS, 'g');
            layer.id = 'drawing-layer';
            const canvasRoot = document.getElementById('canvas-root');
            const wireLayer = document.getElementById('wire-layer');
            canvasRoot.insertBefore(layer, wireLayer);
        }
        return layer;
    };

    function generateId() { return 'draw-' + Math.random().toString(36).substr(2, 9); }

    // === Drawing creation ===
    function startDraw(tool, canvasX, canvasY) {
        currentTool = tool;
        if (tool === 'text' || tool === 'note') {
            finishTextOrNote(tool, canvasX, canvasY);
            return;
        }
        const preview = createPreviewElement(tool, canvasX, canvasY);
        if (!preview) return;
        document.getElementById('interaction-layer').appendChild(preview);
        drawState = { tool, startX: canvasX, startY: canvasY, previewEl: preview };
    }

    function updateDraw(canvasX, canvasY, shiftKey) {
        if (!drawState) return;
        const { tool, startX, startY, previewEl } = drawState;
        let ex = canvasX, ey = canvasY;
        if (shiftKey && tool === 'line') {
            const dx = Math.abs(ex - startX), dy = Math.abs(ey - startY);
            if (dx > dy) ey = startY; else ex = startX;
        }
        if (shiftKey && (tool === 'rect' || tool === 'circle')) {
            const size = Math.max(Math.abs(ex - startX), Math.abs(ey - startY));
            ex = startX + size * Math.sign(ex - startX);
            ey = startY + size * Math.sign(ey - startY);
        }
        updatePreview(previewEl, tool, startX, startY, ex, ey);
    }

    function finishDraw(canvasX, canvasY, shiftKey) {
        if (!drawState) return;
        const { tool, startX, startY, previewEl } = drawState;
        previewEl.remove();
        let ex = canvasX, ey = canvasY;
        if (shiftKey && tool === 'line') {
            const dx = Math.abs(ex - startX), dy = Math.abs(ey - startY);
            if (dx > dy) ey = startY; else ex = startX;
        }
        // Don't create zero-size shapes
        if (Math.abs(ex - startX) < 2 && Math.abs(ey - startY) < 2) { drawState = null; return; }

        UndoManager.pushState('Draw ' + tool);
        const drawing = {
            id: generateId(), type: tool,
            x1: Math.min(startX, ex), y1: Math.min(startY, ey),
            x2: Math.max(startX, ex), y2: Math.max(startY, ey),
            stroke: drawingDefaults.stroke, strokeWidth: drawingDefaults.strokeWidth,
            fill: drawingDefaults.fill
        };
        if (tool === 'line') { drawing.x1 = startX; drawing.y1 = startY; drawing.x2 = ex; drawing.y2 = ey; }
        drawings.push(drawing);
        renderDrawing(drawing);
        drawState = null;
        ProjectManager.markDirty();
    }

    function finishTextOrNote(tool, cx, cy) {
        const text = prompt(tool === 'note' ? 'Note text:' : 'Text:', '');
        if (!text) return;
        UndoManager.pushState('Add ' + tool);
        const drawing = {
            id: generateId(), type: tool,
            x1: cx, y1: cy, text,
            fontSize: drawingDefaults.fontSize,
            fontColor: drawingDefaults.fontColor,
            noteColor: drawingDefaults.noteColor,
            stroke: drawingDefaults.stroke, strokeWidth: drawingDefaults.strokeWidth
        };
        drawings.push(drawing);
        renderDrawing(drawing);
        ProjectManager.markDirty();
    }

    function cancelDraw() {
        if (drawState) { drawState.previewEl.remove(); drawState = null; }
    }

    function isDrawing() { return drawState !== null; }

    // === Preview elements ===
    function createPreviewElement(tool, sx, sy) {
        const attrs = { stroke: '#0066cc', 'stroke-width': 1.5, fill: 'none', 'stroke-dasharray': '5 3', 'pointer-events': 'none' };
        if (tool === 'line') return createEl('line', { ...attrs, x1: sx, y1: sy, x2: sx, y2: sy });
        if (tool === 'rect') return createEl('rect', { ...attrs, x: sx, y: sy, width: 0, height: 0 });
        if (tool === 'circle') return createEl('ellipse', { ...attrs, cx: sx, cy: sy, rx: 0, ry: 0 });
        return null;
    }

    function updatePreview(el, tool, sx, sy, ex, ey) {
        if (tool === 'line') { el.setAttribute('x2', ex); el.setAttribute('y2', ey); }
        if (tool === 'rect') {
            el.setAttribute('x', Math.min(sx, ex)); el.setAttribute('y', Math.min(sy, ey));
            el.setAttribute('width', Math.abs(ex - sx)); el.setAttribute('height', Math.abs(ey - sy));
        }
        if (tool === 'circle') {
            el.setAttribute('cx', (sx + ex) / 2); el.setAttribute('cy', (sy + ey) / 2);
            el.setAttribute('rx', Math.abs(ex - sx) / 2); el.setAttribute('ry', Math.abs(ey - sy) / 2);
        }
    }

    // === Render drawings ===
    function renderDrawing(d) {
        const existing = document.getElementById(d.id);
        if (existing) existing.remove();

        let el;
        const baseAttrs = { id: d.id, class: 'drawing-object', stroke: d.stroke, 'stroke-width': d.strokeWidth, fill: d.fill || 'none',
            'data-drawing-id': d.id, 'data-drawing-type': d.type };

        if (d.type === 'line') {
            el = createEl('line', { ...baseAttrs, x1: d.x1, y1: d.y1, x2: d.x2, y2: d.y2 });
        } else if (d.type === 'rect') {
            el = createEl('rect', { ...baseAttrs, x: d.x1, y: d.y1, width: d.x2 - d.x1, height: d.y2 - d.y1 });
        } else if (d.type === 'circle') {
            el = createEl('ellipse', { ...baseAttrs,
                cx: (d.x1 + d.x2) / 2, cy: (d.y1 + d.y2) / 2,
                rx: (d.x2 - d.x1) / 2, ry: (d.y2 - d.y1) / 2 });
        } else if (d.type === 'text') {
            el = createEl('text', { id: d.id, class: 'drawing-object drawing-text',
                x: d.x1, y: d.y1, 'font-size': d.fontSize, fill: d.fontColor,
                'data-drawing-id': d.id, 'data-drawing-type': 'text' });
            el.textContent = d.text;
        } else if (d.type === 'note') {
            const g = createEl('g', { id: d.id, class: 'drawing-object drawing-note',
                'data-drawing-id': d.id, 'data-drawing-type': 'note' });
            const pad = 8, fs = d.fontSize || 14;
            const w = Math.max(80, d.text.length * fs * 0.6 + pad * 2);
            const h = fs + pad * 2;
            g.appendChild(createEl('rect', { x: d.x1, y: d.y1 - fs - pad, width: w, height: h,
                fill: d.noteColor || '#fffde7', stroke: '#ccc', 'stroke-width': 1, rx: 3 }));
            const t = createEl('text', { x: d.x1 + pad, y: d.y1 - pad, 'font-size': fs, fill: d.fontColor || '#333' });
            t.textContent = d.text;
            g.appendChild(t);
            el = g;
        }

        if (el) {
            el.addEventListener('mousedown', (e) => { if (e.button === 0) { e.stopPropagation(); selectDrawing(d.id); } });
            el.addEventListener('dblclick', (e) => { e.stopPropagation(); editDrawing(d.id); });
            drawingLayer().appendChild(el);
        }
    }

    function selectDrawing(id) {
        clearSelection();
        ComponentManager.clearSelection();
        WireManager.clearSelection();
        selectedDrawingId = id;
        const el = document.getElementById(id);
        if (el) el.classList.add('selected');
        if (typeof PropertiesPanel !== 'undefined') PropertiesPanel.refresh();
    }

    function clearSelection() {
        if (selectedDrawingId) {
            const el = document.getElementById(selectedDrawingId);
            if (el) el.classList.remove('selected');
            selectedDrawingId = null;
        }
    }

    function editDrawing(id) {
        const d = drawings.find(dr => dr.id === id);
        if (!d) return;
        if (d.type === 'text' || d.type === 'note') {
            const newText = prompt('Edit text:', d.text);
            if (newText !== null && newText !== d.text) {
                UndoManager.pushState('Edit text');
                d.text = newText;
                renderDrawing(d);
                ProjectManager.markDirty();
            }
        }
    }

    function deleteSelected() {
        if (!selectedDrawingId) return;
        UndoManager.pushState('Delete drawing');
        document.getElementById(selectedDrawingId)?.remove();
        drawings = drawings.filter(d => d.id !== selectedDrawingId);
        selectedDrawingId = null;
        ProjectManager.markDirty();
    }

    function renderAll() {
        drawingLayer().innerHTML = '';
        drawings.forEach(d => renderDrawing(d));
    }

    function clearAll() { drawings = []; selectedDrawingId = null; drawingLayer().innerHTML = ''; }

    function getDrawings() { return drawings; }
    function setDrawings(data) { drawings = data || []; }
    function getSelectedId() { return selectedDrawingId; }
    function getDrawing(id) { return drawings.find(d => d.id === id); }
    function getDefaults() { return { ...drawingDefaults }; }
    function setDefaults(d) { Object.assign(drawingDefaults, d); }

    function createEl(tag, attrs) {
        const el = document.createElementNS(SVG_NS, tag);
        for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, v);
        return el;
    }

    return {
        startDraw, updateDraw, finishDraw, cancelDraw, isDrawing,
        selectDrawing, clearSelection, deleteSelected, editDrawing,
        renderAll, clearAll, getDrawings, setDrawings, getSelectedId, getDrawing,
        getDefaults, setDefaults
    };
})();

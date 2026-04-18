// wire-manager.js — Wire creation (freeform drag), rendering, connection tracking

const WireManager = (() => {
    const SVG_NS = 'http://www.w3.org/2000/svg';

    let wires = [];
    let selectedWireId = null;
    let drawingState = null; // { startInstId, startAttachIdx, previewLine }

    const wireLayer = () => document.getElementById('wire-layer');
    const interactionLayer = () => document.getElementById('interaction-layer');

    function generateId() {
        return 'wire-' + Math.random().toString(36).substr(2, 9);
    }

    // Start drawing a wire from an attach point
    function startDrawing(instanceId, attachIndex, startPos) {
        // Create preview line
        const line = CanvasCore.createSvgElement('line', {
            class: 'wire-preview',
            x1: startPos.x, y1: startPos.y,
            x2: startPos.x, y2: startPos.y
        });
        interactionLayer().appendChild(line);

        drawingState = {
            startInstId: instanceId,
            startAttachIdx: attachIndex,
            startPos,
            previewLine: line
        };
    }

    function updateDrawing(canvasX, canvasY, shiftKey) {
        if (!drawingState) return;
        let x2 = canvasX, y2 = canvasY;

        // Shift constrains to H or V
        if (shiftKey) {
            const dx = Math.abs(canvasX - drawingState.startPos.x);
            const dy = Math.abs(canvasY - drawingState.startPos.y);
            if (dx > dy) {
                y2 = drawingState.startPos.y;
            } else {
                x2 = drawingState.startPos.x;
            }
        }

        drawingState.previewLine.setAttribute('x2', x2);
        drawingState.previewLine.setAttribute('y2', y2);
    }

    function finishDrawing(endInstId, endAttachIdx) {
        if (!drawingState) return;

        // Don't connect to self on same point
        if (drawingState.startInstId === endInstId && drawingState.startAttachIdx === endAttachIdx) {
            cancelDrawing();
            return;
        }

        const endPos = ComponentManager.getAttachPointAbsolute(endInstId, endAttachIdx);
        if (!endPos) { cancelDrawing(); return; }

        const wire = {
            id: generateId(),
            startComponentId: drawingState.startInstId,
            startAttachIndex: drawingState.startAttachIdx,
            endComponentId: endInstId,
            endAttachIndex: endAttachIdx,
            color: '#333',
            strokeWidth: 1.5
        };

        wires.push(wire);
        renderWire(wire);
        cancelDrawing();
        updateAttachPointStyles();
        ProjectManager.markDirty();
        setStatus('Wire connected');
    }

    function cancelDrawing() {
        if (drawingState) {
            drawingState.previewLine.remove();
            drawingState = null;
        }
    }

    function isDrawing() { return drawingState !== null; }

    function renderWire(wire) {
        const startPos = ComponentManager.getAttachPointAbsolute(wire.startComponentId, wire.startAttachIndex);
        const endPos = ComponentManager.getAttachPointAbsolute(wire.endComponentId, wire.endAttachIndex);
        if (!startPos || !endPos) return;

        // Remove existing
        const existing = document.getElementById(wire.id);
        if (existing) existing.remove();
        const existingHit = document.getElementById(wire.id + '-hit');
        if (existingHit) existingHit.remove();

        const points = `${startPos.x},${startPos.y} ${endPos.x},${endPos.y}`;

        // Visible wire
        const inst1 = ComponentManager.getInstance(wire.startComponentId);
        const inst2 = ComponentManager.getInstance(wire.endComponentId);
        const line = CanvasCore.createSvgElement('polyline', {
            id: wire.id,
            class: 'wire' + (wire.id === selectedWireId ? ' selected' : ''),
            points: points,
            stroke: wire.id === selectedWireId ? '#0066cc' : wire.color,
            'stroke-width': wire.id === selectedWireId ? 2.5 : wire.strokeWidth,
            'data-wire-id': wire.id,
            'data-from-component': inst1 ? inst1.label : wire.startComponentId,
            'data-from-pin': wire.startAttachIndex,
            'data-to-component': inst2 ? inst2.label : wire.endComponentId,
            'data-to-pin': wire.endAttachIndex
        });

        // Hit area (wider invisible line for easier clicking)
        const hitLine = CanvasCore.createSvgElement('polyline', {
            id: wire.id + '-hit',
            class: 'wire-hit',
            points: points
        });

        hitLine.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return;
            e.stopPropagation();
            ComponentManager.clearSelection();
            selectWire(wire.id);
        });

        wireLayer().appendChild(line);
        wireLayer().appendChild(hitLine);
    }

    function selectWire(wireId) {
        clearSelection();
        selectedWireId = wireId;
        const el = document.getElementById(wireId);
        if (el) {
            el.classList.add('selected');
            el.setAttribute('stroke', '#0066cc');
            el.setAttribute('stroke-width', 2.5);
        }
    }

    function clearSelection() {
        if (selectedWireId) {
            const el = document.getElementById(selectedWireId);
            const wire = wires.find(w => w.id === selectedWireId);
            if (el && wire) {
                el.classList.remove('selected');
                el.setAttribute('stroke', wire.color);
                el.setAttribute('stroke-width', wire.strokeWidth);
            }
            selectedWireId = null;
        }
    }

    function deleteSelected() {
        if (!selectedWireId) return;
        removeWire(selectedWireId);
        selectedWireId = null;
        updateAttachPointStyles();
        ProjectManager.markDirty();
        setStatus('Wire deleted');
    }

    function removeWire(wireId) {
        document.getElementById(wireId)?.remove();
        document.getElementById(wireId + '-hit')?.remove();
        wires = wires.filter(w => w.id !== wireId);
    }

    function removeWiresForComponent(instanceId) {
        const toRemove = wires.filter(w =>
            w.startComponentId === instanceId || w.endComponentId === instanceId
        );
        toRemove.forEach(w => removeWire(w.id));
    }

    function updateWiresForComponents(instanceIds) {
        const idSet = new Set(instanceIds);
        wires.forEach(wire => {
            if (idSet.has(wire.startComponentId) || idSet.has(wire.endComponentId)) {
                renderWire(wire);
            }
        });
    }

    function updateAttachPointStyles() {
        // Mark attach points that have wires connected
        document.querySelectorAll('.attach-point').forEach(circle => {
            circle.classList.remove('connected');
        });
        wires.forEach(wire => {
            markConnected(wire.startComponentId, wire.startAttachIndex);
            markConnected(wire.endComponentId, wire.endAttachIndex);
        });
    }

    function markConnected(instId, attachIdx) {
        const el = document.getElementById(instId);
        if (!el) return;
        const circles = el.querySelectorAll('.attach-point');
        circles.forEach(c => {
            if (parseInt(c.getAttribute('data-index')) === attachIdx) {
                c.classList.add('connected');
            }
        });
    }

    function renderAll() {
        wireLayer().innerHTML = '';
        wires.forEach(wire => renderWire(wire));
        updateAttachPointStyles();
    }

    function clearAll() {
        wires = [];
        selectedWireId = null;
        wireLayer().innerHTML = '';
    }

    function getWires() { return wires; }
    function setWires(data) { wires = data; }
    function getSelectedWireId() { return selectedWireId; }

    function setStatus(text) {
        const el = document.getElementById('status-text');
        if (el) el.textContent = text;
    }

    return {
        startDrawing, updateDrawing, finishDrawing, cancelDrawing, isDrawing,
        selectWire, clearSelection, deleteSelected,
        removeWiresForComponent, updateWiresForComponents,
        renderAll, clearAll, getWires, setWires, getSelectedWireId,
        updateAttachPointStyles
    };
})();

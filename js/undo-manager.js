// undo-manager.js — Command pattern history stack for undo/redo

const UndoManager = (() => {
    let undoStack = [];
    let redoStack = [];
    const MAX_HISTORY = 100;

    // Snapshot the entire diagram state
    function captureState() {
        return {
            components: JSON.parse(JSON.stringify(ComponentManager.getInstances())),
            wires: JSON.parse(JSON.stringify(WireManager.getWires())),
            drawings: typeof DrawingTools !== 'undefined' ? JSON.parse(JSON.stringify(DrawingTools.getDrawings())) : []
        };
    }

    function restoreState(state) {
        ComponentManager.clearAll();
        WireManager.clearAll();
        if (state.components) {
            ComponentManager.setInstances(state.components.map(c => ({ ...c })));
            ComponentManager.renderAll();
        }
        if (state.wires) {
            WireManager.setWires(state.wires.map(w => ({ ...w })));
            WireManager.renderAll();
        }
        if (state.drawings && typeof DrawingTools !== 'undefined') {
            DrawingTools.setDrawings(state.drawings);
            DrawingTools.renderAll();
        }
    }

    /** Call before any state-changing action. */
    function pushState(actionName) {
        const state = captureState();
        state._actionName = actionName || 'Edit';
        undoStack.push(state);
        if (undoStack.length > MAX_HISTORY) undoStack.shift();
        redoStack = []; // clear redo on new action
        updateUI();
    }

    function undo() {
        if (undoStack.length === 0) return;
        const currentState = captureState();
        currentState._actionName = 'Current';
        redoStack.push(currentState);
        const prevState = undoStack.pop();
        restoreState(prevState);
        updateUI();
        setStatus('Undo: ' + (prevState._actionName || 'Edit'));
        ProjectManager.markDirty();
    }

    function redo() {
        if (redoStack.length === 0) return;
        const currentState = captureState();
        currentState._actionName = 'Current';
        undoStack.push(currentState);
        const nextState = redoStack.pop();
        restoreState(nextState);
        updateUI();
        setStatus('Redo: ' + (nextState._actionName || 'Edit'));
        ProjectManager.markDirty();
    }

    function clear() {
        undoStack = [];
        redoStack = [];
        updateUI();
    }

    function canUndo() { return undoStack.length > 0; }
    function canRedo() { return redoStack.length > 0; }

    function updateUI() {
        const undoBtn = document.getElementById('btn-undo');
        const redoBtn = document.getElementById('btn-redo');
        if (undoBtn) undoBtn.disabled = !canUndo();
        if (redoBtn) redoBtn.disabled = !canRedo();
    }

    function setStatus(text) {
        const el = document.getElementById('status-text');
        if (el) el.textContent = text;
    }

    return { pushState, undo, redo, clear, canUndo, canRedo, captureState, restoreState };
})();

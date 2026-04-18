// api.js — Programmatic API for AI-driven automation (Claude, etc.)
//
// Usage from browser console or JS execution:
//   WiringPlanner.addComponent('Battery', 200, 300)
//   WiringPlanner.connect('Battery', 'POS', 'Circuit Breaker', '1')
//   WiringPlanner.getState()
//
// All methods return plain objects/arrays (JSON-serializable).
// Methods that modify state automatically trigger auto-save.

window.WiringPlanner = (() => {

    // ========== CATALOG / LOOKUP ==========

    /** List all available component types in the catalog.
     *  @returns {Array<{name, uid, width, height, pinCount, pins}>} */
    function catalog() {
        return COMPONENT_DATA.filter(c => c.active).map(c => ({
            name: c.name,
            uid: c.uid,
            width: c.width,
            height: c.height,
            pinCount: c.attachPoints.length,
            pins: c.attachPoints.map((pt, i) => {
                const label = c.labels.find(l => l.index === i + 1);
                return { index: i, x: pt.x, y: pt.y, label: label ? label.label : '' };
            })
        }));
    }

    /** Search catalog by partial name match (case-insensitive).
     *  @param {string} query
     *  @returns {Array<{name, uid, pinCount, pins}>} */
    function search(query) {
        const q = query.toLowerCase();
        return catalog().filter(c => c.name.toLowerCase().includes(q));
    }

    // ========== COMPONENT PLACEMENT ==========

    /** Place a component on the canvas by name.
     *  @param {string} name — exact or partial match (first match used)
     *  @param {number} x — canvas X coordinate
     *  @param {number} y — canvas Y coordinate
     *  @returns {{id, name, x, y} | {error}} */
    function addComponent(name, x, y) {
        const match = _findCatalogByName(name);
        if (!match) return { error: `No component found matching "${name}"` };
        const inst = ComponentManager.placeComponent(match.uid, x, y);
        if (!inst) return { error: 'Failed to place component' };
        ProjectManager.markDirty();
        return _describeInstance(inst);
    }

    /** Place multiple components at once.
     *  @param {Array<{name, x, y}>} items
     *  @returns {Array<{id, name, x, y} | {error}>} */
    function addComponents(items) {
        return items.map(item => addComponent(item.name, item.x, item.y));
    }

    // ========== COMPONENT MANIPULATION ==========

    /** Move a placed component to new coordinates.
     *  @param {string} idOrName — instance id or component label/name
     *  @param {number} x — new canvas X
     *  @param {number} y — new canvas Y
     *  @returns {{id, name, x, y} | {error}} */
    function moveComponent(idOrName, x, y) {
        const inst = _findInstance(idOrName);
        if (!inst) return { error: `Component "${idOrName}" not found on canvas` };
        inst.x = CanvasCore.snapToGrid(x);
        inst.y = CanvasCore.snapToGrid(y);
        ComponentManager.renderComponent(inst);
        WireManager.updateWiresForComponents([inst.id]);
        ProjectManager.markDirty();
        return _describeInstance(inst);
    }

    /** Rotate a placed component by 90 degrees.
     *  @param {string} idOrName
     *  @param {number} [degrees=90] — must be multiple of 90
     *  @returns {{id, rotation} | {error}} */
    function rotateComponent(idOrName, degrees = 90) {
        const inst = _findInstance(idOrName);
        if (!inst) return { error: `Component "${idOrName}" not found on canvas` };
        const steps = Math.round(degrees / 90);
        for (let i = 0; i < steps; i++) {
            inst.rotation = (inst.rotation + 90) % 360;
        }
        ComponentManager.renderComponent(inst);
        WireManager.updateWiresForComponents([inst.id]);
        ProjectManager.markDirty();
        return { id: inst.id, name: inst.label, rotation: inst.rotation };
    }

    /** Rename a placed component's label.
     *  @param {string} idOrName
     *  @param {string} newLabel
     *  @returns {{id, name} | {error}} */
    function renameComponent(idOrName, newLabel) {
        const inst = _findInstance(idOrName);
        if (!inst) return { error: `Component "${idOrName}" not found on canvas` };
        inst.label = newLabel;
        const el = document.getElementById(inst.id);
        if (el) {
            const text = el.querySelector('.component-label');
            if (text) text.textContent = newLabel;
        }
        ProjectManager.markDirty();
        return { id: inst.id, name: inst.label };
    }

    /** Remove a component from the canvas.
     *  @param {string} idOrName
     *  @returns {{removed: true, id} | {error}} */
    function removeComponent(idOrName) {
        const inst = _findInstance(idOrName);
        if (!inst) return { error: `Component "${idOrName}" not found on canvas` };
        WireManager.removeWiresForComponent(inst.id);
        document.getElementById(inst.id)?.remove();
        const instances = ComponentManager.getInstances();
        const idx = instances.findIndex(i => i.id === inst.id);
        if (idx >= 0) instances.splice(idx, 1);
        ProjectManager.markDirty();
        return { removed: true, id: inst.id };
    }

    // ========== WIRING ==========

    /** Connect two components by their pin labels or indices.
     *  @param {string} comp1 — instance id or label of first component
     *  @param {string|number} pin1 — pin label (e.g. "POS") or index (0-based)
     *  @param {string} comp2 — instance id or label of second component
     *  @param {string|number} pin2 — pin label or index
     *  @returns {{wireId, from, to} | {error}} */
    function connect(comp1, pin1, comp2, pin2) {
        const inst1 = _findInstance(comp1);
        if (!inst1) return { error: `Component "${comp1}" not found` };
        const inst2 = _findInstance(comp2);
        if (!inst2) return { error: `Component "${comp2}" not found` };

        const idx1 = _resolvePinIndex(inst1, pin1);
        if (idx1 === -1) return { error: `Pin "${pin1}" not found on "${inst1.label}"` };
        const idx2 = _resolvePinIndex(inst2, pin2);
        if (idx2 === -1) return { error: `Pin "${pin2}" not found on "${inst2.label}"` };

        const pos1 = ComponentManager.getAttachPointAbsolute(inst1.id, idx1);
        if (!pos1) return { error: 'Could not resolve attach point position for comp1' };

        // Use WireManager internals to create wire
        WireManager.startDrawing(inst1.id, idx1, pos1);
        WireManager.finishDrawing(inst2.id, idx2);

        const wires = WireManager.getWires();
        const lastWire = wires[wires.length - 1];
        return {
            wireId: lastWire.id,
            from: { component: inst1.label, pin: _getPinLabel(inst1, idx1), index: idx1 },
            to: { component: inst2.label, pin: _getPinLabel(inst2, idx2), index: idx2 }
        };
    }

    /** Remove a wire by its ID.
     *  @param {string} wireId
     *  @returns {{removed: true} | {error}} */
    function removeWire(wireId) {
        const wires = WireManager.getWires();
        const wire = wires.find(w => w.id === wireId);
        if (!wire) return { error: `Wire "${wireId}" not found` };
        document.getElementById(wireId)?.remove();
        document.getElementById(wireId + '-hit')?.remove();
        const idx = wires.indexOf(wire);
        if (idx >= 0) wires.splice(idx, 1);
        WireManager.updateAttachPointStyles();
        ProjectManager.markDirty();
        return { removed: true };
    }

    // ========== STATE INSPECTION ==========

    /** Get full state of the current diagram.
     *  @returns {{components: Array, wires: Array, diagramName: string}} */
    function getState() {
        const diagram = ProjectManager.getActiveDiagram();
        return {
            diagramName: diagram ? diagram.name : 'Unknown',
            components: ComponentManager.getInstances().map(_describeInstance),
            wires: WireManager.getWires().map(_describeWire)
        };
    }

    /** List all placed components on the current diagram.
     *  @returns {Array<{id, name, type, x, y, rotation, pins}>} */
    function listComponents() {
        return ComponentManager.getInstances().map(_describeInstance);
    }

    /** List all wires on the current diagram.
     *  @returns {Array<{wireId, from, to}>} */
    function listWires() {
        return WireManager.getWires().map(_describeWire);
    }

    /** Get details about a specific placed component.
     *  @param {string} idOrName
     *  @returns {object | {error}} */
    function getComponent(idOrName) {
        const inst = _findInstance(idOrName);
        if (!inst) return { error: `Component "${idOrName}" not found` };
        return _describeInstance(inst);
    }

    /** Get the pin layout of a placed component (with absolute positions).
     *  @param {string} idOrName
     *  @returns {Array<{index, label, x, y}> | {error}} */
    function getPins(idOrName) {
        const inst = _findInstance(idOrName);
        if (!inst) return { error: `Component "${idOrName}" not found` };
        const catalog = ComponentManager.getCatalogEntry(inst.componentUid);
        if (!catalog) return { error: 'Catalog entry not found' };
        return catalog.attachPoints.map((pt, i) => {
            const abs = ComponentManager.getAttachPointAbsolute(inst.id, i);
            const lbl = catalog.labels.find(l => l.index === i + 1);
            return {
                index: i,
                label: lbl ? lbl.label : '',
                x: abs ? abs.x : pt.x + inst.x,
                y: abs ? abs.y : pt.y + inst.y
            };
        });
    }

    // ========== PROJECT MANAGEMENT ==========

    /** Clear the current diagram (remove all components and wires). */
    function clear() {
        ComponentManager.clearAll();
        WireManager.clearAll();
        ProjectManager.markDirty();
        return { cleared: true };
    }

    /** Export the full project as a JSON string. */
    function exportJSON() {
        ProjectManager.saveDiagramState();
        return JSON.stringify(ProjectManager.getActiveDiagram(), null, 2);
    }

    /** Import a diagram from a JSON string or object. */
    function importJSON(json) {
        try {
            const data = typeof json === 'string' ? JSON.parse(json) : json;
            ComponentManager.clearAll();
            WireManager.clearAll();
            if (data.components) {
                ComponentManager.setInstances(data.components.map(c => ({ ...c })));
                ComponentManager.renderAll();
            }
            if (data.wires) {
                WireManager.setWires(data.wires.map(w => ({ ...w })));
                WireManager.renderAll();
            }
            ProjectManager.markDirty();
            return { imported: true, components: (data.components || []).length, wires: (data.wires || []).length };
        } catch (e) {
            return { error: 'Import failed: ' + e.message };
        }
    }

    /** Save project to file (triggers download). */
    function saveFile() { ProjectManager.saveToFile(); return { saved: true }; }

    // ========== BATCH / SCRIPTING ==========

    /** Execute a sequence of commands in order.
     *  @param {Array<{action, ...params}>} commands
     *  @returns {Array<result>}
     *
     *  Supported actions:
     *    { action: "add", name: "Battery", x: 100, y: 200 }
     *    { action: "connect", comp1: "Battery", pin1: "POS", comp2: "Resistor", pin2: 0 }
     *    { action: "move", id: "inst-xxx", x: 300, y: 400 }
     *    { action: "rotate", id: "inst-xxx", degrees: 90 }
     *    { action: "rename", id: "inst-xxx", label: "R1" }
     *    { action: "remove", id: "inst-xxx" }
     *    { action: "removeWire", wireId: "wire-xxx" }
     *    { action: "clear" }
     */
    function batch(commands) {
        return commands.map(cmd => {
            try {
                switch (cmd.action) {
                    case 'add': return addComponent(cmd.name, cmd.x, cmd.y);
                    case 'connect': return connect(cmd.comp1, cmd.pin1, cmd.comp2, cmd.pin2);
                    case 'move': return moveComponent(cmd.id || cmd.name, cmd.x, cmd.y);
                    case 'rotate': return rotateComponent(cmd.id || cmd.name, cmd.degrees);
                    case 'rename': return renameComponent(cmd.id || cmd.name, cmd.label);
                    case 'remove': return removeComponent(cmd.id || cmd.name);
                    case 'removeWire': return removeWire(cmd.wireId);
                    case 'clear': return clear();
                    default: return { error: `Unknown action: ${cmd.action}` };
                }
            } catch (e) {
                return { error: e.message };
            }
        });
    }

    // ========== CONVENIENCE: BUILD DIAGRAM FROM DESCRIPTION ==========

    /** Build an entire diagram from a declarative description.
     *  @param {{components: Array<{name, id?, x, y, label?}>, wires: Array<{from, fromPin, to, toPin}>}} desc
     *  @returns {{components: Array, wires: Array, errors: Array}} */
    function build(desc) {
        clear();
        const results = { components: [], wires: [], errors: [] };
        const idMap = {}; // user-provided id -> actual instance id

        // Place components
        (desc.components || []).forEach(c => {
            const result = addComponent(c.name, c.x, c.y);
            if (result.error) {
                results.errors.push(result.error);
            } else {
                results.components.push(result);
                if (c.id) idMap[c.id] = result.id;
                if (c.label) renameComponent(result.id, c.label);
            }
        });

        // Connect wires (use id aliases if provided)
        (desc.wires || []).forEach(w => {
            const from = idMap[w.from] || w.from;
            const to = idMap[w.to] || w.to;
            const result = connect(from, w.fromPin, to, w.toPin);
            if (result.error) {
                results.errors.push(result.error);
            } else {
                results.wires.push(result);
            }
        });

        return results;
    }

    // ========== HELP ==========

    /** Print API reference to console. */
    function help() {
        const docs = `
WiringPlanner API — for AI-driven automation
=============================================

CATALOG:
  .catalog()                          — List all available component types
  .search("relay")                    — Search catalog by name

PLACEMENT:
  .addComponent("Battery", 200, 300)  — Place a component
  .addComponents([{name, x, y}, ...]) — Place multiple at once

MANIPULATION:
  .moveComponent("Battery", 400, 200) — Move by id or label
  .rotateComponent("Battery", 90)     — Rotate (multiples of 90)
  .renameComponent("Battery", "BAT1") — Change display label
  .removeComponent("Battery")         — Delete from canvas

WIRING:
  .connect("Battery","POS","CB","1")  — Wire two pins together
  .removeWire("wire-abc123")          — Delete a wire

INSPECTION:
  .getState()                         — Full diagram state
  .listComponents()                   — All placed components
  .listWires()                        — All wire connections
  .getComponent("Battery")            — Details of one component
  .getPins("Battery")                 — Pin positions and labels

PROJECT:
  .clear()                            — Remove everything
  .exportJSON()                       — Diagram as JSON string
  .importJSON(json)                   — Load diagram from JSON
  .saveFile()                         — Download project file

BATCH:
  .batch([{action:"add", name:"Battery", x:100, y:200}, ...])
  .build({components:[...], wires:[...]})  — Build full diagram

EXAMPLE:
  WiringPlanner.build({
    components: [
      { id: "bat", name: "Battery", x: 100, y: 200 },
      { id: "cb",  name: "Circuit Breaker", x: 300, y: 210 },
      { id: "led", name: "LED Red", x: 500, y: 200 }
    ],
    wires: [
      { from: "bat", fromPin: "POS", to: "cb", toPin: "1" },
      { from: "cb", toPin: "2", to: "led", fromPin: "C" }
    ]
  })
`;
        console.log(docs);
        return docs;
    }

    // ========== INTERNAL HELPERS ==========

    function _findCatalogByName(name) {
        const lower = name.toLowerCase();
        // Exact match first
        let match = COMPONENT_DATA.find(c => c.active && c.name.toLowerCase() === lower);
        if (match) return match;
        // Partial match
        match = COMPONENT_DATA.find(c => c.active && c.name.toLowerCase().includes(lower));
        return match || null;
    }

    function _findInstance(idOrName) {
        const instances = ComponentManager.getInstances();
        // By exact ID
        let inst = instances.find(i => i.id === idOrName);
        if (inst) return inst;
        // By label (exact, case-insensitive)
        const lower = idOrName.toLowerCase();
        inst = instances.find(i => i.label.toLowerCase() === lower);
        if (inst) return inst;
        // By label (partial)
        inst = instances.find(i => i.label.toLowerCase().includes(lower));
        return inst || null;
    }

    function _resolvePinIndex(inst, pin) {
        if (typeof pin === 'number') return pin;
        const catalog = ComponentManager.getCatalogEntry(inst.componentUid);
        if (!catalog) return -1;
        const lower = String(pin).toLowerCase();
        const labelMatch = catalog.labels.find(l => l.label.toLowerCase() === lower);
        if (labelMatch) return labelMatch.index - 1; // labels are 1-based, indices 0-based
        // Try numeric string
        const num = parseInt(pin);
        if (!isNaN(num)) {
            const byIndex = catalog.labels.find(l => l.index === num);
            if (byIndex) return byIndex.index - 1;
        }
        return -1;
    }

    function _getPinLabel(inst, pinIndex) {
        const catalog = ComponentManager.getCatalogEntry(inst.componentUid);
        if (!catalog) return '';
        const lbl = catalog.labels.find(l => l.index === pinIndex + 1);
        return lbl ? lbl.label : `pin${pinIndex}`;
    }

    function _describeInstance(inst) {
        const catalog = ComponentManager.getCatalogEntry(inst.componentUid);
        const pins = catalog ? catalog.attachPoints.map((pt, i) => {
            const lbl = catalog.labels.find(l => l.index === i + 1);
            return { index: i, label: lbl ? lbl.label : '' };
        }) : [];
        return {
            id: inst.id,
            name: inst.label,
            type: catalog ? catalog.name : 'Unknown',
            x: inst.x,
            y: inst.y,
            rotation: inst.rotation,
            width: inst.width || (catalog ? catalog.width : 0),
            height: inst.height || (catalog ? catalog.height : 0),
            pins
        };
    }

    function _describeWire(wire) {
        const inst1 = ComponentManager.getInstance(wire.startComponentId);
        const inst2 = ComponentManager.getInstance(wire.endComponentId);
        return {
            wireId: wire.id,
            from: {
                componentId: wire.startComponentId,
                component: inst1 ? inst1.label : 'Unknown',
                pinIndex: wire.startAttachIndex,
                pin: inst1 ? _getPinLabel(inst1, wire.startAttachIndex) : ''
            },
            to: {
                componentId: wire.endComponentId,
                component: inst2 ? inst2.label : 'Unknown',
                pinIndex: wire.endAttachIndex,
                pin: inst2 ? _getPinLabel(inst2, wire.endAttachIndex) : ''
            }
        };
    }

    // Public API
    return {
        // Catalog
        catalog, search,
        // Placement
        addComponent, addComponents,
        // Manipulation
        moveComponent, rotateComponent, renameComponent, removeComponent,
        // Wiring
        connect, removeWire,
        // Inspection
        getState, listComponents, listWires, getComponent, getPins,
        // Project
        clear, exportJSON, importJSON, saveFile,
        // Batch
        batch, build,
        // Help
        help,
        // Sub-modules (exposed for AI access)
        undo: { undo: () => UndoManager.undo(), redo: () => UndoManager.redo() },
        bom: { generate: () => BOMGenerator.generateBOM(), show: () => BOMGenerator.showBOM() },
        wireList: { generate: () => BOMGenerator.generateWireList(), show: () => BOMGenerator.showWireList() },
        export: { svg: () => ExportManager.exportSVG(), png: () => ExportManager.exportPNG(), dialog: () => ExportManager.showExportDialog() },
        templates: { list: () => Templates.getTemplates(), apply: (id) => Templates.applyTemplate(id), titleBlock: () => Templates.getTitleBlock(), setTitleBlock: (d) => Templates.setTitleBlock(d) },
        equipment: { list: () => EquipmentDB.getAll(), add: (o) => EquipmentDB.add(o), search: (q) => EquipmentDB.search(q), remove: (id) => EquipmentDB.remove(id) },
        cable: CableModel,
        align: (dir) => AdvancedEditing.align(dir),
        copy: () => AdvancedEditing.copy(),
        paste: () => AdvancedEditing.paste(),
        duplicate: () => AdvancedEditing.duplicate(),
        find: (q) => AdvancedEditing.findAndSelect(q),
        pinout: (id) => PinoutEditor.open(id),
        setTool: (t) => App.setTool(t),
        // Version
        version: '2.0.0'
    };
})();

// Announce API availability
console.log('%c WiringPlanner API loaded %c Type WiringPlanner.help() for usage',
    'background:#0066cc;color:white;padding:2px 6px;border-radius:3px;font-weight:bold',
    'color:#666');

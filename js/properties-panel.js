// properties-panel.js — Right sidebar showing selected item properties

const PropertiesPanel = (() => {
    let visible = false;
    let panel = null;

    function init() {
        panel = document.getElementById('properties-panel');
        if (!panel) return;
        visible = false;
        panel.style.display = 'none';
    }

    function toggle() {
        visible = !visible;
        if (panel) panel.style.display = visible ? '' : 'none';
        document.getElementById('btn-props')?.classList.toggle('active', visible);
        if (visible) refresh();
    }

    function show() { if (!visible) toggle(); }
    function hide() { if (visible) toggle(); }

    function refresh() {
        if (!panel || !visible) return;
        const content = panel.querySelector('.props-content');
        if (!content) return;
        content.innerHTML = '';

        // Check what's selected
        const selIds = ComponentManager.getSelectedIds();
        const selWire = WireManager.getSelectedWireId();
        const selDrawing = typeof DrawingTools !== 'undefined' ? DrawingTools.getSelectedId() : null;

        if (selIds.size === 1) {
            const id = [...selIds][0];
            const inst = ComponentManager.getInstance(id);
            if (inst) renderComponentProps(content, inst);
        } else if (selIds.size > 1) {
            renderMultiSelectProps(content, [...selIds]);
        } else if (selWire) {
            const wires = WireManager.getWires();
            const wire = wires.find(w => w.id === selWire);
            if (wire) renderWireProps(content, wire);
        } else if (selDrawing && typeof DrawingTools !== 'undefined') {
            const d = DrawingTools.getDrawing(selDrawing);
            if (d) renderDrawingProps(content, d);
        } else {
            content.innerHTML = '<div class="props-empty">Select an item to view properties</div>';
        }
    }

    function renderComponentProps(el, inst) {
        const catalog = ComponentManager.getCatalogEntry(inst.componentUid);
        addSection(el, 'Component');
        addField(el, 'Type', catalog ? catalog.name : 'Unknown', true);
        addField(el, 'Label', inst.label, false, (val) => {
            UndoManager.pushState('Rename component');
            inst.label = val;
            const dom = document.getElementById(inst.id);
            if (dom) { const t = dom.querySelector('.component-label'); if (t) t.textContent = val; }
            ProjectManager.markDirty();
        });
        addField(el, 'X', inst.x, false, (val) => { UndoManager.pushState('Move'); inst.x = parseFloat(val) || 0; updateComponent(inst); });
        addField(el, 'Y', inst.y, false, (val) => { UndoManager.pushState('Move'); inst.y = parseFloat(val) || 0; updateComponent(inst); });
        addField(el, 'Rotation', inst.rotation + '°', false, (val) => {
            UndoManager.pushState('Rotate');
            inst.rotation = (parseInt(val) || 0) % 360;
            updateComponent(inst);
        });
        addField(el, 'ID', inst.id, true);

        // Extended properties
        if (inst.properties) {
            addSection(el, 'Electrical Properties');
            for (const [key, val] of Object.entries(inst.properties)) {
                addField(el, key, val, false, (v) => {
                    UndoManager.pushState('Edit property');
                    inst.properties[key] = v;
                    ProjectManager.markDirty();
                });
            }
        }
        // Add property button
        const addBtn = document.createElement('button');
        addBtn.className = 'props-add-btn';
        addBtn.textContent = '+ Add Property';
        addBtn.onclick = () => {
            const key = prompt('Property name:');
            if (!key) return;
            const val = prompt('Value:', '');
            if (val === null) return;
            UndoManager.pushState('Add property');
            if (!inst.properties) inst.properties = {};
            inst.properties[key] = val;
            ProjectManager.markDirty();
            refresh();
        };
        el.appendChild(addBtn);

        // Pins section
        if (catalog && catalog.attachPoints.length > 0) {
            addSection(el, 'Pins (' + catalog.attachPoints.length + ')');
            catalog.attachPoints.forEach((pt, i) => {
                const lbl = catalog.labels.find(l => l.index === i + 1);
                addField(el, 'Pin ' + i, lbl ? lbl.label : '—', true);
            });
        }
    }

    function renderWireProps(el, wire) {
        const inst1 = ComponentManager.getInstance(wire.startComponentId);
        const inst2 = ComponentManager.getInstance(wire.endComponentId);
        addSection(el, 'Wire');
        addField(el, 'From', inst1 ? inst1.label : wire.startComponentId, true);
        addField(el, 'From Pin', wire.startAttachIndex, true);
        addField(el, 'To', inst2 ? inst2.label : wire.endComponentId, true);
        addField(el, 'To Pin', wire.endAttachIndex, true);
        addColorField(el, 'Color', wire.color, (val) => {
            UndoManager.pushState('Wire color');
            wire.color = val;
            const lineEl = document.getElementById(wire.id);
            if (lineEl) lineEl.setAttribute('stroke', val);
            ProjectManager.markDirty();
        });
        addField(el, 'Width', wire.strokeWidth, false, (val) => {
            UndoManager.pushState('Wire width');
            wire.strokeWidth = parseFloat(val) || 1.5;
            const lineEl = document.getElementById(wire.id);
            if (lineEl) lineEl.setAttribute('stroke-width', wire.strokeWidth);
            ProjectManager.markDirty();
        });
        addField(el, 'Wire ID', wire.id, true);

        // Extended wire properties
        if (wire.properties) {
            addSection(el, 'Wire Properties');
            for (const [key, val] of Object.entries(wire.properties)) {
                addField(el, key, val, false, (v) => {
                    UndoManager.pushState('Edit wire property');
                    wire.properties[key] = v;
                    ProjectManager.markDirty();
                });
            }
        }
    }

    function renderDrawingProps(el, d) {
        addSection(el, 'Drawing: ' + d.type);
        if (d.type === 'text' || d.type === 'note') {
            addField(el, 'Text', d.text, false, (val) => {
                UndoManager.pushState('Edit text');
                d.text = val;
                DrawingTools.renderAll();
                ProjectManager.markDirty();
            });
            addField(el, 'Font Size', d.fontSize, false, (val) => {
                d.fontSize = parseInt(val) || 14;
                DrawingTools.renderAll();
                ProjectManager.markDirty();
            });
        }
        addField(el, 'X', d.x1, true);
        addField(el, 'Y', d.y1, true);
        if (d.x2 !== undefined) { addField(el, 'Width', Math.abs(d.x2 - d.x1).toFixed(1), true); addField(el, 'Height', Math.abs(d.y2 - d.y1).toFixed(1), true); }
        addColorField(el, 'Stroke', d.stroke, (val) => { d.stroke = val; DrawingTools.renderAll(); ProjectManager.markDirty(); });
    }

    function renderMultiSelectProps(el, ids) {
        addSection(el, ids.length + ' Components Selected');
        addField(el, 'Count', ids.length, true);
        const btn = document.createElement('button');
        btn.className = 'props-add-btn';
        btn.textContent = 'Delete All Selected';
        btn.style.background = '#dc3545';
        btn.style.color = '#fff';
        btn.onclick = () => { ComponentManager.deleteSelected(); refresh(); };
        el.appendChild(btn);
    }

    function updateComponent(inst) {
        ComponentManager.renderComponent(inst);
        WireManager.updateWiresForComponents([inst.id]);
        ProjectManager.markDirty();
    }

    // === DOM Helpers ===
    function addSection(el, title) {
        const h = document.createElement('div');
        h.className = 'props-section';
        h.textContent = title;
        el.appendChild(h);
    }

    function addField(el, label, value, readonly, onChange) {
        const row = document.createElement('div');
        row.className = 'props-row';
        const lbl = document.createElement('span');
        lbl.className = 'props-label';
        lbl.textContent = label;
        row.appendChild(lbl);

        if (readonly) {
            const val = document.createElement('span');
            val.className = 'props-value';
            val.textContent = value;
            row.appendChild(val);
        } else {
            const input = document.createElement('input');
            input.className = 'props-input';
            input.value = value;
            input.addEventListener('change', () => { if (onChange) onChange(input.value); });
            input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { if (onChange) onChange(input.value); input.blur(); } });
            row.appendChild(input);
        }
        el.appendChild(row);
    }

    function addColorField(el, label, value, onChange) {
        const row = document.createElement('div');
        row.className = 'props-row';
        const lbl = document.createElement('span');
        lbl.className = 'props-label';
        lbl.textContent = label;
        row.appendChild(lbl);
        const input = document.createElement('input');
        input.type = 'color';
        input.className = 'props-color';
        input.value = value;
        input.addEventListener('input', () => { if (onChange) onChange(input.value); });
        row.appendChild(input);
        el.appendChild(row);
    }

    function isVisible() { return visible; }

    return { init, toggle, show, hide, refresh, isVisible };
})();

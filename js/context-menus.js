// context-menus.js — Right-click context menus + keyboard shortcut help

const ContextMenus = (() => {

    function init() {
        const svg = document.getElementById('diagram-canvas');
        if (!svg) return;
        svg.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            const target = e.target;
            const canvasPos = CanvasCore.screenToCanvas(e.clientX, e.clientY);

            if (target.closest('.component-group')) {
                const g = target.closest('.component-group');
                showComponentMenu(e.clientX, e.clientY, g.id);
            } else if (target.closest('.wire-hit') || target.closest('.wire')) {
                const wireEl = target.closest('.wire-hit') || target.closest('.wire');
                const wireId = wireEl.id.replace('-hit', '');
                showWireMenu(e.clientX, e.clientY, wireId);
            } else {
                showCanvasMenu(e.clientX, e.clientY, canvasPos);
            }
        });
    }

    function showComponentMenu(x, y, instId) {
        const inst = ComponentManager.getInstance(instId);
        if (!inst) return;
        const items = [
            { label: 'Properties', shortcut: 'P', action: () => { ComponentManager.selectComponent(instId); PropertiesPanel.show(); PropertiesPanel.refresh(); } },
            { label: 'Pin-out View', action: () => PinoutEditor.open(instId) },
            { sep: true },
            { label: 'Rotate 90°', shortcut: 'R', action: () => { ComponentManager.selectComponent(instId); ComponentManager.rotateSelected(); } },
            { label: 'Duplicate', shortcut: 'Ctrl+D', action: () => { ComponentManager.selectComponent(instId); AdvancedEditing.duplicate(); } },
            { label: 'Copy', shortcut: 'Ctrl+C', action: () => { ComponentManager.selectComponent(instId); AdvancedEditing.copy(); } },
            { sep: true },
            { label: 'Rename', action: () => {
                const name = prompt('Label:', inst.label);
                if (name !== null) { UndoManager.pushState('Rename'); inst.label = name;
                    const el = document.getElementById(instId); if (el) { const t = el.querySelector('.component-label'); if (t) t.textContent = name; }
                    ProjectManager.markDirty(); }
            }},
            { label: 'Delete', shortcut: 'Del', action: () => { ComponentManager.selectComponent(instId); ComponentManager.deleteSelected(); }, danger: true }
        ];
        showMenu(x, y, items);
    }

    function showWireMenu(x, y, wireId) {
        const items = [
            { label: 'Properties', action: () => { WireManager.selectWire(wireId); PropertiesPanel.show(); PropertiesPanel.refresh(); } },
            { label: 'Change Color', action: () => {
                const wire = WireManager.getWires().find(w => w.id === wireId);
                if (!wire) return;
                const color = prompt('Wire color (hex):', wire.color);
                if (color) { UndoManager.pushState('Wire color'); wire.color = color;
                    const el = document.getElementById(wireId); if (el) el.setAttribute('stroke', color);
                    ProjectManager.markDirty(); }
            }},
            { sep: true },
            { label: 'Delete Wire', shortcut: 'Del', action: () => { WireManager.selectWire(wireId); WireManager.deleteSelected(); }, danger: true }
        ];
        showMenu(x, y, items);
    }

    function showCanvasMenu(x, y, canvasPos) {
        const items = [
            { label: 'Paste', shortcut: 'Ctrl+V', action: () => AdvancedEditing.paste() },
            { sep: true },
            { label: 'Select All', shortcut: 'Ctrl+A', action: () => ComponentManager.selectAll() },
            { label: 'Find...', shortcut: 'Ctrl+F', action: () => AdvancedEditing.showFindDialog() },
            { sep: true },
            { label: 'Zoom to Fit', shortcut: 'F', action: () => CanvasCore.zoomFit(ComponentManager.getBounds()) },
            { label: 'Toggle Grid', shortcut: 'G', action: () => CanvasCore.toggleGrid() },
            { sep: true },
            { label: 'Apply Template...', action: () => showTemplateChooser() },
            { label: 'Edit Title Block...', action: () => Templates.editTitleBlock() }
        ];
        showMenu(x, y, items);
    }

    function showTemplateChooser() {
        const templates = Templates.getTemplates();
        const choice = prompt('Templates:\n' + templates.map((t, i) => `${i + 1}. ${t.name} — ${t.description}`).join('\n') + '\n\nEnter number:', '1');
        if (choice) {
            const idx = parseInt(choice) - 1;
            if (idx >= 0 && idx < templates.length) Templates.applyTemplate(templates[idx].id);
        }
    }

    function showMenu(x, y, items) {
        removeMenu();
        const menu = document.createElement('div');
        menu.className = 'context-menu';
        menu.id = 'ctx-menu';
        menu.style.left = x + 'px'; menu.style.top = y + 'px';

        items.forEach(item => {
            if (item.sep) {
                const sep = document.createElement('div');
                sep.className = 'context-menu-separator';
                menu.appendChild(sep);
            } else {
                const el = document.createElement('div');
                el.className = 'context-menu-item' + (item.danger ? ' danger' : '');
                el.innerHTML = `<span>${item.label}</span>${item.shortcut ? `<span class="shortcut">${item.shortcut}</span>` : ''}`;
                el.onclick = () => { removeMenu(); item.action(); };
                menu.appendChild(el);
            }
        });

        document.body.appendChild(menu);
        // Ensure menu is within viewport
        const rect = menu.getBoundingClientRect();
        if (rect.right > window.innerWidth) menu.style.left = (x - rect.width) + 'px';
        if (rect.bottom > window.innerHeight) menu.style.top = (y - rect.height) + 'px';

        setTimeout(() => document.addEventListener('click', removeMenu, { once: true }), 0);
    }

    function removeMenu() { document.getElementById('ctx-menu')?.remove(); }

    // === Shortcut Help ===
    function showShortcutHelp() {
        const modal = document.getElementById('config-modal');
        if (!modal) return;
        modal.querySelector('.modal-header h2').textContent = 'Keyboard Shortcuts';
        const body = modal.querySelector('.modal-body');
        const shortcuts = [
            ['Tools', [['V', 'Select tool'], ['W', 'Wire tool'], ['L', 'Line tool'], ['T', 'Text tool']]],
            ['Edit', [['Ctrl+Z', 'Undo'], ['Ctrl+Y', 'Redo'], ['Ctrl+C', 'Copy'], ['Ctrl+V', 'Paste'], ['Ctrl+D', 'Duplicate'],
                      ['Delete', 'Delete selected'], ['Ctrl+A', 'Select all'], ['Ctrl+F', 'Find'], ['R', 'Rotate 90°'], ['Escape', 'Cancel/Deselect']]],
            ['View', [['G', 'Toggle grid'], ['S', 'Toggle snap'], ['P', 'Properties panel'], ['F', 'Zoom to fit'],
                      ['+/=', 'Zoom in'], ['-', 'Zoom out'], ['Ctrl+drag', 'Pan'], ['Scroll wheel', 'Zoom']]],
            ['File', [['Ctrl+S', 'Save project'], ['Ctrl+O', 'Open project'], ['?', 'This help']]]
        ];
        body.innerHTML = `<div style="padding:16px;overflow-y:auto;columns:2;column-gap:24px;">
            ${shortcuts.map(([section, keys]) => `<div style="break-inside:avoid;margin-bottom:16px;">
                <h4 style="margin:0 0 8px;font-size:13px;color:#0066cc;">${section}</h4>
                ${keys.map(([key, desc]) => `<div style="display:flex;justify-content:space-between;padding:3px 0;font-size:12px;">
                    <kbd style="background:#eee;padding:1px 6px;border-radius:3px;font-size:11px;border:1px solid #ddd;font-family:monospace;">${key}</kbd>
                    <span style="color:#666;">${desc}</span>
                </div>`).join('')}
            </div>`).join('')}
        </div>`;
        modal.style.display = '';
        modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
    }

    return { init, showShortcutHelp };
})();

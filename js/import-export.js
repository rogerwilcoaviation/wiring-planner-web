// import-export.js — CSV import/export, project file format, image import

const ImportExport = (() => {

    function importCSVWireList() {
        const input = document.createElement('input');
        input.type = 'file'; input.accept = '.csv';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                const lines = ev.target.result.split('\n').map(l => l.trim()).filter(l => l);
                if (lines.length < 2) { alert('CSV must have header row + data'); return; }
                const headers = parseCSVLine(lines[0]).map(h => h.toLowerCase());
                let imported = 0;
                for (let i = 1; i < lines.length; i++) {
                    const vals = parseCSVLine(lines[i]);
                    const row = {};
                    headers.forEach((h, idx) => { row[h] = vals[idx] || ''; });
                    // Try to find matching components and connect
                    const fromInst = findComponentByLabel(row['from'] || row['from component']);
                    const toInst = findComponentByLabel(row['to'] || row['to component']);
                    if (fromInst && toInst) {
                        const fromPin = resolvePin(fromInst, row['from pin']);
                        const toPin = resolvePin(toInst, row['to pin']);
                        if (fromPin >= 0 && toPin >= 0) {
                            WiringPlanner.connect(fromInst.id, fromPin, toInst.id, toPin);
                            imported++;
                        }
                    }
                }
                WireManager.renderAll();
                alert(`Imported ${imported} wire connection(s)`);
            };
            reader.readAsText(file);
        };
        input.click();
    }

    function importCSVComponents() {
        const input = document.createElement('input');
        input.type = 'file'; input.accept = '.csv';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                const lines = ev.target.result.split('\n').map(l => l.trim()).filter(l => l);
                if (lines.length < 2) return;
                const headers = parseCSVLine(lines[0]).map(h => h.toLowerCase());
                let imported = 0, x = 100, y = 100;
                for (let i = 1; i < lines.length; i++) {
                    const vals = parseCSVLine(lines[i]);
                    const row = {};
                    headers.forEach((h, idx) => { row[h] = vals[idx] || ''; });
                    const name = row['name'] || row['type'] || row['component'];
                    if (name) {
                        const result = WiringPlanner.addComponent(name, x, y);
                        if (!result.error) {
                            if (row['label']) WiringPlanner.renameComponent(result.id, row['label']);
                            imported++;
                            x += 150;
                            if (x > 1000) { x = 100; y += 150; }
                        }
                    }
                }
                alert(`Imported ${imported} component(s)`);
            };
            reader.readAsText(file);
        };
        input.click();
    }

    function importBackgroundImage() {
        const input = document.createElement('input');
        input.type = 'file'; input.accept = 'image/*,.svg';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                const dataUrl = ev.target.result;
                const img = document.createElementNS('http://www.w3.org/2000/svg', 'image');
                img.setAttribute('href', dataUrl);
                img.setAttribute('x', '0'); img.setAttribute('y', '0');
                img.setAttribute('opacity', '0.3');
                img.id = 'background-image';
                // Remove existing background image
                document.getElementById('background-image')?.remove();
                // Insert before grid
                const canvasRoot = document.getElementById('canvas-root');
                const gridBg = document.getElementById('grid-bg');
                canvasRoot.insertBefore(img, gridBg);

                // Set size after load
                const tempImg = new Image();
                tempImg.onload = () => {
                    img.setAttribute('width', tempImg.width);
                    img.setAttribute('height', tempImg.height);
                };
                tempImg.src = dataUrl;
            };
            reader.readAsDataURL(file);
        };
        input.click();
    }

    function saveProjectFile() {
        ProjectManager.saveDiagramState();
        const project = ProjectManager.getProject ? ProjectManager.getProject() : ProjectManager.getActiveDiagram();
        const data = {
            format: 'WiringPlannerWeb',
            version: '1.0',
            savedAt: new Date().toISOString(),
            project: project,
            equipment: typeof EquipmentDB !== 'undefined' ? EquipmentDB.getAll() : [],
            titleBlock: typeof Templates !== 'undefined' ? Templates.getTitleBlock() : {}
        };
        const json = JSON.stringify(data, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = 'project.wpp'; a.click();
        URL.revokeObjectURL(url);
    }

    function loadProjectFile() {
        const input = document.createElement('input');
        input.type = 'file'; input.accept = '.wpp,.json';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                try {
                    const data = JSON.parse(ev.target.result);
                    if (data.format === 'WiringPlannerWeb' && data.project) {
                        // Full project restore
                        if (data.equipment && typeof EquipmentDB !== 'undefined') {
                            data.equipment.forEach(eq => EquipmentDB.add(eq));
                        }
                        if (data.titleBlock && typeof Templates !== 'undefined') {
                            Templates.setTitleBlock(data.titleBlock);
                        }
                        ProjectManager.loadFromData ? ProjectManager.loadFromData(data.project) : null;
                        alert('Project loaded successfully');
                    } else {
                        // Try as simple diagram JSON
                        WiringPlanner.importJSON(data);
                    }
                } catch (err) { alert('Error loading file: ' + err.message); }
            };
            reader.readAsText(file);
        };
        input.click();
    }

    function showImportDialog() {
        const modal = document.getElementById('config-modal');
        if (!modal) return;
        modal.querySelector('.modal-header h2').textContent = 'Import Data';
        const body = modal.querySelector('.modal-body');
        body.innerHTML = `
            <div style="padding:24px;display:flex;flex-direction:column;gap:16px;">
                <button class="export-btn" id="imp-components">
                    <strong>Components from CSV</strong><br><small>CSV with columns: name/type, label (optional), part number (optional)</small>
                </button>
                <button class="export-btn" id="imp-wirelist">
                    <strong>Wire List from CSV</strong><br><small>CSV with columns: from, from pin, to, to pin</small>
                </button>
                <button class="export-btn" id="imp-image">
                    <strong>Background Image</strong><br><small>Import an image as a tracing overlay (PNG, JPG, SVG)</small>
                </button>
                <button class="export-btn" id="imp-project">
                    <strong>Project File (.wpp)</strong><br><small>Load a full Wiring Planner Web project</small>
                </button>
            </div>`;

        document.getElementById('imp-components').onclick = () => { modal.style.display = 'none'; importCSVComponents(); };
        document.getElementById('imp-wirelist').onclick = () => { modal.style.display = 'none'; importCSVWireList(); };
        document.getElementById('imp-image').onclick = () => { modal.style.display = 'none'; importBackgroundImage(); };
        document.getElementById('imp-project').onclick = () => { modal.style.display = 'none'; loadProjectFile(); };

        modal.style.display = '';
        modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
    }

    // Helpers
    function parseCSVLine(line) {
        const result = [];
        let current = '', inQuotes = false;
        for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (ch === '"') { inQuotes = !inQuotes; }
            else if (ch === ',' && !inQuotes) { result.push(current.trim()); current = ''; }
            else { current += ch; }
        }
        result.push(current.trim());
        return result;
    }

    function findComponentByLabel(label) {
        if (!label) return null;
        const lower = label.toLowerCase();
        return ComponentManager.getInstances().find(i => i.label.toLowerCase() === lower);
    }

    function resolvePin(inst, pinStr) {
        if (!pinStr) return -1;
        const catalog = ComponentManager.getCatalogEntry(inst.componentUid);
        if (!catalog) return -1;
        const lower = pinStr.toLowerCase();
        const lbl = catalog.labels.find(l => l.label.toLowerCase() === lower);
        if (lbl) return lbl.index - 1;
        const num = parseInt(pinStr);
        if (!isNaN(num) && num >= 0 && num < catalog.attachPoints.length) return num;
        return -1;
    }

    return { importCSVWireList, importCSVComponents, importBackgroundImage, saveProjectFile, loadProjectFile, showImportDialog };
})();

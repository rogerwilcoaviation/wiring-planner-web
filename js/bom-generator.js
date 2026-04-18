// bom-generator.js — Bill of Materials generation and wire list

const BOMGenerator = (() => {

    function generateBOM() {
        const components = ComponentManager.getInstances();
        const bomMap = {};

        components.forEach(inst => {
            const catalog = ComponentManager.getCatalogEntry(inst.componentUid);
            if (!catalog) return;
            const key = catalog.name + '|' + (inst.properties?.partNumber || '');
            if (!bomMap[key]) {
                bomMap[key] = {
                    item: Object.keys(bomMap).length + 1,
                    name: catalog.name,
                    partNumber: inst.properties?.partNumber || '',
                    manufacturer: inst.properties?.manufacturer || '',
                    description: inst.properties?.description || '',
                    quantity: 0,
                    referenceDesignators: []
                };
            }
            bomMap[key].quantity++;
            bomMap[key].referenceDesignators.push(inst.label);
        });

        return Object.values(bomMap).sort((a, b) => a.name.localeCompare(b.name));
    }

    function generateWireList() {
        const wires = WireManager.getWires();
        return wires.map((w, i) => {
            const inst1 = ComponentManager.getInstance(w.startComponentId);
            const inst2 = ComponentManager.getInstance(w.endComponentId);
            const cat1 = inst1 ? ComponentManager.getCatalogEntry(inst1.componentUid) : null;
            const cat2 = inst2 ? ComponentManager.getCatalogEntry(inst2.componentUid) : null;
            const pin1Label = cat1 ? (cat1.labels.find(l => l.index === w.startAttachIndex + 1)?.label || w.startAttachIndex) : w.startAttachIndex;
            const pin2Label = cat2 ? (cat2.labels.find(l => l.index === w.endAttachIndex + 1)?.label || w.endAttachIndex) : w.endAttachIndex;

            return {
                wireNumber: w.properties?.wireNumber || `W${i + 1}`,
                fromComponent: inst1 ? inst1.label : 'Unknown',
                fromPin: pin1Label,
                toComponent: inst2 ? inst2.label : 'Unknown',
                toPin: pin2Label,
                gauge: w.properties?.gauge || '',
                color: w.properties?.wireColor || '',
                cable: w.properties?.cable || '',
                length: w.properties?.length || '',
                signal: w.properties?.signal || '',
                wireId: w.id
            };
        });
    }

    function showBOM() {
        const bom = generateBOM();
        showTable('Bill of Materials', ['Item', 'Name', 'Part Number', 'Manufacturer', 'Description', 'Qty', 'Ref Des'],
            bom.map(b => [b.item, b.name, b.partNumber, b.manufacturer, b.description, b.quantity, b.referenceDesignators.join(', ')]),
            'bom');
    }

    function showWireList() {
        const wl = generateWireList();
        showTable('Wire List', ['Wire #', 'From', 'From Pin', 'To', 'To Pin', 'Gauge', 'Color', 'Cable', 'Length', 'Signal'],
            wl.map(w => [w.wireNumber, w.fromComponent, w.fromPin, w.toComponent, w.toPin, w.gauge, w.color, w.cable, w.length, w.signal]),
            'wirelist');
    }

    function showTable(title, headers, rows, exportName) {
        const modal = document.getElementById('config-modal');
        if (!modal) return;
        modal.querySelector('.modal-header h2').textContent = title;
        const body = modal.querySelector('.modal-body');

        body.innerHTML = `
            <div style="padding:8px 16px;display:flex;gap:8px;flex-shrink:0;border-bottom:1px solid #eee;">
                <button id="tbl-export-csv" class="tool-btn" style="padding:4px 12px;">Export CSV</button>
                <span style="margin-left:auto;color:#888;font-size:12px;">${rows.length} row(s)</span>
            </div>
            <div style="flex:1;overflow:auto;padding:0;">
                <table class="data-table" id="data-table">
                    <thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>
                    <tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c ?? ''}</td>`).join('')}</tr>`).join('')}</tbody>
                </table>
            </div>`;

        document.getElementById('tbl-export-csv').onclick = () => exportCSV(headers, rows, exportName);
        modal.style.display = '';
        modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
    }

    function exportCSV(headers, rows, filename) {
        const csv = [headers, ...rows].map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = (filename || 'export') + '.csv'; a.click();
        URL.revokeObjectURL(url);
    }

    return { generateBOM, generateWireList, showBOM, showWireList, exportCSV };
})();

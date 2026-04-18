// equipment-db.js — Equipment/aircraft database

const EquipmentDB = (() => {
    const STORAGE_KEY = 'wiringplanner_equipment';
    let equipment = [];
    let types = ['Avionics', 'Electrical', 'Lighting', 'Navigation', 'Communication', 'Engine', 'Instruments', 'Other'];

    function init() {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) try { equipment = JSON.parse(saved); } catch (e) { equipment = []; }
    }

    function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(equipment)); }

    function createEquipment(opts = {}) {
        return {
            id: 'equip-' + Math.random().toString(36).substr(2, 9),
            name: opts.name || '', partNumber: opts.partNumber || '',
            manufacturer: opts.manufacturer || '', model: opts.model || '',
            category: opts.category || 'Other', description: opts.description || '',
            weight: opts.weight || '', power: opts.power || '',
            diagramIds: opts.diagramIds || [], notes: opts.notes || ''
        };
    }

    function add(opts) { const e = createEquipment(opts); equipment.push(e); save(); return e; }
    function remove(id) { equipment = equipment.filter(e => e.id !== id); save(); }
    function update(id, data) { const e = equipment.find(eq => eq.id === id); if (e) { Object.assign(e, data); save(); } return e; }
    function getAll() { return equipment; }
    function getById(id) { return equipment.find(e => e.id === id); }
    function search(query) { const q = query.toLowerCase(); return equipment.filter(e => e.name.toLowerCase().includes(q) || e.partNumber.toLowerCase().includes(q) || e.manufacturer.toLowerCase().includes(q)); }
    function getTypes() { return types; }
    function getByCategory(cat) { return equipment.filter(e => e.category === cat); }

    function exportCSV() {
        const headers = ['Name', 'Part Number', 'Manufacturer', 'Model', 'Category', 'Description', 'Weight', 'Power'];
        const rows = equipment.map(e => [e.name, e.partNumber, e.manufacturer, e.model, e.category, e.description, e.weight, e.power]);
        const csv = [headers, ...rows].map(r => r.map(c => `"${(c || '').replace(/"/g, '""')}"`).join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = 'equipment.csv'; a.click();
        URL.revokeObjectURL(url);
    }

    function importCSV(csvText) {
        const lines = csvText.split('\n').map(l => l.trim()).filter(l => l);
        if (lines.length < 2) return 0;
        const headers = lines[0].split(',').map(h => h.replace(/"/g, '').trim().toLowerCase());
        let count = 0;
        for (let i = 1; i < lines.length; i++) {
            const vals = lines[i].match(/("([^"]|"")*"|[^,]*)/g).map(v => v.replace(/^"|"$/g, '').replace(/""/g, '"'));
            const obj = {};
            headers.forEach((h, idx) => { obj[h] = vals[idx] || ''; });
            add({ name: obj.name, partNumber: obj['part number'], manufacturer: obj.manufacturer,
                  model: obj.model, category: obj.category || 'Other', description: obj.description,
                  weight: obj.weight, power: obj.power });
            count++;
        }
        return count;
    }

    function openManager() {
        const modal = document.getElementById('config-modal');
        if (!modal) return;
        modal.querySelector('.modal-header h2').textContent = 'Equipment Database';
        const body = modal.querySelector('.modal-body');
        body.innerHTML = `
            <div style="padding:12px;display:flex;flex-direction:column;height:100%;overflow:hidden;">
                <div style="display:flex;gap:8px;margin-bottom:10px;flex-shrink:0;">
                    <input type="text" id="equip-search" placeholder="Search..." style="flex:1;padding:4px 8px;border:1px solid #ccc;border-radius:4px;">
                    <button id="equip-add" class="tool-btn" style="padding:4px 12px;">+ Add</button>
                    <button id="equip-export" class="tool-btn" style="padding:4px 12px;">Export CSV</button>
                    <button id="equip-import" class="tool-btn" style="padding:4px 12px;">Import CSV</button>
                </div>
                <div style="flex:1;overflow-y:auto;" id="equip-list"></div>
            </div>`;
        renderList();
        document.getElementById('equip-search').oninput = (e) => renderList(e.target.value);
        document.getElementById('equip-add').onclick = () => {
            const name = prompt('Equipment name:');
            if (!name) return;
            add({ name });
            renderList();
        };
        document.getElementById('equip-export').onclick = exportCSV;
        document.getElementById('equip-import').onclick = () => {
            const input = document.createElement('input'); input.type = 'file'; input.accept = '.csv';
            input.onchange = (e) => {
                const r = new FileReader();
                r.onload = (ev) => { const n = importCSV(ev.target.result); alert(`Imported ${n} items`); renderList(); };
                r.readAsText(e.target.files[0]);
            };
            input.click();
        };
        modal.style.display = '';
        modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
    }

    function renderList(query) {
        const list = document.getElementById('equip-list');
        if (!list) return;
        const items = query ? search(query) : equipment;
        list.innerHTML = items.length === 0 ? '<div style="color:#999;padding:20px;text-align:center;">No equipment found</div>' : '';
        items.forEach(e => {
            const row = document.createElement('div');
            row.style.cssText = 'display:flex;align-items:center;gap:8px;padding:6px 8px;border-bottom:1px solid #eee;font-size:12px;';
            row.innerHTML = `<span style="flex:1;"><strong>${e.name}</strong> ${e.partNumber ? '(' + e.partNumber + ')' : ''}</span>
                <span style="color:#888;width:100px;">${e.category}</span>
                <span style="color:#888;width:120px;">${e.manufacturer}</span>
                <button class="tool-btn" style="padding:2px 6px;font-size:11px;" onclick="EquipmentDB.remove('${e.id}');EquipmentDB.openManager()">Del</button>`;
            list.appendChild(row);
        });
    }

    return { init, add, remove, update, getAll, getById, search, getTypes, getByCategory, exportCSV, importCSV, openManager, save };
})();

// library-manager.js — Custom component library management

const LibraryManager = (() => {
    const STORAGE_KEY = 'wiringplanner_custom_library';
    let customComponents = [];

    function init() {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            try { customComponents = JSON.parse(saved); } catch (e) { customComponents = []; }
        }
        // Merge custom components into COMPONENT_DATA
        customComponents.forEach(c => {
            if (!COMPONENT_DATA.find(d => d.uid === c.uid)) {
                COMPONENT_DATA.push(c);
            }
        });
    }

    function openManager() {
        const modal = document.getElementById('config-modal');
        if (!modal) return;
        const header = modal.querySelector('.modal-header h2');
        const body = modal.querySelector('.modal-body');
        header.textContent = 'Component Library Manager';

        body.innerHTML = `
            <div style="padding:16px; display:flex; flex-direction:column; height:100%; overflow:hidden;">
                <div style="display:flex; gap:8px; margin-bottom:12px; flex-shrink:0;">
                    <button id="lib-add-svg" class="tool-btn" style="padding:4px 12px;">+ Add SVG Component</button>
                    <button id="lib-export" class="tool-btn" style="padding:4px 12px;">Export Library</button>
                    <button id="lib-import" class="tool-btn" style="padding:4px 12px;">Import Library</button>
                </div>
                <div style="flex:1; overflow-y:auto;" id="lib-list"></div>
            </div>`;

        renderLibraryList();

        document.getElementById('lib-add-svg').onclick = addSvgComponent;
        document.getElementById('lib-export').onclick = exportLibrary;
        document.getElementById('lib-import').onclick = importLibrary;
        modal.style.display = '';
        modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
    }

    function renderLibraryList() {
        const list = document.getElementById('lib-list');
        if (!list) return;
        list.innerHTML = '';

        const custom = COMPONENT_DATA.filter(c => c.userAdded);
        if (custom.length === 0) {
            list.innerHTML = '<div style="color:#999;padding:20px;text-align:center;">No custom components yet.<br>Click "+ Add SVG Component" to add one.</div>';
            return;
        }

        custom.forEach(comp => {
            const item = document.createElement('div');
            item.style.cssText = 'display:flex;align-items:center;gap:10px;padding:8px;border:1px solid #eee;border-radius:4px;margin-bottom:6px;';
            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('viewBox', `0 0 ${comp.width} ${comp.height}`);
            svg.setAttribute('width', '40');
            svg.setAttribute('height', '40');
            svg.innerHTML = comp.svgContent;
            item.appendChild(svg);

            const info = document.createElement('div');
            info.style.flex = '1';
            info.innerHTML = `<strong>${comp.name}</strong><br><small>${comp.attachPoints.length} pins</small>`;
            item.appendChild(info);

            const delBtn = document.createElement('button');
            delBtn.textContent = 'Delete';
            delBtn.className = 'tool-btn';
            delBtn.style.cssText = 'padding:2px 8px;font-size:11px;color:#dc3545;';
            delBtn.onclick = () => { removeComponent(comp.uid); renderLibraryList(); };
            item.appendChild(delBtn);

            list.appendChild(item);
        });
    }

    function addSvgComponent() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.svg';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                const svgText = ev.target.result;
                const name = prompt('Component name:', file.name.replace('.svg', ''));
                if (!name) return;

                // Parse SVG
                const parser = new DOMParser();
                const doc = parser.parseFromString(svgText, 'image/svg+xml');
                const svgEl = doc.querySelector('svg');
                if (!svgEl) { alert('Invalid SVG file'); return; }

                const width = parseFloat(svgEl.getAttribute('width')) || 100;
                const height = parseFloat(svgEl.getAttribute('height')) || 100;
                const inner = svgEl.innerHTML;

                const pinsStr = prompt('Attach points (x@y pairs, e.g. "5@25@95@25"):', '');
                const labelsStr = prompt('Pin labels (index@label pairs, e.g. "1@IN@2@OUT"):', '');

                const attachPoints = [];
                if (pinsStr) {
                    const parts = pinsStr.split('@').map(s => s.trim()).filter(s => s);
                    for (let i = 0; i < parts.length - 1; i += 2) {
                        attachPoints.push({ x: parseFloat(parts[i]), y: parseFloat(parts[i + 1]) });
                    }
                }
                const labels = [];
                if (labelsStr) {
                    const parts = labelsStr.split('@');
                    for (let i = 0; i < parts.length - 1; i += 2) {
                        labels.push({ index: parseInt(parts[i]), label: parts[i + 1] });
                    }
                }

                const comp = {
                    name, imageName: file.name, width, height, attachPoints, labels,
                    uid: 'custom-' + Math.random().toString(36).substr(2, 9),
                    active: true, userAdded: true, svgContent: inner
                };

                COMPONENT_DATA.push(comp);
                customComponents.push(comp);
                saveCustom();
                renderLibraryList();
                // Re-render palette
                if (typeof App !== 'undefined' && App.renderPalette) App.renderPalette();
            };
            reader.readAsText(file);
        };
        input.click();
    }

    function removeComponent(uid) {
        if (!confirm('Remove this custom component?')) return;
        customComponents = customComponents.filter(c => c.uid !== uid);
        const idx = COMPONENT_DATA.findIndex(c => c.uid === uid);
        if (idx >= 0) COMPONENT_DATA.splice(idx, 1);
        saveCustom();
    }

    function exportLibrary() {
        const json = JSON.stringify(customComponents, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'component-library.json'; a.click();
        URL.revokeObjectURL(url);
    }

    function importLibrary() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                try {
                    const data = JSON.parse(ev.target.result);
                    if (!Array.isArray(data)) { alert('Invalid library file'); return; }
                    let added = 0;
                    data.forEach(comp => {
                        if (!COMPONENT_DATA.find(c => c.uid === comp.uid)) {
                            comp.userAdded = true;
                            COMPONENT_DATA.push(comp);
                            customComponents.push(comp);
                            added++;
                        }
                    });
                    saveCustom();
                    renderLibraryList();
                    alert(`Imported ${added} component(s)`);
                } catch (err) { alert('Error reading file: ' + err.message); }
            };
            reader.readAsText(file);
        };
        input.click();
    }

    function saveCustom() { localStorage.setItem(STORAGE_KEY, JSON.stringify(customComponents)); }

    return { init, openManager };
})();

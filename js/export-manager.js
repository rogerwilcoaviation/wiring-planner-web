// export-manager.js — SVG/PDF export and print support

const ExportManager = (() => {

    function exportSVG() {
        const svg = document.getElementById('diagram-canvas');
        if (!svg) return;
        // Clone and clean up
        const clone = svg.cloneNode(true);
        // Remove grid for export
        const grid = clone.querySelector('#grid-bg');
        if (grid) grid.remove();
        // Remove interaction/selection layers
        clone.querySelector('#interaction-layer')?.remove();
        clone.querySelector('#selection-layer')?.remove();
        // Set viewBox to content bounds
        const bounds = ComponentManager.getBounds();
        if (bounds) {
            const pad = 50;
            clone.setAttribute('viewBox', `${bounds.x - pad} ${bounds.y - pad} ${bounds.width + pad * 2} ${bounds.height + pad * 2}`);
            clone.setAttribute('width', bounds.width + pad * 2);
            clone.setAttribute('height', bounds.height + pad * 2);
        }
        // Remove transform from canvas-root for clean export
        const root = clone.querySelector('#canvas-root');
        if (root) root.setAttribute('transform', '');

        const svgStr = '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(clone);
        download(svgStr, 'diagram.svg', 'image/svg+xml');
    }

    function exportPNG(scale = 2) {
        const svg = document.getElementById('diagram-canvas');
        if (!svg) return;
        const bounds = ComponentManager.getBounds();
        if (!bounds) { alert('No components on canvas'); return; }

        const pad = 50;
        const w = (bounds.width + pad * 2) * scale;
        const h = (bounds.height + pad * 2) * scale;

        // Create a temporary SVG with viewBox set to content
        const clone = svg.cloneNode(true);
        clone.querySelector('#grid-bg')?.remove();
        clone.querySelector('#interaction-layer')?.remove();
        clone.querySelector('#selection-layer')?.remove();
        const root = clone.querySelector('#canvas-root');
        if (root) root.setAttribute('transform', '');
        clone.setAttribute('viewBox', `${bounds.x - pad} ${bounds.y - pad} ${bounds.width + pad * 2} ${bounds.height + pad * 2}`);
        clone.setAttribute('width', w);
        clone.setAttribute('height', h);
        clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');

        const svgStr = new XMLSerializer().serializeToString(clone);
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            canvas.toBlob((blob) => {
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url; a.download = 'diagram.png'; a.click();
                URL.revokeObjectURL(url);
            }, 'image/png');
        };
        img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgStr)));
    }

    function exportJSON() {
        ProjectManager.saveDiagramState();
        const json = JSON.stringify(ProjectManager.getActiveDiagram(), null, 2);
        download(json, 'diagram.json', 'application/json');
    }

    function print() {
        // Hide non-canvas elements for print
        document.body.classList.add('printing');
        window.print();
        document.body.classList.remove('printing');
    }

    function showExportDialog() {
        const modal = document.getElementById('config-modal');
        if (!modal) return;
        modal.querySelector('.modal-header h2').textContent = 'Export Diagram';
        const body = modal.querySelector('.modal-body');
        body.innerHTML = `
            <div style="padding:24px;display:flex;flex-direction:column;gap:16px;">
                <button class="export-btn" id="exp-svg">
                    <strong>SVG</strong><br><small>Scalable vector graphics — editable in Inkscape, Illustrator</small>
                </button>
                <button class="export-btn" id="exp-png">
                    <strong>PNG Image</strong><br><small>Raster image at 2x resolution</small>
                </button>
                <button class="export-btn" id="exp-json">
                    <strong>JSON Data</strong><br><small>Full diagram data — can be re-imported</small>
                </button>
                <button class="export-btn" id="exp-bom">
                    <strong>BOM (CSV)</strong><br><small>Bill of Materials spreadsheet</small>
                </button>
                <button class="export-btn" id="exp-wl">
                    <strong>Wire List (CSV)</strong><br><small>Connection schedule spreadsheet</small>
                </button>
                <button class="export-btn" id="exp-print">
                    <strong>Print</strong><br><small>Send to printer or PDF via browser print dialog</small>
                </button>
            </div>`;

        document.getElementById('exp-svg').onclick = () => { exportSVG(); modal.style.display = 'none'; };
        document.getElementById('exp-png').onclick = () => { exportPNG(); modal.style.display = 'none'; };
        document.getElementById('exp-json').onclick = () => { exportJSON(); modal.style.display = 'none'; };
        document.getElementById('exp-bom').onclick = () => { modal.style.display = 'none'; BOMGenerator.showBOM(); };
        document.getElementById('exp-wl').onclick = () => { modal.style.display = 'none'; BOMGenerator.showWireList(); };
        document.getElementById('exp-print').onclick = () => { modal.style.display = 'none'; print(); };

        modal.style.display = '';
        modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
    }

    function download(content, filename, type) {
        const blob = new Blob([content], { type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
        URL.revokeObjectURL(url);
    }

    return { exportSVG, exportPNG, exportJSON, print, showExportDialog };
})();

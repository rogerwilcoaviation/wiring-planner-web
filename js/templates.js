// templates.js — Diagram templates and title blocks

const Templates = (() => {
    const SVG_NS = 'http://www.w3.org/2000/svg';

    const builtInTemplates = [
        { id: 'blank', name: 'Blank', description: 'Empty diagram', titleBlock: false },
        { id: 'schematic-a', name: 'Schematic (A size)', description: '11x8.5" with title block', width: 1100, height: 850, titleBlock: true, border: true },
        { id: 'schematic-b', name: 'Schematic (B size)', description: '17x11" with title block', width: 1700, height: 1100, titleBlock: true, border: true },
        { id: 'schematic-d', name: 'Schematic (D size)', description: '34x22" with title block', width: 3400, height: 2200, titleBlock: true, border: true },
        { id: 'wiring-diagram', name: 'Wiring Diagram', description: 'Standard wiring layout', width: 1700, height: 1100, titleBlock: true, border: true },
        { id: 'harness-layout', name: 'Harness Layout', description: 'Harness drawing template', width: 2200, height: 1700, titleBlock: true, border: true }
    ];

    let titleBlockData = {
        company: '', drawingNumber: '', revision: 'A', title: '',
        drawnBy: '', date: new Date().toISOString().split('T')[0],
        checkedBy: '', approvedBy: '', scale: '1:1', sheet: '1 of 1'
    };

    function getTemplates() { return builtInTemplates; }
    function getTitleBlock() { return { ...titleBlockData }; }
    function setTitleBlock(data) { Object.assign(titleBlockData, data); }

    function applyTemplate(templateId) {
        const tmpl = builtInTemplates.find(t => t.id === templateId);
        if (!tmpl) return;

        // Remove existing template layer
        document.getElementById('template-layer')?.remove();

        if (tmpl.id === 'blank') return;

        const layer = document.createElementNS(SVG_NS, 'g');
        layer.id = 'template-layer';
        layer.setAttribute('pointer-events', 'none');

        const w = tmpl.width || 1100;
        const h = tmpl.height || 850;

        if (tmpl.border) {
            // Outer border
            layer.appendChild(createRect(0, 0, w, h, '#000', 2, 'none'));
            // Inner border (margin)
            layer.appendChild(createRect(20, 20, w - 40, h - 40, '#000', 0.5, 'none'));

            // Zone labels (columns A-H, rows 1-4)
            const cols = 8, rows = 4;
            const colW = (w - 40) / cols, rowH = (h - 40) / rows;
            for (let c = 0; c < cols; c++) {
                const x = 20 + colW * c + colW / 2;
                layer.appendChild(createText(x, 12, String.fromCharCode(65 + c), 8));
                layer.appendChild(createText(x, h - 4, String.fromCharCode(65 + c), 8));
                if (c > 0) layer.appendChild(createLine(20 + colW * c, 0, 20 + colW * c, 20, '#000', 0.3));
                if (c > 0) layer.appendChild(createLine(20 + colW * c, h - 20, 20 + colW * c, h, '#000', 0.3));
            }
            for (let r = 0; r < rows; r++) {
                const y = 20 + rowH * r + rowH / 2;
                layer.appendChild(createText(8, y + 4, String(r + 1), 8));
                layer.appendChild(createText(w - 8, y + 4, String(r + 1), 8));
                if (r > 0) layer.appendChild(createLine(0, 20 + rowH * r, 20, 20 + rowH * r, '#000', 0.3));
                if (r > 0) layer.appendChild(createLine(w - 20, 20 + rowH * r, w, 20 + rowH * r, '#000', 0.3));
            }
        }

        if (tmpl.titleBlock) {
            renderTitleBlock(layer, w, h);
        }

        // Insert before wire layer
        const canvasRoot = document.getElementById('canvas-root');
        const wireLayer = document.getElementById('wire-layer');
        canvasRoot.insertBefore(layer, wireLayer);
    }

    function renderTitleBlock(layer, pageW, pageH) {
        const tbW = 400, tbH = 120;
        const tbX = pageW - 20 - tbW, tbY = pageH - 20 - tbH;

        // Title block border
        layer.appendChild(createRect(tbX, tbY, tbW, tbH, '#000', 1, '#fff'));
        // Horizontal dividers
        [30, 60, 90].forEach(dy => {
            layer.appendChild(createLine(tbX, tbY + dy, tbX + tbW, tbY + dy, '#000', 0.5));
        });
        // Vertical divider
        layer.appendChild(createLine(tbX + 200, tbY, tbX + 200, tbY + tbH, '#000', 0.5));

        // Labels and values
        const d = titleBlockData;
        const fields = [
            [tbX + 5, tbY + 12, 'TITLE:', 7], [tbX + 45, tbY + 12, d.title, 9],
            [tbX + 5, tbY + 42, 'DWG NO:', 7], [tbX + 45, tbY + 42, d.drawingNumber, 9],
            [tbX + 5, tbY + 72, 'DRAWN:', 7], [tbX + 45, tbY + 72, d.drawnBy, 8],
            [tbX + 5, tbY + 102, 'DATE:', 7], [tbX + 45, tbY + 102, d.date, 8],
            [tbX + 205, tbY + 12, 'COMPANY:', 7], [tbX + 255, tbY + 12, d.company, 8],
            [tbX + 205, tbY + 42, 'REV:', 7], [tbX + 235, tbY + 42, d.revision, 10],
            [tbX + 205, tbY + 72, 'SCALE:', 7], [tbX + 245, tbY + 72, d.scale, 8],
            [tbX + 205, tbY + 102, 'SHEET:', 7], [tbX + 245, tbY + 102, d.sheet, 8]
        ];
        fields.forEach(([x, y, text, size]) => layer.appendChild(createText(x, y, text, size)));
    }

    function editTitleBlock() {
        const fields = ['company', 'title', 'drawingNumber', 'revision', 'drawnBy', 'date', 'checkedBy', 'approvedBy', 'scale', 'sheet'];
        fields.forEach(field => {
            const val = prompt(`${field}:`, titleBlockData[field] || '');
            if (val !== null) titleBlockData[field] = val;
        });
        // Re-apply current template
        const templateLayer = document.getElementById('template-layer');
        if (templateLayer) {
            // Find which template is active and re-apply
            applyTemplate('schematic-a'); // default re-apply
        }
    }

    // SVG helpers
    function createRect(x, y, w, h, stroke, sw, fill) {
        const r = document.createElementNS(SVG_NS, 'rect');
        r.setAttribute('x', x); r.setAttribute('y', y);
        r.setAttribute('width', w); r.setAttribute('height', h);
        r.setAttribute('stroke', stroke); r.setAttribute('stroke-width', sw);
        r.setAttribute('fill', fill); return r;
    }
    function createLine(x1, y1, x2, y2, stroke, sw) {
        const l = document.createElementNS(SVG_NS, 'line');
        l.setAttribute('x1', x1); l.setAttribute('y1', y1);
        l.setAttribute('x2', x2); l.setAttribute('y2', y2);
        l.setAttribute('stroke', stroke); l.setAttribute('stroke-width', sw); return l;
    }
    function createText(x, y, text, size) {
        const t = document.createElementNS(SVG_NS, 'text');
        t.setAttribute('x', x); t.setAttribute('y', y);
        t.setAttribute('font-size', size); t.setAttribute('fill', '#333');
        t.setAttribute('font-family', 'Arial, sans-serif');
        t.textContent = text; return t;
    }

    return { getTemplates, applyTemplate, getTitleBlock, setTitleBlock, editTitleBlock };
})();

// pinout-editor.js — Visual connector pin-out editor

const PinoutEditor = (() => {

    function open(instanceId) {
        const inst = ComponentManager.getInstance(instanceId);
        if (!inst) return;
        const catalog = ComponentManager.getCatalogEntry(inst.componentUid);
        if (!catalog) return;

        const modal = document.getElementById('config-modal');
        if (!modal) return;
        modal.querySelector('.modal-header h2').textContent = `Pin-out: ${inst.label} (${catalog.name})`;
        const body = modal.querySelector('.modal-body');

        const pins = catalog.attachPoints.map((pt, i) => {
            const lbl = catalog.labels.find(l => l.index === i + 1);
            // Find connected wire
            const wire = WireManager.getWires().find(w =>
                (w.startComponentId === inst.id && w.startAttachIndex === i) ||
                (w.endComponentId === inst.id && w.endAttachIndex === i)
            );
            let connectedTo = '';
            if (wire) {
                const otherId = wire.startComponentId === inst.id ? wire.endComponentId : wire.startComponentId;
                const otherIdx = wire.startComponentId === inst.id ? wire.endAttachIndex : wire.startAttachIndex;
                const otherInst = ComponentManager.getInstance(otherId);
                if (otherInst) {
                    const otherCat = ComponentManager.getCatalogEntry(otherInst.componentUid);
                    const otherLbl = otherCat?.labels.find(l => l.index === otherIdx + 1);
                    connectedTo = `${otherInst.label} / ${otherLbl?.label || 'Pin ' + otherIdx}`;
                }
            }
            return { index: i, label: lbl?.label || '', x: pt.x, y: pt.y, connectedTo, wireId: wire?.id || '', signal: wire?.properties?.signal || '' };
        });

        body.innerHTML = `
            <div style="display:flex;height:100%;overflow:hidden;">
                <div style="width:250px;padding:16px;border-right:1px solid #eee;display:flex;align-items:center;justify-content:center;">
                    <svg viewBox="0 0 ${catalog.width} ${catalog.height}" width="200" height="${200 * catalog.height / catalog.width}" style="border:1px solid #eee;background:#fff;">
                        ${catalog.svgContent}
                        ${pins.map(p => `<circle cx="${p.x}" cy="${p.y}" r="4" fill="${p.connectedTo ? '#00aa44' : '#0066cc'}" opacity="0.7"/>
                            <text x="${p.x + 6}" y="${p.y + 3}" font-size="7" fill="#333">${p.label}</text>`).join('')}
                    </svg>
                </div>
                <div style="flex:1;overflow-y:auto;padding:0;">
                    <table class="data-table" style="width:100%;">
                        <thead><tr><th>Pin</th><th>Label</th><th>Connected To</th><th>Signal</th></tr></thead>
                        <tbody>
                            ${pins.map(p => `<tr>
                                <td style="text-align:center;font-weight:600;">${p.index + 1}</td>
                                <td>${p.label}</td>
                                <td>${p.connectedTo || '<span style="color:#ccc;">—</span>'}</td>
                                <td>${p.signal || '<span style="color:#ccc;">—</span>'}</td>
                            </tr>`).join('')}
                        </tbody>
                    </table>
                </div>
            </div>`;

        modal.style.display = '';
        modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
    }

    return { open };
})();

// project-manager.js — Save/load, localStorage, multi-diagram tabs

const ProjectManager = (() => {
    let project = {
        name: 'Untitled Project',
        diagrams: [{ id: 'default', name: 'Diagram 1', components: [], wires: [] }],
        activeDiagramId: 'default'
    };

    let dirty = false;
    let autoSaveTimer = null;
    const AUTOSAVE_KEY = 'wiringplanner_autosave';
    const AUTOSAVE_DELAY = 2000;

    function init() {
        // Check for autosaved project
        const saved = localStorage.getItem(AUTOSAVE_KEY);
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                if (parsed && parsed.diagrams && parsed.diagrams.length > 0) {
                    project = parsed;
                    loadDiagram(project.activeDiagramId);
                    renderTabs();
                    setStatus('Restored autosaved project');
                    return;
                }
            } catch (e) { /* ignore bad data */ }
        }
        renderTabs();
    }

    function getActiveDiagram() {
        return project.diagrams.find(d => d.id === project.activeDiagramId)
            || project.diagrams[0];
    }

    function saveDiagramState() {
        const diagram = getActiveDiagram();
        if (!diagram) return;
        diagram.components = ComponentManager.getInstances().map(inst => ({
            id: inst.id,
            componentUid: inst.componentUid,
            x: inst.x, y: inst.y,
            rotation: inst.rotation,
            label: inst.label,
            width: inst.width,
            height: inst.height
        }));
        diagram.wires = WireManager.getWires().map(w => ({
            id: w.id,
            startComponentId: w.startComponentId,
            startAttachIndex: w.startAttachIndex,
            endComponentId: w.endComponentId,
            endAttachIndex: w.endAttachIndex,
            color: w.color,
            strokeWidth: w.strokeWidth
        }));
    }

    function loadDiagram(diagramId) {
        saveDiagramState(); // save current first
        project.activeDiagramId = diagramId;
        const diagram = getActiveDiagram();

        ComponentManager.clearAll();
        WireManager.clearAll();

        if (diagram.components) {
            ComponentManager.setInstances(diagram.components.map(c => ({ ...c })));
            ComponentManager.renderAll();
        }
        if (diagram.wires) {
            WireManager.setWires(diagram.wires.map(w => ({ ...w })));
            WireManager.renderAll();
        }

        renderTabs();
    }

    function renderTabs() {
        const container = document.getElementById('diagram-tabs');
        // Remove existing tabs (keep the + button)
        container.querySelectorAll('.tab').forEach(t => t.remove());

        const addBtn = document.getElementById('btn-add-tab');
        project.diagrams.forEach(d => {
            const tab = document.createElement('div');
            tab.className = 'tab' + (d.id === project.activeDiagramId ? ' active' : '');
            tab.dataset.diagramId = d.id;
            tab.textContent = d.name;

            tab.addEventListener('click', () => {
                if (d.id !== project.activeDiagramId) {
                    loadDiagram(d.id);
                }
            });

            tab.addEventListener('dblclick', () => {
                const newName = prompt('Diagram name:', d.name);
                if (newName !== null && newName.trim()) {
                    d.name = newName.trim();
                    renderTabs();
                    markDirty();
                }
            });

            tab.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                if (project.diagrams.length > 1) {
                    if (confirm(`Delete diagram "${d.name}"?`)) {
                        deleteDiagram(d.id);
                    }
                }
            });

            container.insertBefore(tab, addBtn);
        });
    }

    function addDiagram() {
        saveDiagramState();
        const id = 'diag-' + Math.random().toString(36).substr(2, 9);
        const name = 'Diagram ' + (project.diagrams.length + 1);
        project.diagrams.push({ id, name, components: [], wires: [] });
        loadDiagram(id);
        markDirty();
    }

    function deleteDiagram(id) {
        if (project.diagrams.length <= 1) return;
        project.diagrams = project.diagrams.filter(d => d.id !== id);
        if (project.activeDiagramId === id) {
            loadDiagram(project.diagrams[0].id);
        } else {
            renderTabs();
        }
        markDirty();
    }

    function markDirty() {
        dirty = true;
        if (autoSaveTimer) clearTimeout(autoSaveTimer);
        autoSaveTimer = setTimeout(autoSave, AUTOSAVE_DELAY);
    }

    function autoSave() {
        saveDiagramState();
        try {
            localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(project));
        } catch (e) {
            console.warn('Auto-save failed:', e);
        }
        dirty = false;
    }

    function saveToFile() {
        saveDiagramState();
        const json = JSON.stringify(project, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = (project.name || 'project') + '.json';
        a.click();
        URL.revokeObjectURL(url);
        setStatus('Project saved');
    }

    function loadFromFile() {
        const input = document.getElementById('file-input');
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                try {
                    const data = JSON.parse(ev.target.result);
                    if (data.diagrams && data.diagrams.length > 0) {
                        project = data;
                        loadDiagram(project.activeDiagramId || project.diagrams[0].id);
                        setStatus('Project loaded: ' + (project.name || 'Untitled'));
                    } else {
                        alert('Invalid project file');
                    }
                } catch (err) {
                    alert('Error reading file: ' + err.message);
                }
            };
            reader.readAsText(file);
            input.value = '';
        };
        input.click();
    }

    function newProject() {
        if (dirty && !confirm('Discard unsaved changes?')) return;
        project = {
            name: 'Untitled Project',
            diagrams: [{ id: 'default', name: 'Diagram 1', components: [], wires: [] }],
            activeDiagramId: 'default'
        };
        ComponentManager.clearAll();
        WireManager.clearAll();
        renderTabs();
        setStatus('New project created');
    }

    function setStatus(text) {
        const el = document.getElementById('status-text');
        if (el) el.textContent = text;
    }

    return {
        init, markDirty, saveToFile, loadFromFile, newProject,
        addDiagram, saveDiagramState, getActiveDiagram
    };
})();

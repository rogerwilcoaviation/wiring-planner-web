// project-explorer.js — Tree view for project structure

const ProjectExplorer = (() => {
    let visible = false;

    function init() {
        const panel = document.getElementById('project-explorer');
        if (panel) panel.style.display = 'none';
    }

    function toggle() {
        visible = !visible;
        const panel = document.getElementById('project-explorer');
        if (panel) panel.style.display = visible ? '' : 'none';
        if (visible) refresh();
    }

    function refresh() {
        const panel = document.getElementById('project-explorer');
        if (!panel) return;
        const tree = panel.querySelector('.explorer-tree');
        if (!tree) return;
        tree.innerHTML = '';

        const project = ProjectManager.getProject ? ProjectManager.getProject() : null;
        if (!project) return;

        const root = createNode(project.name || 'Project', 'folder', true);
        tree.appendChild(root);

        const diagrams = project.diagrams || [];
        const childContainer = document.createElement('div');
        childContainer.className = 'tree-children';
        diagrams.forEach(d => {
            const node = createNode(d.name, 'diagram', false);
            node.dataset.diagramId = d.id;
            node.addEventListener('click', () => {
                ProjectManager.loadDiagram ? ProjectManager.loadDiagram(d.id) : null;
                refresh();
            });
            node.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                showContextMenu(e.clientX, e.clientY, d);
            });
            const active = project.activeDiagramId === d.id;
            if (active) node.classList.add('active');
            childContainer.appendChild(node);
        });
        root.appendChild(childContainer);

        // Add diagram button
        const addBtn = document.createElement('div');
        addBtn.className = 'tree-add';
        addBtn.textContent = '+ New Diagram';
        addBtn.onclick = () => { ProjectManager.addDiagram(); refresh(); };
        tree.appendChild(addBtn);
    }

    function createNode(text, type, expanded) {
        const node = document.createElement('div');
        node.className = 'tree-node tree-' + type;
        const icon = type === 'folder' ? '📁' : '📄';
        node.innerHTML = `<span class="tree-icon">${icon}</span><span class="tree-text">${text}</span>`;
        return node;
    }

    function showContextMenu(x, y, diagram) {
        removeContextMenu();
        const menu = document.createElement('div');
        menu.className = 'context-menu';
        menu.id = 'explorer-context-menu';
        menu.style.left = x + 'px';
        menu.style.top = y + 'px';

        const items = [
            { label: 'Rename', action: () => {
                const name = prompt('Diagram name:', diagram.name);
                if (name) { diagram.name = name; ProjectManager.renderTabs(); refresh(); ProjectManager.markDirty(); }
            }},
            { label: 'Duplicate', action: () => {
                ProjectManager.addDiagram();
                refresh();
            }},
            { label: 'Delete', action: () => {
                if (confirm(`Delete "${diagram.name}"?`)) {
                    ProjectManager.deleteDiagram ? ProjectManager.deleteDiagram(diagram.id) : null;
                    refresh();
                }
            }}
        ];

        items.forEach(item => {
            const el = document.createElement('div');
            el.className = 'context-menu-item';
            el.textContent = item.label;
            el.onclick = () => { item.action(); removeContextMenu(); };
            menu.appendChild(el);
        });

        document.body.appendChild(menu);
        document.addEventListener('click', removeContextMenu, { once: true });
    }

    function removeContextMenu() {
        document.getElementById('explorer-context-menu')?.remove();
    }

    return { init, toggle, refresh };
})();

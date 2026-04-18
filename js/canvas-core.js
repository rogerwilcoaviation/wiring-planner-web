// canvas-core.js — SVG canvas: zoom, pan, coordinate transforms, grid

const CanvasCore = (() => {
    const SVG_NS = 'http://www.w3.org/2000/svg';

    let svg, canvasRoot, gridBg, gridPattern;
    let transform = { x: 0, y: 0, scale: 1 };
    let isPanning = false;
    let panStart = { x: 0, y: 0 };
    let panTransformStart = { x: 0, y: 0 };
    let gridVisible = true;
    let snapEnabled = true;
    const SNAP_SIZE = 5;
    const MIN_SCALE = 0.1;
    const MAX_SCALE = 10;

    function init() {
        svg = document.getElementById('diagram-canvas');
        canvasRoot = document.getElementById('canvas-root');
        gridBg = document.getElementById('grid-bg');
        gridPattern = document.getElementById('grid-pattern');

        // Size canvas to container
        const wrapper = document.getElementById('canvas-wrapper');
        const rect = wrapper.getBoundingClientRect();
        svg.setAttribute('width', rect.width);
        svg.setAttribute('height', rect.height);

        // Center the view
        transform.x = rect.width / 2;
        transform.y = rect.height / 2;
        applyTransform();

        // Event listeners
        svg.addEventListener('wheel', onWheel, { passive: false });
        svg.addEventListener('mousedown', onMouseDown);
        svg.addEventListener('mousemove', onMouseMove);
        svg.addEventListener('mouseup', onMouseUp);
        svg.addEventListener('mouseleave', onMouseUp);
        svg.addEventListener('contextmenu', e => e.preventDefault());

        // Resize observer
        const ro = new ResizeObserver(() => {
            const r = wrapper.getBoundingClientRect();
            svg.setAttribute('width', r.width);
            svg.setAttribute('height', r.height);
        });
        ro.observe(wrapper);
    }

    function applyTransform() {
        canvasRoot.setAttribute('transform',
            `translate(${transform.x}, ${transform.y}) scale(${transform.scale})`);
        updateGridPattern();
        updateZoomDisplay();
    }

    function updateGridPattern() {
        const s = transform.scale;
        let gridSize = 20;
        // Adjust grid size for zoom level
        if (s < 0.3) gridSize = 100;
        else if (s < 0.7) gridSize = 50;
        else if (s > 3) gridSize = 10;
        else if (s > 6) gridSize = 5;

        gridPattern.setAttribute('width', gridSize);
        gridPattern.setAttribute('height', gridSize);
        const dot = gridPattern.querySelector('circle');
        dot.setAttribute('cx', gridSize / 2);
        dot.setAttribute('cy', gridSize / 2);
        dot.setAttribute('r', Math.max(0.3, 0.5 / s));

        gridBg.style.display = gridVisible ? '' : 'none';
    }

    function updateZoomDisplay() {
        const el = document.getElementById('zoom-level');
        if (el) el.textContent = Math.round(transform.scale * 100) + '%';
    }

    function onWheel(e) {
        e.preventDefault();
        const delta = e.deltaY > 0 ? 0.9 : 1.1;
        const newScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, transform.scale * delta));

        // Zoom towards mouse position
        const rect = svg.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;

        const ratio = newScale / transform.scale;
        transform.x = mx - (mx - transform.x) * ratio;
        transform.y = my - (my - transform.y) * ratio;
        transform.scale = newScale;

        applyTransform();
    }

    function onMouseDown(e) {
        // Middle button or Ctrl+left for pan
        if (e.button === 1 || (e.button === 0 && (e.ctrlKey || e.metaKey) && !e.shiftKey)) {
            isPanning = true;
            panStart = { x: e.clientX, y: e.clientY };
            panTransformStart = { x: transform.x, y: transform.y };
            svg.style.cursor = 'grabbing';
            e.preventDefault();
        }
    }

    function onMouseMove(e) {
        if (isPanning) {
            transform.x = panTransformStart.x + (e.clientX - panStart.x);
            transform.y = panTransformStart.y + (e.clientY - panStart.y);
            applyTransform();
        }
    }

    function onMouseUp(e) {
        if (isPanning) {
            isPanning = false;
            svg.style.cursor = '';
        }
    }

    // Convert screen coordinates to canvas coordinates
    function screenToCanvas(sx, sy) {
        const rect = svg.getBoundingClientRect();
        return {
            x: (sx - rect.left - transform.x) / transform.scale,
            y: (sy - rect.top - transform.y) / transform.scale
        };
    }

    // Convert canvas coordinates to screen coordinates
    function canvasToScreen(cx, cy) {
        const rect = svg.getBoundingClientRect();
        return {
            x: cx * transform.scale + transform.x + rect.left,
            y: cy * transform.scale + transform.y + rect.top
        };
    }

    function snapToGrid(val) {
        if (!snapEnabled) return val;
        return Math.round(val / SNAP_SIZE) * SNAP_SIZE;
    }

    function snapPoint(x, y) {
        return { x: snapToGrid(x), y: snapToGrid(y) };
    }

    function zoomIn() {
        const rect = svg.getBoundingClientRect();
        const cx = rect.width / 2;
        const cy = rect.height / 2;
        const newScale = Math.min(MAX_SCALE, transform.scale * 1.3);
        const ratio = newScale / transform.scale;
        transform.x = cx - (cx - transform.x) * ratio;
        transform.y = cy - (cy - transform.y) * ratio;
        transform.scale = newScale;
        applyTransform();
    }

    function zoomOut() {
        const rect = svg.getBoundingClientRect();
        const cx = rect.width / 2;
        const cy = rect.height / 2;
        const newScale = Math.max(MIN_SCALE, transform.scale / 1.3);
        const ratio = newScale / transform.scale;
        transform.x = cx - (cx - transform.x) * ratio;
        transform.y = cy - (cy - transform.y) * ratio;
        transform.scale = newScale;
        applyTransform();
    }

    function zoomFit(bounds) {
        if (!bounds) return;
        const rect = svg.getBoundingClientRect();
        const padding = 50;
        const scaleX = (rect.width - padding * 2) / bounds.width;
        const scaleY = (rect.height - padding * 2) / bounds.height;
        const newScale = Math.min(Math.max(MIN_SCALE, Math.min(scaleX, scaleY)), MAX_SCALE);
        transform.scale = newScale;
        transform.x = rect.width / 2 - (bounds.x + bounds.width / 2) * newScale;
        transform.y = rect.height / 2 - (bounds.y + bounds.height / 2) * newScale;
        applyTransform();
    }

    function toggleGrid() {
        gridVisible = !gridVisible;
        gridBg.style.display = gridVisible ? '' : 'none';
        return gridVisible;
    }

    function toggleSnap() {
        snapEnabled = !snapEnabled;
        return snapEnabled;
    }

    function getTransform() { return { ...transform }; }
    function getScale() { return transform.scale; }
    function getSvg() { return svg; }
    function isPanningNow() { return isPanning; }

    function createSvgElement(tag, attrs) {
        const el = document.createElementNS(SVG_NS, tag);
        for (const [k, v] of Object.entries(attrs || {})) {
            el.setAttribute(k, v);
        }
        return el;
    }

    return {
        init, screenToCanvas, canvasToScreen, snapToGrid, snapPoint,
        zoomIn, zoomOut, zoomFit, toggleGrid, toggleSnap,
        getTransform, getScale, getSvg, isPanningNow, createSvgElement,
        get SVG_NS() { return SVG_NS; }
    };
})();

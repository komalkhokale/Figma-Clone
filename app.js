
class DesignEditor {
    constructor() {
        this.canvas = document.getElementById('canvas');
        this.elements = []; this.selectedId = null;
        this.canvasW = 800; this.canvasH = 600;
        this.init();
    }

    init() {
        this.canvas.onmousedown = (e) => { if (e.target === this.canvas) this.select(null); };
        window.onkeydown = (e) => this.handleKeys(e);
        this.load();
    }

    create(type, saved = null) {
        const id = saved?.id || 'el-' + Date.now();
        const obj = saved || {
            id, type, x: 80, y: 80, w: 120, h: type === 'text' ? 40 : (type === 'line' ? 2 : 120),
            bg: type === 'text' ? 'transparent' : '#0d99ff', color: '#000000',
            text: type === 'text' ? 'Sample Text' : '', fontSize: 16, rotate: 0,
            opacity: 100, blur: 0
        };
        if (!saved) this.elements.push(obj);
        this.render(obj);
        this.refreshUI();
        this.save();
    }

    render(data) {
        const el = document.createElement('div');
        el.id = data.id; el.className = `element ${data.type}`;
        if (data.type === 'text') {
            const span = document.createElement('span'); el.appendChild(span);
            el.ondblclick = () => { span.contentEditable = true; span.focus(); };
            span.onblur = () => { span.contentEditable = false; data.text = span.innerText; this.save(); };
        }
        this.applyStyles(el, data);
        el.onmousedown = (e) => { e.stopPropagation(); this.select(data.id); this.drag(e, el, data); };
        this.canvas.appendChild(el);
    }

    applyStyles(el, data) {
        el.style.left = `${data.x}px`; el.style.top = `${data.y}px`;
        el.style.width = `${data.w}px`; el.style.height = `${data.h}px`;
        el.style.backgroundColor = data.bg;
        el.style.opacity = data.opacity / 100;
        el.style.backdropFilter = `blur(${data.blur}px)`;
        el.style.transform = `rotate(${data.rotate}deg)`;
        el.style.zIndex = this.elements.indexOf(data);
        if (data.type === 'text') {
            const s = el.querySelector('span'); s.innerText = data.text;
            s.style.fontSize = `${data.fontSize}px`; s.style.color = data.color;
        }
    }

    drag(e, el, data) {
        let sx = e.clientX, sy = e.clientY;
        const mv = (m) => {
            data.x += m.clientX - sx; data.y += m.clientY - sy;
            this.constrain(data); this.applyStyles(el, data);
            sx = m.clientX; sy = m.clientY; this.refreshProps();
        };
        const up = () => { window.removeEventListener('mousemove', mv); this.save(); };
        window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up);
    }

    resize(e, el, data, pos) {
        let lx = e.clientX, ly = e.clientY;
        const mv = (m) => {
            const dx = m.clientX - lx, dy = m.clientY - ly;
            if (pos.includes('e')) data.w = Math.min(this.canvasW - data.x, Math.max(10, data.w + dx));
            if (pos.includes('s')) data.h = Math.min(this.canvasH - data.y, Math.max(2, data.h + dy));
            if (pos.includes('w')) { const pw = data.w; data.w = Math.max(10, data.w - dx); data.x += (pw - data.w); }
            if (pos.includes('n')) { const ph = data.h; data.h = Math.max(2, data.h - dy); data.y += (ph - data.h); }
            this.applyStyles(el, data); lx = m.clientX; ly = m.clientY; this.refreshProps();
        };
        const up = () => { window.removeEventListener('mousemove', mv); this.save(); };
        window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up);
    }

    constrain(d) {
        d.x = Math.max(0, Math.min(this.canvasW - d.w, d.x));
        d.y = Math.max(0, Math.min(this.canvasH - d.h, d.y));
    }

    select(id) {
        this.selectedId = id;
        document.querySelectorAll('.element').forEach(el => {
            el.classList.remove('selected'); el.querySelectorAll('.handle').forEach(h => h.remove());
        });
        if (id) {
            const dom = document.getElementById(id); const data = this.elements.find(i => i.id === id);
            dom.classList.add('selected');
            ['nw', 'ne', 'sw', 'se'].forEach(p => {
                const h = document.createElement('div'); h.className = `handle ${p}`;
                h.onmousedown = (e) => { e.stopPropagation(); this.resize(e, dom, data, p); };
                dom.appendChild(h);
            });
        }
        this.refreshUI();
    }

    reorder(id, dir) {
        const idx = this.elements.findIndex(e => e.id === id);
        if (dir === 'up' && idx < this.elements.length - 1) [this.elements[idx], this.elements[idx + 1]] = [this.elements[idx + 1], this.elements[idx]];
        if (dir === 'down' && idx > 0) [this.elements[idx], this.elements[idx - 1]] = [this.elements[idx - 1], this.elements[idx]];
        this.elements.forEach(d => this.applyStyles(document.getElementById(d.id), d));
        this.refreshUI(); this.save();
    }

    handleKeys(e) {
        if (!this.selectedId) return;
        const data = this.elements.find(i => i.id === this.selectedId);
        if (e.key === 'Delete') { this.elements = this.elements.filter(el => el.id !== this.selectedId); document.getElementById(this.selectedId).remove(); this.select(null); this.save(); }
        if (e.key.startsWith('Arrow')) {
            e.preventDefault();
            if (e.key === 'ArrowUp') data.y -= 2; if (e.key === 'ArrowDown') data.y += 2;
            if (e.key === 'ArrowLeft') data.x -= 2; if (e.key === 'ArrowRight') data.x += 2;
            this.constrain(data); this.applyStyles(document.getElementById(data.id), data); this.refreshProps(); this.save();
        }
    }

    refreshUI() {
        const list = document.getElementById('layer-list'); list.innerHTML = '';
        [...this.elements].reverse().forEach(e => {
            const item = document.createElement('div'); item.className = `layer-item ${this.selectedId === e.id ? 'active' : ''}`;
            item.innerHTML = `<span>${e.type.toUpperCase()}</span><div class="layer-controls"><button onclick="event.stopPropagation(); editor.reorder('${e.id}','up')">▲</button><button onclick="event.stopPropagation(); editor.reorder('${e.id}','down')">▼</button></div>`;
            item.onclick = () => this.select(e.id); list.appendChild(item);
        });
        this.refreshProps();
    }

    refreshProps() {
        const cont = document.getElementById('properties-content');
        const data = this.elements.find(i => i.id === this.selectedId);
        if (!data) { cont.innerHTML = '<div style="padding:20px; color:#666; font-size:11px; text-align:center;">Select layer</div>'; return; }

        cont.innerHTML = `
    <div class="inspector-group">
        <div class="inspector-row">
            <div class="input-box"><label>X</label><input type="number" data-p="x" class="f-input" value="${Math.round(data.x)}"></div>
            <div class="input-box"><label>Y</label><input type="number" data-p="y" class="f-input" value="${Math.round(data.y)}"></div>
        </div>
        <div class="inspector-row">
            <div class="input-box"><label>W</label><input type="number" data-p="w" class="f-input" value="${Math.round(data.w)}"></div>
            <div class="input-box"><label>H</label><input type="number" data-p="h" class="f-input" value="${Math.round(data.h)}"></div>
        </div>
        <div class="input-box"><label>Rotation</label><input type="number" data-p="rotate" class="f-input" value="${data.rotate}"></div>
    </div>
    <div class="inspector-group">
        <div class="input-box" style="margin-bottom:12px;"><label>Fill</label><input type="color" data-p="bg" class="f-input" value="${data.bg}" style="height:30px; padding:2px;"></div>
        <div class="input-box"><label>Opacity (${data.opacity}%)</label><input type="range" data-p="opacity" min="0" max="100" value="${data.opacity}"></div>
        <div class="input-box" style="margin-top:12px;"><label>Background Blur (${data.blur}px)</label><input type="range" data-p="blur" min="0" max="25" value="${data.blur}"></div>
    </div>
    ${data.type === 'text' ? `<div class="inspector-group">
        <div class="input-box" style="margin-bottom:12px;"><label>Content</label><input type="text" data-p="text" class="f-input" value="${data.text}"></div>
        <div class="inspector-row">
            <div class="input-box"><label>Size</label><input type="number" data-p="fontSize" class="f-input" value="${data.fontSize}"></div>
            <div class="input-box"><label>Text Color</label><input type="color" data-p="color" class="f-input" value="${data.color}" style="height:30px; padding:2px;"></div>
        </div>
    </div>` : ''}`;

        cont.querySelectorAll('input').forEach(inp => inp.oninput = (e) => {
            const p = inp.dataset.p;
            data[p] = (inp.type === 'number' || inp.type === 'range') ? parseInt(e.target.value) || 0 : e.target.value;
            this.constrain(data); this.applyStyles(document.getElementById(data.id), data);
            if (inp.type === 'range') this.refreshProps();
            this.save();
        });
    }

    updateCanvas(c) { this.canvas.style.backgroundColor = c; localStorage.setItem('sher_canv', c); }
    save() { localStorage.setItem('sher_v_final', JSON.stringify(this.elements)); }
    load() {
        const saved = localStorage.getItem('sher_v_final');
        const canv = localStorage.getItem('sher_canv');
        if (canv) { this.canvas.style.backgroundColor = canv; document.getElementById('canvas-col').value = canv; }
        if (saved) JSON.parse(saved).forEach(d => this.create(d.type, d));
    }
    clearAll() { if (confirm("Clear Project?")) { localStorage.clear(); location.reload(); } }

    // --- Export Logic ---

    exportJSON() {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(this.elements, null, 2));
        const dlAnchor = document.createElement('a');
        dlAnchor.setAttribute("href", dataStr);
        dlAnchor.setAttribute("download", "design_data.json");
        dlAnchor.click();
        dlAnchor.remove();
    }

    exportHTML() {
        const bgCol = window.getComputedStyle(this.canvas).backgroundColor;
        let elementsHtml = "";

        this.elements.forEach((data) => {
            const isText = data.type === 'text';
            const isStar = data.type === 'star';
            const style = `
        position: absolute;
        left: ${data.x}px; top: ${data.y}px;
        width: ${data.w}px; height: ${data.h}px;
        background-color: ${data.bg};
        opacity: ${data.opacity / 100};
        backdrop-filter: blur(${data.blur}px);
        transform: rotate(${data.rotate}deg);
        display: flex; align-items: center; justify-content: center;
        ${isStar ? 'clip-path: polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%);' : ''}
        ${isText ? `color: ${data.color}; font-size: ${data.fontSize}px;` : ''}
    `.replace(/\s+/g, ' ');

            elementsHtml += `<div style="${style}">${isText ? `<span>${data.text}</span>` : ''}</div>\n        `;
        });

        const blob = new Blob([fullDoc], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = "sheryians_design.html";
        document.body.appendChild(a); // This ensures it works in all browsers
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
} // Ends the DesignEditor class
const editor = new DesignEditor(); // Initializes the editor

// @purpose: Bảng vẽ mặt cắt 2D lưới mét rồi đùn thành khối 3D (Sketch -> Extrude kiểu SolidCraft.io) kèm 5 hình mẫu công nghiệp 1 chạm
import { polygonArea2D } from '../core/CadSolidSchema.js';

export const SKETCH_PRESETS = Object.freeze({
  l_bracket: {
    labelVi: 'Chữ L', labelEn: 'L-Bracket',
    pts: [{ x: -1.5, y: -1.2 }, { x: 1.5, y: -1.2 }, { x: 1.5, y: -0.3 }, { x: -0.5, y: -0.3 }, { x: -0.5, y: 1.2 }, { x: -1.5, y: 1.2 }]
  },
  u_channel: {
    labelVi: 'Chữ U', labelEn: 'U-Channel',
    pts: [{ x: -1.6, y: -1.0 }, { x: 1.6, y: -1.0 }, { x: 1.6, y: 1.0 }, { x: 0.9, y: 1.0 }, { x: 0.9, y: -0.2 }, { x: -0.9, y: -0.2 }, { x: -0.9, y: 1.0 }, { x: -1.6, y: 1.0 }]
  },
  t_beam: {
    labelVi: 'Chữ T', labelEn: 'T-Section',
    pts: [{ x: -1.6, y: 0.4 }, { x: 1.6, y: 0.4 }, { x: 1.6, y: 1.2 }, { x: -1.6, y: 1.2 }, { x: -0.45, y: 0.4 }, { x: 0.45, y: 0.4 }, { x: 0.45, y: -1.2 }, { x: -0.45, y: -1.2 }]
  },
  hex_flange: {
    labelVi: 'Mặt bích 6 cạnh', labelEn: 'Hex Flange',
    pts: Array.from({ length: 6 }, (_, i) => {
      const a = (i * Math.PI) / 3;
      return { x: +(Math.cos(a) * 1.4).toFixed(2), y: +(Math.sin(a) * 1.4).toFixed(2) };
    })
  },
  chamfer_box: {
    labelVi: 'Khung vát góc', labelEn: 'Beveled Base',
    pts: [{ x: -1.6, y: -0.7 }, { x: -1.1, y: -1.2 }, { x: 1.1, y: -1.2 }, { x: 1.6, y: -0.7 }, { x: 1.6, y: 0.7 }, { x: 1.1, y: 1.2 }, { x: -1.1, y: 1.2 }, { x: -1.6, y: 0.7 }]
  }
});

// Clean valid non-self-intersecting T-shape polygon
const CLEAN_T_PTS = [
  { x: -1.6, y: 1.2 }, { x: 1.6, y: 1.2 }, { x: 1.6, y: 0.4 },
  { x: 0.45, y: 0.4 }, { x: 0.45, y: -1.2 }, { x: -0.45, y: -1.2 },
  { x: -0.45, y: 0.4 }, { x: -1.6, y: 0.4 }
];

export function openSketchExtrudeDialog({ lang = 'vi', onCreate }) {
  const vi = lang !== 'en';
  const layer = document.createElement('div');
  layer.className = 'cad-sketch-backdrop';
  layer.innerHTML = `
    <div class="cad-sketch-dialog" role="dialog" aria-modal="true">
      <div class="cad-sketch-head">
        <strong>✏️ ${vi ? 'Vẽ Mặt Cắt 2D → Đùn Khối 3D (Sketch & Extrude)' : '2D Sketch → 3D Extrude'}</strong>
        <button type="button" class="cad-btn" data-sk="close">✕</button>
      </div>
      <div class="cad-sketch-presets">
        <span>${vi ? 'Mẫu nhanh:' : 'Quick profiles:'}</span>
        ${Object.entries(SKETCH_PRESETS).map(([id, p]) => `<button type="button" class="cad-chip" data-sk-preset="${id}">${vi ? p.labelVi : p.labelEn}</button>`).join('')}
        <button type="button" class="cad-chip" data-sk="undo-pt">↶ ${vi ? 'Xóa điểm cuối' : 'Undo pt'}</button>
        <button type="button" class="cad-chip" data-sk="clear">🗑️ ${vi ? 'Vẽ lại' : 'Clear'}</button>
      </div>
      <div class="cad-sketch-canvas-wrap">
        <canvas width="460" height="320" data-sk-canvas></canvas>
        <small>${vi ? 'Bấm trực tiếp lên lưới để chấm các đỉnh đa giác (tự bắt dính mỗi 0.2m · phạm vi 6m × 4m).' : 'Click grid to place polygon vertices (snaps 0.2m · 6m × 4m workspace).'}</small>
      </div>
      <div class="cad-sketch-controls">
        <label>${vi ? 'Tên khối:' : 'Part name:'}<input type="text" data-sk-name value="${vi ? 'Khối Đùn 2D' : 'Extruded Part'}" maxlength="40"></label>
        <label>${vi ? 'Chiều cao đùn (m):' : 'Extrude Height (m):'}<input type="number" data-sk-depth min="0.1" max="12" step="0.1" value="1.2"></label>
        <label>${vi ? 'Vát mép Bevel (m):' : 'Bevel (m):'}<input type="number" data-sk-bevel min="0" max="0.2" step="0.01" value="0.03"></label>
        <label>${vi ? 'Màu khối:' : 'Color:'}<input type="color" data-sk-color value="#f59e0b"></label>
      </div>
      <div class="cad-sketch-foot">
        <span data-sk-info></span>
        <div class="cad-sketch-actions">
          <button type="button" class="cad-btn" data-sk="close">${vi ? 'Hủy' : 'Cancel'}</button>
          <button type="button" class="cad-btn cad-btn-primary" data-sk="apply">🚀 ${vi ? 'Đùn Thành Khối 3D' : 'Extrude to 3D'}</button>
        </div>
      </div>
    </div>`;
  document.body.append(layer);

  const canvas = layer.querySelector('[data-sk-canvas]');
  const ctx = canvas.getContext('2d');
  const infoEl = layer.querySelector('[data-sk-info]');
  let pts = SKETCH_PRESETS.l_bracket.pts.map((p) => ({ ...p }));
  const scale = 64; // px per meter
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;

  const toPx = (p) => ({ x: cx + p.x * scale, y: cy - p.y * scale });
  const toWorld = (px, py) => ({
    x: +(Math.round(((px - cx) / scale) * 5) / 5).toFixed(2),
    y: +(Math.round(((cy - py) / scale) * 5) / 5).toFixed(2)
  });

  const draw = () => {
    ctx.fillStyle = '#0f131a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // Grid lines
    for (let gx = -4; gx <= 4; gx += 0.2) {
      const x = cx + gx * scale;
      const major = Math.abs(Math.round(gx) - gx) < 0.01;
      ctx.strokeStyle = major ? '#334155' : '#1e2533';
      ctx.lineWidth = major ? 1 : 0.6;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
    }
    for (let gy = -3; gy <= 3; gy += 0.2) {
      const y = cy - gy * scale;
      const major = Math.abs(Math.round(gy) - gy) < 0.01;
      ctx.strokeStyle = major ? '#334155' : '#1e2533';
      ctx.lineWidth = major ? 1 : 0.6;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
    }
    // Axes
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(canvas.width, cy); ctx.moveTo(cx, 0); ctx.lineTo(cx, canvas.height); ctx.stroke();

    if (pts.length) {
      ctx.beginPath();
      const p0 = toPx(pts[0]);
      ctx.moveTo(p0.x, p0.y);
      for (let i = 1; i < pts.length; i++) {
        const pi = toPx(pts[i]);
        ctx.lineTo(pi.x, pi.y);
      }
      if (pts.length >= 3) {
        ctx.closePath();
        ctx.fillStyle = 'rgba(245, 197, 24, 0.22)';
        ctx.fill();
      }
      ctx.strokeStyle = '#f5c518';
      ctx.lineWidth = 2;
      ctx.stroke();

      pts.forEach((p, idx) => {
        const q = toPx(p);
        ctx.fillStyle = idx === 0 ? '#38bdf8' : '#f5c518';
        ctx.beginPath(); ctx.arc(q.x, q.y, 4.5, 0, Math.PI * 2); ctx.fill();
      });
    }
    const area = polygonArea2D(pts);
    infoEl.textContent = pts.length >= 3
      ? `${pts.length} ${vi ? 'đỉnh' : 'pts'} · ${vi ? 'Diện tích mặt cắt' : 'Section area'}: ${area.toFixed(2)} m²`
      : (vi ? 'Chấm ít nhất 3 đỉnh để khép kín hình.' : 'Place at least 3 vertices to close profile.');
  };

  canvas.addEventListener('click', (e) => {
    if (pts.length >= 28) return;
    const rect = canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const py = ((e.clientY - rect.top) / rect.height) * canvas.height;
    pts.push(toWorld(px, py));
    draw();
  });

  const close = () => layer.remove();
  layer.addEventListener('click', (e) => {
    if (e.target === layer) { close(); return; }
    const presetBtn = e.target.closest('[data-sk-preset]');
    if (presetBtn) {
      const id = presetBtn.dataset.skPreset;
      pts = (id === 't_beam' ? CLEAN_T_PTS : (SKETCH_PRESETS[id]?.pts || [])).map((p) => ({ ...p }));
      draw();
      return;
    }
    const act = e.target.closest('[data-sk]')?.dataset?.sk;
    if (act === 'close') close();
    else if (act === 'clear') { pts = []; draw(); }
    else if (act === 'undo-pt') { pts.pop(); draw(); }
    else if (act === 'apply') {
      if (pts.length < 3) return;
      const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
      const l = Math.max(0.3, +(Math.max(...xs) - Math.min(...xs)).toFixed(2));
      const w = Math.max(0.3, +(Math.max(...ys) - Math.min(...ys)).toFixed(2));
      const depth = Math.max(0.1, Number(layer.querySelector('[data-sk-depth]')?.value) || 1.2);
      const bevel = Math.max(0, Number(layer.querySelector('[data-sk-bevel]')?.value) || 0.03);
      const color = layer.querySelector('[data-sk-color]')?.value || '#f59e0b';
      const name = layer.querySelector('[data-sk-name]')?.value?.trim() || 'Extruded Part';
      onCreate?.({
        shape: 'extrude_2d', name, dims: { l, w, h: depth }, depth, bevel, color,
        profile2d: pts, pos: { x: 0, y: +(depth * 0.5).toFixed(3), z: 0 }
      });
      close();
    }
  });

  draw();
  return { dispose: close };
}

// @purpose: Dựng các khung HTML (Thanh công cụ, Kho hình khối, Cây chi tiết, Bảng thuộc tính & Tai cẩu) cho Visual 3D CAD Studio
import { CAD_MATERIALS, CAD_SHAPE_CATALOG } from '../core/CadSolidSchema.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const MAT_LABELS = {
  painted_steel: { vi: 'Thép sơn', en: 'Painted Steel' },
  stainless: { vi: 'Inox bóng', en: 'Stainless Steel' },
  aluminum: { vi: 'Nhôm phay', en: 'Machined Aluminum' },
  wood: { vi: 'Gỗ kiện', en: 'Timber Wood' },
  concrete: { vi: 'Bê tông', en: 'Concrete' },
  rubber: { vi: 'Cao su đệm', en: 'Rubber Pad' }
};

export function renderCadStudioShellHtml({ def, lang = 'vi', canSaveCloud = false }) {
  const vi = lang !== 'en';
  return `<div class="cad-studio-shell" role="dialog" aria-modal="true" aria-label="SafeLift3D Visual 3D CAD Studio">
    <div class="cad-topbar">
      <div class="cad-topbar-left">
        <strong style="color:#f5c518;font-size:13px">🧱 ${vi ? 'XƯỞNG THIẾT KẾ 3D CAD' : 'VISUAL 3D CAD STUDIO'}</strong>
        <input class="cad-title-input" data-cad-name value="${esc(def.name)}" maxlength="80" placeholder="${vi ? 'Tên kiện hàng 3D...' : '3D cargo name...'}">
        <label class="cad-weight-pill" title="${vi ? 'Tổng tải trọng toàn bộ kiện hàng (tấn) — tự phân bổ trọng tâm CoG theo thể tích khối' : 'Total cargo weight (tonnes) — CoG auto-computed by volume'}">
          ⚖️ ${vi ? 'Tổng tải:' : 'Total Load:'}
          <input type="number" data-cad-total-weight min="0.2" max="500" step="0.5" value="${def.totalWeightT}"> t
        </label>
      </div>
      <div class="cad-topbar-right">
        <select class="cad-select" data-cad-export aria-label="Export 3D">
          <option value="">📥 ${vi ? 'Xuất File 3D...' : 'Export 3D...'}</option>
          <option value="glb">📦 .GLB (3D Chuẩn Web/Blender)</option>
          <option value="obj">📐 .OBJ (AutoCAD / SolidWorks)</option>
          <option value="stl">🖨️ .STL (In 3D / CAD Mesh)</option>
        </select>
        ${canSaveCloud ? `<button type="button" class="cad-btn" data-cad-act="save-cloud">💾 ${vi ? 'Lưu Kho 3D' : 'Save Cloud'}</button>` : ''}
        <button type="button" class="cad-btn cad-btn-primary" data-cad-act="apply-3d">🚀 ${vi ? 'Đưa Thẳng Lên Cẩu 3D' : 'Mount to 3D Crane'}</button>
        <button type="button" class="cad-btn" data-cad-act="close" title="Esc">✕</button>
      </div>
    </div>
    <div class="cad-toolbar">
      <div class="cad-tool-group">
        <button type="button" class="cad-btn is-active" data-gizmo="translate" title="W">✥ ${vi ? 'Di chuyển (W)' : 'Move (W)'}</button>
        <button type="button" class="cad-btn" data-gizmo="rotate" title="E">↻ ${vi ? 'Xoay (E)' : 'Rotate (E)'}</button>
        <button type="button" class="cad-btn" data-gizmo="scale" title="R">⤢ ${vi ? 'Co giãn (R)' : 'Scale (R)'}</button>
        <button type="button" class="cad-btn" data-tool="padeye" title="P">🪝 ${vi ? 'Bấm Gắn Tai Cẩu (P)' : 'Click Padeye (P)'}</button>
        <button type="button" class="cad-btn" data-cad-act="sketch-2d">✏️ ${vi ? 'Vẽ 2D → Đùn 3D' : '2D Sketch → Extrude'}</button>
        <button type="button" class="cad-btn cad-btn-pro" data-cad-act="boolean-pro">✂️ ${vi ? 'Cắt / Đục Lỗ (PRO)' : 'Boolean Cut (PRO)'}</button>
      </div>
      <div class="cad-tool-group">
        <button type="button" class="cad-btn" data-cad-act="undo" disabled>↶ Undo</button>
        <button type="button" class="cad-btn" data-cad-act="redo" disabled>↷ Redo</button>
        <select class="cad-select" data-cad-snap title="${vi ? 'Bắt dính lưới' : 'Grid snap'}">
          <option value="0.1" selected>🧲 Snap 0.1m</option>
          <option value="0.25">🧲 Snap 0.25m</option>
          <option value="0.5">🧲 Snap 0.5m</option>
          <option value="0">${vi ? 'Tự do (0m)' : 'Free (0m)'}</option>
        </select>
        <button type="button" class="cad-btn" data-cad-act="toggle-xray">👁️ X-Ray CoG</button>
      </div>
    </div>
    <div class="cad-body">
      <aside class="cad-side cad-side-left" data-cad-left></aside>
      <section class="cad-viewport-col">
        <div class="cad-view-hud-top">
          <div class="cad-hud-badge" data-cad-stats>—</div>
          <div class="cad-tool-group">
            ${['3d', 'top', 'front', 'right', 'iso'].map((v) => `<button type="button" class="cad-btn" style="padding:4px 8px;font-size:11px" data-cad-view="${v}">${v.toUpperCase()}</button>`).join('')}
          </div>
        </div>
        <div class="cad-viewport-canvas" data-cad-viewport></div>
        <div class="cad-view-hud-bot">
          <div class="cad-hud-badge" data-cad-hint>${vi ? 'Mẹo: Bấm chọn khối rồi kéo mũi tên 3D trực tiếp · Kéo chuột phải xoay góc nhìn' : 'Tip: Click any block and drag 3D arrows directly · Drag to orbit'}</div>
        </div>
        <div class="cad-toast" data-cad-toast hidden></div>
      </section>
      <aside class="cad-side cad-side-right" data-cad-right></aside>
    </div>
  </div>`;
}

export function renderCadLeftSidebarHtml({ def, selectedId, attachShape, lang = 'vi' }) {
  const vi = lang !== 'en';
  const shapesHtml = CAD_SHAPE_CATALOG.map((s) => `
    <button type="button" class="cad-shape-btn ${attachShape === s.id ? 'is-active' : ''}" data-add-shape="${s.id}" title="${vi ? 'Bấm để thêm (hoặc bật Dính mặt để bấm thả lên khối)' : 'Click to add'}">
      <span>${s.icon}</span><span>${esc(vi ? s.labelVi : s.labelEn)}</span>
    </button>`).join('');

  const treeHtml = def.blocks.map((b) => `
    <div class="cad-tree-row ${b.id === selectedId ? 'is-selected' : ''}" data-select-id="${esc(b.id)}">
      <div style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
        <span style="display:inline-block;width:9px;height:9px;border-radius:3px;background:${esc(b.color)};margin-right:5px"></span>
        <strong>${esc(b.name)}</strong>
        <small> · ${b.dims.l}×${b.dims.w}×${b.dims.h}m</small>
      </div>
      <div class="cad-tree-actions">
        <button type="button" data-part-vis="${esc(b.id)}" title="${vi ? 'Ẩn/Hiện' : 'Hide/Show'}">${b.visible ? '👁️' : '🚫'}</button>
        <button type="button" data-part-dup="${esc(b.id)}" title="${vi ? 'Nhân bản' : 'Duplicate'}">⧉</button>
        <button type="button" data-part-del="${esc(b.id)}" title="${vi ? 'Xóa' : 'Delete'}">✕</button>
      </div>
    </div>`).join('');

  return `
    <div>
      <div class="cad-sec-title">${vi ? '1. Thêm Hình Khối (1 Chạm)' : '1. Add 3D Primitives'}</div>
      <div class="cad-shape-grid">${shapesHtml}</div>
      <div class="cad-chip-row" style="margin-top:8px">
        <button type="button" class="cad-chip ${attachShape ? 'is-active' : ''}" data-cad-act="toggle-attach" style="${attachShape ? 'border-color:#f5c518;color:#fde047' : ''}">
          🧲 ${attachShape ? (vi ? 'Đang Dính Mặt (Bấm lên khối)' : 'Face-Attach ON (Click mesh)') : (vi ? 'Bật Thả Dính Mặt Khối' : 'Face-Attach Mode')}
        </button>
      </div>
    </div>
    <div>
      <div class="cad-sec-title">${vi ? '2. Mẫu Công Nghiệp Khởi Điểm' : '2. Industrial Starters'}</div>
      <div class="cad-chip-row">
        <button type="button" class="cad-chip" data-preset="pump_skid">⚙️ ${vi ? 'Skid Bơm' : 'Pump Skid'}</button>
        <button type="button" class="cad-chip" data-preset="transformer">⚡ ${vi ? 'Máy Biến Áp' : 'Transformer'}</button>
        <button type="button" class="cad-chip" data-preset="vessel">🛢️ ${vi ? 'Bồn Ngang' : 'Vessel'}</button>
      </div>
    </div>
    <div>
      <div class="cad-sec-title">${vi ? `3. Cây Chi Tiết (${def.blocks.length} khối)` : `3. Feature Tree (${def.blocks.length})`}</div>
      <div class="cad-tree">${treeHtml}</div>
    </div>`;
}

export function renderCadRightInspectorHtml({ def, selectedId, lang = 'vi' }) {
  const vi = lang !== 'en';
  const b = def.blocks.find((item) => item.id === selectedId);
  const blockHtml = b ? `
    <div>
      <div class="cad-sec-title">${vi ? 'Thuộc Tính Khối Đang Chọn' : 'Selected Part Inspector'}</div>
      <div class="cad-field" style="margin-bottom:6px">${vi ? 'Tên chi tiết' : 'Name'}<input type="text" data-prop="name" value="${esc(b.name)}" maxlength="48"></div>
      <div class="cad-prop-grid" style="margin-bottom:6px">
        <label class="cad-field">${vi ? 'Dài L (m)' : 'Len L'}<input type="number" step="0.05" min="0.1" max="30" data-prop="dims.l" value="${b.dims.l}"></label>
        <label class="cad-field">${vi ? 'Rộng W (m)' : 'Wid W'}<input type="number" step="0.05" min="0.1" max="15" data-prop="dims.w" value="${b.dims.w}"></label>
        <label class="cad-field">${vi ? 'Cao H (m)' : 'Hgt H'}<input type="number" step="0.05" min="0.1" max="15" data-prop="dims.h" value="${b.dims.h}"></label>
      </div>
      <div class="cad-prop-grid" style="margin-bottom:6px">
        <label class="cad-field">X (m)<input type="number" step="0.05" data-prop="pos.x" value="${b.pos.x}"></label>
        <label class="cad-field">Y (m)<input type="number" step="0.05" data-prop="pos.y" value="${b.pos.y}"></label>
        <label class="cad-field">Z (m)<input type="number" step="0.05" data-prop="pos.z" value="${b.pos.z}"></label>
      </div>
      <div class="cad-prop-grid" style="margin-bottom:8px">
        <label class="cad-field">Rot X°<input type="number" step="5" data-prop="rotDeg.x" value="${b.rotDeg.x}"></label>
        <label class="cad-field">Rot Y°<input type="number" step="5" data-prop="rotDeg.y" value="${b.rotDeg.y}"></label>
        <label class="cad-field">Rot Z°<input type="number" step="5" data-prop="rotDeg.z" value="${b.rotDeg.z}"></label>
      </div>
      <div style="display:grid;grid-template-columns:1fr 56px;gap:6px;margin-bottom:8px">
        <label class="cad-field">${vi ? 'Chất liệu bề mặt' : 'Material'}<select data-prop="material">${CAD_MATERIALS.map((m) => `<option value="${m}" ${b.material === m ? 'selected' : ''}>${esc(MAT_LABELS[m]?.[lang] || m)}</option>`).join('')}</select></label>
        <label class="cad-field">${vi ? 'Màu' : 'Color'}<input type="color" data-prop="color" value="${esc(b.color)}" style="height:31px;padding:2px"></label>
      </div>
      <div style="display:grid;grid-template-columns:1fr 78px;gap:6px;margin-bottom:8px">
        <label class="cad-field">💥 ${vi ? 'Độ bền va chạm' : 'Strength Grade'}<select data-prop="structuralGrade">
          <option value="structural" ${b.structuralGrade === 'structural' ? 'selected' : ''}>🟢 ${vi ? 'Chịu lực chính' : 'Structural'}</option>
          <option value="medium_frame" ${b.structuralGrade === 'medium_frame' ? 'selected' : ''}>🟡 ${vi ? 'Khung phụ' : 'Sec. Frame'}</option>
          <option value="thin_shell" ${b.structuralGrade === 'thin_shell' ? 'selected' : ''}>🟠 ${vi ? 'Vỏ mỏng (Móp)' : 'Thin Shell'}</option>
          <option value="fragile" ${b.structuralGrade === 'fragile' ? 'selected' : ''}>🔴 ${vi ? 'Dễ gãy (Rời)' : 'Fragile'}</option>
        </select></label>
        <label class="cad-field">${vi ? 'Ngưỡng (T)' : 'Limit (T)'}<input type="number" step="0.02" min="0.02" max="500" data-prop="breakForceT" value="${b.breakForceT ?? 60}"></label>
      </div>
      <div class="cad-chip-row">
        <button type="button" class="cad-chip" data-cad-act="snap-floor">⬇ ${vi ? 'Đặt sát sàn' : 'Snap Floor'}</button>
        <button type="button" class="cad-chip" data-cad-act="mirror-x">↔ ${vi ? 'Đối xứng X' : 'Mirror X'}</button>
        <button type="button" class="cad-chip" data-cad-act="mirror-z">↕ ${vi ? 'Đối xứng Z' : 'Mirror Z'}</button>
        <button type="button" class="cad-chip" data-cad-act="dup-sel">⧉ ${vi ? 'Nhân bản' : 'Duplicate'}</button>
        <button type="button" class="cad-chip" style="border-color:#ef4444;color:#fecaca" data-cad-act="del-sel">🗑️ ${vi ? 'Xóa khối' : 'Delete'}</button>
      </div>
    </div>` : `<div style="font-size:12px;color:#94a3b8">${vi ? 'Bấm chọn 1 khối trên màn hình 3D hoặc ở Cây chi tiết để chỉnh kích thước, xoay, màu sắc.' : 'Click a 3D part to inspect or transform.'}</div>`;

  const padeyesHtml = def.padeyes.map((p, idx) => `
    <div class="cad-tree-row">
      <span>🪝 <strong>${esc(p.label)}</strong> <small>(${p.pos.x}, ${p.pos.y}, ${p.pos.z})</small></span>
      <button type="button" style="background:none;border:none;color:#f87171;cursor:pointer" data-del-padeye="${idx}">✕</button>
    </div>`).join('');

  return `${blockHtml}
    <div style="border-top:1px solid #252c3b;padding-top:10px">
      <div class="cad-sec-title">🪝 ${vi ? `Tai Cẩu / Điểm Nâng (${def.padeyes.length})` : `Lifting Padeyes (${def.padeyes.length})`}</div>
      <div class="cad-chip-row" style="margin-bottom:8px">
        <button type="button" class="cad-chip" data-cad-act="padeyes-top">⚡ ${vi ? '4 Góc Đỉnh' : '4 Top Corners'}</button>
        <button type="button" class="cad-chip" data-cad-act="padeyes-bot">⚡ ${vi ? '4 Góc Đáy' : '4 Base Corners'}</button>
        <button type="button" class="cad-chip" data-tool="padeye">🎯 ${vi ? 'Bấm Gắn Tay' : 'Click Surface'}</button>
      </div>
      <div class="cad-tree">${padeyesHtml || `<small style="color:#94a3b8">${vi ? 'Chưa có tai cẩu — bấm nút trên để tự gắn.' : 'No padeyes yet.'}</small>`}</div>
    </div>`;
}

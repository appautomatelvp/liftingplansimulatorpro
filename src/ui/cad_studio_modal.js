// @purpose: Điều khiển cửa sổ toàn màn hình Visual 3D CAD Studio (kết nối Viewport Gizmo, Sketch 2D Extrude, Undo/Redo, khóa Pro Boolean CMS, xuất .GLB/.OBJ/.STL, Lưu Cloud & Đưa thẳng lên Cẩu 3D)
import * as THREE from 'three';
import {
  CAD_SHAPE_CATALOG, autoGenerateFourCornerPadeyes, buildCadStarterPreset,
  createCadHistory, duplicateCadBlock, mirrorCadBlock, normalizeCadBlock,
  normalizeCadSolidDef, snapCadBlockToFloor
} from '../core/CadSolidSchema.js';
import { exportCadAssemblyFile } from '../graphics/CadViewportBuilder.js';
import { createCadStudioViewport } from './cad_studio_viewport.js';
import { openSketchExtrudeDialog } from './cad_sketch_extrude.js';
import { renderCadLeftSidebarHtml, renderCadRightInspectorHtml, renderCadStudioShellHtml } from './cad_studio_panels.js';
import { openDeveloperContact } from '../saas/contact_dialog.js';

export function openVisualCadStudioModal({
  initialDef = null, existingId = null, lang = 'vi', onApplyTo3D, onSaveToCloud
} = {}) {
  document.getElementById('safelift-cad-studio-backdrop')?.remove();
  const vi = lang !== 'en';
  let def = initialDef ? normalizeCadSolidDef(initialDef) : buildCadStarterPreset('pump_skid');
  if (!def.padeyes.length) def = autoGenerateFourCornerPadeyes(def, 'top');
  let selectedId = def.blocks[0]?.id || null;
  let attachShape = null;
  let toolMode = 'select';
  let xray = false;
  const history = createCadHistory(def, 50);

  const backdrop = document.createElement('div');
  backdrop.id = 'safelift-cad-studio-backdrop';
  backdrop.className = 'cad-studio-backdrop';
  backdrop.innerHTML = renderCadStudioShellHtml({ def, lang, canSaveCloud: typeof onSaveToCloud === 'function' });
  document.body.append(backdrop);

  const leftEl = backdrop.querySelector('[data-cad-left]');
  const rightEl = backdrop.querySelector('[data-cad-right]');
  const statsEl = backdrop.querySelector('[data-cad-stats]');
  const hintEl = backdrop.querySelector('[data-cad-hint]');
  const toastEl = backdrop.querySelector('[data-cad-toast]');
  const undoBtn = backdrop.querySelector('[data-cad-act="undo"]');
  const redoBtn = backdrop.querySelector('[data-cad-act="redo"]');
  let toastTimer = null;

  const toast = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, 2600);
  };

  const viewport = createCadStudioViewport(backdrop.querySelector('[data-cad-viewport]'), {
    onSelect: (id) => { selectedId = id; syncAll(false); },
    onBlockTransformCommit: (id, patch) => {
      def = normalizeCadSolidDef({
        ...def,
        blocks: def.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b))
      });
      commitAndSync();
    },
    onSurfaceClick: ({ mode, point, normal }) => {
      if (mode === 'padeye') {
        if (def.padeyes.length >= 12) { toast(vi ? 'Tối đa 12 tai cẩu.' : 'Max 12 padeyes.'); return; }
        const n = def.padeyes.length + 1;
        def = normalizeCadSolidDef({
          ...def,
          padeyes: [...def.padeyes, { id: `lp_${Date.now().toString(36).slice(-4)}`, label: `LP${n}`, pos: point, normal }]
        });
        toast(`🪝 ${vi ? `Đã hàn tai cẩu LP${n} lên bề mặt` : `Welded LP${n} on surface`}`);
        commitAndSync();
      } else if (mode === 'attach' && attachShape) {
        const tpl = CAD_SHAPE_CATALOG.find((s) => s.id === attachShape) || CAD_SHAPE_CATALOG[0];
        const half = { x: tpl.dims.l * 0.5, y: tpl.dims.h * 0.5, z: tpl.dims.w * 0.5 };
        const pos = {
          x: +(point.x + normal.x * half.x).toFixed(3),
          y: +Math.max(half.y, point.y + normal.y * half.y).toFixed(3),
          z: +(point.z + normal.z * half.z).toFixed(3)
        };
        const part = normalizeCadBlock({
          id: `part_${Date.now().toString(36).slice(-4)}`,
          name: vi ? tpl.labelVi : tpl.labelEn,
          shape: tpl.id, dims: { ...tpl.dims }, color: tpl.color, pos
        }, def.blocks.length);
        def = normalizeCadSolidDef({ ...def, blocks: [...def.blocks, part] });
        selectedId = part.id;
        toast(`🧲 ${vi ? 'Đã gắn dính khối vào mặt phẳng' : 'Attached block onto surface'}`);
        commitAndSync();
      }
    }
  });

  const syncAll = (pushHist = false) => {
    if (pushHist) history.push(def);
    const stats = viewport.syncDef(def, selectedId);
    if (statsEl) {
      statsEl.textContent = `${stats.L}×${stats.W}×${stats.H} m · ${stats.totalMassT} t · CoG (${stats.cogX}, ${stats.cogY}, ${stats.cogZ}) · ${stats.lugCount} LP`;
    }
    if (undoBtn) undoBtn.disabled = !history.canUndo();
    if (redoBtn) redoBtn.disabled = !history.canRedo();
    const nameIn = backdrop.querySelector('[data-cad-name]');
    if (nameIn && document.activeElement !== nameIn) nameIn.value = def.name;
    const wtIn = backdrop.querySelector('[data-cad-total-weight]');
    if (wtIn && document.activeElement !== wtIn) wtIn.value = String(def.totalWeightT);
    leftEl.innerHTML = renderCadLeftSidebarHtml({ def, selectedId, attachShape, lang });
    rightEl.innerHTML = renderCadRightInspectorHtml({ def, selectedId, lang });
  };
  const commitAndSync = () => syncAll(true);

  const setTool = (nextTool, gizmoMode = null) => {
    toolMode = nextTool;
    if (nextTool !== 'attach') attachShape = null;
    viewport.setToolMode(nextTool);
    if (gizmoMode) viewport.setGizmoMode(gizmoMode);
    backdrop.querySelectorAll('[data-gizmo]').forEach((b) => b.classList.toggle('is-active', nextTool === 'select' && b.dataset.gizmo === gizmoMode));
    backdrop.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('is-active', b.dataset.tool === nextTool));
    if (hintEl) {
      hintEl.textContent = nextTool === 'padeye'
        ? (vi ? '🎯 Đang ở chế độ Hàn Tai Cẩu: Bấm thẳng chuột lên bất kỳ mặt nào của kiện hàng 3D!' : '🎯 Padeye Mode: Click directly on any 3D surface to weld a lifting lug!')
        : (nextTool === 'attach'
          ? (vi ? '🧲 Đang ở chế độ Thả Dính Mặt: Bấm vào mặt bên hoặc nóc khối có sẵn để gắn khít 0mm!' : '🧲 Face-Attach Mode: Click any existing face to attach flush!')
          : (vi ? 'Mẹo: Bấm chọn khối rồi kéo mũi tên 3D trực tiếp · Phím tắt: W / E / R / P · Ctrl+Z' : 'Tip: Click any block and drag 3D arrows · Keys: W / E / R / P · Ctrl+Z'));
    }
    syncAll(false);
  };

  const addShapeNow = (shapeId) => {
    if (toolMode === 'attach') { attachShape = shapeId; syncAll(false); return; }
    if (def.blocks.length >= 40) { toast(vi ? 'Tối đa 40 khối.' : 'Max 40 blocks.'); return; }
    const tpl = CAD_SHAPE_CATALOG.find((s) => s.id === shapeId) || CAD_SHAPE_CATALOG[0];
    const part = normalizeCadBlock({
      id: `part_${Date.now().toString(36).slice(-4)}`,
      name: vi ? tpl.labelVi : tpl.labelEn,
      shape: tpl.id, dims: { ...tpl.dims }, color: tpl.color,
      pos: { x: +(def.blocks.length % 3 * 0.4).toFixed(2), y: +(tpl.dims.h * 0.5).toFixed(3), z: 0 }
    }, def.blocks.length);
    def = normalizeCadSolidDef({ ...def, blocks: [...def.blocks, part] });
    selectedId = part.id;
    commitAndSync();
  };

  const close = () => {
    clearTimeout(toastTimer);
    document.removeEventListener('keydown', onKey);
    viewport.dispose();
    backdrop.remove();
  };

  const onKey = (e) => {
    if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (k === 'escape') { close(); return; }
    if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); const u = history.undo(); if (u) { def = u; syncAll(false); } }
    else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); const r = history.redo(); if (r) { def = r; syncAll(false); } }
    else if ((e.ctrlKey || e.metaKey) && k === 'd' && selectedId) { e.preventDefault(); def = duplicateCadBlock(def, selectedId); selectedId = def.blocks[def.blocks.length - 1].id; commitAndSync(); }
    else if (k === 'w') setTool('select', 'translate');
    else if (k === 'e') setTool('select', 'rotate');
    else if (k === 'r') setTool('select', 'scale');
    else if (k === 'p') setTool(toolMode === 'padeye' ? 'select' : 'padeye', 'translate');
  };
  document.addEventListener('keydown', onKey);

  backdrop.addEventListener('click', async (e) => {
    const giz = e.target.closest('[data-gizmo]');
    if (giz) { setTool('select', giz.dataset.gizmo); return; }
    const tl = e.target.closest('[data-tool]');
    if (tl) { setTool(toolMode === tl.dataset.tool ? 'select' : tl.dataset.tool, 'translate'); return; }
    const viewBtn = e.target.closest('[data-cad-view]');
    if (viewBtn) { viewport.setViewPreset(viewBtn.dataset.cadView); return; }
    const addBtn = e.target.closest('[data-add-shape]');
    if (addBtn) { addShapeNow(addBtn.dataset.addShape); return; }
    const presetBtn = e.target.closest('[data-preset]');
    if (presetBtn) { def = buildCadStarterPreset(presetBtn.dataset.preset); selectedId = def.blocks[0]?.id || null; commitAndSync(); return; }

    const visId = e.target.closest('[data-part-vis]')?.dataset?.partVis;
    if (visId) { def = normalizeCadSolidDef({ ...def, blocks: def.blocks.map((b) => (b.id === visId ? { ...b, visible: !b.visible } : b)) }); commitAndSync(); return; }
    const dupId = e.target.closest('[data-part-dup]')?.dataset?.partDup;
    if (dupId) { def = duplicateCadBlock(def, dupId); selectedId = def.blocks[def.blocks.length - 1].id; commitAndSync(); return; }
    const delId = e.target.closest('[data-part-del]')?.dataset?.partDel;
    if (delId && def.blocks.length > 1) { def = normalizeCadSolidDef({ ...def, blocks: def.blocks.filter((b) => b.id !== delId) }); selectedId = def.blocks[0]?.id || null; commitAndSync(); return; }
    const selRow = e.target.closest('[data-select-id]');
    if (selRow) { selectedId = selRow.dataset.selectId; syncAll(false); return; }
    const delPad = e.target.closest('[data-del-padeye]')?.dataset?.delPadeye;
    if (delPad != null) { def = normalizeCadSolidDef({ ...def, padeyes: def.padeyes.filter((_, i) => i !== Number(delPad)) }); commitAndSync(); return; }

    const act = e.target.closest('[data-cad-act]')?.dataset?.cadAct;
    if (!act) return;
    if (act === 'close') close();
    else if (act === 'undo') { const u = history.undo(); if (u) { def = u; syncAll(false); } }
    else if (act === 'redo') { const r = history.redo(); if (r) { def = r; syncAll(false); } }
    else if (act === 'toggle-xray') { xray = !xray; viewport.setXray(xray); e.target.closest('[data-cad-act]')?.classList.toggle('is-active', xray); }
    else if (act === 'toggle-attach') {
      if (attachShape) { setTool('select', 'translate'); }
      else { attachShape = 'box'; setTool('attach'); }
    } else if (act === 'sketch-2d') {
      openSketchExtrudeDialog({
        lang,
        onCreate: (partRaw) => {
          const part = normalizeCadBlock({ ...partRaw, id: `ext_${Date.now().toString(36).slice(-4)}` }, def.blocks.length);
          def = normalizeCadSolidDef({ ...def, blocks: [...def.blocks, part] });
          selectedId = part.id;
          toast(`✏️ ${vi ? 'Đã đùn khối 3D từ bản vẽ 2D!' : 'Extruded 3D solid from 2D sketch!'}`);
          commitAndSync();
        }
      });
    } else if (act === 'boolean-pro') {
      const ent = window.SafeLift?.saas?.entitlements;
      const st = ent?.features?.cadBooleanPro || 'tier_locked';
      if (st !== 'active') {
        toast(`🔒 ${vi ? 'Cắt / Đục lỗ Boolean CSG là tính năng phiên bản PRO — liên hệ nâng cấp!' : 'Boolean CSG Cut/Hollow is a PRO feature!'}`);
        openDeveloperContact({ category: 'enterprise', subject: 'SafeLift3D PRO — 3D CAD Boolean Cut / Hollow' });
      } else {
        toast(`✨ ${vi ? 'Tài khoản PRO đã mở quyền Boolean CSG — đang cập nhật bộ cắt khối!' : 'PRO Boolean CSG entitlement active!'}`);
      }
    } else if (act === 'snap-floor' && selectedId) { def = snapCadBlockToFloor(def, selectedId); commitAndSync(); }
    else if (act === 'mirror-x' && selectedId) { def = mirrorCadBlock(def, selectedId, 'x'); commitAndSync(); }
    else if (act === 'mirror-z' && selectedId) { def = mirrorCadBlock(def, selectedId, 'z'); commitAndSync(); }
    else if (act === 'dup-sel' && selectedId) { def = duplicateCadBlock(def, selectedId); selectedId = def.blocks[def.blocks.length - 1].id; commitAndSync(); }
    else if (act === 'del-sel' && selectedId && def.blocks.length > 1) { def = normalizeCadSolidDef({ ...def, blocks: def.blocks.filter((b) => b.id !== selectedId) }); selectedId = def.blocks[0]?.id || null; commitAndSync(); }
    else if (act === 'padeyes-top') { def = autoGenerateFourCornerPadeyes(def, 'top'); commitAndSync(); }
    else if (act === 'padeyes-bot') { def = autoGenerateFourCornerPadeyes(def, 'bottom'); commitAndSync(); }
    else if (act === 'save-cloud' && typeof onSaveToCloud === 'function') {
      try { await onSaveToCloud(def, existingId); toast(`💾 ${vi ? 'Đã lưu vào Kho 3D Cloud!' : 'Saved to 3D Cloud Vault!'}`); }
      catch (err) { console.error('❌ [CAD_STUDIO - saveCloud]: Lỗi lưu kho 3D', err); toast(`❌ ${err?.message || 'Save failed'}`); }
    } else if (act === 'apply-3d') {
      if (!def.padeyes.length) def = autoGenerateFourCornerPadeyes(def, 'top');
      onApplyTo3D?.(def);
      close();
    }
  });

  backdrop.addEventListener('change', async (e) => {
    if (e.target.matches('[data-cad-name]')) { def = normalizeCadSolidDef({ ...def, name: e.target.value }); commitAndSync(); return; }
    if (e.target.matches('[data-cad-total-weight]')) { def = normalizeCadSolidDef({ ...def, totalWeightT: Number(e.target.value) }); commitAndSync(); return; }
    if (e.target.matches('[data-cad-snap]')) { viewport.setSnap(Number(e.target.value)); return; }
    if (e.target.matches('[data-cad-export]')) {
      const fmt = e.target.value; e.target.value = '';
      if (!fmt) return;
      try {
        const { blob, filename } = await exportCadAssemblyFile(THREE, def, fmt);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        toast(`📥 ${vi ? `Đã xuất file ${filename}` : `Exported ${filename}`}`);
      } catch (err) { console.error('❌ [CAD_STUDIO - export]: Lỗi xuất file 3D', err); toast('❌ Export failed'); }
      return;
    }
    const prop = e.target.dataset?.prop;
    if (prop && selectedId) {
      const val = e.target.type === 'number' ? Number(e.target.value) : e.target.value;
      def = normalizeCadSolidDef({
        ...def,
        blocks: def.blocks.map((b) => {
          if (b.id !== selectedId) return b;
          const next = { ...b, dims: { ...b.dims }, pos: { ...b.pos }, rotDeg: { ...b.rotDeg } };
          if (prop.includes('.')) { const [g, k] = prop.split('.'); next[g][k] = val; }
          else {
            next[prop] = val;
            if (prop === 'structuralGrade') {
              next.breakForceT = val === 'fragile' ? 0.12 : (val === 'thin_shell' ? 1.2 : (val === 'medium_frame' ? 5.0 : 60));
            }
          }
          return next;
        })
      });
      commitAndSync();
    }
  });

  syncAll(false);
  return { dispose: close };
}

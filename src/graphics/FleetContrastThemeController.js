// @purpose: Bộ điều khiển đổi màu tương phản tức thì 0ms (0 rebuild) cho 4 nhóm độc lập (Container WCAG 2.1, Ngáng/Dầm, Đầu kéo/Moóc, Cáp/Ma ní) + Subtle Edges & Studio Neutral
import * as THREE from 'three';
import { applyContainerPaintAndContrast } from './ContainerPaintAndContrast.js';
import { pickAutoContrastContainerHex } from './SmartContainerColorPolicy.js';
import { resolveIsoSpecFromState } from '../core/IsoContainerCatalog.js';

export const CONTRAST_STORAGE_KEY = 'safelift_contrast_theme_v1';

export const CONTRAST_COLOR_GROUPS = Object.freeze({
  container: Object.freeze([
    { id: 'oxide', hex: '#9E2A22', vi: 'Đỏ Oxit', en: 'Oxide Red' },
    { id: 'navy', hex: '#1C4E80', vi: 'Xanh Hải Quân', en: 'Marine Navy' },
    { id: 'forest', hex: '#135D47', vi: 'Xanh Rừng', en: 'Forest Green' },
    { id: 'orange', hex: '#C45B12', vi: 'Cam An Toàn', en: 'Safety Orange' },
    { id: 'yellow', hex: '#D9930A', vi: 'Vàng Công Nghiệp', en: 'Industrial Yellow' },
    { id: 'steel', hex: '#475569', vi: 'Xám Thép', en: 'Steel Grey' }
  ]),
  spreader: Object.freeze([
    { id: 'ind_yellow', hex: '#E69E0C', vi: 'Vàng Công Nghiệp', en: 'Industrial Yellow' },
    { id: 'safety_orange', hex: '#EA580C', vi: 'Cam An Toàn', en: 'Safety Orange' },
    { id: 'safety_red', hex: '#DC2626', vi: 'Đỏ An Toàn', en: 'Safety Red' },
    { id: 'ind_blue', hex: '#0284C7', vi: 'Xanh Công Nghiệp', en: 'Industrial Blue' }
  ]),
  vehicle: Object.freeze([
    { id: 'deep_navy', hex: '#1E3A8A', vi: 'Xanh Dương Đậm', en: 'Deep Navy' },
    { id: 'ind_white', hex: '#E2E8F0', vi: 'Trắng Công Nghiệp', en: 'Industrial White' },
    { id: 'oxide_red', hex: '#991B1B', vi: 'Đỏ Oxit', en: 'Oxide Red' },
    { id: 'ind_gold', hex: '#CA8A04', vi: 'Vàng Công Nghiệp', en: 'Industrial Yellow' },
    { id: 'dark_slate', hex: '#334155', vi: 'Xám Đậm', en: 'Dark Slate' }
  ]),
  rigging: Object.freeze([
    { id: 'galv_bright', hex: '#CBD5E1', vi: 'Thép Mạ Kẽm Sáng', en: 'Bright Galvanized' },
    { id: 'warn_red', hex: '#DC2626', vi: 'Đỏ Cảnh Báo', en: 'Warning Red' },
    { id: 'hi_orange', hex: '#F97316', vi: 'Cam Nổi', en: 'Hi-Vis Orange' },
    { id: 'hi_yellow', hex: '#EAB308', vi: 'Vàng Chanh', en: 'Hi-Vis Yellow' }
  ])
});

export const DEFAULT_CONTRAST_THEME = Object.freeze({
  container: '#1E3A8A',
  spreader: '#E69E0C',
  vehicle: '#1E3A8A',
  rigging: '#CBD5E1',
  autoContrast: true,
  subtleEdges: true,
  studioMode: 'default'
});

const SKIP_MAT_RE = /rubber|tire|tyre|glass|window|chrome|led|chevron|stencil|plate|placard|grating|black|dark|barewear|flag/i;

function isPaintableHex(hex) {
  return typeof hex === 'string' && /^#[0-9a-fA-F]{6}$/.test(hex.trim());
}

function loadSavedTheme() {
  try {
    if (typeof localStorage === 'undefined') return { ...DEFAULT_CONTRAST_THEME };
    const raw = localStorage.getItem(CONTRAST_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CONTRAST_THEME };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_CONTRAST_THEME, ...(parsed && typeof parsed === 'object' ? parsed : {}) };
  } catch (_) {
    return { ...DEFAULT_CONTRAST_THEME };
  }
}

function saveTheme(theme) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(CONTRAST_STORAGE_KEY, JSON.stringify(theme));
  } catch (_) {}
}

function tintRootMaterials(root, hex, filterFn) {
  if (!root || !isPaintableHex(hex)) return 0;
  let count = 0;
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    if (obj.userData?.isMaritimeTag || obj.userData?.isTwistlockHardware || obj.userData?.isCADEdge) return;
    const list = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      if (!m || !m.color) continue;
      if (filterFn && !filterFn(obj, m)) continue;
      m.color.set(hex);
      m.needsUpdate = true;
      count++;
    }
  });
  return count;
}

export function applyFleetGroupColor(groupId, hex, { scene = null, state = null, win = null } = {}) {
  if (!isPaintableHex(hex)) return { applied: 0, groupId, hex };
  let applied = 0;

  if (groupId === 'container') {
    if (state) state.containerColor = hex;
    const spec = resolveIsoSpecFromState(state || {});
    const cargoRoot = win?.cargoGroup || scene?.getObjectByName?.('Cargo_Root') || scene?.getObjectByName?.('CargoGroup');
    if (cargoRoot && spec?.category !== 'reefer') {
      const res = applyContainerPaintAndContrast(cargoRoot, hex, {
        category: spec?.category || 'dry',
        tankFrameOnly: spec?.category === 'tank'
      });
      applied = res.paintedCount;
    }
  } else if (groupId === 'spreader') {
    const sg = win?.spreaderRootGroup || scene?.getObjectByName?.('Spreader_Beam') || scene?.getObjectByName?.('STS_Spreader_Beam');
    const suite = sg?.userData?.stsSuiteHandle;
    if (suite?.mats?.yellow) {
      suite.mats.yellow.color.set(hex);
      suite.mats.yellow.needsUpdate = true;
      applied++;
    }
    if (sg) {
      applied += tintRootMaterials(sg, hex, (_o, m) => !SKIP_MAT_RE.test(String(m.name || '')) && m.metalness < 0.78);
    }
  } else if (groupId === 'vehicle') {
    const fleet = scene?.getObjectByName?.('SafeLiftTransportFleetGroup');
    if (fleet) {
      applied = tintRootMaterials(fleet, hex, (o, m) => {
        const nm = `${o.name || ''} ${m.name || ''}`;
        if (SKIP_MAT_RE.test(nm) || /wheel|tire|rim|axle|hub|lamp|light|headlight|taillight/i.test(nm)) return false;
        return m.metalness < 0.75;
      });
    }
  } else if (groupId === 'rigging') {
    const sc = scene || win?.sceneRenderer?.scene;
    if (sc) {
      applied = tintRootMaterials(sc, hex, (o, m) => {
        const k = String(o.userData?.gearKind || '');
        const nm = `${o.name || ''} ${m.name || ''}`;
        return k === 'sling' || k === 'shackle' || /shackle|sling|wire_rope|cable|turnbuckle|master_link/i.test(nm);
      });
    }
  }

  win?.sceneRenderer?.render?.(1 / 60);
  return { applied, groupId, hex };
}

export function createFleetContrastThemeController(win = typeof window !== 'undefined' ? window : null) {
  let theme = loadSavedTheme();

  const getContext = () => ({
    scene: win?.sceneRenderer?.scene || null,
    state: win?.__LIFTING_RUNTIME__?.state || null,
    win
  });

  const setGroupColor = (groupId, hex) => {
    if (!CONTRAST_COLOR_GROUPS[groupId] || !isPaintableHex(hex)) return null;
    if (groupId === 'container') theme.autoContrast = false;
    theme[groupId] = hex;
    saveTheme(theme);
    const ctx = getContext();
    if (groupId === 'container' && ctx.state) ctx.state.autoContrast = false;
    return applyFleetGroupColor(groupId, hex, ctx);
  };

  const syncAutoContrast = (presetId = null) => {
    if (!theme.autoContrast) return null;
    const ctx = getContext();
    const spec = resolveIsoSpecFromState(ctx.state || {});
    const livePreset = presetId || (theme.studioMode !== 'default' ? theme.studioMode : win?.envManager?.currentPresetId);
    const hex = pickAutoContrastContainerHex({ category: spec?.category || 'dry', presetId: livePreset, slotIndex: 0 });
    theme.container = hex;
    if (ctx.state) ctx.state.autoContrast = true;
    saveTheme(theme);
    return applyFleetGroupColor('container', hex, ctx);
  };

  const setAutoContrast = (enabled) => {
    theme.autoContrast = Boolean(enabled);
    const ctx = getContext();
    if (ctx.state) ctx.state.autoContrast = theme.autoContrast;
    saveTheme(theme);
    if (theme.autoContrast) return syncAutoContrast();
    return null;
  };

  const setSubtleEdges = (enabled) => {
    theme.subtleEdges = Boolean(enabled);
    saveTheme(theme);
    const { scene } = getContext();
    const isDark = theme.studioMode === 'neutral_studio_dark' || win?.envManager?.currentPresetId === 'dark_studio';
    win?.GFX?.applySubtleFeatureEdges?.(scene, theme.subtleEdges, { THREE, isDark });
    win?.sceneRenderer?.render?.(1 / 60);
    return theme.subtleEdges;
  };

  const setStudioMode = (presetId = 'neutral_studio') => {
    theme.studioMode = presetId;
    saveTheme(theme);
    if (presetId !== 'default') win?.envManager?.applyPreset?.(presetId);
    setSubtleEdges(theme.subtleEdges);
    if (theme.autoContrast) syncAutoContrast(presetId);
    return presetId;
  };

  const resetDefaults = () => {
    theme = { ...DEFAULT_CONTRAST_THEME };
    saveTheme(theme);
    const ctx = getContext();
    if (ctx.state) ctx.state.autoContrast = true;
    for (const gid of Object.keys(CONTRAST_COLOR_GROUPS)) applyFleetGroupColor(gid, theme[gid], ctx);
    setSubtleEdges(true);
    syncAutoContrast();
    return { ...theme };
  };

  return {
    getTheme: () => ({ ...theme }),
    setGroupColor,
    setAutoContrast,
    syncAutoContrast,
    setSubtleEdges,
    setStudioMode,
    resetDefaults
  };
}

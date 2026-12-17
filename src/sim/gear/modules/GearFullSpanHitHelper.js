// @purpose: Quét/chọn thiết bị 3D ở bất kỳ điểm nào dọc toàn thân (cáp, ma ní, dầm, móc) và cô lập thông số từng chi tiết tránh đồng bộ nhầm sang các nhánh khác
import { gearItemKey } from './GearCoreAndOverrides.js';
import { normalizeGearItem, worldToScreenPx } from './GearMeshAndPosResolver.js';

function tierBucket(state, role) {
  if (!state?.gear) return null;
  if (role === 'leg') return state.gear.legs;
  if (role === 'upper') return state.gear.uppers;
  if (role === 'hanger') return state.gear.hangers;
  return null;
}

export function freezeUnselectedSiblingSpecs(selectedItems = [], deps = {}) {
  const { state, phy } = deps;
  if (!state?.gear || !Array.isArray(phy?.cables)) return;
  const selKeys = new Set(
    (selectedItems || [])
      .filter((s) => s && s.kind === 'sling')
      .map((s) => `${s.role || 'leg'}:${Number(s.index) || 0}`)
  );
  phy.cables.forEach((c) => {
    if (!c || (c.role !== 'leg' && c.role !== 'upper' && c.role !== 'hanger')) return;
    if (selKeys.has(`${c.role}:${c.index}`)) return;
    const list = tierBucket(state, c.role);
    const rec = list && list[c.index];
    if (!rec) return;
    if (rec.lengthM == null && Number.isFinite(c.L0) && c.L0 > 0.1) {
      rec.lengthM = +c.L0.toFixed(3);
      rec.userSet = true;
    }
    if (rec.swlT == null) {
      rec.swlT = c.role === 'upper' ? Math.max(25, (state.wllPerLeg || 12) * 2) : (state.wllPerLeg || 12);
    }
    if (!rec.slingType) rec.slingType = state.slingType || 'wire';
  });
}

export function areAllActiveTierCablesSelected(role, selectedItems = [], phy = {}) {
  const active = (phy?.cables || []).filter((c) => c && c.role === role);
  if (active.length <= 1) return active.length === 1 && (selectedItems || []).some((s) => s.kind === 'sling' && s.role === role);
  const selSet = new Set((selectedItems || []).filter((s) => s.kind === 'sling' && s.role === role).map((s) => Number(s.index) || 0));
  return active.every((c) => selSet.has(Number(c.index) || 0));
}

function projectBox2D(box, camera, THREE) {
  if (!box || box.isEmpty()) return null;
  const pts = [
    new THREE.Vector3(box.min.x, box.min.y, box.min.z), new THREE.Vector3(box.max.x, box.min.y, box.min.z),
    new THREE.Vector3(box.min.x, box.max.y, box.min.z), new THREE.Vector3(box.max.x, box.max.y, box.min.z),
    new THREE.Vector3(box.min.x, box.min.y, box.max.z), new THREE.Vector3(box.max.x, box.min.y, box.max.z),
    new THREE.Vector3(box.min.x, box.max.y, box.max.z), new THREE.Vector3(box.max.x, box.max.y, box.max.z)
  ];
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, any = false;
  for (let i = 0; i < pts.length; i++) {
    const p = worldToScreenPx(pts[i], camera);
    if (p.behind) continue;
    any = true;
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  if (!any) return null;
  const center = new THREE.Vector3();
  box.getCenter(center);
  return { minX, maxX, minY, maxY, camDist: center.distanceTo(camera.position), centerPx: worldToScreenPx(center, camera) };
}

function distToSegment2D(px, py, ax, ay, bx, by) {
  const abx = bx - ax, aby = by - ay;
  const ab2 = abx * abx + aby * aby;
  const t = ab2 > 1e-8 ? Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / ab2)) : 0;
  return { dPx: Math.hypot(px - (ax + abx * t), py - (ay + aby * t)), t };
}

function segIntersectsRect2D(ax, ay, bx, by, left, top, right, bottom) {
  const inside = (x, y) => x >= left && x <= right && y >= top && y <= bottom;
  if (inside(ax, ay) || inside(bx, by)) return true;
  const minX = Math.min(ax, bx), maxX = Math.max(ax, bx);
  const minY = Math.min(ay, by), maxY = Math.max(ay, by);
  if (maxX < left || minX > right || maxY < top || minY > bottom) return false;
  const dx = bx - ax, dy = by - ay;
  let t0 = 0, t1 = 1;
  const clip = (p, q) => {
    if (Math.abs(p) < 1e-8) return q >= 0;
    const r = q / p;
    if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
    else { if (r < t0) return false; if (r < t1) t1 = r; }
    return true;
  };
  return clip(-dx, ax - left) && clip(dx, right - ax) && clip(-dy, ay - top) && clip(dy, bottom - ay);
}

export function pickBestGearAtScreenPoint(sx, sy, radiusPx = 44, deps = {}, pickExactFn = null) {
  const { THREE, phy, getCamera, sling3DPool, hookAssemblyGroup, hwMeshes, spreaderRootGroup, cargoRootGroup } = deps;
  const camera = getCamera?.();
  if (!camera || !THREE) return null;
  const R = radiusPx != null ? radiusPx : 44;
  const exact = typeof pickExactFn === 'function' ? pickExactFn({ withPoint: true }) : null;
  const exactCamDist = exact?.point ? exact.point.distanceTo(camera.position) : Infinity;

  let bestFg = null;
  const considerFg = (item, dPx, camDist, bias = 0) => {
    if (!(dPx <= R)) return;
    const score = dPx + bias;
    if (!bestFg || score < bestFg.score || (Math.abs(score - bestFg.score) < 3 && camDist < bestFg.camDist)) {
      bestFg = { item, dPx, camDist, score };
    }
  };

  (sling3DPool || []).forEach((s) => {
    if (!s?.group?.visible || !s.drawMeta || s.drawMeta.brokenHalf) return;
    const item = { kind: 'sling', role: s.drawMeta.role || 'leg', index: s.drawMeta.index || 0 };
    const pts = s.pathPoints;
    if (Array.isArray(pts) && pts.length >= 2) {
      for (let i = 0; i < pts.length - 1; i++) {
        const a = worldToScreenPx(pts[i], camera), b = worldToScreenPx(pts[i + 1], camera);
        if (a.behind && b.behind) continue;
        const { dPx, t } = distToSegment2D(sx, sy, a.x, a.y, b.x, b.y);
        if (dPx <= R) {
          const wp = new THREE.Vector3().lerpVectors(pts[i], pts[i + 1], t);
          considerFg(item, dPx, wp.distanceTo(camera.position), 0);
        }
      }
    }
    [s.endEyeA, s.endEyeB, s.webEyeA, s.webEyeB, s.chainTopA, s.chainBotB].forEach((hw) => {
      if (!hw?.visible) return;
      const r2 = projectBox2D(new THREE.Box3().setFromObject(hw), camera, THREE);
      if (!r2) return;
      const cx = Math.max(r2.minX, Math.min(r2.maxX, sx)), cy = Math.max(r2.minY, Math.min(r2.maxY, sy));
      considerFg(item, Math.hypot(sx - cx, sy - cy), r2.camDist, 1);
    });
  });

  (hwMeshes || []).forEach((h, i) => {
    if (!h?.visible) return;
    const r2 = projectBox2D(new THREE.Box3().setFromObject(h), camera, THREE);
    if (!r2) return;
    const cx = Math.max(r2.minX, Math.min(r2.maxX, sx)), cy = Math.max(r2.minY, Math.min(r2.maxY, sy));
    considerFg({ kind: 'shackle', role: null, index: i }, Math.hypot(sx - cx, sy - cy), r2.camDist, 0);
  });

  if (hookAssemblyGroup?.visible) {
    const r2 = projectBox2D(new THREE.Box3().setFromObject(hookAssemblyGroup), camera, THREE);
    if (r2) {
      const cx = Math.max(r2.minX, Math.min(r2.maxX, sx)), cy = Math.max(r2.minY, Math.min(r2.maxY, sy));
      considerFg({ kind: 'hook', role: null, index: 0 }, Math.hypot(sx - cx, sy - cy), r2.camDist, 1);
    }
  }

  const beamRoots = [...(spreaderRootGroup?.visible ? [spreaderRootGroup] : []), ...(phy?.beamGroups || [])];
  beamRoots.forEach((root) => {
    root.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.visible) return;
      const ud = o.userData || {};
      const item = ud.jointLink
        ? { kind: 'shackle', role: null, index: ud.jointLink.index || 0 }
        : ((ud.gearKind === 'member' || ud.memberBody)
          ? { kind: 'member', role: null, index: 0, memberId: ud.memberId || 'spreader_main' }
          : (ud.gearKind === 'beam' ? { kind: 'beam', role: null, index: 0 } : null));
      if (!item) return;
      const r2 = projectBox2D(new THREE.Box3().setFromObject(o), camera, THREE);
      if (!r2) return;
      const cx = Math.max(r2.minX, Math.min(r2.maxX, sx)), cy = Math.max(r2.minY, Math.min(r2.maxY, sy));
      considerFg(item, Math.hypot(sx - cx, sy - cy), r2.camDist, item.kind === 'shackle' ? 0.5 : 3);
    });
  });

  const fgSlingBeatsExact = bestFg && exact && bestFg.item.kind === 'sling' && exact.kind !== 'sling' && bestFg.dPx <= 10 && bestFg.camDist + 0.15 < exactCamDist;
  if (exact && exact.kind !== 'cargo' && !fgSlingBeatsExact) return normalizeGearItem(exact);
  if (bestFg && (bestFg.dPx <= Math.min(24, R) || !exact || bestFg.camDist <= exactCamDist + 0.5)) {
    return normalizeGearItem(bestFg.item);
  }
  if (exact) return normalizeGearItem(exact);
  if (cargoRootGroup?.visible) {
    const r2 = projectBox2D(new THREE.Box3().setFromObject(cargoRootGroup), camera, THREE);
    if (r2 && sx >= r2.minX - 6 && sx <= r2.maxX + 6 && sy >= r2.minY - 6 && sy <= r2.maxY + 6) {
      return { kind: 'cargo', role: null, index: 0, memberId: null };
    }
  }
  return bestFg ? normalizeGearItem(bestFg.item) : null;
}

export function collectFullSpanGearInScreenRect(x0, y0, x1, y1, deps = {}) {
  const { THREE, phy, getCamera, sling3DPool, hwMeshes, hookAssemblyGroup, cargoRootGroup, spreaderRootGroup } = deps;
  const camera = getCamera?.();
  if (!camera || !THREE) return [];
  const left = Math.min(x0, x1), right = Math.max(x0, x1), top = Math.min(y0, y1), bottom = Math.max(y0, y1);
  if (right - left < 6 && bottom - top < 6) return [];

  const hits = [];
  const seen = new Set();
  const pushItem = (raw) => {
    const norm = normalizeGearItem(raw);
    const k = gearItemKey(norm);
    if (seen.has(k)) return;
    seen.add(k);
    hits.push(norm);
  };
  const rectHitsBox = (obj) => {
    const r2 = obj?.visible ? projectBox2D(new THREE.Box3().setFromObject(obj), camera, THREE) : null;
    return r2 ? !(r2.maxX < left || r2.minX > right || r2.maxY < top || r2.minY > bottom) : false;
  };

  (sling3DPool || []).forEach((s) => {
    if (!s?.group?.visible || !s.drawMeta || s.drawMeta.brokenHalf) return;
    const pts = s.pathPoints;
    if (!Array.isArray(pts) || pts.length < 2) return;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = worldToScreenPx(pts[i], camera), b = worldToScreenPx(pts[i + 1], camera);
      if (a.behind && b.behind) continue;
      if (segIntersectsRect2D(a.x, a.y, b.x, b.y, left, top, right, bottom)) {
        pushItem({ kind: 'sling', role: s.drawMeta.role || 'leg', index: s.drawMeta.index || 0 });
        break;
      }
    }
  });
  (hwMeshes || []).forEach((h, i) => { if (rectHitsBox(h)) pushItem({ kind: 'shackle', index: i }); });
  if (rectHitsBox(hookAssemblyGroup)) pushItem({ kind: 'hook', index: 0 });
  if (spreaderRootGroup?.visible && rectHitsBox(spreaderRootGroup)) {
    spreaderRootGroup.traverse((o) => {
      if (o.userData?.memberId && (o.userData.memberBody || o.userData.gearKind === 'member') && rectHitsBox(o)) {
        pushItem({ kind: 'member', index: 0, memberId: o.userData.memberId });
      }
    });
  }
  (phy?.beamGroups || []).forEach((g) => { if (rectHitsBox(g)) pushItem({ kind: 'beam', index: 0 }); });
  if (cargoRootGroup?.visible) {
    const r2 = projectBox2D(new THREE.Box3().setFromObject(cargoRootGroup), camera, THREE);
    if (r2 && !(r2.maxX < left || r2.minX > right || r2.maxY < top || r2.minY > bottom)) {
      const c = r2.centerPx;
      const inCenter = !c.behind && c.x >= left && c.x <= right && c.y >= top && c.y <= bottom;
      const interW = Math.max(0, Math.min(right, r2.maxX) - Math.max(left, r2.minX));
      const interH = Math.max(0, Math.min(bottom, r2.maxY) - Math.max(top, r2.minY));
      const cargoArea = Math.max(1, (r2.maxX - r2.minX) * (r2.maxY - r2.minY));
      if (inCenter || (interW * interH) / cargoArea >= 0.35) pushItem({ kind: 'cargo', index: 0 });
    }
  }
  return hits;
}

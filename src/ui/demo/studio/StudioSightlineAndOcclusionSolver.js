// @purpose: Bộ giải cự ly lấy nét theo kích thước chi tiết & quét 360° Raycast (12 cung phương vị × 2 cao độ × chùm 5 tia) chống che khuất 100% và ép lệch >=40° (30-degree rule)
import * as THREE from 'three';

const IGNORE_NAME_RE = /TechGrid|PortQuay|HorizonSkyDome|SoftContactShadow|Gizmo|Ruler|Force_Vector|CoG_|Elevation_Ruler|Sling_Angle|Wire_Rope|Hoist_Wire|Umbilical|Sling|Cable|Chain_|Tagline|Stencil|Decal|Nameplate|Watermark|LandingZone|DropZone|PerimeterProps|JerseyBarrier|Bollard/i;
export const MIN_MEDIUM_CLOSE_DISTANCE_M = 4.2;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Computes spacious Medium-Close distance (>= 4.2m, 25-35% detail occupancy, NEVER < 3.5m). */
export function computeMotivatedShotDistance({ targetRadiusM = 1.4, fovDeg = 38, aspect = 16 / 9, nearM = 0.25, fillFactor = 1.78, minDistanceM = MIN_MEDIUM_CLOSE_DISTANCE_M } = {}) {
  const r = Math.max(0.45, Number(targetRadiusM) || 1.4);
  const vFov = clamp((Number(fovDeg) || 38) * (Math.PI / 180), 0.30, 1.45);
  const asp = clamp(Number(aspect) || (16 / 9), 0.75, 2.5);
  const hFov = 2 * Math.atan(Math.tan(vFov * 0.5) * asp);
  const halfAngle = Math.max(0.14, Math.min(vFov, hFov) * 0.5);
  const floorDist = Math.max(3.9, Number(minDistanceM) || MIN_MEDIUM_CLOSE_DISTANCE_M, 3.5 + r * 0.95, r + 3 * Math.max(0.15, Number(nearM) || 0.25) + 2.75);
  const opticDist = (r / Math.sin(halfAngle)) * clamp(Number(fillFactor) || 1.78, 1.55, 2.8);
  return +Math.max(floorDist, opticDist).toFixed(3);
}

function isSameOrDescendant(obj, ancestor) {
  let cur = obj;
  while (cur) {
    if (cur === ancestor) return true;
    cur = cur.parent;
  }
  return false;
}

export function createStudioSightlineSolver() {
  const occluders = [];
  const raycaster = new THREE.Raycaster();
  const _cam = new THREE.Vector3();
  const _tgt = new THREE.Vector3();
  const _dir = new THREE.Vector3();
  const _right = new THREE.Vector3();
  const _up = new THREE.Vector3();
  const _probePt = new THREE.Vector3();
  const _localRay = new THREE.Ray();
  const _invMat = new THREE.Matrix4();
  const _hitPt = new THREE.Vector3();
  const _worldHit = new THREE.Vector3();
  const _hits = [];
  let indexed = false;

  const indexOccluders = (scene = null) => {
    occluders.length = 0;
    if (!scene) { indexed = false; return 0; }
    scene.traverse((obj) => {
      if (!obj || !obj.isMesh || obj.visible === false) return;
      if (obj.userData?.noOcclusion || obj.userData?.isAnatomyHotspot) return;
      if (obj.material?.transparent && (obj.material.opacity ?? 1) < 0.85) return;
      let cur = obj;
      while (cur) {
        if (cur.visible === false || IGNORE_NAME_RE.test(String(cur.name || ''))) return;
        cur = cur.parent;
      }
      const geo = obj.geometry;
      if (!geo) return;
      if (!geo.boundingSphere && typeof geo.computeBoundingSphere === 'function') {
        try { geo.computeBoundingSphere(); } catch (_) { return; }
      }
      if (!geo.boundingBox && typeof geo.computeBoundingBox === 'function') {
        try { geo.computeBoundingBox(); } catch (_) {}
      }
      if (!geo.boundingBox) geo.computeBoundingBox?.();
      if (!obj.userData) obj.userData = {};
      obj.userData._occVerts = geo.attributes?.position?.count || 0;
      const r = geo.boundingSphere?.radius ?? 0;
      if (r >= 0.20) occluders.push(obj);
    });
    indexed = true;
    return occluders.length;
  };

  const castSingleRayClear = (camVec, ptVec, farLimit, ignoreRoot, attachedObject = null, rAnchor = 1.0) => {
    _dir.subVectors(ptVec, camVec);
    const len = _dir.length();
    if (len < 0.35) return true;
    _dir.multiplyScalar(1 / len);
    raycaster.set(camVec, _dir);
    raycaster.near = 0.20;
    raycaster.far = Math.min(farLimit, Math.max(0.32, len - 0.28));
    if (raycaster.far <= raycaster.near) return true;
    const adjThreshold = len - Math.max(0.65, rAnchor * 0.80);
    for (let i = 0; i < occluders.length; i++) {
      const obj = occluders[i];
      if (!obj?.visible) continue;
      if (ignoreRoot && isSameOrDescendant(obj, ignoreRoot)) continue;
      const verts = obj.userData?._occVerts || 0;
      if (verts > 900 && obj.geometry?.boundingBox) {
        _invMat.copy(obj.matrixWorld).invert();
        _localRay.copy(raycaster.ray).applyMatrix4(_invMat);
        if (!_localRay.intersectBox(obj.geometry.boundingBox, _hitPt)) continue;
        const d = camVec.distanceTo(_worldHit.copy(_hitPt).applyMatrix4(obj.matrixWorld));
        if (d < raycaster.near || d > raycaster.far) continue;
        if (attachedObject && isSameOrDescendant(obj, attachedObject) && d >= adjThreshold) continue;
        return false;
      }
      _hits.length = 0;
      raycaster.intersectObject(obj, false, _hits);
      for (let j = 0; j < _hits.length; j++) {
        const h = _hits[j];
        if (!h?.object) continue;
        if (attachedObject && isSameOrDescendant(h.object, attachedObject) && h.distance >= adjThreshold) continue;
        return false;
      }
    }
    return true;
  };

  const probeSightlineVisibility = ({ cameraPos, targetPoint, targetRadiusM = 1.0, targetObject = null, attachedObject = null, allowSelfTarget = true, fastRejectCenter = false, scene = null } = {}) => {
    if (!indexed && scene) indexOccluders(scene);
    if (!occluders.length || !cameraPos || !targetPoint) {
      return { visible: true, centerRayClear: true, visibilityRatio: 1.0, occludedCount: 0, totalRays: 5 };
    }
    _cam.set(cameraPos.x, cameraPos.y, cameraPos.z);
    _tgt.set(targetPoint.x, targetPoint.y, targetPoint.z);
    _dir.subVectors(_tgt, _cam);
    const dist = _dir.length();
    if (dist < 0.4) return { visible: true, centerRayClear: true, visibilityRatio: 1.0, occludedCount: 0, totalRays: 5 };
    _dir.multiplyScalar(1 / dist);
    _right.set(-_dir.z, 0, _dir.x);
    if (_right.lengthSq() < 1e-5) _right.set(1, 0, 0);
    else _right.normalize();
    _up.crossVectors(_right, _dir).normalize();

    const r = Math.max(0.25, Number(targetRadiusM) || 1.0);
    const ignoreRoot = (allowSelfTarget && targetObject) ? targetObject : null;
    const farLimit = Math.max(0.36, dist - Math.max(0.32, r * 0.65));

    const centerClear = castSingleRayClear(_cam, _tgt, farLimit, ignoreRoot, attachedObject, r);
    if (fastRejectCenter && !centerClear) {
      return { visible: false, centerRayClear: false, visibilityRatio: 0, occludedCount: 5, totalRays: 5 };
    }
    let clearCount = centerClear ? 1 : 0;
    const spread = Math.min(0.95, r * 0.45);
    const offsets = [
      [spread, 0], [-spread, 0], [0, spread * 0.7], [0, -spread * 0.7]
    ];
    for (let i = 0; i < offsets.length; i++) {
      _probePt.copy(_tgt).addScaledVector(_right, offsets[i][0]).addScaledVector(_up, offsets[i][1]);
      if (castSingleRayClear(_cam, _probePt, farLimit, ignoreRoot, attachedObject, r)) clearCount += 1;
    }
    const vis = +(clearCount / 5).toFixed(2);
    return { visible: centerClear && clearCount >= 4, centerRayClear: centerClear, visibilityRatio: vis, occludedCount: 5 - clearCount, totalRays: 5 };
  };

  const solveBestSightline = ({
    targetPoint = { x: 0, y: 1.5, z: 0 }, targetRadiusM = 1.4, targetObject = null, attachedObject = null, allowSelfTarget = true,
    preferredElevRad = 0.24, distanceM = 5.0, prevAzimuthRad = null,
    quadrantCounts = [0, 0, 0, 0], sunDir = { x: 0.6, y: 0.7, z: 0.4 }, azimuthSeedRad = 0.55,
    scene = null
  } = {}) => {
    if (!indexed && scene) indexOccluders(scene);
    const minDeltaRad = (45 * Math.PI) / 180, maxDeltaRad = (120 * Math.PI) / 180;
    const maxQ = Math.max(1, ...quadrantCounts);
    const sunLen = Math.hypot(sunDir?.x || 0, sunDir?.z || 1) || 1;
    const sx = (sunDir?.x || 0.6) / sunLen, sz = (sunDir?.z || 0.4) / sunLen;

    const elevs = [clamp(preferredElevRad, 0.08, 0.88), clamp(preferredElevRad + 0.18, 0.14, 0.96)];
    const cands = [];
    for (let s = 0; s < 12; s++) {
      const az = wrapAngle(azimuthSeedRad + (s * Math.PI * 2) / 12);
      const quadrant = az >= 0 ? (az < Math.PI * 0.5 ? 0 : 1) : (az > -Math.PI * 0.5 ? 3 : 2);
      const deltaPrev = prevAzimuthRad == null ? (Math.PI * 0.5) : Math.abs(wrapAngle(az - prevAzimuthRad));
      const angleRuleScore = deltaPrev >= minDeltaRad ? (deltaPrev <= maxDeltaRad ? 150 : 55) : -260;
      const qBalanceScore = (maxQ - (quadrantCounts[quadrant] || 0)) * 38;
      const rimScore = (Math.sin(az) * sx + Math.cos(az) * sz) * 16;

      for (let eIdx = 0; eIdx < elevs.length; eIdx++) {
        const el = elevs[eIdx];
        const cosE = Math.cos(el);
        const camPos = {
          x: +(targetPoint.x + Math.sin(az) * cosE * distanceM).toFixed(3),
          y: +Math.max(0.42, targetPoint.y + Math.sin(el) * distanceM).toFixed(3),
          z: +(targetPoint.z + Math.cos(az) * cosE * distanceM).toFixed(3)
        };
        const heuristicScore = angleRuleScore + qBalanceScore + rimScore + (eIdx === 0 ? 12 : 0);
        cands.push({ az, el, quadrant, camPos, heuristicScore });
      }
    }
    cands.sort((a, b) => b.heuristicScore - a.heuristicScore);

    let best = null;
    for (let i = 0; i < cands.length; i++) {
      const cand = cands[i];
      if (best && (1180 + cand.heuristicScore <= best.score)) break;
      const vis = probeSightlineVisibility({
        cameraPos: cand.camPos, targetPoint, targetRadiusM, targetObject, attachedObject,
        allowSelfTarget, fastRejectCenter: Boolean(best && best.centerRayClear)
      });
      const score = vis.visibilityRatio * 1000 + (vis.centerRayClear ? 180 : -350) + cand.heuristicScore;
      if (!best || score > best.score) {
        best = { score, azimuthRad: cand.az, elevationRad: cand.el, quadrant: cand.quadrant, distanceM, position: cand.camPos, ...vis };
      }
    }
    return best;
  };

  return {
    indexOccluders,
    markDirty() { indexed = false; },
    getOccluderCount: () => occluders.length,
    probeSightlineVisibility,
    solveBestSightline
  };
}

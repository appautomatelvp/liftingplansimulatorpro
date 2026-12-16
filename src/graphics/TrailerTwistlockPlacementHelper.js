// @purpose: Helper 3D ẩn triệt để 100% gù tĩnh đúc sẵn trên đủ 17 GLB rơ-moóc & đặt 4 cụm gù hoạt động khóa 0mm vào lỗ Corner Casting (cấm Raycast tụt xuống cản đèn hậu)
import {
  resolveActiveTwistlockPlacements,
  BOLSTER_RAYCAST_MAX_DROP_M
} from '../core/TwistlockAlignmentSolver.js';

const EXCLUDED_RAYCAST_NAME_RE = /sign_longvehicle|sign_licenseplate|ece_chevron|sign_speed|mudflap|rubber_weathered|wheelchock|tire|tyre|wheel|rim|hub|axle|bogie|taillight|bumper|palette.*00[56]/i;
const STATIC_TWISTLOCK_NAME_RE = /twistlock_solidstl|twistlock|lock_head|corner_lock|iso_lock|tw_lug|twist_lock/i;

/** Returns true if a trailer mesh belongs to non-bolster hardware (lights, rear bumper, tires, fenders) that MUST be excluded from bolster raycasting. */
export function isExcludedFromBolsterRaycast(mesh, worldBox, rawDeckY = 1.45) {
  if (!mesh || !mesh.isMesh || !mesh.visible || mesh.userData?.isTwistlockHardware) return true;
  const nm = String(mesh.name || '');
  const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  const matNm = String(mat?.name || '');
  if (EXCLUDED_RAYCAST_NAME_RE.test(nm) || EXCLUDED_RAYCAST_NAME_RE.test(matNm)) return true;
  if (worldBox && worldBox.max.y < rawDeckY - BOLSTER_RAYCAST_MAX_DROP_M) return true;
  return false;
}

/**
 * Hides 100% of baked static twistlocks (4 corner + 8..12 intermediate locks) across all 17 top-lift trailer GLBs,
 * both before and after ConcaveGlbSubMeshSplitter splits meshes into _deck_r/_deck_m/_deck_f.
 * Preserves tall yellow logging stanchions (LOGGING_POLE_BOLSTER) & coil V-cradles (STEEL_COIL_WELL).
 */
export function hideStaticTrailerTwistlockMeshes(THREE, trailerObj, rawDeckY = 1.45, trailerSpec = null) {
  if (!THREE || !trailerObj) return 0;
  trailerObj.updateMatrixWorld?.(true);
  const invRoot = new THREE.Matrix4().copy(trailerObj.matrixWorld).invert();
  const toRoot = new THREE.Matrix4(), box = new THREE.Box3(), sz = new THREE.Vector3();
  const baseDeckY = Number(trailerSpec?.deckY) || Number(rawDeckY) || 1.45;
  const trailerHasTwistlocks = trailerSpec ? (Number(trailerSpec.twCount) || 0) >= 4 : true;
  let hidden = 0;

  trailerObj.traverse((o) => {
    if (!o.isMesh || o.userData?.isTwistlockHardware || !o.geometry) return;
    const nm = String(o.name || '').toLowerCase();
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    const matName = String(mat?.name || '').toLowerCase();
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    if (!o.geometry.boundingBox) return;

    toRoot.multiplyMatrices(invRoot, o.matrixWorld);
    box.copy(o.geometry.boundingBox).applyMatrix4(toRoot);
    box.getSize(sz);
    const verts = o.geometry.attributes?.position?.count || 0;

    // 1. Named static twistlock materials/meshes (e.g. TwistLock_SolidStl on Ro-Ro, ISO_TwistLock_Yel low locks)
    // Height guard sz.y <= 0.36 preserves tall logging stanchions (h=2.15m) & coil V-cradles (h=0.88m).
    if (STATIC_TWISTLOCK_NAME_RE.test(nm) || STATIC_TWISTLOCK_NAME_RE.test(matName)) {
      if (sz.y <= 0.36 || matName.includes('twistlock_solidstl')) {
        o.visible = false;
        o.userData.isHiddenStaticTwistlock = true;
        hidden++;
        return;
      }
    }

    if (!trailerHasTwistlocks) return;

    // 2. Individual yellow lug meshes near raw bolster deck
    const col = mat?.color;
    const isYellowLug = Boolean(col && col.r > 0.50 && col.g > 0.20 && col.b < 0.20 && col.r > col.b * 2.5);
    if (isYellowLug && sz.x < 0.34 && sz.y < 0.30 && sz.z < 0.34 && box.max.y >= baseDeckY - 0.06 && box.min.y >= baseDeckY - 0.28) {
      o.visible = false;
      o.userData.isHiddenStaticTwistlock = true;
      hidden++;
      return;
    }

    // 3. Meshopt-merged twistlock bands (PaletteMaterial003/004 on skeletons/flatbed/step-deck/tank, PaletteMaterial002 on lowbed/RGN).
    // Strictly distinguished from rear taillight bars (max.y <= baseDeckY - 0.09) and wide RGN lights (sz.x > 2.80).
    const isPaletteBand = /^palettematerial00[234]$/.test(matName);
    const matchesBandGeo = sz.x >= 1.90 && sz.x <= 2.75 && sz.y <= 0.29
      && box.min.y >= baseDeckY - 0.28 && box.max.y >= baseDeckY + 0.005 && box.max.y <= baseDeckY + 0.16;
    if (isPaletteBand && verts <= 3600 && matchesBandGeo) {
      if (!trailerObj.userData.measuredBolsterSpanZ) {
        trailerObj.userData.measuredBolsterSpanZ = [+box.min.z.toFixed(4), +box.max.z.toFixed(4)];
        trailerObj.userData.measuredBolsterCenterZ = +((box.min.z + box.max.z) * 0.5).toFixed(4);
      }
      o.visible = false;
      o.userData.isHiddenStaticTwistlock = true;
      hidden++;
    }
  });
  return hidden;
}

/**
 * Probes bolster steel top Y strictly within [rawDeckY - 0.12m .. rawDeckY + 0.10m] (zero taillight/bumper drops),
 * while locking twistlock X/Z to 0.000m offset from exact ISO 1161 Corner Casting hole & housingTopY === cargoBottomY.
 */
export function snapTwistlockToTrailerBolster(THREE, {
  placement = null,
  cornerLocal = null,
  trailerObj = null,
  hostNode = null,
  deckY = 1.45,
  rawDeckY = null,
  rigYawRad = 0
} = {}) {
  const baseRawY = Number.isFinite(rawDeckY) ? Number(rawDeckY) : (Number(placement?.rawDeckY) || Number(deckY) || 1.45);
  const cx = placement ? placement.localX : (cornerLocal?.[0] ?? 0);
  const cy = placement ? placement.localY : (cornerLocal?.[1] ?? baseRawY);
  const cz = placement ? placement.localZ : (cornerLocal?.[2] ?? 0);
  const housingTopY = placement ? placement.housingTopY : (cy + 0.038);
  const minValidY = +(baseRawY - BOLSTER_RAYCAST_MAX_DROP_M).toFixed(4);
  const maxValidY = +(baseRawY + 0.12).toFixed(4);

  let measuredBolsterY = baseRawY;
  let raycasted = false;

  if (THREE && trailerObj) {
    const meshBounds = [];
    const tmpBox = new THREE.Box3();
    trailerObj.updateMatrixWorld?.(true);
    trailerObj.traverse((o) => {
      if (!o.isMesh || !o.visible || !o.geometry) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      if (!o.geometry.boundingBox) return;
      tmpBox.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
      if (isExcludedFromBolsterRaycast(o, tmpBox, baseRawY)) return;
      meshBounds.push({ mesh: o, minX: tmpBox.min.x - 0.14, maxX: tmpBox.max.x + 0.14, minZ: tmpBox.min.z - 0.14, maxZ: tmpBox.max.z + 0.14 });
    });

    if (meshBounds.length) {
      hostNode?.updateMatrixWorld?.(true);
      const hostMat = hostNode ? hostNode.matrixWorld : new THREE.Matrix4();
      const invHost = hostNode ? new THREE.Matrix4().copy(hostMat).invert() : new THREE.Matrix4();
      const qUndoYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -rigYawRad);
      const qApplyYaw = qUndoYaw.clone().invert();
      const ray = new THREE.Raycaster();
      const down = new THREE.Vector3(0, -1, 0);
      const probes = [[0, 0], [0, -0.05], [0, 0.05], [-0.06, 0], [0.06, 0]];

      for (const [dx, dz] of probes) {
        const origin = new THREE.Vector3(cx + dx, maxValidY + 0.35, cz + dz).applyQuaternion(qUndoYaw).applyMatrix4(hostMat);
        const cand = [];
        for (let i = 0; i < meshBounds.length; i++) {
          const mb = meshBounds[i];
          if (origin.x >= mb.minX && origin.x <= mb.maxX && origin.z >= mb.minZ && origin.z <= mb.maxZ) cand.push(mb.mesh);
        }
        if (!cand.length) continue;
        ray.set(origin, down);
        ray.near = 0.01;
        ray.far = 0.70;
        const hits = ray.intersectObjects(cand, false);
        for (const h of hits) {
          const hitM = h.point.clone().applyMatrix4(invHost).applyQuaternion(qApplyYaw);
          if (hitM.y >= minValidY && hitM.y <= maxValidY) {
            measuredBolsterY = +hitM.y.toFixed(4);
            raycasted = true;
            break;
          }
        }
        if (raycasted) break;
      }
    }
  }

  const pedestalHeightM = +Math.max(0.098, Math.min(0.36, housingTopY - measuredBolsterY + 0.04)).toFixed(4);
  return {
    x: +cx.toFixed(4),
    y: +cy.toFixed(4),
    z: +cz.toFixed(4),
    housingTopY: +housingTopY.toFixed(4),
    measuredBolsterY,
    pedestalHeightM,
    surfaceDistM: 0,
    cornerOffsetM: 0,
    raycasted
  };
}

/** Convenience wrapper returning all active SSOT placements (4 standard or 8 Twin-Lift ISO 1161) for a trailer rig. */
export function computeRigTwistlockPlacements({ rig, cargoL, isoCode = '', isIsoContainer = true, stsTwinLift = false, twinGapM = 0.076 } = {}) {
  return resolveActiveTwistlockPlacements({
    trailer: rig?.trailer || null,
    rigTransform: rig?.transform || null,
    cargoL,
    isoCode,
    isIsoContainer,
    stsTwinLift,
    twinGapM
  });
}

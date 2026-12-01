// @purpose: Nhà máy dựng cầu trục Gantry, móc treo đơn, cẩu tùy chỉnh, cache chuyển đổi 0ms và pre-warm tách từ scene.js
import { applyCADFeatureEdges } from './CadEdgesAndStudioEnv.js';
import { buildMobileTelescopicCrane, buildCrawlerCrane } from './MobileAndCrawlerCraneBuilder.js';
import { disposeGeometriesOnly } from '../../graphics/pbr/LazyPBRRegistry.js';

const MAX_CACHED_CRANES = 2;

export function buildGantryCrane(deps) {
  const { THREE, MATS, craneVehicleGroup } = deps;
  // 4. CLEAN INDUSTRIAL TEST-BAY OVERHEAD GANTRY CRANE (No port rails or container clutter)
  const spanX = 18.0;
  const spanZ = 14.0;
  const girderY = 17.5;

  [-spanX / 2, spanX / 2].forEach(lx => {
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, spanZ + 1.6), MATS.darkSteel);
    sill.position.set(lx, 0.28, 0);
    sill.castShadow = true;
    craneVehicleGroup.add(sill);

    [-spanZ / 2, spanZ / 2].forEach(lz => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.75, girderY, 0.75), MATS.craneYellow);
      col.position.set(lx, girderY / 2 + 0.55, lz);
      col.castShadow = true;
      const pad = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.16, 1.35), MATS.gunmetal);
      pad.position.set(lx, 0.08, lz);
      craneVehicleGroup.add(col, pad);
    });

    const endTruck = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, spanZ + 1.2), MATS.craneYellow);
    endTruck.position.set(lx, girderY + 0.85, 0);
    craneVehicleGroup.add(endTruck);
  });

  // Twin Overhead Bridge Box Girders (Move along Z with hook!)
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(0, girderY + 1.55, 0);
  [-0.95, 0.95].forEach(gz => {
    const girder = new THREE.Mesh(new THREE.BoxGeometry(spanX + 1.2, 1.05, 0.62), MATS.craneYellow);
    girder.position.set(0, 0, gz);
    girder.castShadow = true;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(spanX + 1.0, 0.10, 0.14), MATS.craneRailSteel);
    rail.position.set(0, 0.58, gz);
    bridgeGroup.add(girder, rail);
  });
  craneVehicleGroup.add(bridgeGroup);

  // Hoist Winch Trolley on Bridge
  const trolleyGroup = new THREE.Group();
  trolleyGroup.position.set(0, girderY + 1.85, 0);
  const trolleyFrame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.48, 2.3), MATS.darkSteel);
  trolleyFrame.castShadow = true;
  const winchDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.35, 20), MATS.gunmetal);
  winchDrum.rotation.z = Math.PI / 2;
  winchDrum.position.set(0, 0.42, 0);
  trolleyGroup.add(trolleyFrame, winchDrum);
  craneVehicleGroup.add(trolleyGroup);

  return {
    type: 'bridge_gantry',
    bridgeGroup,
    trolleyGroup,
    girderY: girderY + 1.65
  };
}

export function buildCraneVehicle(deps) {
  const { THREE, GFX, MATS, state, craneVehicleGroup, craneVehicleCache, customCraneMeshes, pbrFactory } = deps;
  if (!craneVehicleGroup || !state) return;
  while (craneVehicleGroup.children.length > 0) {
    craneVehicleGroup.remove(craneVehicleGroup.children[0]);
  }
  let craneDynamicParts = {};
  deps.craneDynamicParts = craneDynamicParts;

  const type = state.craneType;

  // Instantaneous switch from LRU cache (max 2 cranes in RAM/VRAM)
  if (craneVehicleCache.has(type)) {
    const cached = craneVehicleCache.get(type);
    craneVehicleCache.delete(type);
    craneVehicleCache.set(type, cached);
    craneVehicleGroup.add(cached.container);
    deps.craneDynamicParts = cached.dynamicParts;
    if (GFX && GFX.syncCraneOutriggerMats3D) {
      GFX.syncCraneOutriggerMats3D({ THREE, craneVehicleGroup, presetId: state.craneMatPresetId || 'steel_mat_2x2', MATS });
    }
    return;
  }

  if (type === 'hook_only') {
    // 1. PURE OVERHEAD HOOK & HOIST MODE (Zero crane clutter — 360° unobstructed rigging view)
    // Keep only an invisible overhead anchor point at crownY = 24.0 so hoist ropes draw cleanly
    // without any floating black winch box or sheave cylinders in mid-air.
    const sheaveCrownGroup = new THREE.Group();
    const crownY = 24.0;
    sheaveCrownGroup.position.set(0, crownY, 0);

    craneVehicleGroup.add(sheaveCrownGroup);
    craneDynamicParts = {
      type: 'gantry',
      trolleyGroup: sheaveCrownGroup,
      girderY: crownY
    };
  } else if (type === 'mobile_telescopic' || type === 'harbour' || type === 'portal_harbour') {
    craneDynamicParts = buildMobileTelescopicCrane(deps);
  } else if (type === 'crawler') {
    craneDynamicParts = buildCrawlerCrane(deps);
  } else if (type === 'gantry' || type === 'rtg' || type === 'sts_crane_glb') {
    craneDynamicParts = buildGantryCrane(deps);
  } else if (customCraneMeshes[type]) {
    const customClone = customCraneMeshes[type].clone();
    const bbox = new THREE.Box3().setFromObject(customClone);
    const craneH = Math.max(8.0, bbox.max.y - bbox.min.y);
    let hookAnchorY = craneH * 0.68;

    if (customClone.userData && customClone.userData.anchors) {
      const trNode = customClone.userData.anchors.find(a => a.id.toUpperCase().includes('TROLLEY') || a.id.toUpperCase().includes('HOOK'));
      if (trNode && Number.isFinite(trNode.localPos.y)) {
        hookAnchorY = trNode.localPos.y;
      }
    }

    customClone.position.set(0, 0, -10.0);
    craneVehicleGroup.add(customClone);
    craneDynamicParts = {
      type: 'custom_static',
      topY: Math.max(8.0, hookAnchorY)
    };
  }

  deps.craneDynamicParts = craneDynamicParts;

  if (GFX && GFX.syncCraneOutriggerMats3D) {
    GFX.syncCraneOutriggerMats3D({ THREE, craneVehicleGroup, presetId: state.craneMatPresetId || 'steel_mat_2x2', MATS });
  }
  if (GFX && GFX.stampCraneBrandDecals) {
    GFX.stampCraneBrandDecals(THREE, craneVehicleGroup, craneDynamicParts, type);
  }
  if (pbrFactory) pbrFactory.enforcePBRMaterials(craneVehicleGroup);
  applyCADFeatureEdges(craneVehicleGroup, false, deps);

  // Cache standard crane vehicles into container for instantaneous switching
  const container = new THREE.Group();
  container.name = `cached_crane_${type}`;
  while (craneVehicleGroup.children.length > 0) {
    container.add(craneVehicleGroup.children[0]);
  }
  craneVehicleGroup.add(container);
  craneVehicleCache.set(type, {
    container,
    dynamicParts: craneDynamicParts
  });
  while (craneVehicleCache.size > MAX_CACHED_CRANES) {
    const oldestKey = craneVehicleCache.keys().next().value;
    if (oldestKey === type) break;
    const evicted = craneVehicleCache.get(oldestKey);
    craneVehicleCache.delete(oldestKey);
    if (evicted && evicted.container) disposeGeometriesOnly(evicted.container);
  }
}

// Idle pre-warming: constructs all standard crane models during browser idle time
export function warmUpCraneModels(deps) {
  const { craneVehicleGroup, state, craneVehicleCache } = deps;
  if (!craneVehicleGroup || !state) return;
  const types = ['hook_only', 'mobile_telescopic', 'crawler', 'gantry'];
  const origType = state.craneType || 'mobile_telescopic';
  for (const t of types) {
    if (!craneVehicleCache.has(t)) {
      state.craneType = t;
      buildCraneVehicle(deps);
    }
  }
  state.craneType = origType;
  buildCraneVehicle(deps);
}

// @purpose: Dựng môi trường bãi thử, preset ánh sáng/bầu trời VN, mặt sàn và vòng bán kính kỹ thuật tách từ scene.js
import { createCircularGroundGeometry } from './TerrainGeometryAndSupport.js';

export const SCENE_LABELS = {
  studio: 'Thời Gian Thực VN (Real-Time)',
  yard: 'Sân Thử Bê Tông (Daylight)',
  sheet: 'Bản Vẽ Lift Plan (CAD Sheet)',
  port: 'Thời Gian Thực VN (Real-Time)',
  urban: 'Xưởng Chiều Nắng (Sunset)',
  offshore: 'Sân Thử Bê Tông (Daylight)'
};

export const GROUND_LABELS = {
  flat: 'Sàn bê tông phẳng',
  soil: 'Nền đất đầm + đà kê',
  rough: 'Nền nghiêng / gồ ghề'
};

export function buildWorld(deps) {
  const { THREE, GFX, state, MATS, scene, envManager, floorMesh, gridHelper, envDressing, dunnageGroup, L, rebuildDunnageBlocks } = deps;
  const sceneToPreset = {
    studio: 'industrial_daylight',
    yard: 'overcast',
    sheet: 'print_plan',
    port: 'industrial_daylight',
    urban: 'sunset',
    offshore: 'overcast'
  };
  const targetPreset = sceneToPreset[state.sceneId] || 'industrial_daylight';

  if (envManager) {
    envManager.applyPreset(targetPreset);
  } else {
    // Fallback (no GFX env manager): fog color === background for soft infinite pad
    const isLightSheet = state.sceneId === 'sheet';
    let fogNear = isLightSheet ? 110 : 68;
    let fogFar = isLightSheet ? 260 : 205;
    let sky = isLightSheet ? 0xeef2f6 : 0xe4e2d8;
    // Vietnam TOD clock sync in fallback (Asia/Ho_Chi_Minh)
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
      }).formatToParts(new Date());
      const h = parseInt(parts.find(p => p.type === 'hour')?.value || '12', 10);
      const m = parseInt(parts.find(p => p.type === 'minute')?.value || '0', 10);
      const t = h + m / 60;
      if (!isLightSheet) {
        if (t >= 19.25 || t < 5.25) {
          sky = 0x0c121e;
          fogNear = 60;
          fogFar = 185;
        } else if (t >= 16.5 && t < 18.0) {
          sky = 0xd49258;
          fogNear = 65;
          fogFar = 198;
        } else if (t >= 5.25 && t < 6.5) {
          sky = 0xc8a296;
          fogNear = 65;
          fogFar = 198;
        } else if (t >= 18.0 && t < 19.25) {
          sky = 0x1e2438;
          fogNear = 60;
          fogFar = 185;
        } else {
          // Daytime: bright warm golden sunlight ("sáng màu hơi vàng nắng")
          sky = 0xe4e2d8;
          fogNear = 68;
          fogFar = 205;
        }
      }
    } catch (_) { /* keep base sky */ }
    const bg = new THREE.Color(sky);
    scene.background = bg;
    scene.fog = new THREE.Fog(bg.getHex(), fogNear, fogFar);
  }

  const isPrintSheet = state.sceneId === 'sheet';
  if (state.groundId === 'flat') {
    if (isPrintSheet) {
      floorMesh.material = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.92,
        metalness: 0.02
      });
    } else if (MATS.quayConcrete) {
      floorMesh.material = MATS.quayConcrete;
    } else {
      floorMesh.material = new THREE.MeshStandardMaterial({
        color: 0x475569,
        roughness: 0.88,
        metalness: 0.06
      });
    }
  } else {
    const groundTint = { soil: 0x5c472e, rough: 0x4b5563 };
    floorMesh.material = new THREE.MeshStandardMaterial({
      color: groundTint[state.groundId] || 0x334155,
      roughness: 0.94,
      metalness: 0.05
    });
  }

  const prevGeo = floorMesh.geometry;
  floorMesh.geometry = createCircularGroundGeometry(960, state.groundId, deps);
  if (GFX && GFX.applyGroundHorizonFade) {
    GFX.applyGroundHorizonFade(floorMesh.material, 420, 920);
  }
  floorMesh.rotation.x = 0;
  prevGeo.dispose();
  if (typeof window !== 'undefined' && window._techGridFloor) {
    const activePresetId = envManager?.currentPresetId || targetPreset;
    if (state.groundId === 'flat') {
      window._techGridFloor.syncWithPreset(activePresetId, floorMesh, MATS.quayConcrete, GFX?.applyGroundHorizonFade);
    }
  }
  gridHelper.visible = state.groundId === 'flat';

  const activePresetId = envManager?.currentPresetId || targetPreset;
  if (typeof window !== 'undefined' && GFX?.syncPortQuayGeologyStyle && floorMesh.material?.userData?.isPortQuayPbr) {
    GFX.syncPortQuayGeologyStyle(floorMesh.material, {
      soilType: state.cargoSoilType || 'concrete',
      groundId: state.groundId || 'flat',
      rainMmH: state.weather?.rainMmH || 0
    });
  }
  if (typeof window !== 'undefined' && GFX?.createPortJobsitePerimeterProps && scene) {
    if (!window._portJobsitePerimeterProps) {
      window._portJobsitePerimeterProps = GFX.createPortJobsitePerimeterProps(THREE);
      scene.add(window._portJobsitePerimeterProps.group);
    }
    window._portJobsitePerimeterProps.syncVisibility({
      presetId: activePresetId,
      sceneId: state.sceneId,
      is2dCad: Boolean(deps.camera?.isOrthographicCamera),
      groundId: state.groundId || 'flat'
    });
  }
  if (typeof window !== 'undefined' && GFX?.createPortLivingEnvironmentRig && scene) {
    if (!window._portLivingEnvironmentRig) {
      window._portLivingEnvironmentRig = GFX.createPortLivingEnvironmentRig(THREE);
      scene.add(window._portLivingEnvironmentRig.group);
    }
    window._portLivingEnvironmentRig.syncVisibility({
      presetId: activePresetId,
      sceneId: state.sceneId,
      is2dCad: Boolean(deps.camera?.isOrthographicCamera),
      groundId: state.groundId || 'flat'
    });
  }
  if (typeof window !== 'undefined' && GFX?.createPortQuayWaterfrontRig && scene) {
    if (!window._portQuayWaterfrontRig) {
      window._portQuayWaterfrontRig = GFX.createPortQuayWaterfrontRig(THREE);
      scene.add(window._portQuayWaterfrontRig.group);
    }
    window._quayFloorMaterial = floorMesh?.material || window._quayFloorMaterial || null;
    window._portQuayWaterfrontRig.syncVisibility({
      presetId: activePresetId, sceneId: state.sceneId, is2dCad: Boolean(deps.camera?.isOrthographicCamera),
      groundId: state.groundId || 'flat', floorMaterial: window._quayFloorMaterial
    });
    window._portQuayWaterfrontRig.update?.(0, { envManager: deps.envManager || null, scene });
  }

  // Clear any previous dressing — keep ONLY flat-ground CAD engineering reference lines (zero buildings/ships/containers!)
  while (envDressing.children.length) envDressing.remove(envDressing.children[0]);

  if (state.groundId === 'flat') {
    const ringColor = isPrintSheet ? 0x64748b : 0x64748b;
    const axisColor = isPrintSheet ? 0x94a3b8 : 0x475569;

    // Subtle Working-Radius Gauge Circles on Testbed Floor (R = 6m, 10m, 14m, 18m)
    const ringAlphaMajor = isPrintSheet ? 0.30 : 0.045;
    const ringAlphaMinor = isPrintSheet ? 0.18 : 0.028;
    const axisAlpha = isPrintSheet ? 0.38 : 0.055;
    [6.0, 10.0, 14.0, 18.0].forEach((r, idx) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(r - 0.025, r + 0.025, 96),
        new THREE.MeshBasicMaterial({
          color: ringColor, side: THREE.DoubleSide, transparent: true,
          opacity: idx === 1 ? ringAlphaMajor : ringAlphaMinor
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(0, 0.009, 0);
      ring.userData.noCADEdge = true;
      envDressing.add(ring);
    });

    // Clean X & Z Engineering Centerlines through Load Datum (0, 0, 0)
    const xAxisLine = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 0.03),
      new THREE.MeshBasicMaterial({ color: axisColor, transparent: true, opacity: axisAlpha, side: THREE.DoubleSide })
    );
    xAxisLine.rotation.x = -Math.PI / 2;
    xAxisLine.position.set(0, 0.009, 0);
    xAxisLine.userData.noCADEdge = true;

    const zAxisLine = new THREE.Mesh(
      new THREE.PlaneGeometry(0.03, 40),
      new THREE.MeshBasicMaterial({ color: axisColor, transparent: true, opacity: axisAlpha, side: THREE.DoubleSide })
    );
    zAxisLine.rotation.x = -Math.PI / 2;
    zAxisLine.position.set(0, 0.009, 0);
    zAxisLine.userData.noCADEdge = true;

    envDressing.add(xAxisLine, zAxisLine);
  }

  const hudScene = typeof document !== 'undefined' ? document.getElementById('hud-scene') : null;
  if (hudScene) {
    hudScene.textContent = `${L(
      { studio: 'Engineering studio', yard: 'Concrete test pad', sheet: 'Lift-plan CAD sheet' }[state.sceneId] || 'Engineering studio',
      SCENE_LABELS[state.sceneId] || 'Studio Kỹ Thuật'
    )} · ${L(
      { flat: 'Flat concrete', soil: 'Compacted soil', rough: 'Uneven ground' }[state.groundId] || 'Flat concrete',
      GROUND_LABELS[state.groundId] || 'Sàn bê tông phẳng'
    )}`;
  }
  if (rebuildDunnageBlocks) rebuildDunnageBlocks();
  else if (dunnageGroup) dunnageGroup.visible = true;
}

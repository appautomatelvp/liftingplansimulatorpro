// @purpose: Dựng mép cầu cảng 1920m giật cấp Z=-34.0m (tường chắn + đệm cao su + 19 cọc bích đôi ULCV cách 20m) & mặt nước hòa mượt chân trời (420..1760m)
import { applyGroundHorizonFade } from './GroundHorizonFade.js';
import {
  MARITIME_WATER_VERTEX_SHADER,
  MARITIME_WATER_FRAGMENT_SHADER,
  syncMaritimeWaterAtmosphereUniforms,
  buildUlcvMooringBollards
} from './pbr/MaritimeWaterAndBollardHelper.js';

export const QUAY_WATERFRONT_EDGE_Z = -34.0;
export const WATER_LEVEL_Y = -2.35;

export function createPortQuayWaterfrontRig(THREE) {
  const group = new THREE.Group();
  group.name = 'PortQuayWaterfrontRig';
  group.userData = { excludeFromGtao: true, noCADEdge: true };

  // 1. Concrete quay edge curb + safety yellow fascia spanning full quay width (1920m)
  const curbMat = applyGroundHorizonFade(
    new THREE.MeshStandardMaterial({ color: 0x8c9094, roughness: 0.88, metalness: 0.02 }),
    420, 920
  );
  const curbMesh = new THREE.Mesh(new THREE.BoxGeometry(1920, 0.14, 0.54), curbMat);
  curbMesh.name = 'QuayCopingCurb';
  curbMesh.position.set(0, 0.05, QUAY_WATERFRONT_EDGE_Z - 0.10);
  curbMesh.receiveShadow = true;

  const fasciaMat = applyGroundHorizonFade(
    new THREE.MeshStandardMaterial({ color: 0xdc9e24, roughness: 0.78, metalness: 0.04 }),
    420, 920
  );
  const fasciaMesh = new THREE.Mesh(new THREE.BoxGeometry(1920, 0.09, 0.12), fasciaMat);
  fasciaMesh.name = 'QuayHazardFascia';
  fasciaMesh.position.set(0, 0.075, QUAY_WATERFRONT_EDGE_Z - 0.34);

  // 2. Stepped vertical concrete seawall dropping below water level (-3.80m) + wet tidal apron
  const wallMat = applyGroundHorizonFade(
    new THREE.MeshStandardMaterial({ color: 0x384047, roughness: 0.92, metalness: 0.02 }),
    420, 920
  );
  const wallMesh = new THREE.Mesh(new THREE.BoxGeometry(1920, 3.88, 0.68), wallMat);
  wallMesh.name = 'QuaySeawallFace';
  wallMesh.position.set(0, -1.94, QUAY_WATERFRONT_EDGE_Z - 0.04);
  wallMesh.receiveShadow = true;

  const tidalMat = applyGroundHorizonFade(
    new THREE.MeshStandardMaterial({ color: 0x1c2729, roughness: 0.68, metalness: 0.05 }),
    420, 920
  );
  const tidalMesh = new THREE.Mesh(new THREE.BoxGeometry(1920, 0.78, 0.72), tidalMat);
  tidalMesh.name = 'QuaySeawallTidalBand';
  tidalMesh.position.set(0, WATER_LEVEL_Y + 0.10, QUAY_WATERFRONT_EDGE_Z - 0.05);

  // 3. Cylindrical rubber quay fenders bolted along the vertical seawall face (1 InstancedMesh draw call)
  const fenderGeo = new THREE.CylinderGeometry(0.24, 0.24, 1.45, 12);
  const fenderMat = applyGroundHorizonFade(
    new THREE.MeshStandardMaterial({ color: 0x1b2028, roughness: 0.86, metalness: 0.04 }),
    420, 920
  );
  const fenderXs = [];
  for (let x = -270; x <= 270; x += 15) fenderXs.push(x);
  const instFenders = new THREE.InstancedMesh(fenderGeo, fenderMat, fenderXs.length);
  instFenders.name = 'QuaySeawallRubberFenders';
  const dummy = new THREE.Object3D();
  fenderXs.forEach((x, idx) => {
    dummy.position.set(x, -1.05, QUAY_WATERFRONT_EDGE_Z - 0.50);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    instFenders.setMatrixAt(idx, dummy.matrix);
  });
  instFenders.instanceMatrix.needsUpdate = true;

  // 4. Heavy cast-steel double-bitt ULCV mooring bollards spaced every 20.0m along the quay edge
  const bollards = buildUlcvMooringBollards(THREE, QUAY_WATERFRONT_EDGE_Z);

  // 5. Recessed animated maritime water surface (3600x2200m) fusing seamlessly into distant horizon
  const waterGeo = new THREE.PlaneGeometry(3600, 2200, 1, 1);
  waterGeo.rotateX(-Math.PI / 2);
  const waterUniforms = {
    uTime: { value: 0 },
    uWallZ: { value: QUAY_WATERFRONT_EDGE_Z },
    uDaylight: { value: 1.0 },
    uSunDir: { value: new THREE.Vector3(0.45, 0.58, 0.68).normalize() },
    uSunColor: { value: new THREE.Color(0xfff5e4) },
    uSkyHorizon: { value: new THREE.Color(0xc4d4e4) },
    uSkyZenith: { value: new THREE.Color(0x5b82ab) },
    uFogColor: { value: new THREE.Color(0xc9d7e3) }
  };
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    toneMapped: false,
    vertexShader: MARITIME_WATER_VERTEX_SHADER,
    fragmentShader: MARITIME_WATER_FRAGMENT_SHADER
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.name = 'PortSeaWaterSurface';
  waterMesh.position.set(0, WATER_LEVEL_Y, QUAY_WATERFRONT_EDGE_Z - 1099.9);
  waterMesh.renderOrder = 0;

  group.add(curbMesh, fasciaMesh, wallMesh, tidalMesh, instFenders, ...bollards.meshes, waterMesh);

  const syncVisibility = ({ presetId = 'industrial_daylight', sceneId = 'studio', is2dCad = false, groundId = 'flat', floorMaterial = null } = {}) => {
    const hide = presetId === 'dark_studio' || presetId === 'print_plan' || sceneId === 'sheet' || Boolean(is2dCad) || groundId === 'rough';
    group.visible = !hide;
    if (floorMaterial?.userData?.quayUniforms?.uWaterfrontEdgeZ) {
      floorMaterial.userData.quayUniforms.uWaterfrontEdgeZ.value = hide ? -99999.0 : QUAY_WATERFRONT_EDGE_Z;
    }
    return group.visible;
  };

  const update = (elapsedSec = 0, ctx = null) => {
    if (!group.visible) return;
    waterUniforms.uTime.value = Number(elapsedSec) || 0;
    if (ctx) syncMaritimeWaterAtmosphereUniforms(waterUniforms, ctx.envManager, ctx.scene);
  };

  return {
    group,
    waterMesh,
    wallMesh,
    waterLevelY: WATER_LEVEL_Y,
    waterfrontEdgeZ: QUAY_WATERFRONT_EDGE_Z,
    bollardSpacingM: bollards.spacingM,
    bollardCount: bollards.xs.length,
    bollardXs: bollards.xs,
    bollardZ: bollards.bollardZ,
    syncVisibility,
    update,
    dispose() {
      [curbMesh, fasciaMesh, wallMesh, tidalMesh, instFenders, ...bollards.meshes, waterMesh].forEach((m) => {
        m.geometry?.dispose?.();
        m.material?.dispose?.();
      });
    }
  };
}

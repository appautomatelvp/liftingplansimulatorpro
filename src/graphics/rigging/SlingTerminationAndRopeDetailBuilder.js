// @purpose: Dựng đầu cáp thép bấm chì + Bẹn lót cáp giọt nước có rãnh (Teardrop Thimble) + đuôi cáp 2d, khóa nối xích Hammerlock + cóc rút Shortening Clutch, khuyên đai vải bọc da & phân hóa độ cứng uốn chùng EI
import { createOvalMasterLink } from '../../sim/rigging/pool/ForgedHookAndCheeks.js';

const _termCache = new WeakMap();

/**
 * Pure mechanical bending-stiffness (EI) profile differentiating slack cable morphology:
 * - wire: high elastic spring steel EI (resists kinks, forms smooth springy arches >= 9.5d)
 * - chain: zero EI articulated links (collapses link-by-link at 90 deg flat onto deck/cargo)
 * - web / round_sling: flat compliant textile (drapes & conforms tightly over cargo edges)
 */
export function resolveMaterialSlackBendingProfile(material = 'wire', diameterMm = 20) {
  const norm = String(material || 'wire').toLowerCase();
  const dM = Math.max(0.006, (Number(diameterMm) || 20) / 1000);
  if (norm === 'chain' || norm === 'g80' || norm === 'g100') {
    return {
      materialKey: 'chain',
      bendingStiffnessNm2: 0,
      minBendRadiusM: +(0.85 * dM).toFixed(4),
      maxLinkFoldDeg: 90,
      surfaceConformity: 0.96,
      morphology: 'articulated_90deg_collapse'
    };
  }
  if (norm === 'web' || norm === 'round_sling' || norm === 'synthetic' || norm === 'poly' || norm === 'hmpe') {
    return {
      materialKey: 'web',
      bendingStiffnessNm2: 0.04,
      minBendRadiusM: 0.012,
      maxLinkFoldDeg: 165,
      surfaceConformity: 0.99,
      morphology: 'flat_conforming_ribbon'
    };
  }
  // 6x36 IWRC Steel Wire Rope: EI scales with d^4, producing springy elastic curves when slack
  const ei = +(1.85e4 * Math.pow(dM / 0.020, 4)).toFixed(2);
  return {
    materialKey: 'wire',
    bendingStiffnessNm2: Math.max(12, ei),
    minBendRadiusM: +Math.max(0.16, 9.5 * dM).toFixed(4),
    maxLinkFoldDeg: 22,
    surfaceConformity: 0.35,
    morphology: 'elastic_spring_arch'
  };
}

function getTermPool(THREE) {
  let pool = _termCache.get(THREE);
  if (pool) return pool;

  // 1) Heavy-Duty Grooved Teardrop Thimble: U-channel cross-section swept along teardrop loop (0.0mm shackle penetration)
  const thimbleSpine = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.011, 0.088, 0),
    new THREE.Vector3(-0.024, 0.052, 0),
    new THREE.Vector3(-0.025, 0.020, 0),
    new THREE.Vector3(0.000, 0.002, 0),
    new THREE.Vector3(0.025, 0.020, 0),
    new THREE.Vector3(0.024, 0.052, 0),
    new THREE.Vector3(0.011, 0.088, 0)
  ], false, 'centripetal', 0.4);

  // Build concave U-groove thimble channel (2 outer flared flanges + recessed saddle bed)
  const frames = thimbleSpine.computeFrenetFrames(24, false);
  const uProf = [
    [-0.007, -0.011], [0.003, -0.009], [0.003, 0.009], [-0.007, 0.011],
    [-0.009, 0.007], [0.000, 0.006], [0.000, -0.006], [-0.009, -0.007]
  ];
  const tPos = [], tIdx = [];
  for (let i = 0; i <= 24; i++) {
    const P = thimbleSpine.getPointAt(i / 24), T = frames.tangents[i];
    const inDir = new THREE.Vector3(-T.y, T.x, 0).normalize();
    for (let j = 0; j < uProf.length; j++) {
      const [dr, dz] = uProf[j];
      tPos.push(P.x + inDir.x * dr, P.y + inDir.y * dr, P.z + dz);
    }
  }
  const st = uProf.length;
  for (let i = 0; i < 24; i++) {
    for (let j = 0; j < st; j++) {
      const nj = (j + 1) % st;
      const a = i * st + j, b = (i + 1) * st + j, c = (i + 1) * st + nj, d = i * st + nj;
      tIdx.push(a, b, d, b, c, d);
    }
  }
  const thimbleGroovedGeo = new THREE.BufferGeometry();
  thimbleGroovedGeo.setIndex(tIdx);
  thimbleGroovedGeo.setAttribute('position', new THREE.Float32BufferAttribute(tPos, 3));
  thimbleGroovedGeo.computeVertexNormals();

  // Tangent wire rope wrap riding strictly inside the outer groove of the teardrop thimble (0.0mm shackle overlap!)
  const wireEyeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.010, 0.112, 0),
    new THREE.Vector3(-0.033, 0.056, 0),
    new THREE.Vector3(-0.032, 0.014, 0),
    new THREE.Vector3(0.000, -0.009, 0),
    new THREE.Vector3(0.032, 0.014, 0),
    new THREE.Vector3(0.033, 0.056, 0),
    new THREE.Vector3(0.010, 0.112, 0)
  ], false, 'centripetal', 0.4);
  const wireEyeGeo = new THREE.TubeGeometry(wireEyeCurve, 26, 0.0125, 10, false);

  // Tapered Swaged Ferrule Sleeve (pressed ovalized barrel + conical upper nose + ~2d dead-end rope tail)
  const ferruleBarrelGeo = new THREE.CylinderGeometry(0.023, 0.027, 0.088, 18);
  ferruleBarrelGeo.scale(1.14, 1.0, 0.86);
  const ferruleNoseConeGeo = new THREE.CylinderGeometry(0.0145, 0.023, 0.030, 18);
  ferruleNoseConeGeo.scale(1.10, 1.0, 0.88);
  const ferruleBaseBevelGeo = new THREE.CylinderGeometry(0.027, 0.022, 0.014, 18);
  ferruleBaseBevelGeo.scale(1.14, 1.0, 0.86);
  const deadEndTailGeo = new THREE.CylinderGeometry(0.0115, 0.0110, 0.052, 10); // ~2d dead-end tail past ferrule!

  // Chain Hammerlock + Shortening Clutch geometries
  const hammerHalfGeo = new THREE.TorusGeometry(0.026, 0.0105, 10, 18, Math.PI);
  const hammerPinGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.068, 12); hammerPinGeo.rotateZ(Math.PI * 0.5);
  const hammerCollarGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.018, 12); hammerCollarGeo.rotateZ(Math.PI * 0.5);
  const clutchBodyGeo = new THREE.BoxGeometry(0.044, 0.072, 0.036);
  const clutchSlotJawGeo = new THREE.BoxGeometry(0.052, 0.024, 0.016);

  pool = {
    thimbleGroovedGeo, wireEyeGeo, ferruleBarrelGeo, ferruleNoseConeGeo, ferruleBaseBevelGeo, deadEndTailGeo,
    hammerHalfGeo, hammerPinGeo, hammerCollarGeo, clutchBodyGeo, clutchSlotJawGeo
  };
  _termCache.set(THREE, pool);
  return pool;
}

/** Builds forged Wire Rope Eye with Grooved Teardrop Thimble, Tapered Swaged Ferrule & ~2d Dead-End Rope Tail. */
export function buildWireThimbleAndFerruleTermination({ THREE, MATS }) {
  const pool = getTermPool(THREE);
  const g = new THREE.Group();
  g.name = 'Wire_Rope_Eye_Termination';
  const alloyMat = MATS.forgedAlloy || MATS.galvSteel;
  const wireMat = MATS.wireRope;
  if (wireMat && wireMat.roughness != null) {
    wireMat.roughness = 0.34; // Greased metallic 6-strand sheen
    wireMat.metalness = 0.82;
  }

  const thimbleGroup = new THREE.Group();
  thimbleGroup.name = 'Thimble';
  const thimble = new THREE.Mesh(pool.thimbleGroovedGeo, alloyMat);
  thimble.name = 'Grooved_Teardrop_Thimble';
  thimbleGroup.add(thimble);
  const wireEye = new THREE.Mesh(pool.wireEyeGeo, wireMat);
  wireEye.name = 'Wire_Rope_Eye_Loop';

  const ferruleBody = new THREE.Mesh(pool.ferruleBarrelGeo, MATS.ferruleSilver || alloyMat);
  ferruleBody.position.y = 0.132; ferruleBody.name = 'Ferrule_Wire_Rope_Sleeve';
  const ferruleBase = new THREE.Mesh(pool.ferruleBaseBevelGeo, MATS.ferruleSilver || alloyMat);
  ferruleBase.position.y = 0.082;
  const ferruleCone = new THREE.Mesh(pool.ferruleNoseConeGeo, MATS.ferruleSilver || alloyMat);
  ferruleCone.position.y = 0.190; ferruleCone.name = 'Ferrule_Wire_Rope_Tip';

  // ~2d protruding dead-end wire tail angled slightly off the live standing part
  const deadEndTail = new THREE.Mesh(pool.deadEndTailGeo, wireMat);
  deadEndTail.name = 'Ferrule_Dead_End_Tail_2d';
  deadEndTail.position.set(0.017, 0.062, 0);
  deadEndTail.rotation.z = 0.16;

  const liveStub = new THREE.Mesh(pool.deadEndTailGeo, wireMat);
  liveStub.name = 'Ferrule_Rope_Stub';
  liveStub.position.set(0, 0.214, 0);

  g.add(thimbleGroup, wireEye, ferruleBase, ferruleBody, ferruleCone, deadEndTail, liveStub);
  g.userData = { hasGroovedThimble: true, hasSwagedFerrule: true, deadEndTailLengthD: 2.1 };
  return g;
}

/** Builds Alloy Chain end termination with forged Hammerlock Coupling Link & Shortening Grab Clutch. */
export function buildChainHammerlockAndClutchGroup(isTop = true, deps) {
  const { THREE, MATS } = deps;
  const pool = getTermPool(THREE);
  const g = new THREE.Group();
  g.name = isTop ? 'Chain_End_Link_Top' : 'Chain_End_Link_Bottom';
  const redMat = MATS.chainPowderRed || MATS.redMaster;
  const darkMat = MATS.darkSteel || redMat;
  const yellowMat = MATS.yellowHazard || redMat;

  const subH = 0.115, subW = 0.090, subR = 0.014, innerHalf = subH * 0.5 - subR;
  const hammer = new THREE.Group();
  hammer.name = 'Chain_Hammerlock_Coupler';
  const topBow = new THREE.Mesh(pool.hammerHalfGeo, redMat);
  topBow.position.y = innerHalf + 0.014;
  const botBow = new THREE.Mesh(pool.hammerHalfGeo, redMat);
  botBow.rotation.z = Math.PI; botBow.position.y = innerHalf - 0.014;
  const loadPin = new THREE.Mesh(pool.hammerPinGeo, darkMat);
  loadPin.name = 'Hammerlock_Load_Pin'; loadPin.position.y = innerHalf;
  const collar = new THREE.Mesh(pool.hammerCollarGeo, yellowMat);
  collar.position.y = innerHalf;
  hammer.add(topBow, botBow, loadPin, collar);

  const endLink = createOvalMasterLink(subH, subW, subR, deps);
  endLink.name = 'Chain_End_Link'; endLink.rotation.x = Math.PI; endLink.position.y = innerHalf;
  endLink.traverse((m) => { if (m.isMesh) m.material = redMat; });
  g.add(endLink, hammer);

  if (isTop) {
    const clutch = new THREE.Group();
    clutch.name = 'Chain_Shortening_Clutch';
    clutch.position.set(0, innerHalf + 0.044, 0);
    const cBody = new THREE.Mesh(pool.clutchBodyGeo, yellowMat);
    const cJaw = new THREE.Mesh(pool.clutchSlotJawGeo, darkMat);
    cJaw.position.set(0, -0.018, 0);
    const cPin = new THREE.Mesh(pool.hammerPinGeo, darkMat);
    cPin.scale.set(0.75, 0.85, 0.85);
    cPin.position.set(0, -0.018, 0);
    clutch.add(cBody, cJaw, cPin);
    g.add(clutch);
  }
  g.userData = { bearingLength: 2 * innerHalf, tubeR: subR, innerHalf, hasHammerlock: true, hasShorteningClutch: Boolean(isTop) };
  return g;
}

// @purpose: Factory chuẩn hóa createIsoStsSpreader(config) port 1:1 từ STS.html — dùng chung cho cả Tab 3 /academy/ và 100% Ngáng STS trong /app/, có dispose() sạch VRAM
import * as THREE from 'three';
import {
  STS_ISO,
  STS_FLIPPER_KEYS,
  resolveStsIsoTargets,
  computeStsTwistlockLocals,
  computeStsLiftingPointsLocal,
  computeStsBoundsMetrics
} from '../core/StsSpreaderIsoSpecs.js';
import {
  createStsMaterials,
  createBeveledBox,
  createCyl,
  createWeldedPadeye,
  buildForgedTwistlockHeadGeo,
  createISOTwistlockAssembly
} from './StsSpreaderPartsHelper.js';
import { buildMainCenterFrame } from './StsSpreaderMainFrameHelper.js';
import {
  buildMonolithicVScoopGeo,
  buildCornerFlipperAssembly,
  buildTwinLiftSubsystem,
  buildCompactHeadblockCrown,
  applyStsRigPose
} from './StsSpreaderArticulation.js';

function normalizeFlipperAngles(flippersInput, fallbackDeg = 180) {
  const out = {};
  if (typeof flippersInput === 'boolean') {
    const d = flippersInput ? 0 : 180;
    for (const k of STS_FLIPPER_KEYS) out[k] = d;
    return out;
  }
  if (typeof flippersInput === 'number') {
    const d = Math.max(0, Math.min(180, flippersInput));
    for (const k of STS_FLIPPER_KEYS) out[k] = d;
    return out;
  }
  for (const k of STS_FLIPPER_KEYS) {
    const v = flippersInput?.[k];
    if (typeof v === 'boolean') out[k] = v ? 0 : 180;
    else if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.max(0, Math.min(180, v));
    else out[k] = fallbackDeg;
  }
  return out;
}

export function createIsoStsSpreader(initialConfig = {}) {
  const { mats, textures } = createStsMaterials();
  const sharedHeadGeo = buildForgedTwistlockHeadGeo();
  const sharedScoopGeo = buildMonolithicVScoopGeo();

  const cfg = {
    mode: initialConfig.mode ?? initialConfig.sizeFt ?? '40ft',
    hasTwinLift: initialConfig.hasTwinLift !== false,
    twinGap: Number(initialConfig.twinGap) || 0.400,
    locked: initialConfig.locked !== false,
    seated: initialConfig.seated !== false,
    withHeadblock: Boolean(initialConfig.withHeadblock),
    highlightLiftingPoints: Boolean(initialConfig.highlightLiftingPoints),
    flippers: normalizeFlipperAngles(initialConfig.flippers, 180)
  };
  let targets = resolveStsIsoTargets(cfg);

  const group = new THREE.Group();
  group.name = 'ISO_STS_Spreader_Root';
  const mainFrame = buildMainCenterFrame(mats, targets.equipmentSpec, textures);
  group.add(mainFrame);
  if (cfg.withHeadblock) group.add(buildCompactHeadblockCrown(mats));

  const arms = {}, rods = {}, chains = {}, flippers = {};
  const outerTwistlocks = [], padeyes = [];

  [-1, 1].forEach((xSide) => {
    const isLeft = xSide < 0;
    const arm = new THREE.Group();
    arm.name = isLeft ? '02_Telescopic_Arm_Left' : '03_Telescopic_Arm_Right';
    group.add(arm);
    arms[isLeft ? 'L' : 'R'] = arm;

    const zLanes = isLeft ? [0.440, -0.220] : [-0.440, 0.220];
    zLanes.forEach((zl) => {
      const cx = -xSide * (STS_ISO.ENDBEAM_INNER_X + STS_ISO.SLIDING_BEAM_LEN * 0.5);
      const web = createBeveledBox(STS_ISO.SLIDING_BEAM_LEN, 0.720, 0.105, 0.004, mats.yellowGrease);
      web.position.set(cx, 0.740, zl);
      arm.add(web);
      [1.095, 0.385].forEach((fy) => {
        const flg = createBeveledBox(STS_ISO.SLIDING_BEAM_LEN, 0.036, 0.158, 0.003, mats.yellowGrease);
        flg.position.set(cx, fy, zl);
        arm.add(flg);
      });
    });

    const rod = createCyl(0.052, 0.052, 1.0, 14, mats.chrome, 'x');
    rod.position.set(0, 0.660, 0);
    group.add(rod);
    rods[isLeft ? 'L' : 'R'] = rod;

    const chainZ = isLeft ? 0.072 : -0.072;
    const trough = createBeveledBox(1.0, 0.014, 0.076, 0.002, mats.darkSteel);
    trough.position.set(0, 0.805, chainZ);
    group.add(trough);
    const upperRun = createBeveledBox(1.0, 0.030, 0.058, 0.002, mats.blackRubber);
    upperRun.position.set(0, 0.880, chainZ);
    group.add(upperRun);
    chains[isLeft ? 'L' : 'R'] = { trough, upperRun };

    const ebDepth = STS_ISO.ENDBEAM_INNER_X + STS_ISO.ENDBEAM_OUTER_X;
    const ebCenterX = (STS_ISO.ENDBEAM_OUTER_X - STS_ISO.ENDBEAM_INNER_X) * xSide * 0.5;
    const ebMatArr = [
      xSide > 0 ? mats.chevron : mats.yellow,
      xSide < 0 ? mats.chevron : mats.yellow,
      mats.yellow, mats.yellow, mats.yellow, mats.yellow
    ];
    const ebCenter = new THREE.Mesh(new THREE.BoxGeometry(ebDepth, 0.680, 1.880), ebMatArr);
    ebCenter.position.set(ebCenterX, 0.620, 0);
    ebCenter.castShadow = true;
    ebCenter.receiveShadow = true;
    arm.add(ebCenter);

    [-1, 1].forEach((zSide) => {
      const key = `${zSide > 0 ? 'F' : 'R'}${isLeft ? 'L' : 'R'}`;
      const cornerBox = createBeveledBox(0.271, 0.536, 0.272, 0.005, mats.yellow);
      cornerBox.position.set(-xSide * 0.0395, 0.292, zSide * 1.076);
      arm.add(cornerBox);

      const pad = createWeldedPadeye(STS_ISO.PADEYE_SCALE, mats);
      pad.position.set(-xSide * STS_ISO.PADEYE_OFFSET_FROM_OUTER_X, STS_ISO.PADEYE_MOUNT_Y, zSide * STS_ISO.PADEYE_Z);
      pad.rotation.y = Math.PI / 2;
      arm.add(pad);
      padeyes.push(pad);

      const tl = createISOTwistlockAssembly(mats, sharedHeadGeo, true, true);
      tl.grp.position.set(0, 0, zSide * STS_ISO.Z_TWISTLOCK);
      if (zSide < 0 && tl.lockFlag) tl.lockFlag.position.z = -0.084;
      arm.add(tl.grp);
      outerTwistlocks.push(tl);

      const flp = buildCornerFlipperAssembly(xSide, zSide, key, mats, sharedScoopGeo);
      arm.add(flp.mount);
      flippers[key] = flp.pivot;
    });
  });

  const twinSystem = cfg.hasTwinLift ? buildTwinLiftSubsystem(mats, sharedHeadGeo) : null;
  if (twinSystem) group.add(twinSystem.group);

  const rig = { arms, rods, chains, outerTwistlocks, flippers, twinSystem, padeyes };
  const live = {
    xOuter: targets.xOuter,
    xInner: targets.xInner,
    twinDropY: targets.twinDropY,
    isTwin: targets.isTwin,
    lockRad: cfg.locked ? Math.PI / 2 : 0,
    seated: cfg.seated,
    highlightLiftingPoints: cfg.highlightLiftingPoints,
    flippers: { ...cfg.flippers }
  };
  applyStsRigPose(rig, live, mats);

  const updateConfig = (opts = {}) => {
    if (opts.mode !== undefined || opts.sizeFt !== undefined) cfg.mode = opts.mode ?? opts.sizeFt;
    if (opts.twinGap !== undefined) cfg.twinGap = Number(opts.twinGap) || 0.400;
    if (opts.locked !== undefined) cfg.locked = Boolean(opts.locked);
    if (opts.seated !== undefined) cfg.seated = Boolean(opts.seated);
    if (opts.highlightLiftingPoints !== undefined) cfg.highlightLiftingPoints = Boolean(opts.highlightLiftingPoints);
    if (opts.flippers !== undefined) cfg.flippers = normalizeFlipperAngles(opts.flippers, 180);
    targets = resolveStsIsoTargets(cfg);
    live.isTwin = targets.isTwin;
    live.seated = cfg.seated;
    live.highlightLiftingPoints = cfg.highlightLiftingPoints;
    if (opts.instant) {
      live.xOuter = targets.xOuter;
      live.xInner = targets.xInner;
      live.twinDropY = targets.twinDropY;
      live.lockRad = cfg.locked ? Math.PI / 2 : 0;
      live.flippers = { ...cfg.flippers };
      applyStsRigPose(rig, live, mats);
    }
    return targets;
  };

  const stepAnimation = (dt = 1 / 60) => {
    const k = Math.min(1, Math.max(0.01, dt * 8.5));
    const lerp = (a, b) => Math.abs(b - a) < 1e-4 ? b : a + (b - a) * k;
    live.xOuter = lerp(live.xOuter, targets.xOuter);
    live.xInner = lerp(live.xInner, targets.xInner);
    live.twinDropY = lerp(live.twinDropY, targets.twinDropY);
    live.lockRad = lerp(live.lockRad, cfg.locked ? Math.PI / 2 : 0);
    for (const fk of STS_FLIPPER_KEYS) live.flippers[fk] = lerp(live.flippers[fk], cfg.flippers[fk]);
    applyStsRigPose(rig, live, mats);
  };

  const getLiftingPointsLocal = (seatingOffsetY = 0) => computeStsLiftingPointsLocal(cfg, seatingOffsetY);
  const getTwistlockWorldPoints = () => {
    group.updateMatrixWorld(true);
    return computeStsTwistlockLocals(cfg, 0).map((p) => {
      const w = new THREE.Vector3(p.x, p.y, p.z).applyMatrix4(group.matrixWorld);
      return { ...p, world: { x: +w.x.toFixed(4), y: +w.y.toFixed(4), z: +w.z.toFixed(4) } };
    });
  };
  const getLiftingPointsWorld = () => {
    group.updateMatrixWorld(true);
    return computeStsLiftingPointsLocal(cfg, 0).map((p) => {
      const w = new THREE.Vector3(p.x, p.y, p.z).applyMatrix4(group.matrixWorld);
      return { ...p, world: { x: +w.x.toFixed(4), y: +w.y.toFixed(4), z: +w.z.toFixed(4) } };
    });
  };
  const getBoundsMetrics = (seatingOffsetY = 0) => computeStsBoundsMetrics(cfg, seatingOffsetY);

  const dispose = () => {
    const geos = new Set([sharedHeadGeo, sharedScoopGeo]);
    const matSet = new Set(Object.values(mats));
    group.traverse((o) => {
      if (o.isMesh) {
        if (o.geometry) geos.add(o.geometry);
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        ms.forEach((m) => m && matSet.add(m));
      }
    });
    geos.forEach((g) => g.dispose?.());
    matSet.forEach((m) => { m.map?.dispose?.(); m.dispose?.(); });
    textures.forEach((t) => t.dispose?.());
  };

  return { group, config: cfg, updateConfig, stepAnimation, getTwistlockWorldPoints, getLiftingPointsLocal, getLiftingPointsWorld, getBoundsMetrics, dispose };
}

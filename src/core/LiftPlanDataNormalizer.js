// @purpose: Nguồn chân lý duy nhất (SSOT thuần SI, 0 DOM/Three) chuẩn hóa toàn bộ payload Lift Plan PDF (cân bằng lực Tier 1/2, SF, BOM, JSA & SOP Mục 2-9)
const SF_MAP = { chain: 4.0, web: 7.0, round: 7.0, round_sling: 7.0, wire: 5.0, grommet: 5.0, shackle: 6.0 };

function getSf(type) {
  return SF_MAP[String(type || 'wire').trim().toLowerCase()] ?? 5.0;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function computeStaticShares(count, totalT, dims, cog, lugs) {
  if (count <= 0) return [];
  if (count === 1) return [totalT];
  const eq = totalT / count;
  const L = Math.max(1.0, Number(dims?.length) || 6.0);
  const W = Math.max(0.8, Number(dims?.width) || 2.4);
  const cx = Number(cog?.x) || 0, cz = Number(cog?.z) || 0;
  const shares = [];
  for (let i = 0; i < count; i++) {
    const lx = Number.isFinite(Number(lugs?.[i]?.x)) ? Number(lugs[i].x) : (count === 2 ? (i === 0 ? L * 0.45 : -L * 0.45) : (i === 0 || i === 3 ? L * 0.45 : -L * 0.45));
    const lz = Number.isFinite(Number(lugs?.[i]?.z)) ? Number(lugs[i].z) : (count === 2 ? 0 : (i < 2 ? W * 0.45 : -W * 0.45));
    const wx = 1 + clamp((lx * cx) / Math.max(0.25, (L * 0.45) ** 2), -0.45, 0.45);
    const wz = count > 2 ? (1 + clamp((lz * cz) / Math.max(0.2, (W * 0.45) ** 2), -0.35, 0.35)) : 1;
    shares.push(Math.max(eq * 0.35, eq * wx * wz));
  }
  const sum = shares.reduce((a, b) => a + b, 0) || 1;
  return shares.map((s) => (s / sum) * totalT);
}

function balanceTierLegs(rawList, count, totalVertT, {
  role, tierName, defaultAngleDeg, defaultLenM, defaultWllT, defaultType, defaultDiaMm,
  isStaticRef, dims, cog, lugs
}) {
  if (count <= 0) return { legs: [], mode: 'NONE', vertSumT: 0 };
  const shares = computeStaticShares(count, totalVertT, dims, cog, lugs);
  const sliced = Array.from({ length: count }, (_, i) => rawList[i] || {});
  const angles = sliced.map((c) => clamp(Math.abs(Number(c.angleDeg) || defaultAngleDeg), 15, 90));
  const rawLives = sliced.map((c) => Number(c.tensionT) || 0);
  const liveVert = sliced.reduce((acc, c, i) => acc + rawLives[i] * Math.sin((angles[i] * Math.PI) / 180), 0);
  const useLive = !isStaticRef && totalVertT > 0.05 && liveVert >= totalVertT * 0.85 && liveVert <= totalVertT * 1.35;
  const corr = useLive && Math.abs(liveVert - totalVertT) > totalVertT * 0.02 ? (totalVertT / liveVert) : 1.0;

  const legs = sliced.map((c, i) => {
    const angleDeg = angles[i];
    const sinA = Math.max(0.15, Math.sin((angleDeg * Math.PI) / 180));
    const laf = +(1 / sinA).toFixed(3);
    const type = c.type || defaultType || 'wire';
    const designSF = getSf(type);
    const wllT = Math.max(0.5, Number(c.wllT) || defaultWllT);
    const mblT = +(wllT * designSF).toFixed(2);
    const tensionT = +(useLive ? rawLives[i] * corr : (shares[i] / sinA)).toFixed(2);
    const lengthM = Number(c.lengthM) || defaultLenM;
    const diaMm = Math.round(Number(c.diaMm) || defaultDiaMm || 22);
    const actualSF = +(tensionT > 0.01 ? Math.min(99.9, mblT / tensionT) : designSF).toFixed(2);
    const utilPct = +(wllT > 0 ? (tensionT / wllT) * 100 : 0).toFixed(1);
    const elongMm = Number.isFinite(Number(c.elongationMm))
      ? +Number(c.elongationMm).toFixed(1)
      : +(mblT > 0 ? Math.min(18, (tensionT / mblT) * lengthM * 32) : 0).toFixed(1);
    return {
      id: c.id || (role === 'upper' ? `U${i + 1}` : `L${i + 1}`),
      role, tierName,
      name: c.name || (role === 'upper' ? `Tầng 1 #${i + 1}` : `Nhánh #${i + 1}`),
      type, diaMm, lengthM, elongationMm: elongMm, angleDeg: +angleDeg.toFixed(1),
      vertexBetaDeg: +(Math.max(0, 180 - 2 * angleDeg)).toFixed(1),
      laf, tensionT, wllT: +wllT.toFixed(1), designSF, mblT, actualSF, utilPct
    };
  });
  const vertSumT = +legs.reduce((s, l) => s + l.tensionT * Math.sin((l.angleDeg * Math.PI) / 180), 0).toFixed(2);
  return { legs, mode: useLive ? 'LIVE_SUSPENDED' : 'STATIC_REFERENCE', vertSumT };
}

function resolveActiveTopology(st, live, planModel) {
  const rawBeam = String(live?.beamType || planModel?.rigging?.spreaderType || 'spreader').toLowerCase();
  const beamType = rawBeam.includes('none') ? 'none'
    : (rawBeam.includes('twistlock') || rawBeam.includes('telescopic') || rawBeam.includes('container_spreader') ? 'container_spreader'
      : (rawBeam.includes('basket') ? 'basket' : (rawBeam.includes('frame') ? 'frame'
        : (rawBeam.includes('h-section') || rawBeam.includes('h_beam') || rawBeam.includes('lifting_beam') ? 'lifting_beam'
          : (rawBeam === 'none' ? 'none' : (live?.beamType || 'spreader'))))));
  const hasSpreader = beamType !== 'none' && live?.hasSpreader !== false;
  const fixedQc = st.stsFleetFamily === 'hook_beam' || st.stsFleetFamily === 'headblock';
  const isStsDirect = !fixedQc && beamType === 'container_spreader' && st.stsAttachMode !== 'cable';
  const isDirectHookBeam = (beamType === 'lifting_beam' || beamType === 'h_beam') && st.liftingBeamTopMode === 'direct_hook';
  const nLugs = Math.max(2, Math.min(8, Number(planModel?.cargo?.padEyes?.length) || Number(live?.lowerCables?.length) || 4));
  let upperCount = 0, lowerCount = nLugs;
  if (isStsDirect) { upperCount = 0; lowerCount = 0; }
  else if (fixedQc) {
    upperCount = st.stsSubRigMode === 'ramshorn_spreader' ? 2 : (st.stsSubRigMode === 'ramshorn_basket' ? 4 : 0);
    lowerCount = nLugs;
  } else if (!hasSpreader) { upperCount = 0; lowerCount = nLugs; }
  else {
    upperCount = isDirectHookBeam ? 0 : (beamType === 'frame' || beamType === 'basket' ? 4 : 2);
    lowerCount = (beamType === 'lifting_beam' || beamType === 'h_beam') && st.liftingBeamBottomMode === 'direct' ? 0 : nLugs;
  }
  return { beamType, hasSpreader, fixedQc, isStsDirect, isDirectHookBeam, upperCount, lowerCount, nLugs };
}

function buildEquipmentSopSteps(topo, windLim, vi, kpa = 350) {
  const wStr = windLim.toFixed(1);
  if (topo.isStsDirect) {
    return vi ? [
      { stepNumber: 1, name: 'Kiểm tra hiện trường & vùng an toàn', description: `Cô lập bán kính 30m cầu cảng; kiểm tra gió <= ${wStr} m/s và trạng thái ngáng STS.` },
      { stepNumber: 2, name: 'Khớp ngáng & khóa 4 gù Twistlock', description: 'Hạ ngáng chụp khít 4 góc ISO 1161, xoay khóa 90° đồng bộ và xác nhận đèn khóa.' },
      { stepNumber: 3, name: 'Nhấc thử kiểm tra cân bằng (150 mm)', description: 'Nhấc 150 mm khỏi mặt sàn/rơ-moóc, giữ 60s kiểm tra độ nghiêng <= 2° và phanh tời.' },
      { stepNumber: 4, name: 'Di chuyển trên ray / bãi an toàn', description: 'Giữ tĩnh không tối thiểu 2.0 m qua vật cản; vận hành trolley/tời mượt, tránh rung lắc.' },
      { stepNumber: 5, name: 'Hạ bãi / dẫn hướng & mở khóa gù', description: 'Hạ nhẹ theo rãnh dẫn hướng ở 0.15 m/s; xác nhận tiếp đất hoàn toàn mới mở khóa Twistlock.' }
    ] : [
      { stepNumber: 1, name: 'Pre-Lift & 30m Exclusion Zone', description: `Cordon off 30m quay zone; verify wind speed <= ${wStr} m/s and STS spreader readiness.` },
      { stepNumber: 2, name: 'Spreader Landing & Twistlock Lock', description: 'Seat telescopic spreader onto ISO 1161 corners; rotate twistlocks 90 deg and verify lock indicators.' },
      { stepNumber: 3, name: 'Trial Lift (150 mm Clearance)', description: 'Hoist 150 mm off deck/trailer; hold 60s checking tilt <= 2 deg and hoist brake hold.' },
      { stepNumber: 4, name: 'Controlled Boom Transit', description: 'Maintain >= 2.0 m obstacle clearance; smooth trolley/hoist motion to minimize pendulum swing.' },
      { stepNumber: 5, name: 'Landing & Twistlock Release', description: 'Lower smoothly at 0.15 m/s; verify full landing support before unlocking corner twistlocks.' }
    ];
  }
  const hasBeam = topo.hasSpreader;
  return vi ? [
    { stepNumber: 1, name: 'Kiểm tra chứng chỉ cáp, ma ní & nền bãi', description: `Cô lập 30m; xác minh SWL/chốt ma ní, đà kê gỗ, dây mồi Tagline và gió <= ${wStr} m/s.` },
    { stepNumber: 2, name: hasBeam ? 'Ráp dầm ngáng, cáp Tầng 1 & Tầng 2' : 'Lắp chùm cáp & ma ní vào 4 tai cẩu', description: hasBeam ? 'Bắt chốt ma ní đủ 2 nhánh Tầng 1 vào dầm ngáng và 4 nhánh Tầng 2 vào tai cẩu kiện hàng.' : 'Lắp đồng bộ 4 nhánh cáp vào vòng khuyên chủ (Master Link) và tai cẩu kiện hàng.' },
    { stepNumber: 3, name: 'Nhớm căng cáp & nhấc thử 150 mm', description: 'Nhớm căng đều các nhánh, nhấc 150 mm kiểm tra độ cân bằng góc α, nghiêng <= 2° và Lashing.' },
    { stepNumber: 4, name: 'Chuyển tải có điều phối bằng dây mồi', description: 'Di chuyển chậm giữ tĩnh không >= 2.0 m; dùng 2 dây mồi Tagline chống xoay lắc.' },
    { stepNumber: 5, name: 'Hạ lên đà gỗ kê & tháo mã ní an toàn', description: `Đặt phẳng lên đà kê (kiểm tra nền <= ${kpa} kPa); xả chùng hoàn toàn mới tháo ma ní khỏi tai cẩu.` }
  ] : [
    { stepNumber: 1, name: 'Pre-Lift Gear, Dunnage & Wind Check', description: `Cordon 30m zone; verify slings/shackle WLL, timber dunnage, taglines, and wind <= ${wStr} m/s.` },
    { stepNumber: 2, name: hasBeam ? 'Rig Spreader Beam, Tier 1 & Tier 2 Slings' : 'Rig Direct Bridle & Shackles to Pad-Eyes', description: hasBeam ? 'Connect Tier 1 bridle to spreader beam top lugs and Tier 2 drop slings to cargo pad-eyes.' : 'Connect multi-leg bridle via master link and shackles to cargo pad-eyes with corner guards.' },
    { stepNumber: 3, name: 'Slack Take-Up & 150 mm Trial Lift', description: 'Pre-tension legs evenly; hoist 150 mm and verify alpha angle, tilt <= 2 deg, and lashing.' },
    { stepNumber: 4, name: 'Controlled Transit with Taglines', description: 'Maintain >= 2.0 m obstacle clearance using dual non-conductive taglines to damp yaw.' },
    { stepNumber: 5, name: 'Landing on Dunnage & De-Rigging', description: `Land level onto timber dunnage within ${kpa} kPa soil limit; slacken slings fully before pin removal.` }
  ];
}

export function normalizeLiftPlanData(planModel = {}, liveState = null, livePhy = null) {
  const ctx = planModel?.liveContext || {};
  const st = liveState || ctx.state || ctx || {};
  const phy = livePhy || ctx.phy || {};
  const live = planModel?.liveRigging || {};
  const vi = (planModel?.lang || st.lang || 'vi') !== 'en';
  const topo = resolveActiveTopology(st, live, planModel);

  const cargoGrossT = Math.max(0.1, Number(planModel?.cargo?.grossWeightKg || 16000) / 1000);
  const spreaderMassT = topo.hasSpreader ? Math.max(0, Number(planModel?.rigging?.spreaderMassKg || 0) / 1000) : 0;
  const clearanceM = Number(live?.groundClearanceM ?? phy?.groundClearance ?? 0);
  const isStaticRef = clearanceM < 0.03 || Boolean(ctx.isResting);
  const defaultType = st.slingType || (live?.upperCables?.[0]?.type || live?.lowerCables?.[0]?.type || 'wire');
  const lowerFallbackWll = Number(live?.lowerCables?.[0]?.wllT || planModel?.rigging?.lowerConnections?.wllT || st.wllPerLeg || 12);
  const upperFallbackWll = Number(live?.upperCables?.[0]?.wllT || planModel?.rigging?.topBridle?.wllT || 25);
  const dims = planModel?.cargo?.dimensionsM || { length: 6.06, width: 2.44, height: 2.59 };
  const cog = planModel?.cargo?.cogOffsetM || { x: 0, y: 0, z: 0 };
  const lugs = planModel?.cargo?.padEyes || [];

  const rawUp = Array.isArray(live?.upperCables) ? live.upperCables : [];
  const rawLo = Array.isArray(live?.lowerCables) ? live.lowerCables : [];
  const effUpCount = rawUp.length > 0 && rawUp.length < topo.upperCount ? rawUp.length : topo.upperCount;
  const effLoCount = rawLo.length > 0 && rawLo.length < topo.lowerCount ? rawLo.length : topo.lowerCount;

  const tier1Bal = balanceTierLegs(rawUp, effUpCount, cargoGrossT + spreaderMassT, {
    role: 'upper', tierName: vi ? 'Tầng 1 (Móc ➔ Dầm)' : 'Tier 1 (Hook ➔ Beam)',
    defaultAngleDeg: planModel?.rigging?.topBridle?.slingAngleDeg || 60, defaultLenM: planModel?.rigging?.topBridle?.lengthM || 8.0,
    defaultWllT: upperFallbackWll, defaultType, defaultDiaMm: 26, isStaticRef, dims, cog, lugs: [{ x: dims.length * 0.45, z: 0 }, { x: -dims.length * 0.45, z: 0 }]
  });
  const tier2Bal = balanceTierLegs(rawLo, effLoCount, cargoGrossT, {
    role: 'leg', tierName: topo.hasSpreader ? (vi ? 'Tầng 2 (Dầm ➔ Hàng)' : 'Tier 2 (Beam ➔ Cargo)') : (vi ? 'Tầng 1 (Móc ➔ Hàng)' : 'Tier 1 (Hook ➔ Cargo)'),
    defaultAngleDeg: topo.hasSpreader ? 88.5 : 60, defaultLenM: topo.hasSpreader ? 2.0 : 8.0,
    defaultWllT: lowerFallbackWll, defaultType, defaultDiaMm: 20, isStaticRef, dims, cog, lugs
  });

  const allLegs = [...tier1Bal.legs, ...tier2Bal.legs];
  const minAlphaDeg = allLegs.length ? Math.min(...allLegs.map((l) => l.angleDeg)) : (topo.isStsDirect ? 90.0 : 60.0);
  const maxTensionLeg = allLegs.reduce((b, l) => (!b || l.tensionT > b.tensionT ? l : b), null);
  const maxUtilLeg = allLegs.reduce((b, l) => (!b || l.utilPct > b.utilPct ? l : b), null);
  const alpha1Deg = tier1Bal.legs[0]?.angleDeg || (topo.hasSpreader ? 60.0 : minAlphaDeg);
  const beamWllT = Math.max(4, Number(live?.beamWllT || planModel?.rigging?.spreaderWllT || 40));
  const beamCompT = topo.hasSpreader && !topo.isStsDirect ? +((cargoGrossT + spreaderMassT) / (2 * Math.tan((Math.max(15, alpha1Deg) * Math.PI) / 180))).toFixed(2) : 0;
  const craneCapT = Number(planModel?.crane?.maxRatedCapacityT || 50);
  const workingRadiusM = Number(planModel?.crane?.workingRadiusM) > 0 ? Number(planModel.crane.workingRadiusM) : 4.0;
  const allowableBearingKpa = Math.round(Number(planModel?.environment?.allowableBearingKpa) || 350);
  const windLimitMps = Math.min(12.0, Number(planModel?.environment?.maxWindLimitMps || 12.0)) || 12.0;
  const windSpeedMps = Number(planModel?.environment?.windSpeedMps ?? 3.5);
  const shackleWllT = Math.max(12, Number(planModel?.rigging?.shackles?.wllT || (tier1Bal.legs[0]?.wllT || 25)));

  const bom = [{
    itemNo: 1, category: 'Hook & Master Link', name: vi ? 'Móc Cẩu & Vòng Khuyên Chủ' : 'Crane Hook & Master Link Assembly',
    spec: `Alloy Steel · SWL ${craneCapT.toFixed(0)}T`, quantity: 1, wllT: craneCapT, proofT: +(craneCapT * 2).toFixed(1),
    standard: 'Engineering Reference', remarks: vi ? `Tổng tải treo ${(cargoGrossT + spreaderMassT).toFixed(2)} T` : `Suspended ${(cargoGrossT + spreaderMassT).toFixed(2)} T`
  }];
  if (tier1Bal.legs.length) {
    const u0 = tier1Bal.legs[0];
    bom.push({
      itemNo: bom.length + 1, category: 'Tier 1 Bridle Slings', name: vi ? `Cáp Tầng 1 (${tier1Bal.legs.length} nhánh)` : `Tier 1 Slings (${tier1Bal.legs.length}-Leg)`,
      spec: `Ø${u0.diaMm}mm × L=${u0.lengthM.toFixed(2)}m · SF ${u0.designSF}:1`, quantity: tier1Bal.legs.length, wllT: u0.wllT, proofT: +(u0.wllT * 2).toFixed(1),
      standard: 'Engineering Reference', remarks: `α=${u0.angleDeg.toFixed(1)}° · Tmax=${Math.max(...tier1Bal.legs.map((x) => x.tensionT)).toFixed(2)}T`
    });
  }
  if (topo.hasSpreader) {
    bom.push({
      itemNo: bom.length + 1, category: topo.isStsDirect ? 'STS Spreader' : 'Spreader Beam',
      name: live?.beamName || planModel?.rigging?.spreaderType || 'Spreader Beam',
      spec: `Span ${Number(live?.beamSpanM || dims.length).toFixed(1)}m · SWL ${beamWllT.toFixed(0)}T`, quantity: 1, wllT: beamWllT, proofT: +(beamWllT * 1.5).toFixed(1),
      standard: 'Engineering Reference', remarks: topo.isStsDirect ? '4 Twistlocks ISO 1161' : `P_comp=${beamCompT.toFixed(1)}T (${((beamCompT / beamWllT) * 100).toFixed(1)}% WLL)`
    });
  }
  if (!topo.isStsDirect) {
    const shQty = tier1Bal.legs.length + tier2Bal.legs.length;
    bom.push({
      itemNo: bom.length + 1, category: 'Rigging Hardware', name: vi ? 'Ma Ní Móng Ngựa Chốt An Toàn' : 'Forged Safety Bow Shackles',
      spec: `Forged Alloy Steel · SWL ${shackleWllT.toFixed(1)}T`, quantity: Math.max(4, shQty), wllT: shackleWllT, proofT: +(shackleWllT * 2).toFixed(1),
      standard: 'Engineering Reference', remarks: `SF 6:1 · MBL ${(shackleWllT * 6).toFixed(0)}T`
    });
  }
  if (tier2Bal.legs.length) {
    const l0 = tier2Bal.legs[0];
    bom.push({
      itemNo: bom.length + 1, category: topo.hasSpreader ? 'Tier 2 Lower Slings' : 'Direct Bridle Slings',
      name: vi ? `${topo.hasSpreader ? 'Cáp Tầng 2' : 'Chùm Cáp Kéo'} (${tier2Bal.legs.length} nhánh)` : `${topo.hasSpreader ? 'Tier 2 Drop Slings' : 'Direct Bridle'} (${tier2Bal.legs.length}-Leg)`,
      spec: `Ø${l0.diaMm}mm × L=${l0.lengthM.toFixed(2)}m · SF ${l0.designSF}:1`, quantity: tier2Bal.legs.length, wllT: l0.wllT, proofT: +(l0.wllT * 2).toFixed(1),
      standard: 'Engineering Reference', remarks: `α=${l0.angleDeg.toFixed(1)}° · Tmax=${Math.max(...tier2Bal.legs.map((x) => x.tensionT)).toFixed(2)}T`
    });
  }
  bom.push({
    itemNo: bom.length + 1, category: 'Cargo Pad-Eyes', name: vi ? 'Tai Cẩu / Lỗ Gù Kiện Hàng' : 'Cargo Lifting Pad-Eyes / Corner Castings',
    spec: 'Structural Lifting Points', quantity: topo.nLugs, wllT: lowerFallbackWll, proofT: +(lowerFallbackWll * 2).toFixed(1),
    standard: 'Engineering Reference', remarks: vi ? 'Kiểm tra NDT / MPI định kỳ' : 'Periodic NDT / MPI check'
  });

  const rawRisks = Array.isArray(planModel?.riskAssessment) ? planModel.riskAssessment : [];
  const riskAssessment = rawRisks.map((r) => topo.isStsDirect ? r : {
    ...r,
    hazard: String(r.hazard || '').replace(/\bSTS boom transit\b/gi, 'crane boom/trolley transit'),
    mitigation: String(r.mitigation || '').replace(/\bSTS boom transit\b/gi, 'crane boom/trolley transit')
  });
  const tensionMode = tier1Bal.mode === 'LIVE_SUSPENDED' || tier2Bal.mode === 'LIVE_SUSPENDED' ? 'LIVE_SUSPENDED' : 'STATIC_REFERENCE';
  return {
    topology: topo, tensionMode, cargoGrossT: +cargoGrossT.toFixed(2), spreaderMassT: +spreaderMassT.toFixed(2),
    upperLegs: tier1Bal.legs, lowerLegs: tier2Bal.legs, allLegs,
    tier1VertSumT: tier1Bal.vertSumT, tier2VertSumT: tier2Bal.vertSumT,
    minAlphaDeg: +minAlphaDeg.toFixed(1), alpha1Deg: +alpha1Deg.toFixed(1), maxLaf: +(1 / Math.max(0.15, Math.sin((minAlphaDeg * Math.PI) / 180))).toFixed(3),
    maxTensionT: maxTensionLeg ? maxTensionLeg.tensionT : 0, maxUtilPct: maxUtilLeg ? maxUtilLeg.utilPct : 0,
    beamWllT, beamCompT, craneCapT, workingRadiusM, allowableBearingKpa, shackleWllT, windSpeedMps, windLimitMps,
    bom, riskAssessment, sequenceSteps: buildEquipmentSopSteps(topo, windLimitMps, vi, allowableBearingKpa)
  };
}

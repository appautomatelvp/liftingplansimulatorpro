// @purpose: Đánh giá 6 Luật Bất Biến AAA trên hình học 3D thực (Box3, Quaternion, WorldPos, Cable Polyline & Telemetry)
const RAD2DEG = 180 / Math.PI;

export const AAA_RULE_META = {
  AAA_01_ZERO_GAP: { id: 'AAA_01_ZERO_GAP', name: 'Zero-Gap Coupling', suspectedFiles: ['src/rigging/StsUnifiedPhysicsAdapter.js', 'src/graphics/TransportRigBuilder.js', 'src/rigging/UnifiedShackleSync.js', 'src/graphics/TrailerTwistlockVisuals.js'] },
  AAA_02_ZERO_CLIPPING: { id: 'AAA_02_ZERO_CLIPPING', name: 'Zero Mesh Clipping & Floor Guard', suspectedFiles: ['src/graphics/MeshPenetrationGuard.js', 'src/graphics/TrailerTipperRig.js', 'src/rigging/TransportMultibodyPhysics.js', 'src/sim/physics/beams/BeamSolidDepenetration.js'] },
  AAA_03_CABLE_LAW: { id: 'AAA_03_CABLE_LAW', name: 'Inextensible & Unilateral Cable Law', suspectedFiles: ['src/sim/rigging/draw_update.js', 'src/rigging/InextensibleCableGuard.js', 'src/rigging/TwoWayCableCoupler.js'] },
  AAA_04_NEWTONIAN: { id: 'AAA_04_NEWTONIAN', name: 'Newtonian Equilibrium & No-Pop Rupture', suspectedFiles: ['src/rigging/UnifiedPhysicsRuntime.js', 'src/sim/physics/cables/XpbdLoadPublisher.js', 'src/rigging/DynamicRuptureHandler.js'] },
  AAA_05_CAUSALITY: { id: 'AAA_05_CAUSALITY', name: 'Multi-Body Causality', suspectedFiles: ['src/core/TrailerTwistlockInterlock.js', 'src/core/PerTrailerContactForceSolver.js', 'src/core/UnifiedLiftDatumSolver.js', 'src/rigging/TransportMultibodyPhysics.js'] },
  AAA_06_CONTINUITY: { id: 'AAA_06_CONTINUITY', name: 'Zero-Teleport Continuity', suspectedFiles: ['src/rigging/UnifiedHandoverController.js', 'src/ui/demo/DemoSmoothTransitions.js', 'src/sim/physics/step_engine.js'] },
  NO_AIRBORNE_DOOR_BURST: { id: 'NO_AIRBORNE_DOOR_BURST', name: 'No Airborne Container Door Burst', suspectedFiles: ['src/rigging/destruction/ContainerDoorBurstPhysics.js', 'src/rigging/destruction/StructuredDestructionCoordinator.js'] },
  NO_DOOR_FLOOR_CLIP: { id: 'NO_DOOR_FLOOR_CLIP', name: 'No Container Door Floor Penetration', suspectedFiles: ['src/rigging/destruction/ContainerDoorBurstPhysics.js'] },
  STRICT_MATERIAL_DEBRIS: { id: 'STRICT_MATERIAL_DEBRIS', name: 'Strict Material-Matched Debris Only', suspectedFiles: ['src/rigging/destruction/WoodenCrateShatterPhysics.js', 'src/rigging/destruction/StructuredDestructionCoordinator.js'] },
  NO_FLOATING_DEBRIS_OR_SPILL: { id: 'NO_FLOATING_DEBRIS_OR_SPILL', name: 'No Floating Debris or Out-of-OBB Bulk Spill', suspectedFiles: ['src/rigging/destruction/BulkOrganicFlowMesh.js', 'src/rigging/destruction/WoodenCrateShatterPhysics.js'] },
  DOUBLE_SIDED_CONTAINER_SHELL: { id: 'DOUBLE_SIDED_CONTAINER_SHELL', name: 'Double-Sided Container Shell (No One-Way Wall)', suspectedFiles: ['src/graphics/IsoContainerGlbLoader.js', 'src/graphics/ContainerPaintAndContrast.js'] }
};

function makeViolation(ruleKey, ctx, frameIndex, objectsInvolved, measuredValue, threshold, extraFiles = [], severity = 'CRITICAL') {
  const meta = AAA_RULE_META[ruleKey];
  return {
    ruleId: meta.id,
    ruleName: meta.name,
    severity,
    scenario: ctx.scenario || 'default',
    actOrPhase: ctx.actOrPhase || 'live',
    frameIndex,
    objectsInvolved,
    measuredValue,
    threshold,
    suspectedFiles: extraFiles.length ? extraFiles : meta.suspectedFiles
  };
}

function boxOverlapDepth(a, b) {
  if (!a || !b) return 0;
  const ox = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
  const oy = Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY);
  const oz = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
  if (ox <= 0 || oy <= 0 || oz <= 0) return 0;
  return Math.min(ox, oy, oz);
}

function quatAngleDeg(q1, q2) {
  if (!q1 || !q2) return 0;
  const dot = Math.abs(q1[0] * q2[0] + q1[1] * q2[1] + q1[2] * q2[2] + q1[3] * q2[3]);
  return 2 * Math.acos(Math.min(1, Math.max(-1, dot))) * RAD2DEG;
}

export function evaluateSixAaaRules(snap, prev, ctx, tracker) {
  const out = [];
  const f = snap.frameIndex;
  const add = (rule, objs, val, thr, files, sev) => out.push(makeViolation(rule, ctx, f, objs, val, thr, files, sev));

  // --- AAA-01: Zero-Gap Coupling ---
  if (snap.stsDirectLocked && snap.spreader && snap.cargo) {
    const gapY = Math.abs(snap.stsTwistlockBottomY - snap.cargo.maxY);
    if (gapY > 0.005) {
      add('AAA_01_ZERO_GAP', ['STS_Spreader', 'Cargo'], `stsGapY=${(gapY * 1000).toFixed(1)}mm`, '<= 5mm');
    }
    if (snap.groundClearance > 0.15) {
      const ang = quatAngleDeg(snap.spreader.quat, snap.cargo.quat);
      if (ang > 1.5) {
        add('AAA_01_ZERO_GAP', ['STS_Spreader', 'Cargo'], `stsAngleDiff=${ang.toFixed(2)}deg`, '<= 1.5deg');
      }
    }
  }
  if (snap.maxShackleGapM != null && snap.maxShackleGapM > 0.006) {
    add('AAA_01_ZERO_GAP', ['Shackle', 'PadEye'], `shackleGap=${(snap.maxShackleGapM * 1000).toFixed(1)}mm`, '<= 6mm', ['src/rigging/UnifiedShackleSync.js']);
  }
  for (const rig of snap.rigs || []) {
    if (rig.kingpinGapM != null && !rig.kingpinSheared && rig.kingpinGapM > 0.025) {
      add('AAA_01_ZERO_GAP', [`Tractor_${rig.id}`, `Trailer_${rig.id}`], `kingpinGap=${(rig.kingpinGapM * 1000).toFixed(1)}mm`, '<= 25mm');
    }
    if (rig.lockedTwistlockGapM != null && rig.lockedTwistlockGapM > 0.005) {
      add('AAA_01_ZERO_GAP', [`Trailer_${rig.id}_Twistlock`, 'Cargo'], `twGap=${(rig.lockedTwistlockGapM * 1000).toFixed(1)}mm`, '<= 5mm');
    }
  }

  // --- AAA-02: Zero Mesh Clipping & Floor Guard ---
  const floorChecks = [
    ['Cargo', snap.cargo?.minY, snap.cargo?.lowestMesh],
    ['STS_Spreader', snap.spreader?.minY, snap.spreader?.lowestMesh],
    ...(snap.rigs || []).flatMap((r) => [
      [`Trailer_${r.id}`, r.trailerBox?.minY, r.trailerBox?.lowestMesh],
      [`Tractor_${r.id}`, r.tractorBox?.minY, r.tractorBox?.lowestMesh]
    ])
  ];
  for (const [name, minY, meshTag] of floorChecks) {
    if (Number.isFinite(minY) && minY < -0.008) {
      add('AAA_02_ZERO_CLIPPING', [name, 'Floor'], `minY=${(minY * 1000).toFixed(1)}mm (${meshTag || 'mesh'})`, '>= -8mm');
    }
  }
  if (snap.spreader && snap.cargo && snap.stsBeamBottomY != null && !snap.isOhf) {
    const penY = snap.cargo.maxY - snap.stsBeamBottomY;
    if (penY > 0.005) {
      add('AAA_02_ZERO_CLIPPING', ['STS_Spreader', 'Cargo'], `stsPenetration=${(penY * 1000).toFixed(1)}mm`, '<= 5mm');
    }
  }
  if (snap.rigs && snap.rigs.length >= 2) {
    const penAB = boxOverlapDepth(snap.rigs[0].combinedBox, snap.rigs[1].combinedBox);
    if (penAB > 0.005) {
      add('AAA_02_ZERO_CLIPPING', ['Rig_A', 'Rig_B'], `rigABOverlap=${(penAB * 1000).toFixed(1)}mm`, '<= 5mm');
    }
  }
  for (const r of snap.rigs || []) {
    if (r.tipperPenetrationM != null && r.tipperPenetrationM > 0.005) {
      add('AAA_02_ZERO_CLIPPING', [`Tipper_${r.id}`, 'Cargo'], `tipperPen=${(r.tipperPenetrationM * 1000).toFixed(1)}mm`, '<= 5mm');
    }
    if (r.tractorTrailerPenM != null && r.tractorTrailerPenM > 0.005) {
      add('AAA_02_ZERO_CLIPPING', [`Tractor_${r.id}`, `Trailer_${r.id}`], `chassisPen=${(r.tractorTrailerPenM * 1000).toFixed(1)}mm`, '<= 5mm');
    }
  }
  if (snap.cableOogPenM != null && snap.cableOogPenM > 0.005) {
    add('AAA_02_ZERO_CLIPPING', ['Cable', 'OOG_Cargo'], `cableOogPen=${(snap.cableOogPenM * 1000).toFixed(1)}mm`, '<= 5mm');
  }

  // --- AAA-03: Inextensible & Unilateral Cable Law (includes hard CABLE_RUBBER_BAND chord/L0 > 1.02 guard) ---
  for (const c of snap.cables || []) {
    if (c.broken || c.L0 <= 0.25 || !Number.isFinite(c.arcLen)) continue;
    const chordRatio = Number.isFinite(c.chord) ? (c.chord / c.L0) : 0;
    if (chordRatio > 1.02) {
      add('AAA_03_CABLE_LAW', [`Cable_${c.index}`], `CABLE_RUBBER_BAND chordRatio=${chordRatio.toFixed(4)} (chord=${c.chord.toFixed(3)}/L0=${c.L0.toFixed(3)})`, '<= 1.020');
      continue;
    }
    const isSlack = c.chord < 0.995 * c.L0;
    if (!isSlack) {
      const ratio = c.arcLen / c.L0;
      if (ratio < 0.995 || ratio > 1.02) {
        add('AAA_03_CABLE_LAW', [`Cable_${c.index}`], `tautRatio=${ratio.toFixed(4)} (L=${c.arcLen.toFixed(3)}/L0=${c.L0.toFixed(3)})`, '[0.995, 1.020]');
      }
    } else {
      if (c.tensionT > 0.01) {
        add('AAA_03_CABLE_LAW', [`Cable_${c.index}`], `slackTension=${c.tensionT.toFixed(3)}t`, '=== 0');
      }
      const ratio = c.arcLen / c.L0;
      if (ratio < 0.98 || ratio > 1.015) {
        add('AAA_03_CABLE_LAW', [`Cable_${c.index}`], `slackArcRatio=${ratio.toFixed(4)}`, '[0.980, 1.015]');
      }
    }
  }

  // --- AAA-04: Newtonian Equilibrium & No-Pop Rupture ---
  if (snap.isStaticSuspended && snap.expectedTotalLoadT > 0.5 && snap.measuredLiftLoadT > 0.1) {
    const errPct = Math.abs(snap.measuredLiftLoadT - snap.expectedTotalLoadT) / snap.expectedTotalLoadT * 100;
    if (errPct > 2.5) {
      add('AAA_04_NEWTONIAN', ['Hook_Load', 'Cargo'], `loadErr=${errPct.toFixed(2)}% (${snap.measuredLiftLoadT.toFixed(2)}t vs ${snap.expectedTotalLoadT.toFixed(2)}t)`, '<= 2.5%');
    }
  }
  if (prev && snap.brokenCableCount > prev.brokenCableCount && (prev.groundClearance || 0) > 2.0) {
    tracker.rupture = { y0: snap.cargoPos[1], tilt0: snap.cargoTiltDeg, t0: snap.timeSec, checked: false };
  }
  if (tracker.rupture && !tracker.rupture.checked && snap.cargoPos) {
    const dtR = snap.timeSec - tracker.rupture.t0;
    if (snap.cargoVelY > 0.05 || snap.cargoPos[1] > tracker.rupture.y0 + 0.015) {
      add('AAA_04_NEWTONIAN', ['Cargo', 'Rupture'], `pop vy=${snap.cargoVelY.toFixed(3)}m/s dy=${((snap.cargoPos[1] - tracker.rupture.y0) * 1000).toFixed(1)}mm`, 'vy<=0.05 & dy<=15mm');
      tracker.rupture.checked = true;
    } else if (dtR >= 0.25) {
      const dropped = (tracker.rupture.y0 - snap.cargoPos[1]) > 0.01 || Math.abs(snap.cargoTiltDeg - tracker.rupture.tilt0) > 0.5;
      if (!dropped) {
        add('AAA_04_NEWTONIAN', ['Cargo', 'Rupture'], `stalledAfter0.25s dy=${(snap.cargoPos[1] - tracker.rupture.y0).toFixed(3)}m`, 'fall or tilt > 0.5deg');
      }
      tracker.rupture.checked = true;
    }
  }

  // --- AAA-05: Multi-Body Causality ---
  if (snap.lockedTrailerLiftCheck) {
    const { rigId, trailerLiftM, trailerTiltDeg, redHazard } = snap.lockedTrailerLiftCheck;
    if ((trailerLiftM <= 0.02 && trailerTiltDeg <= 0.5) || !redHazard) {
      add('AAA_05_CAUSALITY', [`Trailer_${rigId}`, 'Cargo'], `ghostLift lift=${trailerLiftM.toFixed(3)}m tilt=${trailerTiltDeg.toFixed(2)}deg hazard=${redHazard}`, 'lift>20mm|tilt>0.5deg & hazard');
    }
  }
  if (snap.rigBSuspensionCheck) {
    const { heaveB, heaveA } = snap.rigBSuspensionCheck;
    if (heaveB < 0.04 || heaveB > 0.10 || Math.abs(heaveA) > 0.001) {
      add('AAA_05_CAUSALITY', ['Rig_A', 'Rig_B'], `heaveB=${(heaveB * 100).toFixed(1)}cm heaveA=${(heaveA * 1000).toFixed(2)}mm`, 'B:4-10cm, A<=1mm');
    }
  }
  if (prev && snap.stsDirectUnlocked && snap.spreader && prev.spreader && snap.cargoPos && prev.cargoPos) {
    const dSprY = snap.spreader.pos[1] - prev.spreader.pos[1];
    const dCargoY = Math.abs(snap.cargoPos[1] - prev.cargoPos[1]);
    if (dSprY > 0.25 && dCargoY > 0.01) {
      add('AAA_05_CAUSALITY', ['STS_Spreader', 'Cargo'], `unlockedStsPulledCargo dCargoY=${(dCargoY * 1000).toFixed(1)}mm`, '<= 10mm');
    }
  }

  // --- AAA-06: Zero-Teleport Continuity ---
  const hasNan = (arr) => Array.isArray(arr) && arr.some((v) => !Number.isFinite(v));
  if (hasNan(snap.cargoPos) || hasNan(snap.cargo?.quat)) {
    add('AAA_06_CONTINUITY', ['Cargo'], 'NaN/Infinity detected', 'finite numbers');
  } else if (prev && !snap.expectedJump && snap.cargoPos && prev.cargoPos) {
    const dt = Math.max(0.016, snap.timeSec - prev.timeSec);
    const dFrames = Math.max(1, snap.frameIndex - prev.frameIndex);
    const dPos = Math.hypot(snap.cargoPos[0] - prev.cargoPos[0], snap.cargoPos[1] - prev.cargoPos[1], snap.cargoPos[2] - prev.cargoPos[2]);
    const maxPos = 12.0 * dt + 0.03;
    if (dPos > maxPos) {
      add('AAA_06_CONTINUITY', ['Cargo'], `teleport dPos=${dPos.toFixed(3)}m in dt=${dt.toFixed(3)}s`, `<= ${maxPos.toFixed(3)}m`);
    }
    const dAng = quatAngleDeg(snap.cargo?.quat, prev.cargo?.quat);
    if (dAng > 10.0 * dFrames) {
      add('AAA_06_CONTINUITY', ['Cargo'], `angularJump=${dAng.toFixed(2)}deg`, `<= ${(10 * dFrames).toFixed(1)}deg`);
    }
  }

  // --- v7.7 Strict Game QA Rules (Rules 7..11) ---
  const dqa = snap.destructionQa;
  if (dqa) {
    if (dqa.maxDoorAngleDeg > 3.0 && Number.isFinite(dqa.cargoMinY) && dqa.cargoMinY > 0.08) {
      add('NO_AIRBORNE_DOOR_BURST', ['Cargo_Doors', 'Floor'], `doorAngle=${dqa.maxDoorAngleDeg}deg at cargoMinY=${dqa.cargoMinY}m`, 'door<=3deg while airborne (>0.08m)');
    }
    if (dqa.doorWorldMinY != null && dqa.doorWorldMinY < -0.005) {
      add('NO_DOOR_FLOOR_CLIP', ['Cargo_Doors', 'Floor'], `doorMinY=${(dqa.doorWorldMinY * 1000).toFixed(1)}mm`, '>= -5mm');
    }
    if (!dqa.isWoodCrateCargo && dqa.woodDebrisCount > 0) {
      add('STRICT_MATERIAL_DEBRIS', ['Cargo', 'WoodDebris'], `woodDebrisCount=${dqa.woodDebrisCount} on non-wood cargo`, '=== 0');
    }
    if (dqa.maxSettledDebrisMinY != null && dqa.maxSettledDebrisMinY > 0.04) {
      add('NO_FLOATING_DEBRIS_OR_SPILL', ['SettledDebris', 'Floor'], `floatingMinY=${(dqa.maxSettledDebrisMinY * 1000).toFixed(1)}mm`, '<= 40mm');
    }
    if (dqa.interiorBulkPokeOutMm > 5.0) {
      add('NO_FLOATING_DEBRIS_OR_SPILL', ['InteriorBulkGrain', 'Cargo_OBB'], `bulkPokeOut=${dqa.interiorBulkPokeOutMm}mm`, '<= 5mm');
    }
    if (dqa.frontSideShellCount > 0) {
      add('DOUBLE_SIDED_CONTAINER_SHELL', ['Container_Shell'], `frontSideMeshes=${dqa.frontSideShellCount} (${dqa.frontSideSampleName})`, '=== 0');
    }
  }
  return out;
}

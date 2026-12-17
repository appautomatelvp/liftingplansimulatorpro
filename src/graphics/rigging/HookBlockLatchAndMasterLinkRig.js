// @purpose: Gia cố Cụm Móc Cẩu Thép Rèn (Lẫy khóa lò xo Spring Safety Latch khép kín miệng móc, Puly má vát quay theo ΔhookY, Cổ xoay Swivel Trunnion & cụm Master Link + Sub-Links ngồi khít yên móc)
export const HOOK_SHEAVE_PITCH_RADIUS_M = 0.125;
export const HOOK_SADDLE_SEAT_Y = -0.386;
export const HOOK_SADDLE_BAR_RADIUS_M = 0.047;

/**
 * Equips the crane Hook Block (`hookAssemblyGroup`) with:
 * - Spring-Loaded Safety Latch coil spring + tip keeper bridging the hook throat
 * - Spoked beveled-flange Pulley Sheaves tracked for live rotation with `ΔhookY`
 * - Castle-nut Swivel Trunnion thrust bearing collar
 * - Twin forged Sub-Links nested onto the main Master Link saddle
 */
export function enhanceHookBlockLatchAndMasterLink({ THREE, MATS, hookAssemblyGroup, masterLinkMesh, createOvalMasterLink, deps }) {
  if (!THREE || !hookAssemblyGroup) return null;
  const alloyMat = MATS.forgedAlloy || MATS.galvSteel;
  const darkMat = MATS.darkSteel || alloyMat;
  const yellowMat = MATS.yellowHazard || alloyMat;
  const redMat = MATS.redMaster || alloyMat;

  // 1) Upgrade Swivel Hook with visible Return Coil Spring & Hook-Tip Keeper Seat (Spring Safety Latch)
  const swivelHook = hookAssemblyGroup.getObjectByName?.('Swivel_Hook') || hookAssemblyGroup;
  swivelHook.children?.forEach((ch) => {
    if (ch.isMesh && ch.geometry?.type === 'BoxGeometry' && ch.position.y < -0.11 && ch.position.x < -0.04) ch.visible = false;
  });
  if (!swivelHook.getObjectByName?.('Hook_Spring_Safety_Latch')) {
    const latchRig = new THREE.Group();
    latchRig.name = 'Hook_Spring_Safety_Latch';

    const coilTurns = 5;
    const coilPts = [];
    for (let i = 0; i <= 30; i++) {
      const t = i / 30, ang = t * coilTurns * Math.PI * 2;
      coilPts.push(new THREE.Vector3(-0.024 + Math.cos(ang) * 0.011, -0.098 + Math.sin(ang) * 0.011, -0.020 + t * 0.040));
    }
    const springGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 28, 0.0022, 6, false);
    const springMesh = new THREE.Mesh(springGeo, darkMat);
    springMesh.name = 'Safety_Latch_Torsion_Spring';

    const latchStart = new THREE.Vector3(-0.024, -0.098, 0);
    const latchEnd = new THREE.Vector3(-0.128, -0.170, 0);
    const vec = latchEnd.clone().sub(latchStart);
    const stampedChannel = new THREE.Mesh(new THREE.BoxGeometry(0.016, vec.length(), 0.032), yellowMat);
    stampedChannel.name = 'Safety_Latch_Stamped_Tongue';
    stampedChannel.position.copy(latchStart).lerp(latchEnd, 0.5);
    stampedChannel.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vec.clone().normalize());

    const tipNotch = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.016, 0.034), darkMat);
    tipNotch.position.copy(latchEnd);
    latchRig.add(springMesh, stampedChannel, tipNotch);
    swivelHook.add(latchRig);
  }

  // 2) Tag & spoke the Twin Pulley Sheaves at y = 0.54 for live rolling rotation proportional to ΔhookY
  const sheaves = [];
  hookAssemblyGroup.children.forEach((ch) => {
    if (ch.isGroup && Math.abs(ch.position.y - 0.54) < 0.02 && Math.abs(Math.abs(ch.position.x) - 0.15) < 0.02) {
      ch.name = ch.position.x < 0 ? 'Hook_Pulley_Sheave_L' : 'Hook_Pulley_Sheave_R';
      const wheelRotor = new THREE.Group();
      wheelRotor.name = `${ch.name}_Rotor`;
      // Move rims & hub (except stationary upper wrapArc torus) into wheelRotor and add 6 radial tie-bolts so rotation is crisp
      const toMove = ch.children.filter((m) => m.geometry?.type !== 'TorusGeometry');
      toMove.forEach((m) => wheelRotor.add(m));
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2;
        const spokeBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.062, 6), darkMat);
        spokeBolt.rotation.x = Math.PI * 0.5;
        spokeBolt.position.set(Math.cos(ang) * 0.078, Math.sin(ang) * 0.078, 0);
        wheelRotor.add(spokeBolt);
      }
      ch.add(wheelRotor);
      sheaves.push(wheelRotor);
    }
  });

  // 3) Forged Swivel Trunnion Castle Nut & Thrust Bearing Collar
  if (!hookAssemblyGroup.getObjectByName?.('Hook_Swivel_Trunnion_Nut')) {
    const trunnionNut = new THREE.Group();
    trunnionNut.name = 'Hook_Swivel_Trunnion_Nut';
    trunnionNut.position.set(0, 0.125, 0);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.112, 16), alloyMat);
    stem.name = 'Hook_Swivel_Threaded_Stem'; stem.position.y = 0.008;
    const race = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.022, 20), alloyMat);
    race.position.y = -0.042;
    const castleNut = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.032, 6), darkMat);
    castleNut.position.y = 0.052;
    const lockPin = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.112, 8), yellowMat);
    lockPin.rotation.z = Math.PI * 0.5; lockPin.position.y = 0.058;
    trunnionNut.add(stem, race, castleNut, lockPin);
    hookAssemblyGroup.add(trunnionNut);
  }

  // 4) Nested Sub-Links seated on Master Link lower bar + record seated saddle datum
  if (masterLinkMesh && typeof createOvalMasterLink === 'function') {
    const baseSeatY = masterLinkMesh.position.y;
    masterLinkMesh.userData.seatedSaddleY = baseSeatY;
    if (!masterLinkMesh.getObjectByName?.('Master_Sub_Links_Pair')) {
      const subPair = new THREE.Group();
      subPair.name = 'Master_Sub_Links_Pair';
      const mlInnerBottomY = -(0.300 * 0.5 - 0.022);
      const subH = 0.145, subW = 0.088, subR = 0.015;
      [-0.030, 0.030].forEach((oz, idx) => {
        const sub = createOvalMasterLink(subH, subW, subR, deps);
        sub.name = idx === 0 ? 'Master_Sub_Link_L' : 'Master_Sub_Link_R';
        sub.rotation.y = Math.PI * 0.5;
        sub.rotation.x = idx === 0 ? 0.16 : -0.16;
        sub.position.set(0, mlInnerBottomY + 0.022 - (subH * 0.5 - subR), oz);
        sub.traverse((m) => { if (m.isMesh) m.material = redMat; });
        subPair.add(sub);
      });
      masterLinkMesh.add(subPair);
    }
  }

  const rigState = {
    sheaves,
    lastHookY: null,
    sheaveAngleRad: 0,
    masterLinkSettledOffsetM: 0
  };
  hookAssemblyGroup.userData.hookMechanicalRig = rigState;
  return rigState;
}

/**
 * Per-frame kinematics for Hook Block Sheaves & Master Link Saddle Seating:
 * - Rotates pulley sheaves by `Δθ = ΔhookY / R_sheave` during winch hoist/pay-out
 * - Keeps Master Link flush in hook saddle (`0.0mm` gap) under tension; settles gently (-12mm) when upper cables are slack
 */
export function updateHookBlockMechanicalKinematics(hookAssemblyGroup, {
  hookY = 0,
  upperTensionT = null,
  hasSubLinks = false
} = {}) {
  if (!hookAssemblyGroup) return null;
  const rig = hookAssemblyGroup.userData?.hookMechanicalRig;
  if (!rig) return null;

  if (Number.isFinite(hookY)) {
    if (rig.lastHookY !== null) {
      const dy = hookY - rig.lastHookY;
      // 4-part reeving: outer sheaves roll proportionally to cable pay-out speed
      rig.sheaveAngleRad += (dy * 2.0) / HOOK_SHEAVE_PITCH_RADIUS_M;
      rig.sheaves.forEach((rotor, idx) => {
        rotor.rotation.z = idx === 0 ? rig.sheaveAngleRad : -rig.sheaveAngleRad;
      });
    }
    rig.lastHookY = hookY;
  }

  const masterLink = hookAssemblyGroup.getObjectByName?.('Master_Link');
  if (masterLink && Number.isFinite(masterLink.userData?.seatedSaddleY)) {
    const subPair = masterLink.getObjectByName?.('Master_Sub_Links_Pair');
    if (subPair) subPair.visible = Boolean(hasSubLinks);
    const isSlack = upperTensionT !== null && Number(upperTensionT) <= 0.005;
    const targetSlip = isSlack ? -0.012 : 0.0;
    rig.masterLinkSettledOffsetM += (targetSlip - rig.masterLinkSettledOffsetM) * 0.25;
    masterLink.position.y = masterLink.userData.seatedSaddleY + rig.masterLinkSettledOffsetM;
    masterLink.rotation.z = isSlack ? 0.08 : 0.0;
  }
  return {
    sheaveAngleRad: +rig.sheaveAngleRad.toFixed(4),
    masterLinkSettledOffsetM: +rig.masterLinkSettledOffsetM.toFixed(4)
  };
}

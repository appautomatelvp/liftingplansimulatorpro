// @purpose: Đầu dò 5 luật kiểm định Game QA khắt khe v7.7 đọc trực tiếp từ mesh Three.js thật (cửa mở trên không, cửa xuyên sàn, sai vật liệu gỗ, mảnh vỡ/hàng rời lơ lửng, vách FrontSide 1 chiều)

export function captureDestructionQaSnapshot({ scene, state = {}, cargoNode = null, cargoBox = null, THREE }) {
  if (!scene || !THREE) return null;
  const _box = new THREE.Box3(), _mBox = new THREE.Box3();
  const _invQ = new THREE.Quaternion(), _pos = new THREE.Vector3(), _v = new THREE.Vector3();

  // 1 & 2. Measure live Door_Left/Right_Pivot open angle & 4-corner world minY
  let maxDoorAngleDeg = 0;
  let doorWorldMinY = null;
  if (cargoNode) {
    cargoNode.updateMatrixWorld(true);
    cargoNode.traverse((o) => {
      const nm = String(o.name || '');
      if (!/door_(left|right)_pivot/i.test(nm)) return;
      const origY = o.userData?._origDoorRotY ?? 0;
      const angDeg = Math.abs((o.rotation.y - origY) * (180 / Math.PI));
      if (angDeg > maxDoorAngleDeg) maxDoorAngleDeg = angDeg;
      if (angDeg > 2.0) {
        _box.makeEmpty();
        o.traverse((m) => {
          if (!m.isMesh || !m.visible || !m.geometry) return;
          if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
          if (m.geometry.boundingBox) _box.union(_mBox.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld));
        });
        if (!_box.isEmpty()) doorWorldMinY = doorWorldMinY == null ? _box.min.y : Math.min(doorWorldMinY, _box.min.y);
      }
    });
  }

  // 3. Strict material debris check: count wooden shatter debris vs whether cargo is actually wooden crate
  const ct = String(state?.cargoType || '').toLowerCase();
  const isWoodCrateCargo = ct === 'crate' || ct.includes('crate') || ct.includes('wood')
    || (ct === 'flatrack' && state?.oogHasCargo !== false && !/machinery|bare|pipe|coil|steel|turbine|generator|transformer|vehicle|boat/i.test(String(state?.oogCargoStyle || 'crate')));
  let woodDebrisCount = 0;
  const crateGroup = scene.getObjectByName('SafeLiftWoodenCrateShatterGroup');
  if (crateGroup?.visible) {
    crateGroup.traverse((o) => {
      if (o.isMesh && o.visible && /BrokenWood|BowlFracturedCrateShell|BreachedWoodenCrateShell/i.test(String(o.name || o.parent?.name || ''))) {
        woodDebrisCount++;
      }
    });
  }

  // 4. Floating settled debris & interior bulk OBB containment check
  let maxSettledDebrisMinY = null;
  let interiorBulkPokeOutMm = 0;
  const checkDebrisGroup = (grp) => {
    if (!grp?.visible) return;
    for (let i = 0; i < grp.children.length; i++) {
      const ch = grp.children[i];
      if (!ch.visible || /Dust|Steam|Stream/i.test(ch.name || '')) continue;
      if (/BrokenWoodPlank|BrokenWoodRail|RippedPolyHood|SnappedOrangeStrap|SpilledCarton|SpilledWoodCrate|ChainHalfLink/i.test(ch.name || '')) {
        _box.setFromObject(ch);
        if (!_box.isEmpty() && _box.min.y < 10) {
          maxSettledDebrisMinY = maxSettledDebrisMinY == null ? _box.min.y : Math.max(maxSettledDebrisMinY, _box.min.y);
        }
      }
    }
  };
  const fxDiag = (typeof window !== 'undefined' && window.SafeLiftDestructionFx?.getDiagnostics) ? window.SafeLiftDestructionFx.getDiagnostics() : null;
  const crateSettled = Boolean(fxDiag?.crate?.shattered && fxDiag?.crate?.allSleeping);
  const spillSettled = Boolean(fxDiag?.interior?.spilled && fxDiag?.interior?.allSleeping);
  if (crateSettled) checkDebrisGroup(crateGroup);
  if (spillSettled) checkDebrisGroup(scene.getObjectByName('SafeLiftContainerInteriorSpillGroup'));

  const interiorBulkMesh = cargoNode?.getObjectByName?.('InteriorBulkGrainMesh');
  if (interiorBulkMesh?.visible && interiorBulkMesh.geometry?.attributes?.position && cargoNode) {
    const L = Number(state?.L) || 6.058, W = Number(state?.W) || 2.438, H = Number(state?.H) || 2.591;
    cargoNode.getWorldPosition(_pos); cargoNode.getWorldQuaternion(_invQ).invert();
    const posAttr = interiorBulkMesh.geometry.attributes.position;
    interiorBulkMesh.updateMatrixWorld(true);
    for (let i = 0; i < posAttr.count; i++) {
      _v.fromBufferAttribute(posAttr, i).applyMatrix4(interiorBulkMesh.matrixWorld).sub(_pos).applyQuaternion(_invQ);
      const ex = Math.max(0, Math.abs(_v.x) - L * 0.5);
      const ey = Math.max(0, Math.abs(_v.y) - H * 0.5);
      const ez = Math.max(0, Math.abs(_v.z) - W * 0.5);
      const pokeMm = Math.max(ex, ey, ez) * 1000;
      if (pokeMm > interiorBulkPokeOutMm) interiorBulkPokeOutMm = pokeMm;
    }
  }

  // 5. Double-sided container shell check (no FrontSide one-way transparent walls/doors on ISO GLBs)
  let frontSideShellCount = 0;
  let frontSideSampleName = '';
  const glbHolder = cargoNode?.getObjectByName?.('isoContainerGlbHolder');
  if (glbHolder?.visible) {
    const visitShell = (o) => {
      if (!o || !o.visible) return;
      const nm = String(o.name || '');
      // Skip maritime decal/IoT tracker overlay groups — audit 100% of structural ISO container shell walls/doors/roof!
      if (/SafeLiftMaritimeTagsGroup|device_3d_|plate|tag_|decal|placard|seal|stencil|label|hotspot|cog|badge|marker/i.test(nm)) return;
      if (o.isMesh && o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (let i = 0; i < mats.length; i++) {
          const m = mats[i];
          if (!m || m.transparent) continue;
          if (m.side === THREE.FrontSide) {
            frontSideShellCount++;
            if (!frontSideSampleName) frontSideSampleName = nm || m.name || 'glb_mesh';
          }
        }
      }
      if (o.children) for (let i = 0; i < o.children.length; i++) visitShell(o.children[i]);
    };
    visitShell(glbHolder);
  }

  return {
    cargoMinY: cargoBox ? +cargoBox.minY.toFixed(4) : null,
    maxDoorAngleDeg: +maxDoorAngleDeg.toFixed(2),
    doorWorldMinY: doorWorldMinY != null ? +doorWorldMinY.toFixed(4) : null,
    isWoodCrateCargo,
    woodDebrisCount,
    maxSettledDebrisMinY: maxSettledDebrisMinY != null ? +maxSettledDebrisMinY.toFixed(4) : null,
    interiorBulkPokeOutMm: +interiorBulkPokeOutMm.toFixed(2),
    frontSideShellCount,
    frontSideSampleName
  };
}

// @purpose: Dựng 100% Ngáng STS Spreader 3D CAD mới mặc định (13 mẫu GLB Fleet CAD, ẩn sạch ngáng procedural cũ, khớp gù <=5mm & khung OHF)
import { isStsOhfActive } from '../../../core/OhfSpecs.js';
import { resolveStsFleetModelForState } from '../../../core/StsFleetCatalog.js';
import { mountOhfFrameUnderSts } from '../../../graphics/OhfFrameLoader.js';
import { mountStsFleetCadIntoGroup } from '../../../graphics/StsFleetCadLoader.js';

export function buildStsSpreaderMeshes(deps) {
  const {
    THREE, MATS, RIG, state, spreaderRootGroup,
    resolveStsFitToCargo, addIsoTwistlockFeet, isStsDirectAttach,
    addPickMark, addJointShackle
  } = deps;

  const fit = resolveStsFitToCargo();
  const { outerL, outerW, halfX, halfZ, ft, iso } = fit;
  const fleetEntry = resolveStsFleetModelForState(state, fit);

  const isMultiWide = fleetEntry && (fleetEntry.mode === 'tandem_2x40' || fleetEntry.mode === 'quad_4x20');
  const targetOuterL = (fleetEntry && state.stsFleetModelId) ? fleetEntry.outerL : ((iso && iso.outerL) || outerL);
  const targetOuterW = isMultiWide ? fleetEntry.outerW : ((iso && iso.outerW) || outerW);
  const targetSpanX = (fleetEntry && state.stsFleetModelId) ? fleetEntry.spanX : ((iso && iso.spanX) || (halfX * 2));
  const targetSpanZ = isMultiWide ? fleetEntry.spanZ : ((iso && iso.spanZ) || (halfZ * 2));
  const halfOuterX = targetOuterL * 0.5;

  // Sync STS Fleet CAD specs (dimensions, tareT & SWL) directly into rigging gear state & telemetry
  if (state.gear && state.gear.beam) {
    state.gear.beam.lengthM = targetSpanX;
    state.gear.beam.widthM = targetSpanZ;
    if (fleetEntry) {
      state.gear.beam.weightT = fleetEntry.tareT;
      state.gear.beam.swlT = fleetEntry.swlT;
    }
  }
  if (fleetEntry) {
    state.stsFleetTareT = fleetEntry.tareT;
    state.stsFleetSwlT = fleetEntry.swlT;
    spreaderRootGroup.userData.stsFleetId = fleetEntry.id;
    spreaderRootGroup.userData.stsTareT = fleetEntry.tareT;
    spreaderRootGroup.userData.stsSwlT = fleetEntry.swlT;
  }

  // v5.6: 100% DEFAULT to 13-model 3D STS Fleet CAD GLBs (never shadowed by legacy customBeamMeshes .obj!)
  mountStsFleetCadIntoGroup({
    spreaderRootGroup,
    fleetEntry,
    RIG,
    targetOuterL,
    targetOuterW,
    fallbackBuilder: (target) => {
      // Lightweight placeholder only while async .glb streams in (hidden & disposed immediately on load)
      const yellow = MATS.spreaderYellow || MATS.yellowHazard;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(targetOuterL * 0.52, 0.52, Math.min(1.1, targetOuterW * 0.42)), yellow);
      bar.userData = { gearKind: 'member', memberId: 'spreader_main', memberBody: true, isStsPlaceholder: true };
      target.add(bar);
      [-1, 1].forEach((sx) => {
        const end = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.46, Math.min(2.438, targetOuterW)), yellow);
        end.position.set(sx * (halfOuterX - 0.25), -0.09, 0);
        end.userData = { gearKind: 'member', memberId: sx > 0 ? 'endPlus' : 'endMinus', memberBody: true, isStsPlaceholder: true };
        target.add(end);
      });
    }
  });

  // Precision ISO twistlock feet aligned at exact ISO 1161 pin centers seated flush on container roof (-0.34m)
  const useHalfX = targetSpanX * 0.5;
  const useHalfZ = Math.min(1.1295, targetSpanZ * 0.5);
  addIsoTwistlockFeet(spreaderRootGroup, useHalfX, useHalfZ, -0.32, Boolean(state.stsTwinLift || fleetEntry?.mode?.startsWith('twin_2x20')));

  if (isStsOhfActive(state)) {
    mountOhfFrameUnderSts({ THREE, spreaderRootGroup, ft, stsUndersideY: -0.34 });
  }

  const cableHang = typeof isStsDirectAttach === 'function'
    ? !isStsDirectAttach()
    : (state.stsAttachMode || 'direct') === 'cable';
  const hangX = cableHang ? (fit.cargoHalfX != null ? fit.cargoHalfX : useHalfX) : useHalfX;
  const hangZ = cableHang ? (fit.cargoHalfZ != null ? fit.cargoHalfZ : useHalfZ) : useHalfZ;

  addPickMark(hangX, 0, hangZ, 'corner0');
  addPickMark(-hangX, 0, hangZ, 'corner1');
  addPickMark(-hangX, 0, -hangZ, 'corner2');
  addPickMark(hangX, 0, -hangZ, 'corner3');

  if (cableHang) {
    [[useHalfX, useHalfZ, 0], [-useHalfX, useHalfZ, 1], [-useHalfX, -useHalfZ, 2], [useHalfX, -useHalfZ, 3]].forEach((row) => {
      addJointShackle(row[0], -0.28, row[1], 'spreader_main', { role: 'leg', index: row[2] });
    });
  }
}

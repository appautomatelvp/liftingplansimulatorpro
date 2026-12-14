// @purpose: Dựng mô hình 3D ngáng chụp container STS (CAD/Procedural, Twin-Lift, Khung quá khổ OHF 20/40/45ft, chân twistlock & ma ní)
import { isStsOhfActive } from '../../../core/OhfSpecs.js';
import { resolveStsFleetModelForState } from '../../../core/StsFleetCatalog.js';
import { mountOhfFrameUnderSts } from '../../../graphics/OhfFrameLoader.js';
import { mountStsFleetCadIntoGroup } from '../../../graphics/StsFleetCadLoader.js';

export function buildStsSpreaderMeshes(deps) {
    const {
        THREE, MATS, RIG, state, spreaderRootGroup, customBeamMeshes,
        resolveStsFitToCargo, addIsoTwistlockFeet, isStsDirectAttach,
        addPickMark, addJointShackle
    } = deps;

    const fit = resolveStsFitToCargo();
    const { outerL, outerW, halfX, halfZ, ft, iso } = fit;
    const halfOuterX = outerL * 0.5;
    const halfOuterZ = outerW * 0.5;
    const targetOuterL = (iso && iso.outerL) || outerL;
    const targetOuterW = (iso && iso.outerW) || outerW;
    const targetSpanX = (iso && iso.spanX) || (halfX * 2);
    const targetSpanZ = (iso && iso.spanZ) || (halfZ * 2);

    // Beam pitch = selected STS twistlock centres (not cargo footprint when independent)
    if (state.gear && state.gear.beam) {
        state.gear.beam.lengthM = targetSpanX;
        state.gear.beam.widthM = targetSpanZ;
    }

    const stsKey = state.stsTwinLift
        ? 'sts_spreader_twin'
        : (ft <= 20 ? 'sts_spreader_20' : (ft >= 45 ? 'sts_spreader_45' : 'sts_spreader_40'));
    const stsCad = customBeamMeshes && customBeamMeshes[stsKey];
    const fleetEntry = !stsCad ? resolveStsFleetModelForState(state, fit) : null;

    if (stsCad) {
        const cad = stsCad.clone(true);
        if (RIG && RIG.calibrateStsCadToIsoEnvelope) {
            RIG.calibrateStsCadToIsoEnvelope(cad, {
                outerLength: targetOuterL,
                outerWidth: targetOuterW,
                endBeamBottomY: -0.34
            });
        } else {
            cad.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(cad);
            const sz = new THREE.Vector3();
            const c = new THREE.Vector3();
            box.getSize(sz);
            box.getCenter(c);
            cad.position.sub(c);
            cad.scale.set(targetOuterL / Math.max(0.5, sz.x), 1, targetOuterW / Math.max(0.5, sz.z));
        }

        // Hide CAD twistlocks — procedural feet sit on exact ISO hole centres
        cad.traverse(o => {
            const n = `${o.name || ''} ${o.material?.name || ''}`.toLowerCase();
            if (n.includes('twistlock')) {
                o.visible = false;
                return;
            }
            if (!o.isMesh) return;
            o.castShadow = true;
            o.receiveShadow = true;
            o.userData.gearKind = 'member';
            o.userData.memberId = 'spreader_main';
            o.userData.memberBody = true;
        });

        // Calibration for STS Twin-Lift center mechanism: align twin center modules with X = ±0.1405m
        if (state.stsTwinLift) {
            cad.traverse(child => {
                if (!child.isMesh || !child.geometry) return;
                const n = (child.name || '').toLowerCase();
                if (n.includes('twinlift_center_module')) {
                    const pos = child.geometry.attributes.position;
                    if (pos && !child.userData._twinFitted) {
                        let needsShift = false;
                        for (let i = 0; i < pos.count; i++) {
                            const x = pos.getX(i);
                            if (x < -0.28 && x > -0.6) { needsShift = true; break; }
                        }
                        if (needsShift) {
                            for (let i = 0; i < pos.count; i++) {
                                const x = pos.getX(i);
                                if (x < -0.22 && x > -0.6) pos.setX(i, x + 0.1995);
                                else if (x > 0.22 && x < 0.6) pos.setX(i, x - 0.1995);
                            }
                            pos.needsUpdate = true;
                            child.geometry.computeBoundingBox();
                        }
                        child.userData._twinFitted = true;
                    }
                }
            });
        }

        if (!(RIG && RIG.calibrateStsCadToIsoEnvelope)) {
            const box3 = new THREE.Box3().setFromObject(cad);
            cad.position.y -= (box3.min.y + 0.34);
        }

        cad.userData.gearKind = 'member';
        cad.userData.memberId = 'spreader_main';
        cad.userData.memberBody = true;
        spreaderRootGroup.add(cad);
    } else {
        mountStsFleetCadIntoGroup({
            spreaderRootGroup, fleetEntry, RIG, targetOuterL, targetOuterW,
            fallbackBuilder: (target) => {
                const yellow = MATS.spreaderYellow || MATS.yellowHazard;
                const bar = new THREE.Mesh(new THREE.BoxGeometry(outerL * 0.52, 0.55, 0.85), yellow);
                bar.userData.gearKind = 'member'; bar.userData.memberId = 'spreader_main'; bar.userData.memberBody = true;
                target.add(bar);
                [-1, 1].forEach(sx => {
                    const end = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, Math.min(2.438, outerW)), yellow);
                    end.position.set(sx * (halfOuterX - 0.275), -0.09, 0);
                    end.userData.gearKind = 'member'; end.userData.memberId = sx > 0 ? 'endPlus' : 'endMinus'; end.userData.memberBody = true;
                    target.add(end);
                });
                if (state.stsTwinLift) {
                    [-1, 1].forEach(sx => {
                        const midBlock = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.45, outerW), yellow);
                        midBlock.position.set(sx * 0.1405, -0.05, 0);
                        midBlock.userData.gearKind = 'member'; midBlock.userData.memberId = sx > 0 ? 'twinCenterPlus' : 'twinCenterMinus'; midBlock.userData.memberBody = true;
                        target.add(midBlock);
                    });
                }
            }
        });
    }

    // Corner locator pads: guarantee yellow reaches exactly ±outer/2 even if CAD drifts
    {
        const yellow = MATS.spreaderYellow || MATS.yellowHazard;
        const pads = new THREE.Group();
        pads.name = 'STS_OuterCornerPads';
        [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach((s, i) => {
            const pad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.10, 0.22), yellow);
            pad.position.set(s[0] * (halfOuterX - 0.11), -0.18, s[1] * (halfOuterZ - 0.11));
            pad.userData.gearKind = 'member';
            pad.userData.memberId = 'spreader_main';
            pad.userData.memberBody = true;
            pad.name = `OuterCorner_${i}`;
            pads.add(pad);
        });
        spreaderRootGroup.add(pads);
    }

    addIsoTwistlockFeet(spreaderRootGroup, halfX, halfZ, -0.32, state.stsTwinLift);
    if (isStsOhfActive(state)) {
        mountOhfFrameUnderSts({ THREE, spreaderRootGroup, ft, stsUndersideY: -0.34 });
    }
    if (!spreaderRootGroup.userData.hasRealStsCad && RIG && RIG.applyBrommaStsChassisFinish) {
        RIG.applyBrommaStsChassisFinish(THREE, spreaderRootGroup, {
            outerL: targetOuterL, outerW: targetOuterW, halfX, halfZ
        });
    }

    const cableHang = typeof isStsDirectAttach === 'function'
        ? !isStsDirectAttach()
        : (state.stsAttachMode || 'direct') === 'cable';
    const hangX = cableHang ? (fit.cargoHalfX != null ? fit.cargoHalfX : halfX) : halfX;
    const hangZ = cableHang ? (fit.cargoHalfZ != null ? fit.cargoHalfZ : halfZ) : halfZ;

    addPickMark(hangX, 0, hangZ, 'corner0');
    addPickMark(-hangX, 0, hangZ, 'corner1');
    addPickMark(-hangX, 0, -hangZ, 'corner2');
    addPickMark(hangX, 0, -hangZ, 'corner3');

    if (cableHang) {
        [
            [halfX, halfZ, 0], [-halfX, halfZ, 1],
            [-halfX, -halfZ, 2], [halfX, -halfZ, 3]
        ].forEach(row => {
            addJointShackle(row[0], -0.28, row[1], 'spreader_main', { role: 'leg', index: row[2] });
        });
    }
}

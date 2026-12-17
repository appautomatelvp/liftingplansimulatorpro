// @purpose: Bảng tên chuẩn ngáng và dựng mô hình 3D cho các cấu hình ngáng đơn, chữ H, đa tầng, giàn, khung và basket
export const BEAM_MESH_NAMES = {
    none: 'Bridle_Sling',
    spreader: 'Modular_Spreader_Beam',
    modulift_spreader_glb: 'Modular_Spreader_Beam',
    lifting_beam: 'Lifting_Beam',
    h_beam: 'H_Beam_Spreader',
    cascaded: 'Cascaded_Spreader_System',
    inline4: 'Cascaded_Spreader_System',
    spatial8: 'Cascaded_Spreader_System',
    inline8: 'Cascaded_Spreader_System',
    container_spreader: 'ISO_Container_Spreader',
    frame: 'H_Beam_Spreader',
    modular_truss: 'Spreader_Beam',
    basket: 'Spreader_Beam'
};

export function buildMultiBeamSpreaderMeshes(beamType, spanX, spanZ, deps) {
    const {
        THREE, MATS, RIG, state, spreaderRootGroup, customBeamMeshes,
        memberSpec, memberDiameter, tagMember, dressTubularStrut,
        addModuliftEnd, addPickMark, addJointShackle, addLugPlate,
        addIsoTwistlockFeet, cascadedTopOffsetY, createLatticeBoomMesh,
        applyCADFeatureEdges, buildTierMeshes
    } = deps;

    if (beamType === 'spreader') {
        const main = memberSpec('main');
        const od = memberDiameter('main');
        const coreLen = Math.max(0.3, Math.abs(main.a - main.b) - 0.60);
        const strutPipe = new THREE.Mesh(new THREE.CylinderGeometry(od / 2, od / 2, coreLen, 28));
        strutPipe.rotation.z = Math.PI / 2;
        strutPipe.position.set((main.a + main.b) * 0.5, 0, 0);
        tagMember(strutPipe, 'main');
        dressTubularStrut(coreLen, 0, 'x', 'main');

        addModuliftEnd(main.a, 0, 'main', main.a >= main.b ? 1 : -1, true);
        addModuliftEnd(main.b, 0, 'main', main.b > main.a ? 1 : -1, true);
        addPickMark(main.a, 0, 0, 'main');
        addPickMark(main.b, 0, 0, 'main');

        addJointShackle(main.a, 0.22, 0.000, 'main', { role: 'upper', index: 1 });
        addJointShackle(main.a, -0.22, 0.16, 'main', { role: 'leg', index: 0 });
        addJointShackle(main.a, -0.22, -0.16, 'main', { role: 'leg', index: 3 });
        addJointShackle(main.b, 0.22, 0.000, 'main', { role: 'upper', index: 0 });
        addJointShackle(main.b, -0.22, 0.16, 'main', { role: 'leg', index: 1 });
        addJointShackle(main.b, -0.22, -0.16, 'main', { role: 'leg', index: 2 });

    } else if (beamType === 'lifting_beam') {
        const main = memberSpec('main');
        const topMode = state.liftingBeamTopMode || 'bridle2';
        const bottomMode = state.liftingBeamBottomMode || 'cable';
        if (RIG && RIG.buildHStyleLiftingBeamMeshes) {
            RIG.buildHStyleLiftingBeamMeshes({
                group: spreaderRootGroup,
                yellowMat: MATS.yellowHazard,
                darkMat: MATS.darkSteel,
                spanX: main.length,
                spanZ,
                cargoDims: state,
                topMode,
                bottomMode,
                tagMesh: tagMember,
                addLug: addLugPlate,
                addPick: addPickMark,
                addShackle: addJointShackle,
                addTwistlockFeet: addIsoTwistlockFeet
            });
        } else {
            const web = new THREE.Mesh(new THREE.BoxGeometry(main.length, 0.274, 0.028, 32, 1, 1));
            tagMember(web, 'main');
        }

    } else if (beamType === 'cascaded' || beamType === 'modular_truss') {
        const topId = beamType === 'modular_truss' ? 'truss' : 'top';
        const top = memberSpec(topId);
        const yTop = (typeof cascadedTopOffsetY === 'function')
            ? cascadedTopOffsetY()
            : Math.max(beamType === 'modular_truss' ? 1.25 : 1.40, (state.hangerSlingLength || 2) + 0.40);
        if (beamType === 'modular_truss') {
            const trussMat = (MATS.yellowHazard && MATS.yellowHazard.clone)
                ? MATS.yellowHazard.clone() : MATS.yellowHazard;
            if (trussMat && trussMat.metalness != null) {
                trussMat.metalness = 0.55;
                trussMat.roughness = 0.38;
            }
            const truss = createLatticeBoomMesh(top.length, 0.52, trussMat);
            truss.rotation.z = -Math.PI / 2;
            truss.position.set(-top.length / 2, yTop, 0);
            truss.userData.memberId = topId;
            truss.userData.gearKind = 'member';
            truss.traverse(o => {
                if (o.isMesh) {
                    o.userData.gearKind = 'member';
                    o.userData.memberId = topId;
                    o.userData.memberBody = true;
                    o.castShadow = true;
                    o.receiveShadow = true;
                }
            });
            if (typeof applyCADFeatureEdges === 'function') applyCADFeatureEdges(truss, false);
            spreaderRootGroup.add(truss);
        } else {
            const od = memberDiameter(topId);
            const coreLen = Math.max(0.3, Math.abs(top.a - top.b) - 0.60);
            const mainPipe = new THREE.Mesh(new THREE.CylinderGeometry(od / 2, od / 2, coreLen, 24));
            mainPipe.rotation.z = Math.PI / 2;
            mainPipe.position.set((top.a + top.b) * 0.5, yTop, 0);
            tagMember(mainPipe, topId);
            dressTubularStrut(coreLen, yTop, 'x', topId);
        }
        addModuliftEnd(top.a, yTop, topId, top.a >= 0 ? 1 : -1, false);
        addModuliftEnd(top.b, yTop, topId, top.b >= 0 ? 1 : -1, false);

        [
            { spec: memberSpec('lowPlus'), x: top.a, hA: 0, hB: 1 },
            { spec: memberSpec('lowMinus'), x: top.b, hA: 2, hB: 3 }
        ].forEach(({ spec, x, hA, hB }) => {
            const sod = Math.max(0.08, memberDiameter(spec.id));
            const sub = new THREE.Mesh(new THREE.CylinderGeometry(sod / 2, sod / 2, spec.length, 22));
            sub.rotation.x = Math.PI / 2;
            sub.position.set(x, 0, 0);
            tagMember(sub, spec.id);
            dressTubularStrut(spec.length, 0, 'z', spec.id, x, 0);
            addLugPlate(x, 0.18, spec.a, spec.id, true);
            addLugPlate(x, 0.18, spec.b, spec.id, true);
            addLugPlate(x, -0.18, spec.a, spec.id, true);
            addLugPlate(x, -0.18, spec.b, spec.id, true);
            const upperIndex = x >= 0 ? 1 : 0;
            const legPos = x >= 0 ? 0 : 1;
            const legNeg = x >= 0 ? 3 : 2;
            addJointShackle(x, yTop + 0.22, 0, topId, { role: 'upper', index: upperIndex });
            addJointShackle(x, yTop - 0.22, 0.06, topId, { role: 'hanger', index: hA });
            addJointShackle(x, yTop - 0.22, -0.06, topId, { role: 'hanger', index: hB });
            addJointShackle(x, 0.18, spec.a, spec.id, { role: 'hangerB', index: hA });
            addJointShackle(x, 0.18, spec.b, spec.id, { role: 'hangerB', index: hB });
            addJointShackle(x, -0.18, spec.a, spec.id, { role: 'leg', index: legPos });
            addJointShackle(x, -0.18, spec.b, spec.id, { role: 'leg', index: legNeg });
            const hangerLen = Math.max(0.35, (typeof cascadedTopOffsetY === 'function'
                ? (state.hangerSlingLength || 2.0) : (yTop - 0.40)));
            [spec.a, spec.b].forEach((zEnd, i) => {
                const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, hangerLen, 8), MATS.wireRope);
                stub.position.set(x, 0.18 + hangerLen * 0.5, zEnd * 0.15);
                stub.userData.isHanger = true;
                stub.userData.gearKind = 'member';
                stub.userData.memberId = spec.id;
                stub.userData.hangerIndex = i === 0 ? hA : hB;
                spreaderRootGroup.add(stub);
            });
        });

    } else if (beamType === 'frame') {
        const thick = 0.18;
        ['railPos', 'railNeg'].forEach(id => {
            const spec = memberSpec(id);
            const z = id === 'railPos' ? spanZ / 2 : -spanZ / 2;
            const rail = new THREE.Mesh(new THREE.BoxGeometry(spec.length + thick, thick, thick));
            rail.position.z = z;
            tagMember(rail, id);
            addPickMark(spec.a, 0, z, id);
            addPickMark(spec.b, 0, z, id);
        });
        ['endPos', 'endNeg'].forEach(id => {
            const spec = memberSpec(id);
            const x = id === 'endPos' ? spanX / 2 : -spanX / 2;
            const end = new THREE.Mesh(new THREE.BoxGeometry(thick, thick, spec.length + thick));
            end.position.x = x;
            tagMember(end, id);
            addPickMark(x, 0, spec.a, id);
            addPickMark(x, 0, spec.b, id);
        });
        [[spanX / 2, spanZ / 2, 0], [-spanX / 2, spanZ / 2, 1], [-spanX / 2, -spanZ / 2, 2], [spanX / 2, -spanZ / 2, 3]].forEach(([x, z, i]) => {
            const id = z > 0 ? 'railPos' : 'railNeg';
            const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.20, 0.28), MATS.darkSteel);
            gusset.position.set(x, 0, z);
            gusset.userData.memberId = id;
            gusset.userData.gearKind = 'member';
            spreaderRootGroup.add(gusset);
            const diagRotY = Math.atan2(-z, x);
            const topLugGrp = new THREE.Group();
            topLugGrp.position.set(x, 0, z);
            topLugGrp.rotation.y = diagRotY;
            topLugGrp.userData.memberId = id;
            topLugGrp.userData.gearKind = 'member';
            const plateTop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.028), MATS.yellowHazard);
            plateTop.position.set(0, 0.18 * 0.72, 0);
            topLugGrp.add(plateTop);
            spreaderRootGroup.add(topLugGrp);
            addLugPlate(x, -0.18, z, id, true);
            addJointShackle(x, 0.18, z, id, { role: 'upper', index: i });
            addJointShackle(x, -0.18, z, id, { role: 'leg', index: i });
        });

    } else if (beamType === 'basket') {
        [{ id: 'barPos', x: spanX / 2 }, { id: 'barNeg', x: -spanX / 2 }].forEach(({ id, x }) => {
            const spec = memberSpec(id);
            const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, spec.length, 24));
            bar.rotation.x = Math.PI / 2;
            bar.position.set(x, 0, 0);
            tagMember(bar, id);
            addPickMark(x, 0, spec.a, id);
            addPickMark(x, 0, spec.b, id);
            const legA = x > 0 ? 0 : 1;
            const legB = x > 0 ? 3 : 2;
            addLugPlate(x, 0.14, spec.a, id, false);
            addLugPlate(x, -0.14, spec.a, id, false);
            addLugPlate(x, 0.14, spec.b, id, false);
            addLugPlate(x, -0.14, spec.b, id, false);
            addJointShackle(x, 0.14, spec.a, id, { role: 'upper', index: legA });
            addJointShackle(x, -0.14, spec.a, id, { role: 'leg', index: legA });
            addJointShackle(x, 0.14, spec.b, id, { role: 'upper', index: legB });
            addJointShackle(x, -0.14, spec.b, id, { role: 'leg', index: legB });
        });

    } else if (beamType === 'inline4' || beamType === 'inline8' || beamType === 'spatial8') {
        buildTierMeshes(beamType);

    } else if (customBeamMeshes[beamType]) {
        const customB = customBeamMeshes[beamType].clone();
        if (!(customB.userData && customB.userData.isNormalizedAsset)) {
            const bbox = new THREE.Box3().setFromObject(customB);
            const sz = new THREE.Vector3();
            bbox.getSize(sz);
            customB.scale.multiply(new THREE.Vector3(
                (spanX + 0.3) / Math.max(0.2, sz.x),
                1.0,
                (spanZ + 0.2) / Math.max(0.2, sz.z)
            ));
        }
        spreaderRootGroup.add(customB);
    }
}

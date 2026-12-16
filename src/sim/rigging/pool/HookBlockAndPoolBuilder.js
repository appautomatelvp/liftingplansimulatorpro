// @purpose: Dựng cụm Móc cẩu đa puly, quả cầu CoG, 8 tai cẩu/ma ní, dầm ngáng và pool 48 sợi cáp 3D tái sử dụng
import {
    createForgedCraneHookGroup,
    createHookCheekPlateGeometry,
    createOvalMasterLink,
    createDraggablePadEye
} from './ForgedHookAndCheeks.js';
import { enhanceHookBlockLatchAndMasterLink } from '../../../graphics/rigging/HookBlockLatchAndMasterLinkRig.js';

export function buildHookAndRiggingPool(deps) {
    const {
        THREE, MATS, GFX, scene, HOOK_MASTER_OFFSET_Y,
        padEyeMeshes, hwMeshes, forceArrows, sling3DPool,
        createArticulated3DSling
    } = deps;

    const hookAssemblyGroup = new THREE.Group();
    const alloyMat = MATS.forgedAlloy || MATS.galvSteel;

    // 1. 4-Part Dynamic Hoist Wire Ropes (tangent to the 2 grooved sheaves at x = ±0.15 ± 0.125)
    const hoistFallGeo = new THREE.CylinderGeometry(0.0165, 0.0165, 1.0, 12);
    for (let i = 0; i < 4; i++) {
        const fall = new THREE.Mesh(hoistFallGeo, MATS.wireRope);
        fall.name = 'hoistFall' + i;
        fall.castShadow = true;
        hookAssemblyGroup.add(fall);
    }
    const ropeL = new THREE.Mesh(hoistFallGeo, MATS.wireRope);
    ropeL.name = 'hoistRopeL';
    ropeL.visible = false;
    const ropeR = new THREE.Mesh(hoistFallGeo, MATS.wireRope);
    ropeR.name = 'hoistRopeR';
    ropeR.visible = false;
    hookAssemblyGroup.add(ropeL, ropeR);

    // 2. Twin Grooved Steel Pulley Sheaves (x = ±0.15, y = 0.54)
    [-0.15, 0.15].forEach(sx => {
        const sheaveGroup = new THREE.Group();
        sheaveGroup.position.set(sx, 0.54, 0);

        [-0.024, 0.024].forEach(fz => {
            const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.142, 0.010, 28), alloyMat);
            rim.rotation.x = Math.PI / 2;
            rim.position.z = fz;
            rim.castShadow = true;
            sheaveGroup.add(rim);
        });
        const grooveHub = new THREE.Mesh(new THREE.CylinderGeometry(0.116, 0.116, 0.044, 24), MATS.darkSteel);
        grooveHub.rotation.x = Math.PI / 2;
        sheaveGroup.add(grooveHub);

        const wrapArc = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.0165, 10, 22, Math.PI), MATS.wireRope);
        wrapArc.rotation.z = Math.PI;
        sheaveGroup.add(wrapArc);

        hookAssemblyGroup.add(sheaveGroup);
    });

    // 3. Tapered Trapezoidal Hazard-Chevron Side Cheek Plates + Internal Spacer Core
    const cheekGeo = createHookCheekPlateGeometry(THREE, 0.022);
    [-0.056, 0.056].forEach(cz => {
        const plate = new THREE.Mesh(cheekGeo, MATS.hookChevrons || MATS.yellowHazard);
        plate.position.z = cz;
        plate.castShadow = true;
        plate.receiveShadow = true;
        hookAssemblyGroup.add(plate);
    });
    if (GFX && GFX.stampHookBrandDecals) {
        GFX.stampHookBrandDecals(THREE, hookAssemblyGroup);
    }

    const trunnion = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.092, 20), MATS.darkSteel);
    trunnion.rotation.x = Math.PI / 2;
    trunnion.position.set(0, 0.125, 0);
    hookAssemblyGroup.add(trunnion);

    // 4. Three Heavy Hex Through-Bolts, Washers & Nuts
    [[-0.15, 0.54], [0.15, 0.54], [0.00, 0.225]].forEach(([bx, by]) => {
        const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.205, 16), alloyMat);
        stud.rotation.x = Math.PI / 2;
        stud.position.set(bx, by, 0);
        hookAssemblyGroup.add(stud);

        [-1, 1].forEach(sz => {
            const washer = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.007, 20), MATS.darkSteel);
            washer.rotation.x = Math.PI / 2;
            washer.position.set(bx, by, sz * 0.073);

            const hexNut = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.024, 6), alloyMat);
            hexNut.rotation.x = Math.PI / 2;
            hexNut.position.set(bx, by, sz * 0.088);
            hexNut.castShadow = true;
            hookAssemblyGroup.add(washer, hexNut);
        });
    });

    // 5. Forged Alloy Steel J-Hook with Safety Latch (inner saddle at y = -0.340)
    const forgedHook = createForgedCraneHookGroup(deps);
    forgedHook.name = 'Swivel_Hook';
    hookAssemblyGroup.add(forgedHook);

    // 6. Interlocked Forged Red Oval Master Link (exact Ring-Through-Ring: P_M = P_barHook + (a_M - r_hook)*(-Y))
    const ML_H = 0.300, ML_W = 0.180, ML_R = 0.022;
    const mlInnerHalf = ML_H * 0.5 - ML_R;
    const hookBarCenterY = -0.386;
    const hookBarR = 0.047;
    const mlCenterY = hookBarCenterY - (mlInnerHalf - hookBarR);
    const mlArcHalfH = Math.max(0.01, (ML_H - ML_W) * 0.5);
    const masterLinkMesh = createOvalMasterLink(ML_H, ML_W, ML_R, deps);
    masterLinkMesh.name = 'Master_Link';
    masterLinkMesh.position.set(0, mlCenterY, 0);
    masterLinkMesh.rotation.set(0, Math.PI / 2, 0);
    masterLinkMesh.userData.bearing = {
        topY: mlCenterY + mlInnerHalf,
        bottomY: mlCenterY - mlInnerHalf,
        bottomBarCenterY: mlCenterY - ML_H * 0.5,
        arcCenterY: mlCenterY - mlArcHalfH,
        arcRadius: ML_W * 0.5,
        tubeR: ML_R,
        height: ML_H,
        width: ML_W,
        planeNormal: new THREE.Vector3(1, 0, 0)
    };
    hookAssemblyGroup.add(masterLinkMesh);
    enhanceHookBlockLatchAndMasterLink({ THREE, MATS, hookAssemblyGroup, masterLinkMesh, createOvalMasterLink, deps });

    const grabSphere = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 12), new THREE.MeshBasicMaterial({ visible: false }));
    grabSphere.position.set(0, 0.1, 0);
    grabSphere.userData = { dragType: 'hook' };
    hookAssemblyGroup.add(grabSphere);

    hookAssemblyGroup.name = 'Crane_Hook_Block';
    scene.add(hookAssemblyGroup);
    hookAssemblyGroup.userData.gearKind = 'hook';
    hookAssemblyGroup.userData.gearIndex = 0;
    const hookPick = new THREE.Mesh(
        new THREE.SphereGeometry(0.30, 10, 8),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    hookPick.position.y = -0.15;
    hookPick.userData.gearKind = 'hook';
    hookPick.userData.gearIndex = 0;
    hookAssemblyGroup.add(hookPick);

    const plumbLineMesh = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, HOOK_MASTER_OFFSET_Y, 0), new THREE.Vector3(0, -24, 0)]),
        new THREE.LineDashedMaterial({ color: 0xfacc15, dashSize: 0.22, gapSize: 0.15, opacity: 0.65, transparent: true })
    );
    plumbLineMesh.computeLineDistances();
    hookAssemblyGroup.add(plumbLineMesh);

    const cargoRootGroup = new THREE.Group();
    cargoRootGroup.name = 'Cargo_Payload_Root';
    scene.add(cargoRootGroup);

    const cogIndicatorGroup = new THREE.Group();
    cogIndicatorGroup.name = 'Center_of_Gravity_CoG';
    const cogSphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 24, 24),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, depthTest: false })
    );
    cogSphere.name = 'Center_of_Gravity_Sphere';
    cogSphere.renderOrder = 999;
    cogSphere.userData = { dragType: 'cog', cogAxis: 'free' };

    const cogRing = new THREE.Mesh(
        new THREE.RingGeometry(0.24, 0.34, 32),
        new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, depthTest: false })
    );
    cogRing.renderOrder = 999;
    cogRing.userData = { dragType: 'cog', cogAxis: 'free' };

    const cogDropLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -2, 0), new THREE.Vector3(0, 2, 0)]),
        new THREE.LineBasicMaterial({ color: 0xfacc15, depthTest: false })
    );
    cogDropLine.renderOrder = 998;

    cogIndicatorGroup.add(cogSphere, cogRing, cogDropLine);
    if (GFX && GFX.createCoGAxisHandles) {
        cogIndicatorGroup.add(GFX.createCoGAxisHandles(THREE));
    }
    if (GFX && GFX.createCogFaceProjectionGroup) {
        cogIndicatorGroup.add(GFX.createCogFaceProjectionGroup(THREE));
    }
    cargoRootGroup.add(cogIndicatorGroup);

    for (let i = 0; i < 8; i++) {
        const padEye = createDraggablePadEye(i, deps);
        padEye.name = `Pad_Eye_Lug_Plate_LP${i + 1}`;
        cargoRootGroup.add(padEye);
        padEyeMeshes.push(padEye);

        const hwGroup = new THREE.Group();
        hwGroup.name = `Shackle_Hardware_LP${i + 1}`;
        hwGroup.userData.gearKind = 'shackle';
        hwGroup.userData.gearIndex = i;
        cargoRootGroup.add(hwGroup);
        hwMeshes.push(hwGroup);

        const arrow = new THREE.ArrowHelper(
            new THREE.Vector3(0, 1, 0),
            new THREE.Vector3(0, 0, 0),
            1.5,
            0x10b981,
            0.35,
            0.2
        );
        arrow.name = `Tension_Force_Vector_LP${i + 1}`;
        scene.add(arrow);
        forceArrows.push(arrow);
    }

    const spreaderRootGroup = new THREE.Group();
    spreaderRootGroup.name = 'Spreader_Beam_Assembly';
    spreaderRootGroup.userData.gearKind = 'beam';
    spreaderRootGroup.userData.gearIndex = 0;
    scene.add(spreaderRootGroup);

    for (let i = 0; i < 36; i++) {
        const slingObj = createArticulated3DSling(32, 500);
        slingObj.group.name = `Wire_Rope_Sling_${i + 1}`;
        scene.add(slingObj.group);
        sling3DPool.push(slingObj);
    }

    return {
        hookAssemblyGroup,
        masterLinkMesh,
        plumbLineMesh,
        cargoRootGroup,
        cogIndicatorGroup,
        cogDropLine,
        spreaderRootGroup
    };
}

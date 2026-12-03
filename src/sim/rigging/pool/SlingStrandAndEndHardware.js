// @purpose: Tạo hình học cáp thép xoắn 6 tao, cáp vải tròn nhăn, đầu mắt cáp, đốt cuối xích đỏ, thẻ an toàn và tăng đơ trên dây
import { createOvalMasterLink } from './ForgedHookAndCheeks.js';

export function createHelicalWireStrandGeometry(THREE, radius = 0.018, length = 1.0, radialSegs = 18, heightSegs = 6) {
    const geo = new THREE.CylinderGeometry(radius, radius, length, radialSegs, heightSegs, false);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const phi = Math.atan2(z, x);
        const v = (y / length) + 0.5;
        const psi = 6 * (phi + v * (Math.PI * 0.75));
        const lobe = 1.0 - 0.14 * Math.pow(1 - Math.abs(Math.cos(psi * 0.5)), 1.6);
        pos.setX(i, x * lobe);
        pos.setZ(i, z * lobe);
    }
    geo.computeVertexNormals();
    return geo;
}

export function createRoundSlingWrinkleGeometry(THREE, radius = 0.018, length = 1.0, radialSegs = 16, heightSegs = 6) {
    const geo = new THREE.CylinderGeometry(radius, radius, length, radialSegs, heightSegs, false);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const theta = Math.atan2(z, x);
        const v = y / length;
        const wrinkle = 1.0 + 0.075 * Math.sin(v * 22) + 0.04 * Math.cos(v * 40 + 2 * theta);
        pos.setX(i, x * wrinkle);
        pos.setZ(i, z * wrinkle);
    }
    geo.computeVertexNormals();
    return geo;
}

export function createChainEndHardwareGroup(isTop = true, deps) {
    const { THREE, MATS } = deps;
    const g = new THREE.Group();
    g.name = isTop ? 'Chain_End_Link_Top' : 'Chain_End_Link_Bottom';
    const redMat = MATS.chainPowderRed || MATS.redMaster;

    const subH = 0.115, subW = 0.090, subR = 0.014;
    const innerHalf = subH * 0.5 - subR;
    const sub = createOvalMasterLink(subH, subW, subR, deps);
    sub.name = 'Chain_End_Link';
    sub.rotation.x = Math.PI;
    sub.position.y = innerHalf;
    sub.traverse(m => {
        if (m.isMesh) m.material = redMat;
    });

    g.userData.bearingLength = 2 * innerHalf;
    g.userData.tubeR = subR;
    g.userData.innerHalf = innerHalf;
    g.add(sub);
    g.traverse(m => { if (m.isMesh) m.castShadow = true; });
    return g;
}

export function createRoundSlingTagGroup(THREE) {
    const g = new THREE.Group();
    g.name = 'Round_Sling_Safety_Tag';
    const tagMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.75, metalness: 0.05 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85, metalness: 0.02 });

    const mainTag = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.11, 0.004), tagMat);
    const flapTag = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.07, 0.002), whiteMat);
    flapTag.position.set(0.016, -0.012, 0.003);
    flapTag.rotation.z = 0.10;

    g.add(mainTag, flapTag);
    return g;
}

export function createGrommetSeizingEyeGroup(deps) {
    const { THREE, MATS } = deps;
    const g = new THREE.Group();
    g.name = 'Grommet_Seizing_Eye';
    const wireMat = MATS.wireRope;
    const seizingMat = MATS.galvSteel || MATS.forgedAlloy;

    const loopCurveA = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.018, 0.088, 0),
        new THREE.Vector3(-0.032, 0.042, 0),
        new THREE.Vector3( 0.000, -0.006, 0),
        new THREE.Vector3( 0.032, 0.042, 0),
        new THREE.Vector3( 0.018, 0.088, 0)
    ], false, 'centripetal', 0.4);
    const loopA = new THREE.Mesh(new THREE.TubeGeometry(loopCurveA, 18, 0.011, 8, false), wireMat);

    const loopCurveB = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.008, 0.088, 0.016),
        new THREE.Vector3(-0.022, 0.042, 0.016),
        new THREE.Vector3( 0.000, -0.006, 0.016),
        new THREE.Vector3( 0.022, 0.042, 0.016),
        new THREE.Vector3( 0.008, 0.088, 0.016)
    ], false, 'centripetal', 0.4);
    const loopB = new THREE.Mesh(new THREE.TubeGeometry(loopCurveB, 18, 0.011, 8, false), wireMat);

    const seizingSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.065, 14), seizingMat);
    seizingSleeve.position.y = 0.115;

    g.add(loopA, loopB, seizingSleeve);
    g.traverse(m => { if (m.isMesh) m.castShadow = true; });
    return g;
}

export function createSlingEyeTerminationGroup(deps) {
    const { THREE, MATS } = deps;
    const termGroup = new THREE.Group();
    termGroup.name = 'Wire_Rope_Eye_Termination';
    const alloyMat = MATS.forgedAlloy || MATS.galvSteel;

    const eyeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.010, 0.098, 0),
        new THREE.Vector3(-0.032, 0.046, 0),
        new THREE.Vector3(-0.028, 0.010, 0),
        new THREE.Vector3( 0.000, -0.008, 0),
        new THREE.Vector3( 0.028, 0.010, 0),
        new THREE.Vector3( 0.032, 0.046, 0),
        new THREE.Vector3( 0.010, 0.098, 0)
    ], false, 'centripetal', 0.4);
    const wireEye = new THREE.Mesh(new THREE.TubeGeometry(eyeCurve, 22, 0.013, 10, false), MATS.wireRope);
    wireEye.name = 'Wire_Rope_Eye_Loop';

    const thimbleCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.012, 0.078, 0),
        new THREE.Vector3(-0.022, 0.038, 0),
        new THREE.Vector3( 0.000, 0.002, 0),
        new THREE.Vector3( 0.022, 0.038, 0),
        new THREE.Vector3( 0.012, 0.078, 0)
    ], false, 'centripetal', 0.4);
    const thimbleMesh = new THREE.Mesh(new THREE.TubeGeometry(thimbleCurve, 16, 0.0085, 8, false), alloyMat);
    thimbleMesh.name = 'Thimble';

    const ferruleBody = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.027, 0.088, 16), MATS.ferruleSilver);
    ferruleBody.position.y = 0.126;
    ferruleBody.name = 'Ferrule_Wire_Rope_Sleeve';
    const ferruleCone = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.023, 0.026, 16), MATS.ferruleSilver);
    ferruleCone.position.y = 0.182;
    ferruleCone.name = 'Ferrule_Wire_Rope_Tip';
    const ropeStub = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.013, 0.055, 10), MATS.wireRope);
    ropeStub.position.y = 0.208;
    ropeStub.name = 'Ferrule_Rope_Stub';

    termGroup.add(wireEye, thimbleMesh, ferruleBody, ferruleCone, ropeStub);
    termGroup.traverse(m => { if (m.isMesh) m.castShadow = true; });
    return termGroup;
}

export function createWebEyeSleeveGroup(deps) {
    const { THREE, MATS, RIG } = deps;
    if (RIG && RIG.createEn1492WebEyeGroup) {
        return RIG.createEn1492WebEyeGroup(THREE, MATS);
    }
    const g = new THREE.Group();
    g.name = 'Synthetic_Web_Eye_Sleeve';

    const eyeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.018, 0.095, 0),
        new THREE.Vector3(-0.034, 0.048, 0),
        new THREE.Vector3( 0.000, -0.002, 0),
        new THREE.Vector3( 0.034, 0.048, 0),
        new THREE.Vector3( 0.018, 0.095, 0)
    ], false, 'centripetal', 0.35);
    const loop = new THREE.Mesh(new THREE.TubeGeometry(eyeCurve, 24, 0.007, 8, false), MATS.webGreen);
    loop.name = 'Web_Eye_Loop';
    const wearLiner = new THREE.Mesh(new THREE.TubeGeometry(eyeCurve, 16, 0.0045, 8, false), MATS.darkSteel);

    const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.10, 0.012), MATS.webGreen);
    cuff.position.y = 0.100;
    cuff.name = 'Web_Cuff';

    const stitchMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
    const stitchX1 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.003, 0.025), stitchMat);
    stitchX1.position.y = 0.095;
    stitchX1.rotation.z = 0.785;
    const stitchX2 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.003, 0.025), stitchMat);
    stitchX2.position.y = 0.095;
    stitchX2.rotation.z = -0.785;

    const tagMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.82, metalness: 0.05 });
    const tag = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.075, 0.003), tagMat);
    tag.position.set(0.036, 0.092, 0);
    tag.rotation.z = -0.22;

    g.add(loop, wearLiner, cuff, stitchX1, stitchX2, tag);
    g.traverse(m => { if (m.isMesh) m.castShadow = true; });
    return g;
}

export function createInlineTurnbuckleGroup(deps) {
    const { THREE, MATS } = deps;
    const tb = new THREE.Group();
    tb.name = 'Turnbuckle';
    const alloyMat = MATS.forgedAlloy || MATS.galvSteel;

    [-0.028, 0.028].forEach(bx => {
        const sideBar = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.28, 10), alloyMat);
        sideBar.position.x = bx;
        tb.add(sideBar);
    });
    [-0.14, 0.14].forEach(by => {
        const endBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.042, 6), MATS.redMaster);
        endBoss.position.y = by;
        tb.add(endBoss);
    });
    [-1, 1].forEach(sy => {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.14, 12), alloyMat);
        rod.position.y = sy * 0.21;
        const lockNut = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.016, 6), MATS.yellowHazard);
        lockNut.position.y = sy * 0.175;
        tb.add(rod, lockNut);
    });
    tb.visible = false;
    tb.traverse(m => { if (m.isMesh) m.castShadow = true; });
    return tb;
}

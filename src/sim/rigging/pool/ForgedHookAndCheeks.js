// @purpose: Tạo hình học ống biến tiết diện, móc cẩu rèn J-Hook, má puly vát, vòng Master Link và tai cẩu ASME BTH-1 có lỗ chốt

export function createVariableTubeGeometry(THREE, curve, tubularSegments, radialSegments, radiusFn) {
    const frames = curve.computeFrenetFrames(tubularSegments, false);
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];
    const vertex = new THREE.Vector3();
    const normal = new THREE.Vector3();

    for (let i = 0; i <= tubularSegments; i++) {
        const u = i / tubularSegments;
        const P = curve.getPointAt(u);
        const N = frames.normals[i];
        const B = frames.binormals[i];
        const r = radiusFn(u);

        for (let j = 0; j <= radialSegments; j++) {
            const v = (j / radialSegments) * Math.PI * 2;
            const sin = Math.sin(v);
            const cos = -Math.cos(v);

            normal.x = cos * N.x + sin * B.x;
            normal.y = cos * N.y + sin * B.y;
            normal.z = cos * N.z + sin * B.z;
            normal.normalize();

            vertex.x = P.x + r * normal.x;
            vertex.y = P.y + r * normal.y;
            vertex.z = P.z + r * normal.z;

            positions.push(vertex.x, vertex.y, vertex.z);
            normals.push(normal.x, normal.y, normal.z);
            uvs.push(u, j / radialSegments);
        }
    }

    const stride = radialSegments + 1;
    for (let i = 0; i < tubularSegments; i++) {
        for (let j = 0; j < radialSegments; j++) {
            const a = i * stride + j;
            const b = (i + 1) * stride + j;
            const c = (i + 1) * stride + (j + 1);
            const d = i * stride + (j + 1);
            indices.push(a, b, d);
            indices.push(b, c, d);
        }
    }

    const geo = new THREE.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    return geo;
}

export function createForgedCraneHookGroup(deps) {
    const { THREE, MATS } = deps;
    const hookGroup = new THREE.Group();
    const alloyMat = MATS.forgedAlloy || MATS.galvSteel;

    const thrustCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.042, 24), alloyMat);
    thrustCollar.position.y = 0.065;
    const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.11, 24), alloyMat);
    shank.position.y = 0.0;
    hookGroup.add(thrustCollar, shank);

    const spinePts = [
        new THREE.Vector3( 0.000, -0.035, 0),
        new THREE.Vector3( 0.028, -0.105, 0),
        new THREE.Vector3( 0.112, -0.225, 0),
        new THREE.Vector3( 0.102, -0.340, 0),
        new THREE.Vector3( 0.000, -0.386, 0),
        new THREE.Vector3(-0.098, -0.340, 0),
        new THREE.Vector3(-0.146, -0.245, 0),
        new THREE.Vector3(-0.130, -0.168, 0)
    ];
    const spineCurve = new THREE.CatmullRomCurve3(spinePts, false, 'centripetal', 0.45);
    const hookGeo = createVariableTubeGeometry(THREE, spineCurve, 44, 18, (u) => {
        if (u < 0.15) return THREE.MathUtils.lerp(0.042, 0.044, u / 0.15);
        if (u < 0.56) return THREE.MathUtils.lerp(0.044, 0.047, Math.sin(((u - 0.15) / 0.41) * Math.PI));
        return THREE.MathUtils.lerp(0.045, 0.013, Math.pow((u - 0.56) / 0.44, 0.85));
    });
    const hookMesh = new THREE.Mesh(hookGeo, alloyMat);
    hookMesh.castShadow = true;

    const tipCap = new THREE.Mesh(new THREE.SphereGeometry(0.013, 12, 10), alloyMat);
    tipCap.position.copy(spinePts[spinePts.length - 1]);

    const latchBoss = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.036, 0.042), alloyMat);
    latchBoss.position.set(-0.018, -0.098, 0);
    const latchPin = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.052, 12), MATS.darkSteel);
    latchPin.rotation.x = Math.PI / 2;
    latchPin.position.set(-0.024, -0.098, 0);

    const latchStart = new THREE.Vector3(-0.024, -0.098, 0);
    const latchEnd = new THREE.Vector3(-0.122, -0.174, 0);
    const latchVec = latchEnd.clone().sub(latchStart);
    const latchLen = latchVec.length();
    const latchBar = new THREE.Mesh(new THREE.BoxGeometry(0.012, latchLen, 0.028), alloyMat);
    latchBar.position.copy(latchStart).lerp(latchEnd, 0.5);
    latchBar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), latchVec.normalize());

    hookGroup.add(hookMesh, tipCap, latchBoss, latchPin, latchBar);
    return hookGroup;
}

export function createHookCheekPlateGeometry(THREE, depth) {
    const shape = new THREE.Shape();
    const rTop = 0.092;
    const rBot = 0.072;
    const cxL = -0.150, cyTop = 0.540;
    const cxR =  0.150;
    const cxB =  0.000, cyBot = 0.215;

    shape.absarc(cxL, cyTop, rTop, Math.PI * 0.5, Math.PI * 1.18, false);
    shape.absarc(cxB, cyBot, rBot, Math.PI * 1.18, Math.PI * 1.82, false);
    shape.absarc(cxR, cyTop, rTop, -Math.PI * 0.18, Math.PI * 0.5, false);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelThickness: 0.005,
        bevelSize: 0.005,
        bevelSegments: 2,
        curveSegments: 20
    });
    geo.translate(0, 0, -depth / 2);

    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    const spanX = Math.max(0.01, bb.max.x - bb.min.x);
    const spanY = Math.max(0.01, bb.max.y - bb.min.y);
    const uv = geo.attributes.uv;
    const pos = geo.attributes.position;
    for (let i = 0; i < uv.count; i++) {
        const u = (pos.getX(i) - bb.min.x) / spanX;
        const v = (pos.getY(i) - bb.min.y) / spanY;
        uv.setXY(i, u * 0.85, v * 0.85);
    }
    uv.needsUpdate = true;
    return geo;
}

export function createOvalMasterLink(height, width, radius, deps) {
    const { THREE, MATS } = deps;
    const group = new THREE.Group();
    const halfH = Math.max(0.01, (height - width) / 2);
    const topArc = new THREE.Mesh(new THREE.TorusGeometry(width / 2, radius, 14, 28, Math.PI), MATS.redMaster);
    topArc.position.y = halfH;
    const botArc = new THREE.Mesh(new THREE.TorusGeometry(width / 2, radius, 14, 28, Math.PI), MATS.redMaster);
    botArc.rotation.z = Math.PI;
    botArc.position.y = -halfH;
    const sideGeo = new THREE.CylinderGeometry(radius, radius, halfH * 2, 14);
    const sideL = new THREE.Mesh(sideGeo, MATS.redMaster);
    sideL.position.x = -width / 2;
    const sideR = new THREE.Mesh(sideGeo, MATS.redMaster);
    sideR.position.x = width / 2;
    const weldCollar = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.18, radius * 1.18, 0.028, 14), MATS.redMaster);
    weldCollar.position.set(width / 2, 0, 0);
    group.add(topArc, botArc, sideL, sideR, weldCollar);
    group.traverse(m => { if (m.isMesh) m.castShadow = true; });
    return group;
}

export function createBoredLugGeometry(THREE, baseHalfW, baseY, holeY, outerR, boreR, thickness) {
    const shape = new THREE.Shape();
    shape.moveTo(-baseHalfW, baseY);
    shape.lineTo(-outerR, holeY * 0.85);
    shape.absarc(0, holeY, outerR, Math.PI, 0, true);
    shape.lineTo(baseHalfW, baseY);
    shape.closePath();

    const hole = new THREE.Path();
    hole.absarc(0, holeY, boreR, 0, Math.PI * 2, false);
    shape.holes.push(hole);

    const geo = new THREE.ExtrudeGeometry(shape, {
        depth: thickness,
        bevelEnabled: true,
        bevelThickness: 0.0025,
        bevelSize: 0.0025,
        bevelSegments: 1,
        curveSegments: 24
    });
    geo.translate(0, 0, -thickness / 2);
    return geo;
}

export function createBossRingGeometry(THREE, outerR, boreR, thickness) {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, boreR, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 22 });
    geo.translate(0, 0, -thickness / 2);
    return geo;
}

export function createDraggablePadEye(lpIndex, deps) {
    const { THREE, MATS } = deps;
    const group = new THREE.Group();
    const alloyMat = MATS.forgedAlloy || MATS.galvSteel;

    const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.020, 0.16), MATS.lpHighlight);
    basePlate.position.y = 0.010;
    basePlate.name = 'lpBase';

    const weldBead = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.014, 0.046), MATS.darkSteel);
    weldBead.position.y = 0.022;

    const cheekPlate = new THREE.Mesh(
        createBoredLugGeometry(THREE, 0.082, 0.018, 0.12, 0.066, 0.022, 0.026),
        MATS.yellowHazard
    );

    const bossRing = new THREE.Mesh(
        createBossRingGeometry(THREE, 0.042, 0.022, 0.042),
        alloyMat
    );
    bossRing.position.set(0, 0.12, 0);

    const hitSphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 12, 12),
        new THREE.MeshBasicMaterial({ visible: false })
    );
    hitSphere.position.y = 0.12;
    hitSphere.userData = { dragType: 'lp', lpIndex };

    group.add(basePlate, weldBead, cheekPlate, bossRing, hitSphere);
    group.traverse(m => { if (m.isMesh && m.visible) m.castShadow = true; });
    return group;
}

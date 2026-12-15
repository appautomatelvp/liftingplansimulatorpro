// @purpose: Khởi tạo một đơn vị dây cáp 3D khớp nối hoàn chỉnh trong sling3DPool (đoạn ống, mắt xích InstancedMesh, dải cáp bẹ và các đầu khóa)
import {
    createChainEndHardwareGroup,
    createRoundSlingTagGroup,
    createGrommetSeizingEyeGroup,
    createSlingEyeTerminationGroup,
    createWebEyeSleeveGroup,
    createInlineTurnbuckleGroup
} from './SlingStrandAndEndHardware.js';

export function createArticulated3DSling(numSegments, numLinks, deps) {
    const { THREE, MATS, RIG, WIRE_SEG_GEO, CHAIN_LINK_GEO } = deps;
    const group = new THREE.Group();
    const segments = [];
    const nSeg = Math.max(8, numSegments | 0);
    const nLink = Math.max(nSeg, Math.max(numLinks | 0, 500));

    const endEyeA = createSlingEyeTerminationGroup(deps);
    const endEyeB = createSlingEyeTerminationGroup(deps);
    const webEyeA = createWebEyeSleeveGroup(deps);
    const webEyeB = createWebEyeSleeveGroup(deps);
    const chainTopA = createChainEndHardwareGroup(true, deps);
    const chainBotB = createChainEndHardwareGroup(false, deps);
    const roundTag = createRoundSlingTagGroup(THREE);
    const grommetEyeA = createGrommetSeizingEyeGroup(deps);
    const grommetEyeB = createGrommetSeizingEyeGroup(deps);
    const turnbuckle = createInlineTurnbuckleGroup(deps);
    const endGroups = [endEyeA, endEyeB, webEyeA, webEyeB, chainTopA, chainBotB, roundTag, grommetEyeA, grommetEyeB, turnbuckle];
    endGroups.forEach(eg => {
        if (!eg) return;
        eg.traverse?.(m => { if (m.isMesh) m.castShadow = false; });
        group.add(eg);
    });

    const segGeo = WIRE_SEG_GEO;
    for (let i = 0; i < nSeg; i++) {
        const segMesh = new THREE.Mesh(segGeo, MATS.wireRope);
        segMesh.castShadow = (i % 3 === 0);
        segMesh.receiveShadow = false;
        group.add(segMesh);
        segments.push(segMesh);
    }
    const pickMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
    const pickers = [0.25, 0.5, 0.75].map(() => {
        const picker = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), pickMat);
        picker.visible = false;
        group.add(picker);
        return picker;
    });
    const linkInstances = new THREE.InstancedMesh(CHAIN_LINK_GEO, MATS.chainDark, nLink);
    linkInstances.count = 0;
    linkInstances.castShadow = true;
    linkInstances.receiveShadow = false;
    linkInstances.frustumCulled = false;
    group.add(linkInstances);
    const webRibbon = (RIG && RIG.createContinuousWebRibbonMesh)
        ? RIG.createContinuousWebRibbonMesh(THREE, MATS.webGreen, 64)
        : null;
    if (webRibbon) { webRibbon.castShadow = true; group.add(webRibbon); }
    return {
        group,
        segments,
        webRibbon,
        endEyeA,
        endEyeB,
        webEyeA,
        webEyeB,
        chainTopA,
        chainBotB,
        roundTag,
        grommetEyeA,
        grommetEyeB,
        turnbuckle,
        links: [],
        linkInstances,
        numSegments: nSeg,
        numLinks: nLink,
        pickers,
        drawMeta: null,
        lastMid: new THREE.Vector3()
    };
}

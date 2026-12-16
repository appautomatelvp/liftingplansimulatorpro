// @purpose: Tạo và chia sẻ bộ geometry tái sử dụng 60 FPS cho 5 loại dây cẩu (xích mắt ngắn innerLen=3d/innerWidth=1.35d/outerLen=5d, cáp thép, cáp vải tròn, cáp bẹ, grommet)
import {
    createHelicalWireStrandGeometry,
    createRoundSlingWrinkleGeometry
} from './SlingStrandAndEndHardware.js';
import { getShortLinkChainSpec } from './ChainLinkInterlockMath.js';

export function mergeBufferGeometries(THREE, geos) {
    let totalPos = 0, totalIdx = 0;
    geos.forEach(g => {
        totalPos += g.attributes.position.count;
        totalIdx += g.index ? g.index.count : 0;
    });
    const positions = new Float32Array(totalPos * 3);
    const normals = new Float32Array(totalPos * 3);
    const uvs = new Float32Array(totalPos * 2);
    const indices = totalIdx > 0 ? (totalPos > 65535 ? new Uint32Array(totalIdx) : new Uint16Array(totalIdx)) : null;

    let posOffset = 0, idxOffset = 0, vertexOffset = 0;
    geos.forEach(g => {
        positions.set(g.attributes.position.array, posOffset * 3);
        if (g.attributes.normal) normals.set(g.attributes.normal.array, posOffset * 3);
        if (g.attributes.uv) uvs.set(g.attributes.uv.array, posOffset * 2);
        if (indices && g.index) {
            for (let i = 0; i < g.index.count; i++) {
                indices[idxOffset + i] = g.index.array[i] + vertexOffset;
            }
            idxOffset += g.index.count;
        }
        vertexOffset += g.attributes.position.count;
        posOffset += g.attributes.position.count;
    });
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    if (indices) merged.setIndex(new THREE.BufferAttribute(indices, 1));
    return merged;
}

export function createGrommetDoubleStrandGeometry(THREE, radius = 0.013, length = 1.0, sep = 0.024) {
    const geo1 = createHelicalWireStrandGeometry(THREE, radius, length, 12, 4);
    geo1.translate(-sep * 0.5, 0, 0);
    const geo2 = createHelicalWireStrandGeometry(THREE, radius, length, 12, 4);
    geo2.translate(sep * 0.5, 0, 0);
    return mergeBufferGeometries(THREE, [geo1, geo2]);
}

export function createSharedSlingGeometries(THREE) {
    class StadiumCurve extends THREE.Curve {
        constructor(straightHalf = 0.0132, radius = 0.0188) {
            super();
            this.sH = straightHalf;
            this.R = radius;
            this.arcLen = Math.PI * radius;
            this.straightLen = 2 * straightHalf;
            this.totalLen = 2 * this.straightLen + 2 * this.arcLen;
        }
        getPoint(t, optionalTarget = new THREE.Vector3()) {
            const s = t * this.totalLen;
            const R = this.R;
            const sH = this.sH;
            if (s <= this.straightLen) {
                const u = s / this.straightLen;
                return optionalTarget.set(R, -sH + u * 2 * sH, 0);
            }
            const s2 = s - this.straightLen;
            if (s2 <= this.arcLen) {
                const ang = (s2 / this.arcLen) * Math.PI;
                return optionalTarget.set(R * Math.cos(ang), sH + R * Math.sin(ang), 0);
            }
            const s3 = s2 - this.arcLen;
            if (s3 <= this.straightLen) {
                const u = s3 / this.straightLen;
                return optionalTarget.set(-R, sH - u * 2 * sH, 0);
            }
            const s4 = s3 - this.straightLen;
            const ang = Math.PI + (s4 / this.arcLen) * Math.PI;
            return optionalTarget.set(R * Math.cos(ang), -sH + R * Math.sin(ang), 0);
        }
    }

    // Normalized 16mm short-link chain reference: innerLen=3.0*d, innerWidth=1.35*d, outerLen=5.0*d, pitch=innerLen
    const chainSpec = getShortLinkChainSpec(0.016);
    const CHAIN_LINK_MAJOR = chainSpec.majorRadius;
    const CHAIN_LINK_TUBE = chainSpec.tubeRadius;
    const CHAIN_LINK_STRAIGHT = chainSpec.straightHalf;
    const CHAIN_LINK_GEO = new THREE.TubeGeometry(
        new StadiumCurve(CHAIN_LINK_STRAIGHT, CHAIN_LINK_MAJOR), 30, CHAIN_LINK_TUBE, 12, true
    );
    const CHAIN_NOMINAL_PITCH = chainSpec.pitch;
    const CHAIN_NEST_PITCH = chainSpec.pitch;

    const WIRE_SEG_GEO = createHelicalWireStrandGeometry(THREE, 0.018, 1.0, 18, 6);
    const ROUND_SEG_GEO = createRoundSlingWrinkleGeometry(THREE, 0.018, 1.0, 16, 6);
    const WEB_SEG_GEO = new THREE.BoxGeometry(1.0, 1.0, 1.0);
    const GROMMET_SEG_GEO = createGrommetDoubleStrandGeometry(THREE, 0.013, 1.0, 0.024);

    return {
        StadiumCurve,
        CHAIN_LINK_MAJOR,
        CHAIN_LINK_TUBE,
        CHAIN_LINK_STRAIGHT,
        CHAIN_LINK_GEO,
        CHAIN_NOMINAL_PITCH,
        CHAIN_NEST_PITCH,
        WIRE_SEG_GEO,
        ROUND_SEG_GEO,
        WEB_SEG_GEO,
        GROMMET_SEG_GEO
    };
}

export function createOvalChainLinkGroup(deps) {
    const { THREE, MATS, CHAIN_LINK_GEO, CHAIN_NEST_PITCH } = deps;
    const mesh = new THREE.Mesh(CHAIN_LINK_GEO, MATS.chainDark);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.userData.linkPitch = CHAIN_NEST_PITCH;
    return mesh;
}

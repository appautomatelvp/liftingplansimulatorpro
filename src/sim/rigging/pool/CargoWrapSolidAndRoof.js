// @purpose: Tính tọa độ cục bộ/thế giới, khối bao hàng và cao độ nóc hàng 3D cho dây cáp

export function cargoLocalFromWorld(worldPt, deps) {
    const { phy } = deps;
    return worldPt.clone().sub(phy.cargoPos).applyQuaternion(phy.cargoQuat.clone().invert());
}

export function cargoWorldFromLocal(localPt, deps) {
    const { phy } = deps;
    return localPt.clone().applyQuaternion(phy.cargoQuat).add(phy.cargoPos);
}

// Outer box the rope can lie on (Flat Rack OOG, Open Top, or generic container) — local cargo frame
export function cargoWrapSolid(pad, deps) {
    const { THREE, state, phy, resolveDeckOogGeometry } = deps;
    const p = Math.max(0.02, pad || 0.03);
    const { cargoType, L, W, H } = state;
    const isFlatRack = cargoType === 'flatrack' || cargoType === 'flatrack20' || cargoType === 'flatrack40hc'
        || cargoType === 'flatrack45hc' || cargoType === 'flatrack20fixed' || cargoType === 'flatrack40fixed';
    const isPlatform = cargoType === 'platform' || cargoType === 'platform20';
    if (isFlatRack || isPlatform) {
        const hasCargo = state.oogHasCargo !== false;
        const st = phy.oogState ? phy.oogState.status : 'secured';
        const deckH = Number.isFinite(state.measuredDeckTopY) ? state.measuredDeckTopY : (isPlatform ? 0.646 : 0.620);
        const deckTopY = -H * 0.5 + Math.min(H, deckH);
        if (hasCargo && st !== 'falling' && st !== 'grounded') {
            const geom = (typeof resolveDeckOogGeometry === 'function')
                ? resolveDeckOogGeometry(L, W, H, deckTopY)
                : null;
            const cL = geom ? geom.cL : THREE.MathUtils.clamp(state.oogCargoL || L * 0.72, 1.5, 14.5);
            const cW = geom ? geom.cW : THREE.MathUtils.clamp(state.oogCargoW || W * 1.28, 1.0, 5.2);
            const cH = (geom ? geom.cH : THREE.MathUtils.clamp(state.oogCargoH || H * 1.08, 0.8, 4.8)) + 0.09;
            const dunnageTopY = deckTopY + (geom ? geom.dunnageH : 0.12) + 0.01;
            const baseOx = geom ? geom.offsetX : (state.oogCargoOffsetX || 0);
            const baseOz = geom ? geom.offsetZ : (state.oogCargoOffsetZ || 0);
            return {
                ox: baseOx + ((st === 'sliding' && phy.oogState) ? phy.oogState.localPos.x : 0),
                oy: dunnageTopY + cH * 0.5,
                oz: baseOz + ((st === 'sliding' && phy.oogState) ? phy.oogState.localPos.z : 0),
                hx: cL * 0.5 + p,
                hy: cH * 0.5 + p,
                hz: cW * 0.5 + p,
                roofY: dunnageTopY + cH + p,
                bottomY: dunnageTopY + p
            };
        }
        return {
            ox: 0,
            oy: -H * 0.5 + Math.min(H, deckH) * 0.5,
            oz: 0,
            hx: L * 0.5 + p,
            hy: Math.min(H, deckH) * 0.5 + p,
            hz: W * 0.5 + p,
            roofY: deckTopY + p,
            bottomY: -H * 0.5 + p
        };
    }
    const isTarpOt = cargoType === 'opentop' || cargoType === 'opentop40' || cargoType === 'opentop40hc' || cargoType === 'halfheight';
    const isHardTopOpen = (cargoType === 'hardtop20' || cargoType === 'hardtop40' || cargoType === 'hardtop40hc') && state.isoVariant === 'openRoof';
    if (isTarpOt || isHardTopOpen) {
        const floorTopY = -H * 0.5 + (Number.isFinite(state.measuredDeckTopY) ? state.measuredDeckTopY : 0.165);
        const hasCargo = state.oogHasCargo !== false;
        const hasTarp = isTarpOt && state.oogTarp !== false;
        const cL = THREE.MathUtils.clamp(state.oogCargoL || L * 0.84, 1.2, L - 0.22);
        const cW = THREE.MathUtils.clamp(state.oogCargoW || W * 0.88, 0.9, W - 0.16);
        const cH = THREE.MathUtils.clamp(state.oogCargoH || H * 1.15, 0.6, 4.8);
        const cargoPeakY = floorTopY + cH;
        if (hasTarp) {
            const bulge = (hasCargo && cargoPeakY > H * 0.5 - 0.05)
                ? Math.max(0, cargoPeakY - H * 0.5 + 0.06)
                : 0.04;
            return {
                ox: 0, oy: 0, oz: 0,
                hx: L * 0.5 + p,
                hy: H * 0.5 + bulge * 0.5 + p,
                hz: W * 0.5 + p,
                roofY: H * 0.5 + bulge + p,
                bottomY: -H * 0.5 + p
            };
        }
        if (hasCargo) {
            return {
                ox: 0,
                oy: floorTopY + cH * 0.5,
                oz: 0,
                hx: cL * 0.5 + p,
                hy: cH * 0.5 + p,
                hz: cW * 0.5 + p,
                roofY: cargoPeakY + p,
                bottomY: floorTopY + p
            };
        }
        return {
            ox: 0,
            oy: -H * 0.5 + 0.09,
            oz: 0,
            hx: L * 0.5 + p,
            hy: 0.09 + p,
            hz: W * 0.5 + p,
            roofY: floorTopY + p,
            bottomY: -H * 0.5 + p
        };
    }
    if (cargoType === 'platform') {
        const deckH = Math.max(0.22, H * 0.55);
        return {
            ox: 0,
            oy: -H * 0.5 + deckH * 0.5,
            oz: 0,
            hx: L * 0.5 + p,
            hy: deckH * 0.5 + p,
            hz: W * 0.5 + p,
            roofY: -H * 0.5 + deckH + p,
            bottomY: -H * 0.5 + p
        };
    }
    return {
        ox: 0, oy: 0, oz: 0,
        hx: L * 0.5 + p, hy: H * 0.5 + p, hz: W * 0.5 + p,
        roofY: H * 0.5 + p,
        bottomY: -H * 0.5 + p
    };
}

// Returns the local height (Y) of the solid roof / cargo surface at (lx, lz)
export function cargoLocalRoofY(lx, lz, pad, deps) {
    const { THREE, state, phy, RIG, activeCargoVisual } = deps;
    const p = Math.max(0.015, pad || 0.025);
    const { cargoType, L, W, H } = state;

    const isTarpOt = cargoType === 'opentop' || cargoType === 'opentop40' || cargoType === 'opentop40hc' || cargoType === 'halfheight';
    const isHardTopOpen = (cargoType === 'hardtop20' || cargoType === 'hardtop40' || cargoType === 'hardtop40hc') && state.isoVariant === 'openRoof';
    if (isTarpOt || isHardTopOpen) {
        const floorTopY = -H * 0.5 + (Number.isFinite(state.measuredDeckTopY) ? state.measuredDeckTopY : 0.165);
        const hasCargo = state.oogHasCargo !== false;
        const hasTarp = isTarpOt && state.oogTarp !== false;
        const cL = THREE.MathUtils.clamp(state.oogCargoL || L * 0.84, 1.2, L - 0.22);
        const cW = THREE.MathUtils.clamp(state.oogCargoW || W * 0.88, 0.9, W - 0.16);
        const cH = THREE.MathUtils.clamp(state.oogCargoH || H * 1.15, 0.6, 4.8);
        const cargoPeakY = floorTopY + cH;

        if (Math.abs(lx) > L * 0.5 + p || Math.abs(lz) > W * 0.5 + p) return null;

        if (hasTarp) {
            const ux = Math.max(0, 1 - Math.pow(lx / Math.max(0.4, (L * 0.48)), 2));
            const uz = Math.max(0, 1 - Math.pow(lz / Math.max(0.3, (W * 0.48)), 2));
            const cxNorm = Math.max(0, 1 - Math.pow(lx / Math.max(0.35, cL * 0.54), 2));
            const czNorm = Math.max(0, 1 - Math.pow(lz / Math.max(0.30, cW * 0.54), 2));
            const bulge = (hasCargo && cargoPeakY > H * 0.5 - 0.05)
                ? Math.max(0, cargoPeakY - H * 0.5 + 0.06) * Math.pow(cxNorm * czNorm, 0.65)
                : 0.04 * ux * uz;
            return H * 0.5 + bulge + p;
        }

        if (hasCargo && Math.abs(lx) <= cL * 0.5 + p && Math.abs(lz) <= cW * 0.5 + p) {
            return cargoPeakY + p;
        }

        const wallThick = 0.08 + p;
        const nearRim = (Math.abs(lx) >= L * 0.5 - wallThick) || (Math.abs(lz) >= W * 0.5 - wallThick);
        if (nearRim) return H * 0.5 + p;

        return floorTopY + p;
    }

    const isFlatRackRoof = cargoType === 'flatrack' || cargoType === 'flatrack20' || cargoType === 'flatrack40hc' || cargoType === 'flatrack45hc';
    const isPlatformRoof = cargoType === 'platform' || cargoType === 'platform20';
    if (isFlatRackRoof || isPlatformRoof) {
        const deckH = Number.isFinite(state.measuredDeckTopY) ? state.measuredDeckTopY : (isPlatformRoof ? 0.631 : 0.612);
        const deckTopY = -H * 0.5 + Math.min(H, deckH);
        const isCollapsed = isPlatformRoof || state.isoVariant === 'collapsed';
        const hasCargo = state.oogHasCargo !== false;
        const st = phy.oogState ? phy.oogState.status : 'secured';
        if (hasCargo && st !== 'falling' && st !== 'grounded') {
            const ox = (state.oogCargoOffsetX || 0) + ((st === 'sliding' && phy.oogState) ? phy.oogState.localPos.x : 0);
            const oz = (state.oogCargoOffsetZ || 0) + ((st === 'sliding' && phy.oogState) ? phy.oogState.localPos.z : 0);
            const cL = THREE.MathUtils.clamp(state.oogCargoL || L * 0.72, 1.5, 14.5);
            const cW = THREE.MathUtils.clamp(state.oogCargoW || W * 1.28, 1.0, 5.2);
            const cH = THREE.MathUtils.clamp(state.oogCargoH || H * 1.08, 0.8, 4.8) + 0.09;
            const dunnageTopY = deckTopY + 0.13;
            if (Math.abs(lx - ox) <= cL * 0.5 + p && Math.abs(lz - oz) <= cW * 0.5 + p) {
                return dunnageTopY + cH + p;
            }
        }
        if (Math.abs(lx) > L * 0.5 + p || Math.abs(lz) > W * 0.5 + p) return null;
        if (!isCollapsed && Math.abs(lx) >= L * 0.5 - 0.27 - p) return H * 0.5 + p;
        return deckTopY + p;
    }

    if (cargoType === 'vessel' || cargoType === 'pipe') {
        const radius = Math.min(W, H) * 0.42 + 0.022;
        const cylLen = Math.max(1.2, L - Math.min(W, H) * 0.42 * 1.5);
        const shellCenterY = H * 0.06;
        if (Math.abs(lx) <= cylLen * 0.5 + radius + p && Math.abs(lz) <= radius + p) {
            const r2 = (radius + p) * (radius + p) - lz * lz;
            let topY = shellCenterY + (r2 > 0 ? Math.sqrt(r2) : 0);
            [-0.28, 0, 0.28].forEach((xf, idx) => {
                const nx = xf * cylLen;
                const nozR = (idx === 1 ? 0.22 : 0.14) * 1.45 + p;
                if (Math.hypot(lx - nx, lz) <= nozR) {
                    topY = Math.max(topY, shellCenterY + radius + 0.36 + p);
                }
            });
            return topY;
        }
        return null;
    }

    if (cargoType === 'platform') {
        if (Math.abs(lx) <= L * 0.5 + p && Math.abs(lz) <= W * 0.5 + p) {
            const deckH = Math.max(0.22, H * 0.55);
            return -H * 0.5 + deckH + p;
        }
        return null;
    }

    const sfRoof = activeCargoVisual && activeCargoVisual.userData && activeCargoVisual.userData.trueSurfaceField;
    const plainRoofTypes = ['container', 'container_20ft_glb', 'iso20hc', 'iso40', 'container_40ft_glb', 'iso40hc', 'iso45hc', 'container10', 'iso53hc', 'reefer', 'reefer20', 'halfheight', 'drybulk', 'crate'];
    if (sfRoof && (sfRoof.detectedSphere || !plainRoofTypes.includes(cargoType)) && RIG && RIG.sampleTrueCargoRoofY) {
        return RIG.sampleTrueCargoRoofY(lx, lz, pad, cargoType, { L, W, H }, sfRoof);
    }

    // Closed containers & crates: solid top roof across full L x W footprint
    if (Math.abs(lx) <= L * 0.5 + p && Math.abs(lz) <= W * 0.5 + p) {
        return H * 0.5 + p;
    }
    return null;
}

// Exact world Y of the solid cargo roof/surface at (worldX, worldZ)
export function cargoRoofAtXZ(worldX, worldZ, pad, deps) {
    const { THREE, phy } = deps;
    const loc0 = cargoLocalFromWorld(new THREE.Vector3(worldX, phy.cargoPos.y, worldZ), deps);
    const ly0 = cargoLocalRoofY(loc0.x, loc0.z, pad, deps);
    if (ly0 == null) return null;
    const wPt0 = cargoWorldFromLocal(new THREE.Vector3(loc0.x, ly0, loc0.z), deps);
    const loc1 = cargoLocalFromWorld(new THREE.Vector3(worldX, wPt0.y, worldZ), deps);
    const ly1 = cargoLocalRoofY(loc1.x, loc1.z, pad, deps);
    if (ly1 != null) {
        return cargoWorldFromLocal(new THREE.Vector3(loc1.x, ly1, loc1.z), deps).y;
    }
    return wPt0.y;
}

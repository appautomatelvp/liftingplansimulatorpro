// @purpose: Đẩy điểm cáp ra ngoài vỏ kiện hàng đặc thù trong hệ tọa độ cục bộ (bồn áp lực/ống, Open Top, Flat Rack OOG, Platform, ISO Tank)

export function releaseLocalBox(q, cx, cy, cz, hx, hy, hz, biasUp) {
    const dPosX = (cx + hx) - q.x;
    const dNegX = q.x - (cx - hx);
    const dTop  = (cy + hy) - q.y;
    const dBottom = q.y - (cy - hy);
    const dPosZ = (cz + hz) - q.z;
    const dNegZ = q.z - (cz - hz);
    if (dPosX <= 0 || dNegX <= 0 || dTop <= 0 || dBottom <= 0 || dPosZ <= 0 || dNegZ <= 0) {
        return false;
    }
    const dSideX = Math.min(dPosX, dNegX);
    const dSideZ = Math.min(dPosZ, dNegZ);
    const dSideMin = Math.min(dSideX, dSideZ);

    if (biasUp) {
        if (dTop <= dSideMin * 2.5 || q.y >= cy - hy * 0.45) {
            q.y = cy + hy + 0.008;
            return true;
        }
        if (dSideX < dSideZ) {
            q.x = (q.x >= cx) ? (cx + hx + 0.008) : (cx - hx - 0.008);
        } else {
            q.z = (q.z >= cz) ? (cz + hz + 0.008) : (cz - hz - 0.008);
        }
        return true;
    }

    let minD = dTop;
    let nx = 0, ny = 1, nz = 0;
    if (dBottom < minD) { minD = dBottom; nx = 0; ny = -1; nz = 0; }
    if (dPosX < minD)   { minD = dPosX;   nx = 1; ny = 0;  nz = 0; }
    if (dNegX < minD)   { minD = dNegX;   nx = -1; ny = 0; nz = 0; }
    if (dPosZ < minD)   { minD = dPosZ;   nx = 0; ny = 0;  nz = 1; }
    if (dNegZ < minD)   { minD = dNegZ;   nx = 0; ny = 0;  nz = -1; }

    q.x += nx * (minD + 0.008);
    q.y += ny * (minD + 0.008);
    q.z += nz * (minD + 0.008);
    return true;
}

export function pushOutOfCargoShellLocalSpecials(q, p, up, deps) {
    const { THREE, state, phy, resolveDeckOogGeometry } = deps;
    const { cargoType, L, W, H } = state;

    if (cargoType === 'vessel' || cargoType === 'pipe') {
        const radius = Math.min(W, H) * 0.42 + 0.022;
        const cylLen = Math.max(1.2, L - Math.min(W, H) * 0.42 * 1.5);
        const halfCyl = cylLen * 0.5;
        const shellCenterY = H * 0.06;
        const headRx = Math.min(W, H) * 0.42 * 0.6;
        const R = radius + p;

        if (Math.abs(q.x) <= halfCyl) {
            const dy = q.y - shellCenterY;
            const dz = q.z;
            const rYZ = Math.hypot(dy, dz);
            if (rYZ < R) {
                if (rYZ > 1e-5) {
                    const s = (R + 0.004) / rYZ;
                    q.y = shellCenterY + dy * s;
                    q.z = dz * s;
                } else {
                    q.y = shellCenterY + R + 0.004;
                }
            }
        } else if (Math.abs(q.x) <= halfCyl + headRx + p) {
            const cx = Math.sign(q.x) * halfCyl;
            const rx = headRx + p;
            const dx = q.x - cx;
            const dy = q.y - shellCenterY;
            const dz = q.z;
            const norm2 = (dx * dx) / (rx * rx) + (dy * dy + dz * dz) / (R * R);
            if (norm2 < 1.0) {
                const norm = Math.sqrt(Math.max(1e-8, norm2));
                const scale = 1.005 / norm;
                q.x = cx + dx * scale;
                q.y = shellCenterY + dy * scale;
                q.z = dz * scale;
            }
        }

        [-0.28, 0, 0.28].forEach((xf, idx) => {
            const nx = xf * cylLen;
            const nozR = (idx === 1 ? 0.22 : 0.14) * 1.45 + p;
            const nyTop = shellCenterY + radius + 0.36 + p;
            if (q.y >= shellCenterY + radius * 0.7 && q.y <= nyTop) {
                const dx = q.x - nx;
                const dz = q.z;
                const rXZ = Math.hypot(dx, dz);
                if (rXZ < nozR) {
                    const topDist = nyTop - q.y;
                    const sideDist = nozR - rXZ;
                    if (topDist < sideDist) {
                        q.y = nyTop + 0.004;
                    } else if (rXZ > 1e-5) {
                        q.x = nx + (dx / rXZ) * (nozR + 0.004);
                        q.z = (dz / rXZ) * (nozR + 0.004);
                    } else {
                        q.z = nozR + 0.004;
                    }
                }
            }
        });

        const saddleH = shellCenterY + H * 0.5;
        [-0.32, 0.32].forEach(xf => {
            releaseLocalBox(q, xf * L, -H * 0.5 + saddleH * 0.325, 0, 0.24 + p, saddleH * 0.34 + p, W * 0.45 + p, up);
        });
        return true;
    }

    const isTarpOt = cargoType === 'opentop' || cargoType === 'opentop40' || cargoType === 'opentop40hc' || cargoType === 'halfheight';
    const isHardTopOpen = (cargoType === 'hardtop20' || cargoType === 'hardtop40' || cargoType === 'hardtop40hc') && state.isoVariant === 'openRoof';
    if (isTarpOt || isHardTopOpen) {
        const deckH = Number.isFinite(state.measuredDeckTopY) ? state.measuredDeckTopY : 0.165;
        const floorTopY = -H * 0.5 + deckH;
        const hasCargo = state.oogHasCargo !== false;
        const hasTarp = isTarpOt && state.oogTarp !== false;
        const cL = THREE.MathUtils.clamp(state.oogCargoL || L * 0.84, 1.2, L - 0.22);
        const cW = THREE.MathUtils.clamp(state.oogCargoW || W * 0.88, 0.9, W - 0.16);
        const cH = THREE.MathUtils.clamp(state.oogCargoH || H * 1.15, 0.6, 4.8);
        const cargoPeakY = floorTopY + cH;

        if (hasTarp) {
            const ux = Math.max(0, 1 - Math.pow(q.x / Math.max(0.4, (L * 0.48)), 2));
            const uz = Math.max(0, 1 - Math.pow(q.z / Math.max(0.3, (W * 0.48)), 2));
            const cxNorm = Math.max(0, 1 - Math.pow(q.x / Math.max(0.35, cL * 0.54), 2));
            const czNorm = Math.max(0, 1 - Math.pow(q.z / Math.max(0.30, cW * 0.54), 2));
            const bulge = (hasCargo && cargoPeakY > H * 0.5 - 0.05)
                ? Math.max(0, cargoPeakY - H * 0.5 + 0.06) * Math.pow(cxNorm * czNorm, 0.65)
                : 0.04 * ux * uz;
            const roofSurfaceY = H * 0.5 + bulge;
            if (Math.abs(q.x) <= L * 0.5 + p && Math.abs(q.z) <= W * 0.5 + p && q.y > -H * 0.5 - p && q.y < roofSurfaceY + p) {
                const dTop = (roofSurfaceY + p) - q.y;
                const dSideX = (L * 0.5 + p) - Math.abs(q.x);
                const dSideZ = (W * 0.5 + p) - Math.abs(q.z);
                if (up || dTop <= Math.min(dSideX, dSideZ) + 0.12) {
                    q.y = roofSurfaceY + p + 0.008;
                } else if (dSideX < dSideZ) {
                    q.x = (Math.sign(q.x) || 1) * (L * 0.5 + p + 0.008);
                } else {
                    q.z = (Math.sign(q.z) || 1) * (W * 0.5 + p + 0.008);
                }
            }
        } else {
            releaseLocalBox(q, 0, -H * 0.5 + 0.09, 0, L * 0.5 + p, 0.09 + p, W * 0.5 + p, up);
            [-1, 1].forEach(sz => {
                releaseLocalBox(q, 0, 0, sz * (W * 0.5 - 0.06), L * 0.5 + p, H * 0.5 + p, 0.07 + p, up);
            });
            [-1, 1].forEach(sx => {
                releaseLocalBox(q, sx * (L * 0.5 - 0.06), 0, 0, 0.07 + p, H * 0.5 + p, W * 0.5 + p, up);
            });
            if (hasCargo) {
                releaseLocalBox(q, 0, floorTopY + cH * 0.5, 0, cL * 0.5 + p, cH * 0.5 + p, cW * 0.5 + p, up);
            }
        }
        return true;
    }

    const isFlatRack = cargoType === 'flatrack' || cargoType === 'flatrack20' || cargoType === 'flatrack40hc'
        || cargoType === 'flatrack45hc' || cargoType === 'flatrack20fixed' || cargoType === 'flatrack40fixed';
    const isPlatform = cargoType === 'platform' || cargoType === 'platform20';
    if (isFlatRack || isPlatform) {
        const deckH = Number.isFinite(state.measuredDeckTopY) ? state.measuredDeckTopY : (isPlatform ? 0.646 : 0.620);
        const deckTopY = -H * 0.5 + Math.min(H, deckH);
        const isFixedEnd = cargoType === 'flatrack20fixed' || cargoType === 'flatrack40fixed';
        const isCollapsed = isPlatform || (!isFixedEnd && state.isoVariant === 'collapsed');
        releaseLocalBox(q, 0, -H * 0.5 + Math.min(H, deckH) * 0.5, 0, L * 0.5 + p, Math.min(H, deckH) * 0.5 + p, W * 0.5 + p, up);
        if (!isCollapsed) {
            [-1, 1].forEach(sx => {
                releaseLocalBox(q, sx * (L * 0.5 - 0.135), 0, 0, 0.135 + p, H * 0.5 + p, W * 0.5 + p, up);
            });
        }
        const oogStatus = phy.oogState ? phy.oogState.status : 'secured';
        if (state.oogHasCargo !== false && oogStatus !== 'falling' && oogStatus !== 'grounded') {
            const geom = (typeof resolveDeckOogGeometry === 'function')
                ? resolveDeckOogGeometry(L, W, H, deckTopY)
                : null;
            const cL = geom ? geom.cL : THREE.MathUtils.clamp(state.oogCargoL || L * 0.72, 1.5, 14.5);
            const cW = geom ? geom.cW : THREE.MathUtils.clamp(state.oogCargoW || W * 1.28, 1.0, 5.2);
            const cH = (geom ? geom.cH : THREE.MathUtils.clamp(state.oogCargoH || H * 1.08, 0.8, 4.8)) + 0.09;
            const dunnageTopY = deckTopY + (geom ? geom.dunnageH : 0.12) + 0.01;
            const baseOx = geom ? geom.offsetX : (state.oogCargoOffsetX || 0);
            const baseOz = geom ? geom.offsetZ : (state.oogCargoOffsetZ || 0);
            const ox = baseOx + ((oogStatus === 'sliding' && phy.oogState) ? phy.oogState.localPos.x : 0);
            const oz = baseOz + ((oogStatus === 'sliding' && phy.oogState) ? phy.oogState.localPos.z : 0);
            releaseLocalBox(q, ox, dunnageTopY + cH * 0.5, oz, cL * 0.5 + p, cH * 0.5 + p, cW * 0.5 + p, up);
        }
        return true;
    }

    if (cargoType === 'isotank' || cargoType === 'isotankgas' || cargoType === 'isotank40') {
        const cylR = Math.min(W, H) * 0.43 + p;
        const halfCyl = L * 0.46 + p;
        if (Math.abs(q.x) <= halfCyl) {
            const rYZ = Math.hypot(q.y, q.z);
            if (rYZ < cylR) {
                if (rYZ > 1e-5) {
                    q.y *= (cylR + 0.004) / rYZ;
                    q.z *= (cylR + 0.004) / rYZ;
                } else {
                    q.y = cylR + 0.004;
                }
            }
        }
        const railR = 0.08 + p;
        [-1, 1].forEach(sy => [-1, 1].forEach(sz => {
            releaseLocalBox(q, 0, sy * (H * 0.5 - 0.08), sz * (W * 0.5 - 0.08), L * 0.5 + p, railR, railR, up);
        }));
        [-1, 1].forEach(sx => [-1, 1].forEach(sz => {
            releaseLocalBox(q, sx * (L * 0.5 - 0.08), 0, sz * (W * 0.5 - 0.08), railR, H * 0.5 + p, railR, up);
        }));
        return true;
    }

    return false;
}

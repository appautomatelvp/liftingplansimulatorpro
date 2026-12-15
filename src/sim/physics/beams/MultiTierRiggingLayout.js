// @purpose: Tính toán khoảng cách phân tầng, sàn tựa theo tầng và chiều cao cấu trúc cho dầm nhiều tầng (4/8 điểm)

/**
 * Xác định dầm 3 tầng (ngáng chính -> 2 dầm giữa -> 4 dầm dưới).
 * @param {string} beamType
 * @returns {boolean}
 */
export function isThreeTier(beamType) {
    return beamType === 'spatial8' || beamType === 'inline8';
}

/**
 * Xác định mọi cấu hình dầm có từ 2 tầng trở lên dùng cáp treo trung gian (hanger).
 * @param {string} beamType
 * @returns {boolean}
 */
export function isMultiTier(beamType) {
    return beamType === 'inline4'
        || beamType === 'spatial8'
        || beamType === 'inline8'
        || beamType === 'cascaded'
        || beamType === 'modular_truss';
}

/**
 * Tính cao độ nghỉ theo tầng dựa trên chiều dài cáp treo và độ lệch ngang thực tế của 2 tầng hanger.
 * @param {number} hangerLen
 * @param {number} [dxUp=0]
 * @param {number} [dzLow=0]
 * @returns {{ yMid: number, yTop: number, gapLow: number, gapUp: number }}
 */
export function multiTierGaps(hangerLen, dxUp = 0, dzLow = 0) {
    const h = Math.max(0.6, Number(hangerLen) || 2.0);
    const gapLow = Math.sqrt(Math.max(0.36, h * h - dzLow * dzLow));
    const gapUp = Math.sqrt(Math.max(0.36, h * h - dxUp * dxUp));
    return { yMid: gapLow, yTop: gapLow + gapUp, gapLow, gapUp };
}

/**
 * Lấy cao độ origin.y lớn nhất trong cây dầm (0 với dầm 1 tầng).
 * @param {Array} phyBeams
 * @returns {number}
 */
export function topOriginY(phyBeams) {
    if (!Array.isArray(phyBeams) || !phyBeams.length) return 0;
    let maxY = 0;
    for (let i = 0; i < phyBeams.length; i++) {
        const b = phyBeams[i];
        if (b && b.origin && isFinite(b.origin.y) && b.origin.y > maxY) {
            maxY = b.origin.y;
        }
    }
    return maxY;
}

/**
 * Sàn tựa tối thiểu cho từng thân dầm theo tầng để tránh nén xẹp tầng trên/giữa xuống nóc hàng.
 * @param {object} beam
 * @param {number} roofFloorY
 * @param {string} beamType
 * @returns {number}
 */
export function tierFloorY(beam, roofFloorY, beamType) {
    if (!isMultiTier(beamType) || !beam || !beam.origin || !(beam.origin.y > 0)) {
        return roofFloorY;
    }
    return roofFloorY + beam.origin.y;
}

/**
 * Tổng chiều cao cấu trúc giữa móc nâng trên cùng và dầm tầng đáy (dùng cho syncHookToRigTaut).
 * @param {string} beamType
 * @param {Array} phyBeams
 * @param {number} [fallbackMast=0]
 * @returns {number}
 */
export function multiTierStructuralSep(beamType, phyBeams, fallbackMast = 0) {
    const topY = topOriginY(phyBeams);
    return 0.44 + (topY > 0 ? topY : (Number(fallbackMast) || 0));
}

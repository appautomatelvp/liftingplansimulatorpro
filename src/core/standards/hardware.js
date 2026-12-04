/**
 * ============================================================================
 * RIGGING HARDWARE SPECIFICATIONS & DERATING (Engineering Mechanics Reference)
 * ============================================================================
 */

export const HARDWARE_SAFETY_FACTOR_MIN = 5.0; // Typical alloy rigging hardware design factor (5:1 to 6:1)

export const HARDWARE_TYPES = Object.freeze({
    bow_shackle: {
        id: 'bow_shackle',
        name: 'Bow / Anchor Shackle (Ma ní móng ngựa / Omega)',
        standard: 'Engineering Mechanics Reference (Bow Shackle)',
        allowsSideLoad: true,
        maxSideAngleDeg: 90
    },
    dee_shackle: {
        id: 'dee_shackle',
        name: 'Dee / Chain Shackle (Ma ní chữ U)',
        standard: 'Engineering Mechanics Reference (In-Line Shackle)',
        allowsSideLoad: false,
        maxSideAngleDeg: 5
    },
    master_link: {
        id: 'master_link',
        name: 'Master Link / Oblong Link (Vòng khuyên hợp kim)',
        standard: 'Engineering Mechanics Reference (Forged Oblong Link)',
        allowsSideLoad: false,
        maxSideAngleDeg: 15
    },
    eyebolt_shouldered: {
        id: 'eyebolt_shouldered',
        name: 'Shouldered Eye Bolt (Bulông vòng có vai đỡ)',
        standard: 'Engineering Mechanics Reference (Shouldered Eye Bolt)',
        allowsSideLoad: true,
        maxSideAngleDeg: 45
    },
    eyebolt_unshouldered: {
        id: 'eyebolt_unshouldered',
        name: 'Unshouldered Eye Bolt (Bulông vòng không vai)',
        standard: 'Engineering Mechanics Reference (In-Line Eye Bolt)',
        allowsSideLoad: false,
        maxSideAngleDeg: 5
    },
    swivel_hoist_ring: {
        id: 'swivel_hoist_ring',
        name: 'Swivel Hoist Ring (Tai cẩu xoay 360° lật 180°)',
        standard: 'Engineering Mechanics Reference (Swivel Hoist Ring)',
        allowsSideLoad: true,
        maxSideAngleDeg: 90
    }
});

/**
 * Validates forged shackle geometric rule: D_pin must strictly exceed D_body.
 */
export function validateShackleGeometry(pinOrObj, bodyMm) {
    let pin = 0;
    let body = 0;
    if (pinOrObj && typeof pinOrObj === 'object') {
        pin = Number(pinOrObj.pinDiaMm || pinOrObj.pinMm) || 0;
        body = Number(pinOrObj.bodyDiaMm || pinOrObj.bodyMm) || 0;
    } else {
        pin = Number(pinOrObj) || 0;
        body = Number(bodyMm) || 0;
    }
    const isValid = pin > body;
    return {
        isValid,
        pinMm: pin,
        bodyMm: body,
        error: isValid ? null : `LỖI HÌNH HỌC MA NÍ: Đường kính chốt (D_pin = ${pin}mm) phải lớn hơn đường kính thân (D_body = ${body}mm) theo nguyên lý cơ học ma ní rèn!`
    };
}

/**
 * Computes side-loading angular derating reference for forged shackles.
 */
export function computeShackleSideDerate(hwType = 'bow_shackle', sideAngleDeg = 0) {
    const theta = Math.abs(Number(sideAngleDeg) || 0);
    const typeKey = String(hwType).toLowerCase();
    const isDee = typeKey.includes('dee') || typeKey === 'd_shackle';
    const isUnshouldered = typeKey.includes('unshouldered');

    // Strict in-line hardware: Dee shackle or unshouldered eyebolt
    if (isDee || isUnshouldered) {
        if (theta > 5.0) {
            return {
                factor: 0.0,
                capacityFactor: 0.0,
                isAllowed: false,
                isProhibited: true,
                isCriticalError: true,
                error: `LỖI AN TOÀN PHỤ KIỆN: Ma ní chữ U (Dee) / Bulông không vai chỉ được kéo thẳng hàng! Góc lệch bên ${theta.toFixed(1)}° > 5° không được phép!`
            };
        }
        return {
            factor: 1.0,
            capacityFactor: 1.0,
            isAllowed: true,
            isProhibited: false,
            isCriticalError: false,
            error: null
        };
    }

    // Bow / Anchor Shackle derating curve
    if (theta > 90.0) {
        return {
            factor: 0.0,
            capacityFactor: 0.0,
            isAllowed: false,
            isProhibited: true,
            isCriticalError: true,
            error: `LỖI NGUY HIỂM NGHIÊM TRỌNG: Góc kéo lệch bên của ma ní (${theta.toFixed(1)}° > 90°) vượt quá giới hạn chịu lực của chốt!`
        };
    }
    if (theta <= 5.0) {
        return { factor: 1.0, capacityFactor: 1.0, isAllowed: true, isProhibited: false, isCriticalError: false, deratedPct: 0 };
    }
    if (theta <= 45.0) {
        return { factor: 0.70, capacityFactor: 0.70, isAllowed: true, isProhibited: false, isCriticalError: false, deratedPct: 30 }; // 70% of WLL
    }
    return { factor: 0.50, capacityFactor: 0.50, isAllowed: true, isProhibited: false, isCriticalError: false, deratedPct: 50 }; // 50% of WLL (45° to 90°)
}

/**
 * Computes self-weight of a typical forged alloy bow shackle from WLL (t).
 */
export function computeShackleMassKg(wllT = 17.0) {
    const wll = Math.max(0.5, Number(wllT) || 17.0);
    return Number((0.45 + 0.24 * Math.pow(wll, 1.18)).toFixed(1));
}

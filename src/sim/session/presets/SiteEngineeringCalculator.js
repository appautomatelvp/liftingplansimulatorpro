// @purpose: Tính toán & gắn sự kiện Tab 6 Hiện trường (áp lực nén đà gỗ, áp lực nền đất GBP, lực gió/mưa & cần cẩu/palăng)
export function updateSiteEngineeringCalculations(deps) {
    const { state, phy, rebuildDunnageBlocks } = deps;
    if (typeof rebuildDunnageBlocks === 'function') rebuildDunnageBlocks();
    const grossTon = (state.W_cargo || 22.0) + (state.W_rig || 1.23);
    const dunnageQty = parseInt(document.getElementById('sel-dunnage-qty')?.value || '2', 10) || 2;
    const sectionStr = document.getElementById('sel-dunnage-section')?.value || '200x200';
    const sectionParts = sectionStr.split('x').map(Number);
    const widthM = (sectionParts[0] || 200) / 1000;
    const dunnageLenM = parseFloat(document.getElementById('inp-dunnage-length')?.value || '3.0') || 3.0;
    const woodType = document.getElementById('sel-dunnage-wood')?.value || 'hardwood';

    const allowableMPa = woodType === 'hardwood' ? 14.0 : (woodType === 'softwood' ? 8.0 : 240.0);
    const allowableEl = document.getElementById('val-dunnage-allowable');
    if (allowableEl) allowableEl.textContent = `≤ ${allowableMPa.toFixed(1)} MPa`;

    const cargoWidthM = Math.min(state.W || 2.4, dunnageLenM);
    const totalContactAreaM2 = Math.max(0.1, dunnageQty * widthM * cargoWidthM * 0.5);
    const totalForceN = grossTon * 9810;
    const contactPressureMPa = (totalForceN / (totalContactAreaM2 * 1e6));

    const pressEl = document.getElementById('val-dunnage-pressure');
    const badgeEl = document.getElementById('dunnage-status-badge');
    if (pressEl) pressEl.textContent = `${contactPressureMPa.toFixed(2)} MPa`;
    if (badgeEl) {
        if (contactPressureMPa <= allowableMPa) {
            badgeEl.className = 'text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/40';
            badgeEl.textContent = '🟢 ĐẠT CHUẨN NÉN';
        } else {
            badgeEl.className = 'text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 border border-rose-500/40';
            badgeEl.textContent = '🔴 VƯỢT GIỚI HẠN NÉN';
        }
    }

    // Ground bearing pressure under dunnage
    const groundSoilType = document.getElementById('sel-cargo-soil')?.value || 'concrete';
    const soilCapMap = { concrete: 350.0, gravel: 30.0, stiff_clay: 15.0, soft_ground: 5.1 };
    const soilCap = soilCapMap[groundSoilType] || 350.0;
    const dunnageGroundArea = Math.max(0.2, dunnageQty * widthM * dunnageLenM);
    const cargoGbpTpm2 = grossTon / dunnageGroundArea;
    const cargoGbpKpa = cargoGbpTpm2 * 9.81;
    const soilSf = soilCap / Math.max(0.1, cargoGbpTpm2);

    const gbpValEl = document.getElementById('val-cargo-ground-press');
    const soilSfEl = document.getElementById('val-cargo-soil-sf');
    const soilBadge = document.getElementById('cargo-soil-badge');
    if (gbpValEl) gbpValEl.textContent = `${cargoGbpTpm2.toFixed(1)} T/m² (${cargoGbpKpa.toFixed(0)} kPa)`;
    if (soilSfEl) soilSfEl.textContent = `SF = ${soilSf.toFixed(1)} (${soilSf >= 1.5 ? 'Đạt' : 'Yếu'})`;
    if (soilBadge) {
        if (soilSf >= 1.5) {
            soilBadge.className = 'text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/40';
            soilBadge.textContent = '🟢 AN TOÀN NỀN';
        } else {
            soilBadge.className = 'text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 border border-rose-500/40';
            soilBadge.textContent = '🔴 NGUY CƠ LÚN NỀN';
        }
    }

    // Wind Force & Deflection + rain
    const windSpeed = parseFloat(document.getElementById('rng-wind-speed')?.value || '3.5') || 3.5;
    const isGust = Boolean(document.getElementById('chk-wind-gust')?.checked);
    const weatherVary = document.getElementById('chk-weather-vary')
        ? Boolean(document.getElementById('chk-weather-vary').checked)
        : true;
    const windDirDeg = parseFloat(document.getElementById('sel-wind-dir')?.value || '0') || 0;
    const rainMmH = parseFloat(document.getElementById('rng-rain-mmh')?.value || '0') || 0;
    if (!state.wind) state.wind = {};
    state.wind.baseSpeedMps = windSpeed;
    state.wind.dirDeg = windDirDeg;
    state.wind.gust = isGust;
    state.wind.vary = weatherVary;
    state.wind.enabled = windSpeed > 0.01;
    state.wind.speedMps = windSpeed;
    if (!state.weather) state.weather = { rainMmH: 0, rainBaseMmH: 0, wetFactor: 0 };
    state.weather.rainBaseMmH = rainMmH;
    state.weather.rainMmH = rainMmH;

    const liveWind = (typeof weatherVary === 'boolean' && weatherVary && state.wind.speedMps != null)
        ? state.wind.speedMps
        : windSpeed;
    const effectiveWindSpeed = isGust ? liveWind * 1.3 : liveWind;
    const windSpeedKmH = effectiveWindSpeed * 3.6;
    const liveRain = state.weather.rainMmH != null ? state.weather.rainMmH : rainMmH;

    let beaufort = 0;
    if (effectiveWindSpeed >= 24.5) beaufort = 10;
    else if (effectiveWindSpeed >= 20.8) beaufort = 9;
    else if (effectiveWindSpeed >= 17.2) beaufort = 8;
    else if (effectiveWindSpeed >= 13.9) beaufort = 7;
    else if (effectiveWindSpeed >= 10.8) beaufort = 6;
    else if (effectiveWindSpeed >= 8.0) beaufort = 5;
    else if (effectiveWindSpeed >= 5.5) beaufort = 4;
    else if (effectiveWindSpeed >= 3.4) beaufort = 3;
    else if (effectiveWindSpeed >= 1.6) beaufort = 2;
    else if (effectiveWindSpeed >= 0.3) beaufort = 1;

    const windValEl = document.getElementById('val-wind-speed');
    if (windValEl) {
        windValEl.textContent = `${effectiveWindSpeed.toFixed(1)} m/s (${windSpeedKmH.toFixed(1)} km/h) · Beaufort ${beaufort}${isGust ? ' (Giật)' : ''}${weatherVary ? ' · biến thiên' : ''}`;
    }
    const rainValEl = document.getElementById('val-rain-mmh');
    if (rainValEl) {
        let rainLabel = 'Khô';
        if (liveRain >= 80) rainLabel = 'Rất lớn';
        else if (liveRain >= 40) rainLabel = 'Mưa lớn';
        else if (liveRain >= 15) rainLabel = 'Mưa vừa';
        else if (liveRain >= 2) rainLabel = 'Mưa nhỏ';
        rainValEl.textContent = `${liveRain.toFixed(0)} mm/h · ${rainLabel}`;
    }

    const projectedArea = (state.L || 6.0) * (state.H || 2.5);
    const windForceN = 0.5 * 1.225 * Math.pow(effectiveWindSpeed, 2) * 1.2 * projectedArea;
    const windForceKN = windForceN / 1000;
    const windForceKgf = windForceN / 9.81;

    const forceValEl = document.getElementById('val-wind-force');
    if (forceValEl) forceValEl.textContent = `${windForceKN.toFixed(2)} kN (${windForceKgf.toFixed(0)} kgf)`;

    const totalWeightN = grossTon * 9810;
    const driftDeg = (Math.atan2(windForceN, Math.max(1000, totalWeightN)) * 180 / Math.PI);
    const driftEl = document.getElementById('val-wind-drift');
    if (driftEl) driftEl.textContent = `${driftDeg.toFixed(2)}° (${effectiveWindSpeed <= 9.8 ? 'Đạt chuẩn' : 'Cần giám sát'})`;
    phy.windDesign = { forceKN: windForceKN, driftDeg };

    const rainForceN = (liveRain / 1000 / 3600) * 1000 * Math.max(0.2, (state.L || 6) * (state.W || 2.4)) * 8.5;
    const rainForceEl = document.getElementById('val-rain-force');
    if (rainForceEl) rainForceEl.textContent = `${(rainForceN / 1000).toFixed(2)} kN`;

    const windBadge = document.getElementById('wind-status-badge');
    if (windBadge) {
        const rainTag = liveRain >= 40 ? ' · MƯA LỚN' : (liveRain >= 15 ? ' · MƯA' : '');
        if (effectiveWindSpeed <= 9.8 && liveRain < 60) {
            windBadge.className = 'text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/40';
            windBadge.textContent = `🟢 GIÓ AN TOÀN (CẤP ${beaufort})${rainTag}`;
        } else if (effectiveWindSpeed <= 13.8 && liveRain < 80) {
            windBadge.className = 'text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40';
            windBadge.textContent = `🟡 CẢNH BÁO GIÓ (CẤP ${beaufort})${rainTag}`;
        } else {
            windBadge.className = 'text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 border border-rose-500/40';
            windBadge.textContent = `🔴 DỪNG CẨU KHẨN CẤP (CẤP ${beaufort})${rainTag}`;
        }
    }
}

export function bindSiteAndBoomControls(deps) {
    const runSiteCalc = () => updateSiteEngineeringCalculations(deps);
    ['sel-dunnage-qty', 'sel-dunnage-section', 'sel-dunnage-wood', 'inp-dunnage-length', 'sel-cargo-soil', 'rng-wind-speed', 'chk-wind-gust', 'chk-weather-vary', 'sel-wind-dir', 'rng-rain-mmh'].forEach(id => {
        document.getElementById(id)?.addEventListener('input', runSiteCalc);
        document.getElementById(id)?.addEventListener('change', runSiteCalc);
    });

    if (typeof window !== 'undefined' && deps.GFX?.setGroundSlopeVisualSmooth) {
        window.setGroundSlopeVisualSmooth = (angleDeg, opts = {}) => deps.GFX.setGroundSlopeVisualSmooth(angleDeg, {
            dunnageGroup: typeof deps.getDunnageGroup === 'function' ? deps.getDunnageGroup() : null,
            state: deps.state,
            applyLockedPose: deps.applyLockedPose,
            ...opts
        });
    }

    const rngSlope = document.getElementById('rng-ground-slope');
    const valSlope = document.getElementById('val-ground-slope');
    if (rngSlope && valSlope) {
        rngSlope.addEventListener('input', () => {
            const slopeVal = parseFloat(rngSlope.value) || 0;
            valSlope.textContent = `${slopeVal.toFixed(1)}°`;
            if (typeof window !== 'undefined' && typeof window.setGroundSlopeVisualSmooth === 'function') {
                window.setGroundSlopeVisualSmooth(slopeVal, { syncUi: false });
            } else {
                if (deps.state) deps.state.groundSlopeDeg = slopeVal;
                runSiteCalc();
                if (deps.state?.poseLock && typeof deps.applyLockedPose === 'function') deps.applyLockedPose();
            }
        });
        rngSlope.addEventListener('change', () => {
            const slopeVal = parseFloat(rngSlope.value) || 0;
            if (deps.state) deps.state.groundSlopeDeg = slopeVal;
            runSiteCalc();
            if (deps.state?.poseLock && typeof deps.applyLockedPose === 'function') deps.applyLockedPose();
        });
    }

    const rngBoomLen = document.getElementById('rng-boom-len');
    const valBoomLenSlider = document.getElementById('val-boom-len-slider');
    if (rngBoomLen && valBoomLenSlider) {
        rngBoomLen.addEventListener('input', () => {
            const lenVal = parseFloat(rngBoomLen.value) || 36;
            if (deps.state) deps.state.craneBoomLengthM = lenVal;
            valBoomLenSlider.textContent = `${lenVal.toFixed(1)} m`;
            const lmiBoomLen = document.getElementById('lmi-boom-len');
            if (lmiBoomLen) lmiBoomLen.textContent = `${lenVal.toFixed(1)} m`;
        });
    }

    const rngBoomAng = document.getElementById('rng-boom-ang');
    const valBoomAngSlider = document.getElementById('val-boom-ang-slider');
    if (rngBoomAng && valBoomAngSlider) {
        rngBoomAng.addEventListener('input', () => {
            const angVal = parseFloat(rngBoomAng.value) || 71.5;
            if (deps.state) deps.state.craneBoomAngleDeg = angVal;
            valBoomAngSlider.textContent = `${angVal.toFixed(1)}°`;
            const lmiBoomAng = document.getElementById('lmi-boom-ang');
            if (lmiBoomAng) lmiBoomAng.textContent = `${angVal.toFixed(1)}°`;
        });
    }

    const selReeving = document.getElementById('sel-crane-reeving');
    const valReevingCap = document.getElementById('val-reeving-capacity');
    if (selReeving && valReevingCap) {
        selReeving.addEventListener('change', () => {
            const parts = parseInt(selReeving.value, 10) || 4;
            valReevingCap.textContent = `${(parts * 10.5).toFixed(1)} T`;
        });
    }

    runSiteCalc();
    if (typeof deps.bindPhase1Controls === 'function') deps.bindPhase1Controls();
}

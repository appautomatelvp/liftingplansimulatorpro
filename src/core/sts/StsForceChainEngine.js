// @purpose: Bộ tính Chuỗi Truyền Lực Kết Cấu Từ Đáy Lên Đỉnh (Live Top-Down Force Chain) thuần SI port 1:1 từ STS.html (0 DOM/Three.js)
import { STS_OHF_ASSETS, STS_SUITE_SPECS, computeStsTargets, normalizeStsFleet, resolveOhfSizeKey } from './StsSuiteSpecs.js';

export function computeStsForceChain(input = {}) {
  const fleet = normalizeStsFleet(input.fleet || 'twin_sts');
  const t = computeStsTargets(fleet, input.mode || '40ft', input.twinGap, input.tandemGap);
  const showHeadblock = input.showHeadblock !== false;
  const showCargo = input.showCargo !== false;
  const cargoGross = showCargo ? Math.max(0, Number(input.cargoTonnes) || 0) : 0;
  const cargoY = Math.max(0, Number(input.cargoY) || 0);
  const isSling = (fleet === 'hook_beam' || fleet === 'headblock');

  // Hàng đang nằm trên bãi (cargoY <= 0.015m) do mặt bãi đỡ, chưa vào chuỗi lực cẩu!
  const cargoAirborne = showCargo && cargoY > 0.015;
  const cargoLoadUp = cargoAirborne ? cargoGross : 0;
  const groundReaction = showCargo ? (cargoAirborne ? 0 : cargoGross) : 0;

  const slingRigTare = (isSling && showCargo) ? 0.4 : 0;
  const sinTheta = Math.max(0.20, Math.min(1.0, Number(input.sinTheta) || 0.85));
  const angleDeg = Math.max(10, Math.min(90, Number(input.slingAngleDeg) || 58));
  const legTension = cargoAirborne ? (cargoLoadUp / (4 * sinTheta)) : 0;

  const chainBottomUp = [];
  let carriedUp = cargoLoadUp;
  let totalGearTare = 0;
  let netCargoSWL = 65.0;
  let anyOverload = false;
  let anyWarn = false;

  const pushLink = (id, label, tare, swl, note = '') => {
    const loadBelow = +carriedUp.toFixed(3);
    const totalOut = +(loadBelow + tare).toFixed(3);
    const utilPct = swl > 0 ? +((loadBelow / swl) * 100).toFixed(1) : 0;
    const state = utilPct > 100.01 ? 'OVERLOAD' : (utilPct > 90 ? 'WARN' : 'SAFE');
    if (state === 'OVERLOAD') anyOverload = true;
    else if (state === 'WARN') anyWarn = true;
    totalGearTare = +(totalGearTare + tare).toFixed(3);
    carriedUp = totalOut;
    chainBottomUp.push({ id, label, tare, loadBelow, totalOut, swl, utilPct, state, note });
  };

  if (fleet === 'ohf') {
    const ohfKey = resolveOhfSizeKey(input.ohfSize || t.effMode);
    const ohfSpec = STS_OHF_ASSETS[ohfKey];
    const spSpec = STS_SUITE_SPECS.twin_sts;
    const hbSpec = STS_SUITE_SPECS.headblock;
    pushLink('ohf', `OHF ${ohfKey.toUpperCase()}`, ohfSpec.tareT, ohfSpec.swlT, 'Under OHF T/L');
    pushLink('spreader', 'STS Spreader', spSpec.tareT, spSpec.singleSwlT, 'OHF + Cargo');
    if (showHeadblock) pushLink('headblock', 'Headblock', hbSpec.tareT, hbSpec.swlT, 'Under HB T/L');
    netCargoSWL = +(Math.min(ohfSpec.swlT, spSpec.singleSwlT - ohfSpec.tareT)).toFixed(2);
  } else if (fleet === 'twin_sts') {
    const spSpec = STS_SUITE_SPECS.twin_sts;
    const hbSpec = STS_SUITE_SPECS.headblock;
    const spSWL = t.isTwin ? spSpec.swlT : spSpec.singleSwlT;
    pushLink('spreader', t.isTwin ? 'Twin Spreader (2×20)' : 'STS Spreader (Single)', spSpec.tareT, spSWL, 'Under T/L');
    if (showHeadblock) pushLink('headblock', 'Headblock', hbSpec.tareT, hbSpec.swlT, 'Under HB T/L');
    netCargoSWL = spSWL;
  } else if (fleet === 'single_sts') {
    const spSpec = STS_SUITE_SPECS.single_sts;
    const hbSpec = STS_SUITE_SPECS.headblock;
    pushLink('spreader', 'Single Spreader', spSpec.tareT, spSpec.swlT, 'Under T/L');
    if (showHeadblock) pushLink('headblock', 'Headblock', hbSpec.tareT, hbSpec.swlT, 'Under HB T/L');
    netCargoSWL = spSpec.swlT;
  } else if (fleet === 'tandem_sts') {
    const spSpec = STS_SUITE_SPECS.tandem_sts;
    const hbSpec = STS_SUITE_SPECS.tandem_headblock;
    pushLink('spreader', 'Tandem Spreader', spSpec.tareT, spSpec.swlT, '2×40 / 4×20');
    if (showHeadblock) pushLink('headblock', 'Tandem Headblock', hbSpec.tareT, hbSpec.swlT, 'Dual HB T/L');
    netCargoSWL = spSpec.swlT;
  } else if (fleet === 'hook_beam') {
    const bmSpec = STS_SUITE_SPECS.hook_beam;
    const hbSpec = STS_SUITE_SPECS.headblock;
    if (showCargo) {
      const note = cargoAirborne ? `${legTension.toFixed(1)}t/leg @ ${angleDeg.toFixed(0)}°` : 'SLACK 0.0t/leg';
      pushLink('slings', '4× Slings & Shackles', slingRigTare, bmSpec.swlT, note);
    }
    pushLink('hook_beam', 'Cargo Hook Beam', bmSpec.tareT, bmSpec.swlT, 'Ramshorn SWL');
    if (showHeadblock) pushLink('headblock', 'Headblock', hbSpec.tareT, hbSpec.swlT, 'Under HB T/L');
    netCargoSWL = +(bmSpec.swlT - slingRigTare).toFixed(2);
  } else if (fleet === 'headblock') {
    const hbSpec = STS_SUITE_SPECS.headblock;
    if (showCargo) {
      const note = cargoAirborne ? `${legTension.toFixed(1)}t/leg @ ${angleDeg.toFixed(0)}°` : 'SLACK 0.0t/leg';
      pushLink('slings', '4× Slings & Shackles', slingRigTare, hbSpec.lugSwlT, note);
    }
    pushLink('headblock', 'Headblock (4× Lugs)', hbSpec.tareT, hbSpec.lugSwlT, '4×12.5t Corner');
    netCargoSWL = +(hbSpec.lugSwlT - slingRigTare).toFixed(2);
  }

  const craneGrossCap = fleet === 'tandem_sts' ? 140.0 : 85.0;
  const totalHookLoad = +carriedUp.toFixed(2);
  const craneUtilPct = +((totalHookLoad / craneGrossCap) * 100).toFixed(1);
  const craneState = craneUtilPct > 100.01 ? 'OVERLOAD' : (craneUtilPct > 90 ? 'WARN' : 'SAFE');
  if (craneState === 'OVERLOAD') anyOverload = true;
  else if (craneState === 'WARN') anyWarn = true;

  const topDownChain = [
    {
      id: 'hoist_ropes',
      label: 'Crane Hoist Ropes',
      tare: 0,
      loadBelow: totalHookLoad,
      totalOut: totalHookLoad,
      swl: craneGrossCap,
      utilPct: craneUtilPct,
      state: craneState,
      note: `8-Fall Gross (${(totalHookLoad / 8).toFixed(1)}t/fall)`
    },
    ...chainBottomUp.reverse()
  ];

  const cargoUtilPct = netCargoSWL > 0 ? +((cargoLoadUp / netCargoSWL) * 100).toFixed(1) : 0;
  const utilPct = Math.max(craneUtilPct, ...chainBottomUp.map((n) => n.utilPct), cargoUtilPct);
  const status = anyOverload ? 'OVERLOAD' : (anyWarn ? 'WARN' : 'SAFE');

  return {
    fleet,
    effMode: t.effMode,
    cargoAirborne,
    cargoGross,
    cargoLoadUp,
    groundReaction,
    slingRigTare,
    legTension: +legTension.toFixed(2),
    angleDeg: +angleDeg.toFixed(1),
    totalGearTare: +totalGearTare.toFixed(2),
    netCargoSWL,
    totalHookLoad,
    craneGrossCap,
    craneUtilPct,
    utilPct: +utilPct.toFixed(1),
    status,
    topDownChain
  };
}

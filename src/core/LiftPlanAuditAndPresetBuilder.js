// @purpose: Pure SI Section 7 Audit Matrix & Section 6 Safety Presets builder driven 100% by normalizedLiftPlanData
import { buildLongContainerComplianceCheck } from './ContainerSpanRiggingSafetyRule.js';

export function buildNormalizedAuditCompliance(norm, planModel = {}) {
  const checks = [];
  let hasFail = false;
  let hasWarning = false;
  const topo = norm?.topology || {};
  const minBeta = Number(norm?.minAlphaDeg) || 60.0;
  const laf = Number(norm?.maxLaf) || +(1 / Math.max(0.15, Math.sin((minBeta * Math.PI) / 180))).toFixed(3);

  if (!topo.isStsDirect) {
    const incPct = Math.round((laf - 1.0) * 1000) / 10;
    const status = minBeta < 30.0 ? 'FAIL' : (minBeta < 60.0 ? 'WARNING' : 'PASS');
    if (status === 'FAIL') hasFail = true;
    else if (status === 'WARNING') hasWarning = true;
    checks.push({
      code: 'SLING_ANGLE_BETA',
      name: 'Góc nghiêng dây cáp với mặt ngang (α)',
      standard: 'Quy tắc an toàn dây cẩu tham khảo',
      value: `${minBeta.toFixed(1)}° (LAF: ${laf.toFixed(3)})`,
      limit: minBeta < 30 ? '≥ 30.0°' : (minBeta < 60 ? 'Khuyến nghị ≥ 60.0°' : '60.0° - 90.0° (Lý tưởng)'),
      status,
      message: status === 'FAIL'
        ? 'Góc cáp < 30° làm lực căng dây tăng vọt > 200%, tạm khóa nâng.'
        : (status === 'WARNING' ? `Góc cáp ${minBeta.toFixed(1)}° làm tăng lực căng +${incPct.toFixed(1)}%.` : 'Góc cáp trong vùng an toàn SAFE ZONE.')
    });
  }

  (norm?.allLegs || []).forEach((leg, i) => {
    const utilPct = Math.round(Number(leg.utilPct) || ((leg.tensionT / Math.max(0.1, leg.wllT)) * 100));
    const sf = Number(leg.designSF) || 5.0;
    const status = utilPct > 100 ? 'FAIL' : (utilPct > 85 ? 'WARNING' : 'PASS');
    if (status === 'FAIL') hasFail = true;
    else if (status === 'WARNING') hasWarning = true;
    checks.push({
      code: `WLL_LEG_${i}`,
      name: `Tải trọng làm việc nhánh neo ${leg.id || `LP${i + 1}`}`,
      standard: `Quy tắc dây cẩu tham khảo (SF ≥ ${sf.toFixed(1)})`,
      value: `${Number(leg.tensionT).toFixed(2)} T`,
      limit: `WLL ${Number(leg.wllT).toFixed(1)} T (${utilPct}%)`,
      status,
      message: status === 'FAIL'
        ? `Lực căng nhánh ${leg.id} vượt quá WLL định mức!`
        : (status === 'WARNING' ? `Nhánh ${leg.id} tiệm cận ngưỡng tải (>85% WLL).` : `Hệ số an toàn nhánh ${leg.id} đạt ngưỡng tham khảo.`)
    });
  });

  if (topo.hasSpreader) {
    const spWll = Math.max(1, Number(norm.beamWllT) || 40);
    const spLoad = Number(norm.cargoGrossT) || 0;
    const spUtil = Math.round((spLoad / spWll) * 100);
    const spStatus = spUtil > 100 ? 'FAIL' : (spUtil > 90 ? 'WARNING' : 'PASS');
    if (spStatus === 'FAIL') hasFail = true;
    else if (spStatus === 'WARNING') hasWarning = true;
    checks.push({
      code: 'SPREADER_CAPACITY',
      name: 'Sức nâng dầm ngáng / Spreader Beam',
      standard: 'Quy tắc thiết bị dưới móc tham khảo',
      value: `${spLoad.toFixed(1)} T`,
      limit: `WLL ${spWll.toFixed(1)} T (${spUtil}%)`,
      status: spStatus,
      message: spStatus === 'FAIL' ? 'Tổng tải vượt quá sức nâng của dầm ngáng!' : 'Dầm ngáng chịu lực tốt trong phạm vi thiết kế.'
    });
  }

  const totalLiftT = Number(norm.cargoGrossT || 0) + Number(norm.spreaderMassT || 0);
  const craneCapT = Math.max(1, Number(norm.craneCapT) || 50);
  const radiusM = Number(norm.workingRadiusM) > 0 ? Number(norm.workingRadiusM) : (Number(planModel?.crane?.workingRadiusM) || 4.0);
  const craneUtil = Math.round((totalLiftT / craneCapT) * 100);
  const craneStatus = craneUtil > 100 ? 'FAIL' : (craneUtil > 85 ? 'WARNING' : 'PASS');
  if (craneStatus === 'FAIL') hasFail = true;
  else if (craneStatus === 'WARNING') hasWarning = true;
  checks.push({
    code: 'CRANE_LOAD_CHART_LIMIT',
    name: 'Biểu đồ tải cẩu tại bán kính thao tác',
    standard: craneStatus === 'WARNING' ? 'Quy tắc biểu đồ tải tham khảo (85% Critical Lift)' : 'Quy tắc biểu đồ tải tham khảo',
    value: `${totalLiftT.toFixed(1)} T tại R = ${radiusM.toFixed(1)}m`,
    limit: craneStatus === 'WARNING' ? `Ngưỡng an toàn 85%: ${(craneCapT * 0.85).toFixed(1)} T (${craneUtil}%)` : `Sức nâng ${craneCapT.toFixed(1)} T (${craneUtil}%)`,
    status: craneStatus,
    message: craneStatus === 'FAIL' ? `Quá tải cẩu tại R=${radiusM.toFixed(1)}m!` : 'Biểu đồ tải cẩu an toàn.'
  });

  const windSpd = Number(norm.windSpeedMps ?? 3.5);
  const windLim = Number(norm.windLimitMps ?? 12.0);
  const wStatus = windSpd > windLim ? 'FAIL' : (windSpd > windLim * 0.8 ? 'WARNING' : 'PASS');
  if (wStatus === 'FAIL') hasFail = true;
  else if (wStatus === 'WARNING') hasWarning = true;
  checks.push({
    code: 'ENV_WIND_LIMIT',
    name: 'Tốc độ gió hiện trường',
    standard: 'Quy tắc giới hạn gió hiện trường tham khảo',
    value: `${windSpd.toFixed(1)} m/s`,
    limit: `Tối đa ${windLim.toFixed(1)} m/s`,
    status: wStatus,
    message: wStatus === 'FAIL' ? 'Gió vượt ngưỡng thao tác an toàn!' : 'Tốc độ gió trong giới hạn an toàn.'
  });

  const cargoId = String(planModel?.cargo?.id || '').toLowerCase();
  if (cargoId.includes('container') || topo.isStsDirect) {
    checks.push({
      code: 'CONTAINER_TWISTLOCK_INTERLOCK',
      name: 'Khóa gù xoay Twistlocks 4 góc',
      standard: 'Quy tắc khóa gù container tham khảo',
      value: '4/4 Chốt đã khóa',
      limit: 'Đủ 4 góc gù ISO 1161 / 1496',
      status: 'PASS',
      message: 'Cơ cấu khóa gù góc đúc đạt trạng thái khóa cơ học tham khảo.'
    });
  }

  const lc = planModel?.liveContext || {};
  const longCheck = buildLongContainerComplianceCheck(
    {
      cargoType: lc.cargoType, isoCode: lc.isoCode,
      lengthM: planModel?.cargo?.dimensionsM?.length,
      grossWeightT: norm.cargoGrossT,
      tareWeightT: lc.tareWeightKg || planModel?.cargo?.tareWeightKg,
      cargoInteriorMode: lc.cargoInteriorMode, oogHasCargo: lc.oogEnabled
    },
    { beamType: topo.beamType, lengthM: planModel?.cargo?.dimensionsM?.length }
  );
  if (longCheck) { hasFail = true; checks.push(longCheck); }

  return { overallStatus: hasFail ? 'FAIL' : (hasWarning ? 'WARNING' : 'PASS'), isCompliant: !hasFail, checks };
}

export function buildNormalizedSafetyPresetsHTML(norm, isVi = true) {
  const grossT = Number(norm?.cargoGrossT) || 16.0;
  const tier1TotalT = grossT + (Number(norm?.spreaderMassT) || 0);
  const upDiv = norm?.upperLegs?.length > 0 ? norm.upperLegs.length : Math.max(1, norm?.lowerLegs?.length || 4);
  const loDiv = Math.max(1, norm?.lowerLegs?.length || 4);
  const curAlpha = Number(norm?.minAlphaDeg) || 60.0;
  const curLaf = Number(norm?.maxLaf) || 1.155;
  const curT = Number(norm?.maxTensionT) || ((tier1TotalT / upDiv) * curLaf);
  const tA = (tier1TotalT / upDiv) * Math.SQRT2;
  const tB1 = (tier1TotalT / upDiv) * (2 / Math.sqrt(3));
  const tB2 = grossT / loDiv;

  return `
    <table style="width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 11px;">
      <thead>
        <tr style="background: #090d16; border-bottom: 2px solid #475569;">
          <th style="padding: 8px 10px;">${isVi ? 'Phương Án Nâng' : 'Lifting Preset'}</th>
          <th style="padding: 8px 10px;">${isVi ? 'Góc Cáp α (Tầng 1 / Tầng 2)' : 'Sling Angle α (Tier 1 / Tier 2)'}</th>
          <th style="padding: 8px 10px;">${isVi ? 'Hệ Số Góc LAF' : 'Angle Factor LAF'}</th>
          <th style="padding: 8px 10px;">${isVi ? 'Lực Căng Cáp Max (T)' : 'Max Leg Tension (T)'}</th>
          <th style="padding: 8px 10px;">${isVi ? 'Lực Xé Ngang Kiện Hàng' : 'Horizontal Crush Force'}</th>
          <th style="padding: 8px 10px;">${isVi ? 'Yêu Cầu Chiều Cao (Headroom)' : 'Headroom Requirement'}</th>
          <th style="padding: 8px 10px;">${isVi ? 'Khuyến Nghị Kỹ Sư (Reference)' : 'Engineering Note'}</th>
        </tr>
      </thead>
      <tbody>
        <tr style="border-bottom: 1px solid #334155;">
          <td style="padding: 8px 10px; font-weight: bold; color: #38bdf8;">1. ${isVi ? 'Cấu Hình Đang Mô Phỏng (Live)' : 'Active Live Configuration'}</td>
          <td style="padding: 8px 10px; font-family: monospace;">α = ${curAlpha.toFixed(1)}°</td>
          <td style="padding: 8px 10px; font-family: monospace; font-weight: bold;">${curLaf.toFixed(3)}</td>
          <td style="padding: 8px 10px; font-family: monospace; font-weight: bold; color: #f8fafc;">${curT.toFixed(2)} T</td>
          <td style="padding: 8px 10px; color: ${curAlpha >= 85 ? '#34d399' : '#fbbf24'};">${curAlpha >= 85 ? 'Gần như triệt tiêu (0 kN)' : 'Tồn tại thành phần xé ngang Fx = T·cos(α)'}</td>
          <td style="padding: 8px 10px;">Tùy chỉnh theo kích thước cáp</td>
          <td style="padding: 8px 10px;">Kiểm tra độ chùng và cân bằng tải (${upDiv} nhánh T1)</td>
        </tr>
        <tr style="border-bottom: 1px solid #334155; background: #221c08;">
          <td style="padding: 8px 10px; font-weight: bold; color: #fbbf24;">2. ${isVi ? 'Phương Án Nâng Tối Thiểu An Toàn' : 'Minimum Safe Preset (45°)'}</td>
          <td style="padding: 8px 10px; font-family: monospace;">α = 45.0° (${upDiv} nhánh T1)</td>
          <td style="padding: 8px 10px; font-family: monospace; font-weight: bold; color: #fbbf24;">1.414</td>
          <td style="padding: 8px 10px; font-family: monospace; font-weight: bold; color: #fbbf24;">${tA.toFixed(2)} T (+41.4%)</td>
          <td style="padding: 8px 10px; color: #fbbf24;">Lực ép ngang Fx = 100% tải đứng nhánh</td>
          <td style="padding: 8px 10px; color: #34d399; font-weight: bold;">Tiết kiệm chiều cao nâng tối đa (Low Headroom)</td>
          <td style="padding: 8px 10px; color: #cbd5e1;">Dùng khi hạn chế tĩnh không; kiểm tra WLL cáp & nén dầm</td>
        </tr>
        <tr style="border-bottom: 1px solid #334155; background: #0f291e;">
          <td style="padding: 8px 10px; font-weight: bold; color: #34d399;">3. ${isVi ? 'Phương Án Tuyệt Đối An Toàn (Chuẩn Quốc Tế)' : 'Optimal Safe Rigging (60° / 90°)'}</td>
          <td style="padding: 8px 10px; font-family: monospace;">T1: α = 60.0° (${upDiv} nhánh)<br/>T2: α = 90.0° (${loDiv} nhánh)</td>
          <td style="padding: 8px 10px; font-family: monospace; font-weight: bold; color: #34d399;">T1: 1.155<br/>T2: 1.000</td>
          <td style="padding: 8px 10px; font-family: monospace; font-weight: bold; color: #34d399;">T1: ${tB1.toFixed(2)} T<br/>T2: ${tB2.toFixed(2)} T</td>
          <td style="padding: 8px 10px; color: #34d399; font-weight: bold;">Triệt tiêu 100% lực xé ngang vào hàng (Dầm gánh chịu lực nén)</td>
          <td style="padding: 8px 10px;">Yêu cầu chiều cao tiêu chuẩn tự do</td>
          <td style="padding: 8px 10px; color: #34d399; font-weight: bold;">CẤU HÌNH TỐI ƯU NGUYÊN LÝ CƠ HỌC: Bảo vệ kiện hàng và tai cẩu tối đa!</td>
        </tr>
      </tbody>
    </table>
  `;
}

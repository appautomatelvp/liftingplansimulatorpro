// @purpose: Tự sinh báo cáo lỗi 3D & vật lý AAA (auto_memory/AAA_DEFECT_REPORT.md) kèm ảnh 1920x1080, file nghi phạm & kế hoạch sửa lỗi từng bước
import fs from 'node:fs';
import path from 'node:path';

const RULE_REMEDIATION = {
  AAA_01_ZERO_GAP: 'Đo lại tọa độ mating datum (twistlock/padeye/kingpin) trong matrixWorld thực tế và đồng bộ offset tựa giữa visual mesh với solver SI.',
  AAA_02_ZERO_CLIPPING: 'Kiểm tra Box3 va chạm thực tế, nới khoảng hở cơ khí tối thiểu (>=5mm) hoặc khóa Hard Floor Guard minY >= -8mm trước khi đẩy lên mesh.',
  AAA_03_CABLE_LAW: 'Khóa bất biến chiều dài cung dây XPBD khi căng [0.995..1.02]*L0 và ép lực căng T===0 cùng đường võng [0.98..1.015]*L0 khi chùng.',
  AAA_04_NEWTONIAN: 'Kiểm tra lại công thức tổng lực nâng (cargo + rigging) và kẹp vận tốc đi lên vy<=0.05m/s ngay khung hình đứt cáp.',
  AAA_05_CAUSALITY: 'Rà soát liên động khóa gù moóc/STS và tách biệt hoàn toàn xung lực tiếp xúc Rapier3D giữa Rig A và Rig B.',
  AAA_06_CONTINUITY: 'Gắn cờ chuyển cảnh (expectedJump) cho các lệnh Reset/Swap chủ động hoặc kẹp bước nội suy S-Curve tránh nhảy vị trí đột ngột.',
  CONSOLE_RUNTIME_ERROR: 'Đọc stacktrace lỗi runtime/WebGL ở console trình duyệt và bọc kiểm tra null/dispose đúng vòng đời.'
};

export function deduplicateViolations(violations = []) {
  const map = new Map();
  for (const v of violations) {
    const key = `${v.ruleId}|${v.scenario}|${v.actOrPhase}|${(v.objectsInvolved || []).join(',')}`;
    if (!map.has(key)) {
      map.set(key, { ...v, occurrences: 1 });
    } else {
      const existing = map.get(key);
      existing.occurrences += 1;
      if (!existing.screenshot && v.screenshot) existing.screenshot = v.screenshot;
    }
  }
  return [...map.values()];
}

export function writeAaaDefectReport({
  violations = [],
  scenariosSummary = [],
  reportPath = path.resolve('auto_memory/AAA_DEFECT_REPORT.md'),
  viewport = '1920x1080'
} = {}) {
  const unique = deduplicateViolations(violations);
  const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const hasTimeout = scenariosSummary.some((s) => s.status === 'TIMEOUT' || s.status === 'CRASH');
  const status = (unique.length === 0 && !hasTimeout)
    ? 'PASS (0 VI PHẠM)'
    : `FAIL (${unique.length} NHÓM LỖI / ${violations.length} LẦN GHI NHẬN${hasTimeout ? ' + TIMEOUT' : ''})`;

  const lines = [
    '# BÁO CÁO GIÁM ĐỊNH 3D & VẬT LÝ AAA (AAA_DEFECT_REPORT)',
    '',
    `- **Thời điểm kiểm định:** ${now}`,
    `- **Độ phân giải mục tiêu:** \`${viewport}\` (Chromium WebGL thực tế)`,
    `- **Kết quả tổng hợp:** **${status}**`,
    ''
  ];

  if (scenariosSummary.length > 0) {
    lines.push('## 1. Tổng hợp Kịch bản Thực chiến');
    lines.push('| Kịch bản | Khung hình soi | Số vi phạm | Trạng thái |');
    lines.push('| :--- | :---: | :---: | :---: |');
    for (const sc of scenariosSummary) {
      const badge = sc.status === 'TIMEOUT'
        ? '❌ TIMEOUT'
        : (sc.status === 'CRASH' ? '❌ CRASH' : (sc.violations > 0 ? '❌ FAIL' : '✅ PASS'));
      lines.push(`| ${sc.name} | ${sc.framesSampled ?? 0} | ${sc.violations ?? 0} | ${badge} |`);
    }
    lines.push('');
  }

  if (unique.length === 0) {
    lines.push('## 2. Kết luận');
    lines.push('Toàn bộ 6 Luật Bất Biến AAA (`Zero-Gap`, `Zero-Clipping/Floor`, `Cable Law`, `Newtonian/No-Pop`, `Multi-Body Causality`, `Zero-Teleport`) đều đạt chuẩn tuyệt đối trên mọi khung hình giám sát.');
  } else {
    lines.push('## 2. Bảng Tổng Hợp Lỗi Phát Hiện');
    lines.push('| # | Luật AAA | Kịch bản / Hồi | Frame | Đối tượng | Sai số thực vs Ngưỡng | Số lần | File nghi phạm | Ảnh chụp 1920×1080 |');
    lines.push('| :---: | :--- | :--- | :---: | :--- | :--- | :---: | :--- | :--- |');
    unique.forEach((v, idx) => {
      const objs = (v.objectsInvolved || []).join(' ↔ ');
      const files = (v.suspectedFiles || []).map((f) => `\`${f}\``).join('<br>');
      const shot = v.screenshot ? `[PNG](${v.screenshot.replace(/\\/g, '/')})` : '—';
      lines.push(`| ${idx + 1} | \`${v.ruleId}\` | ${v.scenario} / ${v.actOrPhase} | ${v.frameIndex ?? 0} | ${objs} | \`${v.measuredValue}\` (ngưỡng \`${v.threshold}\`) | ${v.occurrences} | ${files} | ${shot} |`);
    });
    lines.push('');
    lines.push('## 3. Đề Xuất Kế Hoạch Sửa Lỗi Từng Bước');
    const seenRules = new Set();
    let step = 1;
    for (const v of unique) {
      if (seenRules.has(v.ruleId)) continue;
      seenRules.add(v.ruleId);
      const fixHint = RULE_REMEDIATION[v.ruleId] || 'Kiểm tra nguyên nhân gốc trên tọa độ thế giới thực tế và đồng bộ lại solver/mesh.';
      lines.push(`${step}. **Xử lý \`${v.ruleId}\` (${v.ruleName || v.ruleId}):** ${fixHint}`);
      lines.push(`   - *File cần soi trước:* ${(v.suspectedFiles || []).join(', ') || 'Chưa xác định'}`);
      step++;
    }
  }

  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, lines.join('\n') + '\n', 'utf8');
  return { reportPath, uniqueCount: unique.length, totalCount: violations.length };
}

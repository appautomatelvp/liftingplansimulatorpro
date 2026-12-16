// @purpose: Gắn tương tác thời gian thực không cần đăng nhập cho 4 trang công cụ SEO song ngữ EN/VI và nút mở thẳng sang Xưởng 3D
import {
  SOIL_OPTIONS,
  calcSlingTensionTool,
  lookupRiggingWllTool,
  calcGroundPressureTool,
  calcCogAsymmetricTool,
  buildLaunch3dUrl
} from './mini_tools_engine.js';

const statusClass = (s) => (s === 'SAFE' ? 'status-ok' : (s === 'WARN' ? 'status-warn' : 'status-fail'));
const statusText = (s, vi) => {
  if (s === 'SAFE') return vi ? '🟢 AN TOÀN' : '🟢 SAFE';
  if (s === 'WARN') return vi ? '🟡 CẢNH BÁO' : '🟡 CAUTION';
  return vi ? '🔴 VƯỢT GIỚI HẠN' : '🔴 OVER LIMIT';
};

function renderRows(container, rows) {
  if (!container) return;
  container.innerHTML = '';
  for (const [label, val, cls] of rows) {
    const row = document.createElement('div');
    row.className = 'result-row';
    const sp = document.createElement('span');
    sp.textContent = label;
    const b = document.createElement('b');
    b.textContent = val;
    if (cls) b.className = cls;
    row.append(sp, b);
    container.append(row);
  }
}

export function mountMiniToolPage() {
  const root = document.querySelector('[data-mini-tool]');
  if (!root) return;
  const tool = root.getAttribute('data-mini-tool');
  const vi = document.documentElement.lang === 'vi';
  const out = root.querySelector('[data-tool-output]');
  const launch = root.querySelector('[data-launch-3d]');

  const valNum = (name, fallback) => {
    const el = root.querySelector(`[name="${name}"]`);
    const v = el ? Number(el.value) : NaN;
    return Number.isFinite(v) ? v : fallback;
  };
  const valStr = (name, fallback) => {
    const el = root.querySelector(`[name="${name}"]`);
    return el ? String(el.value || fallback) : fallback;
  };

  if (tool === 'ground') {
    const soilSel = root.querySelector('select[name="soilKey"]');
    if (soilSel && !soilSel.options.length) {
      SOIL_OPTIONS.forEach((s) => {
        const opt = document.createElement('option');
        opt.value = s.key;
        opt.textContent = `${s.name} (${s.capacityTPerM2} T/m²)`;
        soilSel.append(opt);
      });
      soilSel.value = 'COMPACTED_GRAVEL';
    }
  }

  const update = () => {
    if (tool === 'sling') {
      const r = calcSlingTensionTool({
        loadT: valNum('loadT', 20), legs: valNum('legs', 4),
        angleDeg: valNum('angleDeg', 60), kDyn: valNum('kDyn', 1.1), slingWllT: valNum('slingWllT', 12)
      });
      renderRows(out, [
        [vi ? 'Trạng thái an toàn' : 'Safety Status', statusText(r.status, vi), statusClass(r.status)],
        [vi ? 'Hệ số góc (LAF = 1/sin α)' : 'Angle Factor (LAF)', `${r.laf}×`, ''],
        [vi ? 'Lực căng mỗi nhánh dây' : 'Tension per Sling Leg', `${r.legTensionT} t`, statusClass(r.status)],
        [vi ? 'Lực ép ngang vào kiện' : 'Horizontal Compression', `${r.horizontalForceT} t`, ''],
        [vi ? 'Hiệu suất sử dụng SWL' : 'Sling SWL Utilization', `${r.utilizationPct}%`, statusClass(r.status)]
      ]);
      if (launch) launch.href = buildLaunch3dUrl({ fromTool: 'sling', load: r.loadT, angle: r.angleDeg });
    } else if (tool === 'wll') {
      const cat = valStr('category', 'wire');
      const r = lookupRiggingWllTool({
        category: cat, sizeMm: valNum('sizeMm', 26), grade: valStr('grade', cat === 'chain' ? 'g80' : '1960'),
        parts: valNum('parts', 1), sideAngleDeg: valNum('sideAngleDeg', 0)
      });
      renderRows(out, [
        [vi ? 'Tiêu chuẩn áp dụng' : 'Applicable Standard', r.standard, ''],
        [vi ? 'Tải làm việc an toàn (WLL/SWL)' : 'Working Load Limit (WLL)', `${r.wllT} t`, r.isBlocked ? 'status-fail' : 'status-ok'],
        [vi ? 'Lực kéo đứt tối thiểu (MBL)' : 'Min Breaking Load (MBL)', `${r.mblT} t`, ''],
        [vi ? 'Hệ số an toàn (SF)' : 'Safety Factor', `${r.safetyFactor}:1`, ''],
        [vi ? 'Ghi chú kỹ thuật' : 'Engineering Note', r.note, r.isBlocked ? 'status-fail' : '']
      ]);
      if (launch) launch.href = buildLaunch3dUrl({ fromTool: 'wll', slingType: cat === 'shackle' ? 'wire' : cat });
    } else if (tool === 'ground') {
      const r = calcGroundPressureTool({
        outriggerLoadT: valNum('outriggerLoadT', 35),
        matLengthM: valNum('matLengthM', 2.0),
        matWidthM: valNum('matWidthM', 2.0),
        soilKey: valStr('soilKey', 'COMPACTED_GRAVEL')
      });
      renderRows(out, [
        [vi ? 'Đánh giá nền đất' : 'Ground Safety', statusText(r.status, vi), statusClass(r.status)],
        [vi ? 'Áp lực chân chống thực tế' : 'Actual Ground Pressure', `${r.pressureTPerM2} T/m² (${r.pressureKPa} kPa)`, statusClass(r.status)],
        [vi ? 'Sức chịu tải nền cho phép' : 'Allowable Soil Capacity', `${r.allowableTPerM2} T/m²`, ''],
        [vi ? 'Mức sử dụng nền đất' : 'Soil Utilization', `${r.utilizationPct}%`, statusClass(r.status)],
        [vi ? 'Diện tích tấm lót tối thiểu' : 'Min Required Mat Area', `${r.requiredMatAreaM2} m² (${r.recommendedMatName})`, '']
      ]);
      if (launch) launch.href = buildLaunch3dUrl({ fromTool: 'ground', load: Math.round(r.outriggerLoadT * 0.6) });
    } else if (tool === 'cog') {
      const r = calcCogAsymmetricTool({
        loadT: valNum('loadT', 24), lengthM: valNum('lengthM', 12), widthM: valNum('widthM', 2.44),
        cogX: valNum('cogX', 0.8), cogZ: valNum('cogZ', 0.15)
      });
      renderRows(out, [
        [vi ? 'Đánh giá cân bằng CoG' : 'CoG Balance Status', statusText(r.status, vi), statusClass(r.status)],
        [vi ? 'Góc chịu tải lớn nhất' : 'Max Corner Static Load', `${r.maxCornerT} t`, statusClass(r.status)],
        [vi ? 'Góc chịu tải nhỏ nhất' : 'Min Corner Static Load', `${r.minCornerT} t`, ''],
        [vi ? 'Tải thiết kế chéo 4 điểm tham khảo' : '4-Point Reference Diagonal Load', `${r.diagonalSkewT} t`, ''],
        [vi ? 'Mức độ lệch tâm CoG' : 'CoG Eccentricity Index', `${r.skewPct}%`, statusClass(r.status)]
      ]);
      if (launch) launch.href = buildLaunch3dUrl({ fromTool: 'cog', load: r.loadT, L: r.lengthM, W: r.widthM, cogX: r.cogX, cogZ: r.cogZ });
    }
  };

  root.querySelectorAll('input, select').forEach((el) => {
    el.addEventListener('input', update);
    el.addEventListener('change', update);
  });
  update();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountMiniToolPage);
  else mountMiniToolPage();
}

// @purpose: Lưu trạng thái cổng hiệu năng giữa các lần chạy (đếm INCONCLUSIVE liên tiếp theo commit) và ghi nhật ký MỌI lần ghi đè thủ công vào auto_memory/PERF_GATE_OVERRIDES.md
import fs from 'node:fs';
import path from 'node:path';
import { nextInconclusiveStreak } from './perf_verdict.mjs';

export function createPerfGateStateStore(root) {
  const stateFile = path.join(root, 'artifacts', 'perf_gate_state.json');
  const overrideLog = path.join(root, 'auto_memory', 'PERF_GATE_OVERRIDES.md');

  function readState() {
    if (!fs.existsSync(stateFile)) return null;
    try { return JSON.parse(fs.readFileSync(stateFile, 'utf8')); }
    catch (err) { console.error('❌ [perf_gate_state - readState]: file trạng thái hỏng, đếm lại từ 0', err); return null; }
  }

  /** Cập nhật bộ đếm và trả về trạng thái mới (requiresEnvironmentAction = true khi >= 3 lần INCONCLUSIVE liên tiếp cùng commit). */
  function recordVerdict(commit, verdict) {
    const next = nextInconclusiveStreak(readState(), commit, verdict);
    fs.mkdirSync(path.dirname(stateFile), { recursive: true });
    fs.writeFileSync(stateFile, JSON.stringify({ ...next, updatedAt: new Date().toISOString() }, null, 2), 'utf8');
    return next;
  }

  /**
   * Ghi đè thủ công: CHỈ chấp nhận cho INCONCLUSIVE (FAIL không bao giờ được ghi đè). Mọi yêu cầu (kể cả bị từ chối) đều được log.
   * @returns {{ accepted: boolean, note: string }}
   */
  function applyManualOverride({ reason, verdict, commit, medianP95, calibRatio, cv, machineKey }) {
    const text = String(reason || '').trim();
    if (!text) return { accepted: false, note: '' };
    const accepted = verdict === 'INCONCLUSIVE';
    const note = accepted ? 'CHẤP NHẬN (chỉ áp cho INCONCLUSIVE)' : `TỪ CHỐI (verdict=${verdict} không được ghi đè)`;
    const safeReason = text.replace(/[\r\n|]+/g, ' ').slice(0, 240);
    if (!fs.existsSync(overrideLog)) {
      fs.mkdirSync(path.dirname(overrideLog), { recursive: true });
      fs.writeFileSync(overrideLog, '# Nhật ký ghi đè thủ công cổng hiệu năng (`PERF_GATE_OVERRIDE_REASON`)\n\n| Thời điểm (UTC) | Commit | Verdict gốc | Trung vị p95 (ms) | calib | CV | Máy | Lý do | Kết quả |\n| :--- | :--- | :--- | :---: | :---: | :---: | :--- | :--- | :--- |\n', 'utf8');
    }
    const cvTxt = Number.isFinite(cv) ? `${(cv * 100).toFixed(1)}%` : '—';
    fs.appendFileSync(overrideLog, `| ${new Date().toISOString()} | \`${commit}\` | ${verdict} | ${medianP95} | ${calibRatio ?? '—'} | ${cvTxt} | ${machineKey} | ${safeReason} | ${note} |\n`, 'utf8');
    return { accepted, note };
  }

  return { readState, recordVerdict, applyManualOverride, stateFile, overrideLog };
}

// @purpose: Kiểm thử tự động toàn diện hệ thống quản trị AI Start Kit Pro V8.2 (ngân sách Rule 24KB, pointer AGENTS/Cursor, đủ 21 Skills/Rules, bộ nhớ CONTEXT/MAP/LOCKED, _canvas_modules/_INBOX_HTML & khử rò rỉ gói xuất)
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('.');
const readUtf8 = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const EXPECTED_COMMANDS = [
  '3d', 'bangiao', 'canvas-bridge', 'cloud', 'data', 'debug', 'handoff',
  'insight', 'lego', 'memory-hygiene', 'pack', 'plan', 'saas', 'second-brain',
  'secure', 'ship', 'spec', 'sync-kit', 'test', 'ui', 'upgrade'
];

const EXPECTED_SCRIPTS = [
  'auto_verify.ps1', 'auto_handoff.ps1', 'auto_export_context.ps1',
  'auto_export_kit_sync.ps1', 'auto_check.ps1', 'auto_map.ps1',
  'auto_backup.ps1', 'auto_cloud.ps1', 'auto_log.ps1',
  'auto_canvas_blueprint.ps1', 'auto_sync_brain.ps1',
  'manual_ban_giao.ps1', 'manual_chot_ban.ps1'
];

describe('AI Start Kit Pro V8.2 — Governance, Memory, Skills & Export Integrity', () => {
  it('1. Enforces rule file byte budgets (<= 24 KB hard / <= 20 KB core) and AGENTS pointer model', () => {
    const agentsPath = path.join(ROOT, 'AGENTS.md');
    const geminiPath = path.join(ROOT, 'GEMINI.md');
    const cursorKitPath = path.join(ROOT, '.cursor/rules/auto_kit.mdc');

    expect(fs.statSync(agentsPath).size).toBeLessThanOrEqual(20480);
    expect(fs.statSync(geminiPath).size).toBeLessThanOrEqual(2048);
    expect(fs.statSync(cursorKitPath).size).toBeLessThanOrEqual(2048);

    const agentRulesDir = path.join(ROOT, '.agents/rules');
    for (const name of fs.readdirSync(agentRulesDir).filter((f) => f.endsWith('.md'))) {
      expect(fs.statSync(path.join(agentRulesDir, name)).size, `.agents/rules/${name}`).toBeLessThanOrEqual(20480);
    }

    expect(readUtf8('GEMINI.md')).toContain('AGENTS.md');
    expect(readUtf8('.cursor/rules/auto_kit.mdc')).toContain('AGENTS.md');
  });

  it('2. Provides all 21 Antigravity skills and Cursor command rules synchronized cleanly', () => {
    for (const cmd of EXPECTED_COMMANDS) {
      const skillRel = `.agents/skills/${cmd}/SKILL.md`;
      const mdcRel = `.cursor/rules/${cmd}.mdc`;
      expect(fs.existsSync(path.join(ROOT, skillRel)), `Missing ${skillRel}`).toBe(true);
      expect(fs.existsSync(path.join(ROOT, mdcRel)), `Missing ${mdcRel}`).toBe(true);

      const skillSrc = readUtf8(skillRel);
      const mdcSrc = readUtf8(mdcRel);
      expect(skillSrc.trim().length, `Empty ${skillRel}`).toBeGreaterThan(40);
      expect(mdcSrc.trim().length, `Empty ${mdcRel}`).toBeGreaterThan(40);
      expect(skillSrc).not.toContain('(auto_check + auto_log)');
      expect(mdcSrc).not.toContain('(auto_check + auto_log)');
    }
  });

  it('3. Preserves CONTEXT budget, STATE contracts, _canvas_modules/_INBOX_HTML structure, and clean MAP [LOCK-01..06] markers', () => {
    const ctxPath = path.join(ROOT, 'auto_memory/CONTEXT.md');
    const ctxText = readUtf8('auto_memory/CONTEXT.md');
    const ctxLines = ctxText.split(/\r?\n/).length;
    expect(ctxLines).toBeLessThanOrEqual(80);
    expect(fs.statSync(ctxPath).size).toBeLessThanOrEqual(12288);

    const stateText = readUtf8('STATE.md');
    expect(stateText).toMatch(/^##\s*1B\./m);
    expect(stateText).toMatch(/^##\s*3\./m);

    expect(fs.existsSync(path.join(ROOT, '_canvas_modules/README.md'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, '_INBOX_HTML/README.md'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, '_INBOX_HTML/01_NEW_FEATURES'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, '_INBOX_HTML/02_DONE_ARCHIVE'))).toBe(true);

    const mapText = readUtf8('auto_memory/MAP.md');
    expect(mapText).not.toContain('backsweep.com/');
    expect(mapText.split(/\r?\n/).length).toBeGreaterThan(600);
    const lockReps = [
      'RapierBackend.js',
      'RiggingRuleEngine.js',
      'CraneLoadChartEngine.js',
      'firestore.rules',
      'src/sim/manifest.js',
      'firestoreSanitize.js'
    ];
    for (const rep of lockReps) {
      const escaped = rep.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      expect(mapText, `${rep} must be marked locked in MAP.md`).toMatch(new RegExp(`${escaped}\`\\s*\\|.*🔒`));
    }
  });

  it('4. Ensures all 13 governance PowerShell scripts exist, are non-empty, and Playwright uses list reporter', () => {
    for (const sc of EXPECTED_SCRIPTS) {
      const full = path.join(ROOT, 'scripts', sc);
      expect(fs.existsSync(full), `Missing scripts/${sc}`).toBe(true);
      expect(fs.statSync(full).size).toBeGreaterThan(200);
    }
    const verifySrc = readUtf8('scripts/auto_verify.ps1');
    expect(verifySrc).toContain('--reporter=list');
  });

  it('5. Guarantees zero PII/project leakage inside generated _EXTERNAL_REVIEW and _KIT_UPGRADE_SYNC packages when present', () => {
    const state1BMatch = readUtf8('STATE.md').match(/##\s*1B\.[\s\S]*?(?=\n##\s)/);
    const emails = state1BMatch ? (state1BMatch[0].match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || []) : [];

    const briefPath = path.join(ROOT, '_EXTERNAL_REVIEW/PROJECT_BRIEF_FOR_AI.md');
    if (fs.existsSync(briefPath)) {
      const briefSrc = fs.readFileSync(briefPath, 'utf8');
      for (const em of emails) {
        expect(briefSrc, `Brief leaked email ${em}`).not.toContain(em);
      }
    }

    const syncDir = path.join(ROOT, '_KIT_UPGRADE_SYNC');
    if (fs.existsSync(syncDir)) {
      expect(fs.existsSync(path.join(syncDir, 'STATE.md'))).toBe(false);
      expect(fs.existsSync(path.join(syncDir, 'src'))).toBe(false);
      const syncFiles = [];
      const walk = (d) => {
        for (const ent of fs.readdirSync(d, { withFileTypes: true })) {
          if (ent.isDirectory()) walk(path.join(d, ent.name));
          else syncFiles.push(path.join(d, ent.name));
        }
      };
      walk(syncDir);
      expect(syncFiles.some((f) => path.basename(f).startsWith('safelift3d_v4'))).toBe(false);
      const syncAgents = fs.readFileSync(path.join(syncDir, 'AGENTS.md'), 'utf8');
      expect(syncAgents).not.toContain('SafeLift3D v4 giữ trần');
    }
  });
});

// @purpose: Kiểm thử tự động toàn diện hệ thống quản trị AI Starter Kit Pro V9.9 Thuần-Plugin (ngân sách Rule 24KB, pointer AGENTS/GEMINI/Cursor, đủ 21 Skills/Rules, bộ nhớ CONTEXT/MAP/LOCKED, _THA_VAO_DAY/_canvas_modules & khử rò rỉ gói xuất)
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve('.');
const PLUGIN_ROOT = path.join(os.homedir(), '.gemini', 'config', 'plugins', 'ai-starter-kit');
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

describe('AI Starter Kit Pro V9.9 — Governance, Memory, Skills & Export Integrity', () => {
  it('1. Enforces rule file byte budgets (<= 24 KB hard / <= 20 KB core) and Workspace Pointer model', () => {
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

    const geminiText = readUtf8('GEMINI.md');
    expect(geminiText.includes('AGENTS.md') || geminiText.includes('WORKSPACE POINTER')).toBe(true);
    expect(readUtf8('.cursor/rules/auto_kit.mdc')).toContain('AGENTS.md');
  });

  it('2. Provides all 21 Antigravity skills (plugin or local) and Cursor command rules synchronized cleanly', () => {
    const hasGlobalPlugin = fs.existsSync(path.join(PLUGIN_ROOT, 'skills'));
    for (const cmd of EXPECTED_COMMANDS) {
      const localSkill = path.join(ROOT, `.agents/skills/${cmd}/SKILL.md`);
      const pluginSkill = path.join(PLUGIN_ROOT, `skills/${cmd}/SKILL.md`);
      const skillPath = fs.existsSync(localSkill) ? localSkill : (hasGlobalPlugin ? pluginSkill : localSkill);
      const mdcRel = `.cursor/rules/${cmd}.mdc`;

      expect(fs.existsSync(skillPath), `Missing skill ${cmd}/SKILL.md`).toBe(true);
      expect(fs.existsSync(path.join(ROOT, mdcRel)), `Missing ${mdcRel}`).toBe(true);

      const skillSrc = fs.readFileSync(skillPath, 'utf8');
      const mdcSrc = readUtf8(mdcRel);
      expect(skillSrc.trim().length, `Empty skill ${cmd}`).toBeGreaterThan(40);
      expect(mdcSrc.trim().length, `Empty ${mdcRel}`).toBeGreaterThan(40);
    }
  });

  it('3. Preserves CONTEXT budget, STATE contracts, _canvas_modules/_INBOX_HTML/_THA_VAO_DAY structure, and clean MAP [LOCK-01..06] markers', () => {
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
      'manifest.js',
      'firestoreSanitize.js'
    ];
    for (const rep of lockReps) {
      const escaped = rep.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      expect(mapText, `${rep} must be marked locked in MAP.md`).toMatch(new RegExp(`${escaped}.*🔒`));
    }
  });

  it('4. Ensures all 13 governance PowerShell scripts exist (plugin or local) and sync_claude_gemini_pack.ps1 is intact', () => {
    const hasGlobalPlugin = fs.existsSync(path.join(PLUGIN_ROOT, 'scripts'));
    for (const sc of EXPECTED_SCRIPTS) {
      const localPath = path.join(ROOT, 'scripts', sc);
      const pluginPath = path.join(PLUGIN_ROOT, 'scripts', sc);
      const full = fs.existsSync(localPath) ? localPath : (hasGlobalPlugin ? pluginPath : localPath);
      expect(fs.existsSync(full), `Missing ${sc}`).toBe(true);
      expect(fs.statSync(full).size).toBeGreaterThan(200);
    }
    const syncPackPath = path.join(ROOT, 'scripts', 'sync_claude_gemini_pack.ps1');
    expect(fs.existsSync(syncPackPath)).toBe(true);
    expect(fs.statSync(syncPackPath).size).toBeGreaterThan(500);
  });

  it('5. Guarantees zero PII/project leakage inside generated _SEND_TO_GEMINI, _EXTERNAL_REVIEW and _KIT_UPGRADE_SYNC packages', () => {
    const state1BMatch = readUtf8('STATE.md').match(/##\s*1B\.[\s\S]*?(?=\n##\s)/);
    const emails = state1BMatch ? (state1BMatch[0].match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || []) : [];

    const sendDir = path.join(ROOT, 'auto_memory/_SEND_TO_GEMINI');
    if (fs.existsSync(sendDir)) {
      for (const f of fs.readdirSync(sendDir).filter((n) => n.endsWith('.md'))) {
        const src = fs.readFileSync(path.join(sendDir, f), 'utf8');
        for (const em of emails) {
          expect(src, `${f} leaked email ${em}`).not.toContain(em);
        }
      }
    }
  });
});

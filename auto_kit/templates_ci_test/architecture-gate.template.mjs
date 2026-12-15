// @purpose: Mẫu cổng kiểm tra ranh giới kiến trúc (chặn core/utils import UI/DOM và kiểm soát god-file cũ cho Cổng 2 auto_verify)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('.');
const LEGACY_SHIMS = [
  // Thêm các file cũ đang chuyển tiếp theo ADR-002 nếu dự án có, VD: { file: 'src/legacy/main.js', maxLines: 40 }
];
const CODE_EXT = new Set(['.js', '.jsx', '.ts', '.tsx', '.mjs']);

function walkFiles(dirRel) {
  const fullDir = path.join(ROOT, dirRel);
  if (!fs.existsSync(fullDir)) return [];
  const results = [];
  for (const ent of fs.readdirSync(fullDir, { withFileTypes: true })) {
    const full = path.join(fullDir, ent.name);
    if (ent.isDirectory()) results.push(...walkFiles(path.join(dirRel, ent.name)));
    else if (CODE_EXT.has(path.extname(ent.name).toLowerCase())) results.push(full);
  }
  return results;
}

function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
}

let failed = false;

// 1. Vùng Physics/Logic Quarantine (src/core): CẤM import UI/React/Three.js hoặc truy cập DOM trực tiếp
const coreImportRe = /(?:from\s+|import\s*\(\s*|require\s*\(\s*)['"](?:react(?:-dom)?|three)(?:['"/])|(?:from\s+|import\s*\(\s*|require\s*\(\s*)['"][^'"]*\/(?:components|ui|graphics)(?:['"/])/i;
for (const file of walkFiles('src/core')) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  const code = stripComments(fs.readFileSync(file, 'utf8'));
  if (coreImportRe.test(code)) {
    console.error(`FAIL [architecture-gate]: ${rel} (src/core) không được import UI/React/Three.js`);
    failed = true;
  }
  if (/\b(document|window)\s*\./.test(code)) {
    console.error(`FAIL [architecture-gate]: ${rel} (src/core) không được truy cập DOM (document/window)`);
    failed = true;
  }
}

// 2. Tầng tiện ích thuần (src/utils): CẤM import ngược từ components/hooks/ui (luồng 1 chiều)
const utilsImportRe = /(?:from\s+|import\s*\(\s*|require\s*\(\s*)['"]react(?:-dom)?(?:['"/])|(?:from\s+|import\s*\(\s*|require\s*\(\s*)['"][^'"]*\/(?:components|hooks|ui)(?:['"/])/i;
for (const file of walkFiles('src/utils')) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  const code = stripComments(fs.readFileSync(file, 'utf8'));
  if (utilsImportRe.test(code)) {
    console.error(`FAIL [architecture-gate]: ${rel} (src/utils) không được import React hoặc components/hooks/ui`);
    failed = true;
  }
}

// 3. Kiểm tra trần dòng cho danh sách LEGACY_SHIMS (ADR-002)
for (const shim of LEGACY_SHIMS) {
  const full = path.join(ROOT, shim.file);
  if (!fs.existsSync(full)) {
    console.error(`FAIL [architecture-gate]: Thiếu file shim khai báo trong LEGACY_SHIMS: ${shim.file}`);
    failed = true;
    continue;
  }
  const lineCount = fs.readFileSync(full, 'utf8').split(/\r?\n/).length;
  if (lineCount > shim.maxLines) {
    console.error(`FAIL [architecture-gate]: ${shim.file} có ${lineCount} dòng (trần ${shim.maxLines})`);
    failed = true;
  }
}

if (failed) process.exit(1);
console.log('OK: architecture-gate passed');

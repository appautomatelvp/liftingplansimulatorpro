// @purpose: Cấu hình Vitest riêng cho bộ test:chaos (bộ kiểm dài, không chạy trong npm test/auto_verify mặc định): chỉ nhận file test/chaos/**/*.chaos.mjs
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export default {
  root: ROOT,
  test: {
    include: ['test/chaos/**/*.chaos.mjs'],
    testTimeout: 600000,
    maxWorkers: 1
  }
};

// @purpose: Kiểm thử tính năng Chia sẻ Link Xem Trước 3D Chỉ Đọc (lọc sạch PII, parse /share/:id, giới hạn 48KB)
import { describe, it, expect } from 'vitest';
import {
  buildPublicSharePayload,
  generateShareId,
  parseShareIdFromPath
} from '../src/saas/shared_plan_service.js';

describe('Read-Only 3D Share Link Service', () => {
  it('extracts valid shareId from /share/:id paths and rejects malformed ids', () => {
    expect(parseShareIdFromPath('/share/sl3d_ab12cd34ef')).toBe('sl3d_ab12cd34ef');
    expect(parseShareIdFromPath('/share/sl3d_ab12cd34ef/')).toBe('sl3d_ab12cd34ef');
    expect(parseShareIdFromPath('/share/bad')).toBeNull();
    expect(parseShareIdFromPath('/app/')).toBeNull();
    expect(generateShareId()).toMatch(/^sl3d_[a-z0-9]{10}$/);
  });

  it('strips sensitive PII fields from public share snapshots and enforces 48KB cap', () => {
    const payload = buildPublicSharePayload({
      ownerUid: 'uid_99',
      title: '65t Transformer Plan',
      snapshot: {
        inputs: { weight: 65, L: 6.8 },
        email: 'secret@example.com',
        phone: '+84968051697',
        deviceFingerprint: 'fp_secret'
      }
    });
    expect(payload.active).toBe(true);
    expect(payload.snapshot).not.toContain('secret@example.com');
    expect(payload.snapshot).not.toContain('968051697');
    expect(payload.snapshot).not.toContain('fp_secret');

    expect(() => buildPublicSharePayload({
      ownerUid: 'uid_99',
      title: 'Too Big',
      snapshot: 'x'.repeat(50 * 1024)
    })).toThrow(/48 KB/i);
  });
});

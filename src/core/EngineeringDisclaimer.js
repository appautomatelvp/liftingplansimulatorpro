// @purpose: Nguồn chân lý song ngữ cho nhãn Tham chiếu Nguyên lý Cơ học, Tuyên bố Miễn trừ Trách nhiệm Kỹ thuật & Ghi công Nhạc Demo (SafeLift3D 3.0)

export const REFERENCE_BADGE_VI = 'Tham chiếu nguyên lý cơ học kỹ thuật (Reference Calculation)';
export const REFERENCE_BADGE_EN = 'Engineering Mechanics Reference Calculation';

export const ENGINEERING_DISCLAIMER_VI =
  'SafeLift3D là ứng dụng mô phỏng phục vụ học tập, tham khảo cơ học nâng hạ; không phải công cụ chứng nhận và không thay thế tiêu chuẩn, bảng tải hay phê duyệt của kỹ sư có thẩm quyền.';

export const ENGINEERING_DISCLAIMER_EN =
  'SafeLift3D is a lifting-mechanics simulation app for learning and reference only; it is not a certification tool and does not replace official standards, load charts, or approval by a qualified engineer.';

export const DEMO_AUDIO_CREDIT_VI = 'Nhạc nền: "Freaky" — Aylex (freetouse.com)';
export const DEMO_AUDIO_CREDIT_EN = 'Music: "Freaky" — Aylex (freetouse.com)';

export function getReferenceBadge(lang = 'vi') {
  return lang === 'en' ? REFERENCE_BADGE_EN : REFERENCE_BADGE_VI;
}

export function getEngineeringDisclaimer(lang = 'vi') {
  return lang === 'en' ? ENGINEERING_DISCLAIMER_EN : ENGINEERING_DISCLAIMER_VI;
}

export function getDemoAudioCredit(lang = 'vi') {
  return lang === 'en' ? DEMO_AUDIO_CREDIT_EN : DEMO_AUDIO_CREDIT_VI;
}

export function renderDisclaimerHtml(lang = 'vi', { compact = false } = {}) {
  const badge = getReferenceBadge(lang);
  const text = getEngineeringDisclaimer(lang);
  const pad = compact ? '6px 8px' : '10px 12px';
  const fontSize = compact ? '9.5px' : '10.5px';
  return `<div class="sl-engineering-disclaimer" style="margin-top:10px;padding:${pad};border:1px solid #cbd5e1;border-left:3px solid #d97706;background:#f8fafc;color:#334155;font-size:${fontSize};line-height:1.45;">
    <strong style="color:#0f172a;display:block;margin-bottom:2px;">${badge}</strong>
    <span>${text}</span>
  </div>`;
}

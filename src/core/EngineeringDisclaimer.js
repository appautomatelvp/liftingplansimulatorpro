// @purpose: Nguồn chân lý song ngữ cho nhãn Tham chiếu Nguyên lý Cơ học, Tuyên bố Miễn trừ Trách nhiệm Kỹ thuật & Ghi công Nhạc Demo (SafeLift3D 3.0)

export const REFERENCE_BADGE_VI = 'Tham chiếu nguyên lý cơ học kỹ thuật (Reference Calculation)';
export const REFERENCE_BADGE_EN = 'Engineering Mechanics Reference Calculation';

export const ENGINEERING_DISCLAIMER_VI =
  'Tuyên bố miễn trừ kỹ thuật: Mọi kết quả tính toán và mô phỏng 3D trong SafeLift3D chỉ mang tính tham chiếu theo nguyên lý cơ học phổ quát nhằm hỗ trợ lập phương án sơ bộ. Kỹ sư phụ trách nâng hạ (Appointed Person) bắt buộc đối chiếu chứng chỉ thử tải thực tế của nhà sản xuất dụng cụ, điều kiện hiện trường và quy trình an toàn nội bộ trước khi thi công.';

export const ENGINEERING_DISCLAIMER_EN =
  'Engineering Disclaimer: All calculations and 3D physics simulations in SafeLift3D are provided strictly as universal engineering mechanics reference aids for preliminary lift planning. A qualified Appointed Person must verify actual manufacturer load certificates, rigging inspection status, and site conditions prior to any lifting operation.';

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

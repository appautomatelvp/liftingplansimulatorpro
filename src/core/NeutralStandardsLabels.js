// @purpose: Bảng ánh xạ nhãn quy tắc tham khảo trung tính (0% tên tiêu chuẩn thương mại có bản quyền, giữ chuẩn container ISO 668/6346/1161/IMDG)

export const NEUTRAL_RULE_LABELS = Object.freeze({
  sling: Object.freeze({
    vi: 'Quy tắc an toàn dây cẩu tham khảo',
    en: 'Reference Sling Safety Rules'
  }),
  belowTheHook: Object.freeze({
    vi: 'Quy tắc thiết bị dưới móc cẩu tham khảo',
    en: 'Reference Below-the-Hook Rules'
  }),
  hardware: Object.freeze({
    vi: 'Quy tắc phụ kiện ma ní & tai cẩu tham khảo',
    en: 'Reference Rigging Hardware Rules'
  }),
  liftPlan: Object.freeze({
    vi: 'Quy tắc lập phương án nâng hạ tham khảo',
    en: 'Reference Lifting Plan Rules'
  }),
  containerLock: Object.freeze({
    vi: 'Quy tắc khóa gù container tham khảo',
    en: 'Reference Container Twistlock Rules'
  }),
  fourPoint: Object.freeze({
    vi: 'Quy tắc phân bổ tải 4 điểm tham khảo',
    en: 'Reference 4-Point Load Distribution Rules'
  }),
  syntheticColor: Object.freeze({
    vi: 'Quy ước mã màu tải trọng cáp vải tham khảo',
    en: 'Reference Webbing Sling Color-Load Guide'
  }),
  general: Object.freeze({
    vi: 'Quy tắc an toàn tham khảo phổ quát',
    en: 'General Reference Safety Rules'
  })
});

export const KEPT_CONTAINER_STANDARDS = Object.freeze([
  'ISO 668',
  'ISO 6346',
  'ISO 1161',
  'ISO 1496',
  'CSC',
  'IMDG'
]);

const STANDARD_TO_CATEGORY = [
  [/ISO\s*3874/i, 'containerLock'],
  [/DNV[-\s]*(ST[-\s]*N001|2\.7-1)?/i, 'fourPoint'],
  [/BTH[-\s]*1|B30\.20/i, 'belowTheHook'],
  [/B30\.26/i, 'hardware'],
  [/P30\.1/i, 'liftPlan'],
  [/EN\s*1492|WSTDA/i, 'syntheticColor'],
  [/B30\.9|OSHA|EN\s*(13155|12195|818)|ASME|LEEA|FEM\s*1\.001|CMAA|BS\s*7121/i, 'sling']
];

export function getNeutralRuleLabel(category = 'general', lang = 'vi') {
  const entry = NEUTRAL_RULE_LABELS[category] || NEUTRAL_RULE_LABELS.general;
  return lang === 'en' ? entry.en : entry.vi;
}

export function neutralizeStandardLabel(raw, lang = 'vi') {
  const text = String(raw || '').trim();
  if (!text) return getNeutralRuleLabel('general', lang);
  for (const [re, cat] of STANDARD_TO_CATEGORY) {
    if (re.test(text)) return getNeutralRuleLabel(cat, lang);
  }
  return text;
}

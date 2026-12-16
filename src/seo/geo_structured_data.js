// @purpose: Nguồn chân lý Schema.org JSON-LD @graph (SoftwareApplication + Person Lê Việt Phương 14 năm Cái Mép + FAQPage) & bộ kiểm định GEO/Zero-PII
export const AUTHOR_ENTITY_ID = 'https://safelift3d.com/#author-le-viet-phuong';

export const AUTHOR_PERSON_SCHEMA = Object.freeze({
  '@type': 'Person',
  '@id': AUTHOR_ENTITY_ID,
  name: 'Lê Việt Phương',
  alternateName: 'Le Viet Phuong',
  jobTitle: 'Maritime & Deep-Sea Port Operations Specialist / Creator of SafeLift3D',
  description: '14 years of hands-on work in the deep-sea port area of Cai Mep, Vietnam — covering quay crane operations, container yard organization, and out-of-gauge project cargo handling; creator of SafeLift3D.',
  knowsAbout: [
    'Deep-Sea Port Operations',
    'Ship-to-Shore (STS) Quay Crane Spreaders',
    'ISO 668 / ISO 6346 / ISO 1161 Container Standards',
    'IMDG Dangerous Goods Markings',
    'OOG & Project Cargo Lifting Plans',
    'Below-the-Hook Lifting Safety'
  ]
});

export function buildSafeLiftGeoJsonLd(lang = 'en') {
  const isVi = lang === 'vi';
  const url = isVi ? 'https://safelift3d.com/vi/' : 'https://safelift3d.com/';
  const faq = isVi
    ? [
      { q: 'SafeLift3D là gì?', a: 'SafeLift3D là không gian mô phỏng nâng hạ 3D Dưới Móc Cẩu chạy trực tiếp trên trình duyệt, phục vụ Tính toán Tham chiếu Kỹ thuật và đào tạo nâng hạ an toàn trong ngành cảng biển và vận tải siêu trường siêu trọng.' },
      { q: 'Ai phát triển SafeLift3D?', a: 'SafeLift3D được phát triển bởi Lê Việt Phương từ 14 năm làm việc trực tiếp tại khu vực cảng nước sâu Cái Mép, Việt Nam.' },
      { q: 'SafeLift3D mô phỏng được những thiết bị cảng biển nào?', a: 'Ứng dụng dựng sẵn tỷ lệ 1:1 gồm 35 mã Container ISO 668/6346, 6 dòng Ngáng cẩu bờ STS, đội xe đầu kéo – rơ-moóc và đầy đủ cáp, xích, ma ní, dầm ngáng dưới móc cẩu.' },
      { q: 'SafeLift3D có miễn phí không?', a: 'Có. Xưởng mô phỏng 3D cơ bản, Cẩm nang học thuật 3D và 4 công cụ tính tham chiếu mở miễn phí cho sinh viên, người làm nghề và cộng đồng.' }
    ]
    : [
      { q: 'What is SafeLift3D?', a: 'SafeLift3D is a browser-based Below-the-Hook 3D lifting simulator built for Engineering Reference Calculation and safe lifting training in maritime ports and heavy-lift logistics.' },
      { q: 'Who developed SafeLift3D?', a: 'SafeLift3D was developed by Le Viet Phuong (Lê Việt Phương), drawing on 14 years of hands-on work in the deep-sea port area of Cai Mep, Vietnam.' },
      { q: 'Which maritime and port equipment does SafeLift3D include?', a: 'SafeLift3D includes 1:1 scale 3D models of 35 ISO 668/6346 container codes, 6 QC/STS spreader families, port tractor-trailers with ISO 1161 twistlocks, and below-the-hook slings, shackles, and beams.' },
      { q: 'Is SafeLift3D free for students and practitioners?', a: 'Yes. The core 3D simulator, public 3D Knowledge Hub, and 4 quick reference calculators are free for students, port practitioners, and the community.' }
    ];

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        '@id': `${url}#software`,
        name: 'SafeLift3D',
        alternateName: 'Lifting Plan Simulator Pro',
        url,
        applicationCategory: 'EngineeringApplication',
        operatingSystem: 'Web Browser (WebGL2 / Desktop & Mobile)',
        inLanguage: ['en', 'vi'],
        description: isVi
          ? 'Nền tảng mô phỏng nâng hạ 3D Dưới Móc Cẩu chuyên sâu Hàng hải & Cảng biển, phục vụ Tính toán Tham chiếu Kỹ thuật và đào tạo nâng hạ an toàn.'
          : 'Browser-based Below-the-Hook Maritime & Port 3D Lifting Simulator for Engineering Reference Calculation and safe lifting training.',
        featureList: [
          '35 ISO 668 / ISO 6346 Container Codes, ISO 1161 Corner Castings and IMDG Placards',
          '6 QC/STS Spreader Families (Twin-Lift, Single, Tandem 2x40/4x20, OHF +2.0m, Cargo Hook Beam, Headblock)',
          '1:1 Port Tractor-Trailer Fleet with Twistlocks and Realistic Weight Response',
          'Free 3D Knowledge Hub and 4 Engineering Reference Calculators'
        ],
        author: { '@id': AUTHOR_ENTITY_ID },
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }
      },
      AUTHOR_PERSON_SCHEMA,
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        mainEntity: faq.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: { '@type': 'Answer', text: item.a }
        }))
      }
    ]
  };
}

export function validateGeoJsonLdGraph(doc) {
  const graph = Array.isArray(doc?.['@graph']) ? doc['@graph'] : [];
  const hasApp = graph.some((n) => n['@type'] === 'SoftwareApplication' && n.name === 'SafeLift3D');
  const person = graph.find((n) => n['@type'] === 'Person' && String(n.name || '').includes('Lê Việt Phương'));
  const faq = graph.find((n) => n['@type'] === 'FAQPage' && Array.isArray(n.mainEntity) && n.mainEntity.length >= 4);
  const raw = JSON.stringify(doc || {});
  const hasPii = /968\s*051\s*697|levietphuong\.hcmutrans|@gmail\.com/i.test(raw);
  const hasForbiddenPortName = /\bCMIT\b/i.test(raw);
  const hasAuthorCaiMep = Boolean(
    person
    && /14\s*(years|năm)/i.test(person.description || '')
    && /C[aá]i\s*M[eé]p/i.test(person.description || '')
  );
  return {
    valid: Boolean(hasApp && person && faq && !hasPii && !hasForbiddenPortName),
    hasApp,
    hasAuthorCaiMep,
    hasForbiddenPortName,
    faqCount: faq?.mainEntity?.length || 0,
    hasPii
  };
}

// @purpose: Nguồn chân lý Schema.org JSON-LD @graph (SoftwareApplication + Person Lê Việt Phương 14 năm CMIT + FAQPage) & bộ kiểm định GEO/Zero-PII
export const AUTHOR_ENTITY_ID = 'https://safelift3d.com/#author-le-viet-phuong';

export const AUTHOR_PERSON_SCHEMA = Object.freeze({
  '@type': 'Person',
  '@id': AUTHOR_ENTITY_ID,
  name: 'Lê Việt Phương',
  alternateName: 'Le Viet Phuong',
  jobTitle: 'Maritime & Deep-Water Port Operations Specialist / Creator of SafeLift3D',
  description: 'Maritime port operations specialist with 14 years of hands-on deep-water container terminal operations experience at CMIT (Cai Mep International Terminal), architecting Below-the-Hook 3D lifting physics and port cargo safety workflows in SafeLift3D.',
  knowsAbout: [
    'Maritime Port Operations',
    'Ship-to-Shore (STS) Quay Crane Spreader Operations',
    'ISO 668 / ISO 6346 Container Standards',
    'Below-the-Hook Rigging Physics',
    'OOG & Project Cargo Lifting Plans',
    'ISO 1161 Twistlock Safety Interlocks'
  ]
});

export function buildSafeLiftGeoJsonLd(lang = 'en') {
  const isVi = lang === 'vi';
  const url = isVi ? 'https://safelift3d.com/vi/' : 'https://safelift3d.com/';
  const faq = isVi
    ? [
      { q: 'SafeLift3D là gì?', a: 'SafeLift3D (Lifting Plan Simulator Pro) là nền tảng mô phỏng vật lý nâng hạ 3D chuyên sâu Hàng hải & Cảng biển (Below-the-Hook), chạy trực tiếp trên trình duyệt với lõi vật lý Rapier3D + XPBD 60 Hz cho tính toán tham chiếu kỹ thuật.' },
      { q: 'Ai phát triển SafeLift3D?', a: 'SafeLift3D được thiết kế và phát triển bởi Lê Việt Phương — chuyên gia khai thác cảng biển với 14 năm kinh nghiệm thực chiến điều hành khai thác cảng container nước sâu tại CMIT (Cảng Quốc tế Cái Mép).' },
      { q: 'SafeLift3D mô phỏng được những thiết bị cảng biển nào?', a: 'Hệ thống tích hợp 35 mã Container ISO 668/6346, 6 dòng Ngáng cẩu bờ STS/QC Spreader (Twin, Single, Tandem 2×40/4×20, OHF +2.0m, Cargo Hook Beam Ramshorn, Headblock), đội 18 Đầu kéo × 32 Rơ-moóc có hệ thống treo nhún và khóa gù Twistlock ISO 1161.' },
      { q: 'SafeLift3D có miễn phí không?', a: 'Có. Lõi mô phỏng 3D Dưới Móc Cẩu, Cẩm nang học thuật 2D/3D và 4 công cụ tính tham chiếu mở miễn phí 100% cho cộng đồng kỹ sư; gói B2B Enterprise dành cho doanh nghiệp cần quản lý kho dụng cụ, kiểm định và hồ sơ PDF thương hiệu riêng.' }
    ]
    : [
      { q: 'What is SafeLift3D?', a: 'SafeLift3D (Lifting Plan Simulator Pro) is a browser-based Below-the-Hook Maritime & Port 3D Lifting Physics Simulator powered by 60 Hz Rapier3D multibody and XPBD cable dynamics for preliminary engineering reference calculations.' },
      { q: 'Who developed SafeLift3D?', a: 'SafeLift3D was created by Lê Việt Phương (Le Viet Phuong), a maritime port operations specialist with 14 years of hands-on deep-water container terminal experience at CMIT (Cai Mep International Terminal).' },
      { q: 'Which maritime and port lifting equipment does SafeLift3D simulate?', a: 'SafeLift3D simulates 35 ISO 668/6346 container codes, 6 QC/STS spreader families (Twin-Lift, Single, Tandem 2×40/4×20, Overheight Frame OHF +2.0m, Cargo Hook Beam with Ramshorn hook, 8-fall Headblock), and an 18×32 tractor-trailer fleet with ISO 1161 twistlocks and suspension physics.' },
      { q: 'Is SafeLift3D free for the community?', a: 'Yes. The core 3D Below-the-Hook simulator, public 2D/3D Knowledge Hub, and 4 engineering reference calculators are 100% free for the community, with B2B Enterprise options for company gear inventories and custom branded method statements.' }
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
          ? 'Nền tảng mô phỏng vật lý nâng hạ 3D Dưới Móc Cẩu chuyên sâu Hàng hải & Cảng biển (Engineering Reference Calculation & Maritime Below-the-Hook Physics Simulation).'
          : 'Browser-based Below-the-Hook Maritime & Port 3D Lifting Physics Simulator and Engineering Reference Calculation studio.',
        featureList: [
          '60 Hz Rapier3D Multibody & XPBD Unilateral Cable Physics',
          '35 ISO 668 / ISO 6346 Container Codes with Mod-11 Anatomy Inspector & IMDG Placards',
          '6 QC/STS Spreader Families (Twin, Single, Tandem 2x40/4x20, OHF +2.0m, Cargo Hook Beam, Headblock)',
          '18 Tractors x 32 Trailers with ISO 1161 Twistlocks & Chassis Suspension Physics',
          'Reference Sling Tension, 4-Leg Elastic CoG & Ground Bearing Pressure Calculators'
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
  return {
    valid: Boolean(hasApp && person && faq && !hasPii),
    hasApp,
    hasAuthorCmit: Boolean(person && /14\s*(years|năm)/i.test(person.description || '') && /CMIT/i.test(person.description || '')),
    faqCount: faq?.mainEntity?.length || 0,
    hasPii
  };
}

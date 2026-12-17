// @purpose: Bộ sơ đồ kỹ thuật vector SVG 2D tự vẽ 100% của SafeLift3D (sạch bản quyền) minh họa dụng cụ, góc cáp, dầm, container, CoG và dây mồi

function wrapSvg(body, label = '') {
  return `<svg viewBox="0 0 320 140" width="100%" height="140" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label}">
  <rect width="320" height="140" rx="8" fill="#0b1019" stroke="#243044" stroke-width="1"/>
  <g stroke="#162235" stroke-width="0.7">
    <line x1="0" y1="35" x2="320" y2="35"/><line x1="0" y1="70" x2="320" y2="70"/><line x1="0" y1="105" x2="320" y2="105"/>
    <line x1="80" y1="0" x2="80" y2="140"/><line x1="160" y1="0" x2="160" y2="140"/><line x1="240" y1="0" x2="240" y2="140"/>
  </g>
  ${body}
</svg>`;
}

const DIAGRAMS = {
  wire_rope: wrapSvg(`
    <line x1="42" y1="70" x2="278" y2="70" stroke="#94a3b8" stroke-width="7" stroke-linecap="round"/>
    <line x1="46" y1="70" x2="274" y2="70" stroke="#e2e8f0" stroke-width="2" stroke-dasharray="6 5"/>
    <ellipse cx="32" cy="70" rx="16" ry="11" fill="none" stroke="#f5c518" stroke-width="3.5"/>
    <ellipse cx="288" cy="70" rx="16" ry="11" fill="none" stroke="#f5c518" stroke-width="3.5"/>
    <rect x="46" y="62" width="16" height="16" rx="2" fill="#475569" stroke="#cbd5e1"/>
    <rect x="258" y="62" width="16" height="16" rx="2" fill="#475569" stroke="#cbd5e1"/>
    <text x="160" y="30" fill="#38bdf8" font-size="10" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">6x36 IWRC · FLEMISH EYE + THIMBLE</text>
    <text x="160" y="114" fill="#f5c518" font-size="9.5" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">SF 5:1 · AXIAL TENSION &amp; D/d BEND CHECK</text>
  `, 'Wire Rope Sling'),

  alloy_chain: wrapSvg(`
    <g fill="none" stroke="#f5c518" stroke-width="3.5">
      <rect x="34" y="60" width="32" height="20" rx="9"/>
      <rect x="86" y="60" width="32" height="20" rx="9"/>
      <rect x="138" y="60" width="32" height="20" rx="9"/>
      <rect x="190" y="60" width="32" height="20" rx="9"/>
      <rect x="242" y="60" width="32" height="20" rx="9"/>
    </g>
    <g stroke="#fb923c" stroke-width="5" stroke-linecap="round">
      <line x1="62" y1="70" x2="90" y2="70"/><line x1="114" y1="70" x2="142" y2="70"/>
      <line x1="166" y1="70" x2="194" y2="70"/><line x1="218" y1="70" x2="246" y2="70"/>
    </g>
    <text x="160" y="28" fill="#38bdf8" font-size="10" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">GRADE 80 / 100 ALLOY CHAIN (PITCH ≈ 3d)</text>
    <text x="160" y="116" fill="#94a3b8" font-size="9.5" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">REJECT: STRETCH &gt; 5% OR WEAR &gt; 10%</text>
  `, 'Alloy Lifting Chain'),

  synthetic_sling: wrapSvg(`
    <rect x="52" y="57" width="216" height="26" rx="4" fill="#16a34a" stroke="#4ade80" stroke-width="1.5"/>
    <line x1="72" y1="64" x2="248" y2="64" stroke="#052e16" stroke-width="1.5" stroke-dasharray="4 4"/>
    <line x1="72" y1="76" x2="248" y2="76" stroke="#052e16" stroke-width="1.5" stroke-dasharray="4 4"/>
    <path d="M52,62 C26,62 26,78 52,78" fill="none" stroke="#4ade80" stroke-width="4"/>
    <path d="M268,62 C294,62 294,78 268,78" fill="none" stroke="#4ade80" stroke-width="4"/>
    <text x="160" y="30" fill="#4ade80" font-size="10" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">POLYESTER WEBBING / ROUND SLING (SF 7:1)</text>
    <text x="160" y="114" fill="#f59e0b" font-size="9.5" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">ALWAYS USE EDGE PROTECTORS ON SHARP CORNERS</text>
  `, 'Synthetic Polyester Sling'),

  shackle: wrapSvg(`
    <path d="M74,88 C52,88 48,40 84,40 C120,40 116,88 94,88" fill="none" stroke="#cbd5e1" stroke-width="7" stroke-linecap="round"/>
    <line x1="64" y1="88" x2="108" y2="88" stroke="#ef4444" stroke-width="6" stroke-linecap="round"/>
    <text x="86" y="114" fill="#4ade80" font-size="9.5" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">BOW (MULTI-LEG)</text>
    <path d="M210,88 L210,50 C210,36 254,36 254,50 L254,88" fill="none" stroke="#cbd5e1" stroke-width="7" stroke-linecap="round"/>
    <line x1="200" y1="88" x2="264" y2="88" stroke="#f5c518" stroke-width="6" stroke-linecap="round"/>
    <text x="232" y="114" fill="#38bdf8" font-size="9.5" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">DEE (IN-LINE 0°)</text>
    <text x="160" y="20" fill="#94a3b8" font-size="9.5" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">SAFETY BOLT PIN · SF 6:1 · SIDE-LOAD DERATING</text>
  `, 'Bow vs Dee Shackle'),

  master_link: wrapSvg(`
    <path d="M160,18 L160,34 C160,46 146,52 146,42" fill="none" stroke="#f5c518" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="160" cy="68" rx="18" ry="26" fill="none" stroke="#ef4444" stroke-width="5"/>
    <ellipse cx="144" cy="100" rx="10" ry="13" fill="none" stroke="#38bdf8" stroke-width="3.5"/>
    <ellipse cx="176" cy="100" rx="10" ry="13" fill="none" stroke="#38bdf8" stroke-width="3.5"/>
    <text x="242" y="56" fill="#cbd5e1" font-size="9.5" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">FREE SADDLE FIT</text>
    <text x="242" y="74" fill="#f5c518" font-size="9" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">NO TIP LOADING</text>
  `, 'Master Link Sub-Assembly'),

  turnbuckle: wrapSvg(`
    <line x1="34" y1="70" x2="106" y2="70" stroke="#94a3b8" stroke-width="4"/>
    <line x1="214" y1="70" x2="286" y2="70" stroke="#94a3b8" stroke-width="4"/>
    <rect x="106" y="57" width="108" height="26" rx="5" fill="#1e293b" stroke="#f5c518" stroke-width="2.5"/>
    <line x1="120" y1="70" x2="200" y2="70" stroke="#38bdf8" stroke-width="2" stroke-dasharray="4 3"/>
    <circle cx="28" cy="70" r="8" fill="none" stroke="#cbd5e1" stroke-width="3"/>
    <circle cx="292" cy="70" r="8" fill="none" stroke="#cbd5e1" stroke-width="3"/>
    <text x="160" y="30" fill="#38bdf8" font-size="10" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">AXIAL LENGTH ADJUSTMENT (CoG LEVELING)</text>
    <text x="160" y="114" fill="#f59e0b" font-size="9.5" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">LOCK JAM NUTS · PURE TENSION ONLY</text>
  `, 'Turnbuckle & Chain Hoist'),

  plate_beam_clamp: wrapSvg(`
    <rect x="44" y="96" width="232" height="12" fill="#475569" stroke="#94a3b8"/>
    <path d="M136,42 L184,42 L192,98 L166,98 L166,76 L154,76 L154,98 L128,98 Z" fill="#f5c518" stroke="#fde047" stroke-width="1.5"/>
    <circle cx="160" cy="30" r="10" fill="none" stroke="#cbd5e1" stroke-width="3.5"/>
    <text x="160" y="128" fill="#38bdf8" font-size="9.5" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">SELF-TIGHTENING CAM JAWS + SAFETY LOCK</text>
  `, 'Plate and Beam Clamp'),

  spreader_vs_beam: wrapSvg(`
    <line x1="80" y1="22" x2="36" y2="62" stroke="#38bdf8" stroke-width="2.5"/>
    <line x1="80" y1="22" x2="124" y2="62" stroke="#38bdf8" stroke-width="2.5"/>
    <rect x="30" y="60" width="100" height="10" rx="2" fill="#f5c518"/>
    <line x1="36" y1="70" x2="36" y2="106" stroke="#4ade80" stroke-width="2.5"/>
    <line x1="124" y1="70" x2="124" y2="106" stroke="#4ade80" stroke-width="2.5"/>
    <text x="80" y="124" fill="#f5c518" font-size="9" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">SPREADER (COMPRESSION)</text>
    <line x1="240" y1="26" x2="240" y2="56" stroke="#ef4444" stroke-width="3.5"/>
    <rect x="184" y="56" width="112" height="14" rx="2" fill="#fb923c"/>
    <line x1="194" y1="70" x2="194" y2="106" stroke="#4ade80" stroke-width="2.5"/>
    <line x1="286" y1="70" x2="286" y2="106" stroke="#4ade80" stroke-width="2.5"/>
    <text x="240" y="124" fill="#fb923c" font-size="9" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">LIFTING BEAM (BENDING)</text>
  `, 'Spreader Beam vs Lifting Beam'),

  container_spreader: wrapSvg(`
    <rect x="52" y="34" width="216" height="18" rx="3" fill="#f5c518" stroke="#fef08a"/>
    <rect x="56" y="52" width="12" height="12" fill="#22c55e"/><rect x="252" y="52" width="12" height="12" fill="#22c55e"/>
    <rect x="52" y="64" width="216" height="50" rx="3" fill="#1e3a5f" stroke="#38bdf8" stroke-width="1.5"/>
    <text x="160" y="24" fill="#38bdf8" font-size="9.5" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">TELESCOPIC TWISTLOCK FRAME (20FT / 40FT)</text>
    <text x="160" y="94" fill="#4ade80" font-size="9.5" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">4/4 TWISTLOCKS LOCKED INTO CORNER CASTINGS</text>
  `, 'Twistlock Container Spreader'),

  corner_protector: wrapSvg(`
    <rect x="82" y="52" width="156" height="62" rx="2" fill="#78350f" stroke="#d97706" stroke-width="1.5"/>
    <path d="M74,64 L74,44 L96,44" fill="none" stroke="#f5c518" stroke-width="6" stroke-linejoin="round"/>
    <path d="M246,64 L246,44 L224,44" fill="none" stroke="#f5c518" stroke-width="6" stroke-linejoin="round"/>
    <line x1="160" y1="16" x2="74" y2="48" stroke="#4ade80" stroke-width="3"/>
    <line x1="160" y1="16" x2="246" y2="48" stroke="#4ade80" stroke-width="3"/>
    <text x="160" y="130" fill="#f5c518" font-size="9.5" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">EDGE PROTECTORS PREVENT SLING CUTTING</text>
  `, 'Corner Protectors'),

  container_box: wrapSvg(`
    <rect x="64" y="34" width="192" height="68" rx="3" fill="#1e293b" stroke="#64748b" stroke-width="2"/>
    <rect x="64" y="34" width="14" height="14" fill="#f5c518"/><rect x="242" y="34" width="14" height="14" fill="#f5c518"/>
    <rect x="64" y="88" width="14" height="14" fill="#f5c518"/><rect x="242" y="88" width="14" height="14" fill="#f5c518"/>
    <rect x="58" y="104" width="26" height="8" fill="#b45309"/><rect x="236" y="104" width="26" height="8" fill="#b45309"/>
    <text x="160" y="22" fill="#38bdf8" font-size="9.5" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">CORNER CASTINGS (LOAD-BEARING POSTS)</text>
    <text x="160" y="128" fill="#d97706" font-size="9.5" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">PLACE DUNNAGE UNDER CORNER POSTS / SIDE RAILS</text>
  `, 'Container Corner Castings and Dunnage'),

  sling_angle: wrapSvg(`
    <line x1="40" y1="104" x2="280" y2="104" stroke="#475569" stroke-width="2" stroke-dasharray="5 3"/>
    <line x1="160" y1="22" x2="106" y2="104" stroke="#4ade80" stroke-width="3"/>
    <line x1="160" y1="22" x2="214" y2="104" stroke="#4ade80" stroke-width="3"/>
    <line x1="160" y1="22" x2="54" y2="104" stroke="#ef4444" stroke-width="2" stroke-dasharray="4 3"/>
    <line x1="160" y1="22" x2="266" y2="104" stroke="#ef4444" stroke-width="2" stroke-dasharray="4 3"/>
    <text x="160" y="15" fill="#f5c518" font-size="9.5" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">LAF = 1 / sin(α)</text>
    <text x="160" y="126" fill="#4ade80" font-size="9" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">60°: 1.155x (IDEAL) · 45°: 1.414x · 30°: 2.000x (MAX LIMIT)</text>
  `, 'Sling Angle and LAF'),

  hitch_modes: wrapSvg(`
    <line x1="56" y1="24" x2="56" y2="90" stroke="#38bdf8" stroke-width="3.5"/>
    <rect x="34" y="90" width="44" height="16" rx="2" fill="#334155"/>
    <text x="56" y="124" fill="#38bdf8" font-size="9" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">DIRECT 100%</text>
    <line x1="160" y1="24" x2="160" y2="70" stroke="#f59e0b" stroke-width="3.5"/>
    <circle cx="160" cy="88" r="17" fill="none" stroke="#f59e0b" stroke-width="3.5"/>
    <text x="160" y="124" fill="#f59e0b" font-size="9" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">CHOKER ~75%</text>
    <path d="M248,24 L248,88 A16,16 0 0,0 280,88 L280,24" fill="none" stroke="#4ade80" stroke-width="3.5"/>
    <circle cx="264" cy="86" r="12" fill="#334155"/>
    <text x="264" y="124" fill="#4ade80" font-size="9" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">BASKET 200%</text>
  `, 'Direct, Choker, and Basket Hitches'),

  headroom_envelope: wrapSvg(`
    <line x1="24" y1="22" x2="296" y2="22" stroke="#ef4444" stroke-width="2" stroke-dasharray="6 3"/>
    <text x="292" y="16" fill="#ef4444" font-size="9" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="end">MAX HOOK HEADROOM</text>
    <rect x="148" y="26" width="24" height="16" rx="3" fill="#f5c518"/>
    <line x1="160" y1="42" x2="116" y2="74" stroke="#38bdf8" stroke-width="2.5"/>
    <line x1="160" y1="42" x2="204" y2="74" stroke="#38bdf8" stroke-width="2.5"/>
    <rect x="110" y="74" width="100" height="40" rx="3" fill="#1e293b" stroke="#94a3b8"/>
    <text x="160" y="98" fill="#cbd5e1" font-size="9.5" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">CARGO + RIGGING</text>
    <text x="160" y="130" fill="#4ade80" font-size="9" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">VERIFY: (CARGO + RIGGING) × DAF ≤ HOOK SWL</text>
  `, 'Hook Reference Envelope and Headroom'),

  cog_4pt: wrapSvg(`
    <line x1="160" y1="18" x2="96" y2="68" stroke="#38bdf8" stroke-width="2.5"/>
    <line x1="160" y1="18" x2="224" y2="68" stroke="#f59e0b" stroke-width="2.5"/>
    <rect x="92" y="68" width="136" height="40" rx="3" fill="#1e293b" stroke="#94a3b8"/>
    <circle cx="188" cy="88" r="7" fill="#ef4444" stroke="#fff" stroke-width="1.5"/>
    <line x1="160" y1="18" x2="160" y2="118" stroke="#f5c518" stroke-width="1.2" stroke-dasharray="4 3"/>
    <text x="188" y="124" fill="#ef4444" font-size="9.5" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">CoG OFFSET → TILT!</text>
  `, 'Eccentric Center of Gravity'),

  tagline_lof: wrapSvg(`
    <rect x="112" y="34" width="96" height="36" rx="3" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5"/>
    <rect x="102" y="106" width="116" height="12" rx="2" fill="rgba(239,68,68,0.28)" stroke="#ef4444" stroke-dasharray="4 2"/>
    <text x="160" y="115" fill="#fca5a5" font-size="8.5" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">DROP ZONE (NO ENTRY)</text>
    <line x1="208" y1="64" x2="274" y2="106" stroke="#f5c518" stroke-width="2.5" stroke-dasharray="5 2"/>
    <circle cx="280" cy="98" r="5" fill="#4ade80"/><line x1="280" y1="103" x2="280" y2="118" stroke="#4ade80" stroke-width="2.5"/>
    <text x="262" y="84" fill="#4ade80" font-size="9" font-family="'JetBrains Mono', 'Be Vietnam Pro', monospace" text-anchor="middle">TAGLINE ≤45°</text>
  `, 'Tagline and Line of Fire Drop Zone')
};

export function renderAcademyDiagramSvg(diagramId) {
  return DIAGRAMS[diagramId] || DIAGRAMS.wire_rope;
}

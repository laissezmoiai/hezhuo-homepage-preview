// 和琢智能旅行调度系统 · 真实业务数据底座 v2
// 新增：成人/学生/老人/儿童四类门票体系 + 门票规格选项 + 半日自由活动库 + 更丰富的上海可搜索点位

window.HEZHUO_ARTS = {
  nature: `<svg viewBox="0 0 240 160" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="gNat" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#134e4a"/><stop offset="100%" stop-color="#2dd4bf"/></linearGradient></defs>
    <rect width="240" height="160" fill="url(#gNat)"/>
    <circle cx="195" cy="36" r="24" fill="#99f6e4" opacity="0.25"/>
    <path d="M0 128 Q60 92 128 116 T240 106 L240 160 L0 160 Z" fill="#0f766e" opacity="0.65"/>
    <path d="M35 124 C55 68, 125 58, 178 118" stroke="#ccfbf1" stroke-width="5" fill="none" opacity="0.85"/>
    <circle cx="96" cy="64" r="9" fill="#fef08a"/>
    <text x="14" y="147" fill="#ecfdf5" font-size="11" font-weight="700">自然博物馆 · 生命长河</text>
  </svg>`,
  artmuseum: `<svg viewBox="0 0 240 160" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="gArt" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1e3a8a"/><stop offset="100%" stop-color="#3b82f6"/></linearGradient></defs>
    <rect width="240" height="160" fill="url(#gArt)"/>
    <circle cx="185" cy="40" r="20" fill="#fde68a" opacity="0.8"/>
    <rect x="34" y="64" width="144" height="58" rx="3" fill="#f8fafc" opacity="0.94"/>
    <rect x="48" y="76" width="52" height="32" fill="#93c5fd"/>
    <rect x="110" y="76" width="54" height="32" fill="#fed7aa"/>
    <rect x="0" y="122" width="240" height="38" fill="#1d4ed8" opacity="0.65"/>
    <text x="14" y="149" fill="#eff6ff" font-size="11" font-weight="700">陆家嘴滨江 · 镜厅长廊</text>
  </svg>`,
  bund: `<svg viewBox="0 0 240 160" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="gBund" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="65%" stop-color="#312e81"/><stop offset="100%" stop-color="#1e1b4b"/></linearGradient></defs>
    <rect width="240" height="160" fill="url(#gBund)"/>
    <circle cx="52" cy="34" r="14" fill="#fde047" opacity="0.85"/>
    <rect x="26" y="74" width="22" height="48" fill="#fbbf24" opacity="0.85"/>
    <rect x="58" y="82" width="28" height="40" fill="#fcd34d" opacity="0.78"/>
    <rect x="96" y="68" width="24" height="54" fill="#fbbf24" opacity="0.88"/>
    <line x1="168" y1="30" x2="168" y2="122" stroke="#f472b6" stroke-width="4"/>
    <circle cx="168" cy="58" r="11" fill="#ec4899"/>
    <circle cx="168" cy="88" r="14" fill="#db2777"/>
    <rect x="192" y="44" width="20" height="78" rx="3" fill="#38bdf8" opacity="0.85"/>
    <rect x="0" y="122" width="240" height="38" fill="#1e293b"/>
    <text x="14" y="150" fill="#fef3c7" font-size="11" font-weight="700">外滩万国建筑与陆家嘴</text>
  </svg>`,
  disney: `<svg viewBox="0 0 240 160" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="gDis" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#4c1d95"/><stop offset="55%" stop-color="#7c3aed"/><stop offset="100%" stop-color="#ec4899"/></linearGradient></defs>
    <rect width="240" height="160" fill="url(#gDis)"/>
    <circle cx="62" cy="40" r="18" fill="none" stroke="#fde047" stroke-width="2" stroke-dasharray="3 4"/>
    <rect x="94" y="76" width="52" height="48" fill="#fdf2f8"/>
    <polygon points="120,32 102,76 138,76" fill="#60a5fa"/>
    <rect x="0" y="124" width="240" height="36" fill="#2e1065" opacity="0.7"/>
    <text x="14" y="148" fill="#fdf4ff" font-size="11" font-weight="700">奇幻童话城堡 · 全天畅玩</text>
  </svg>`,
  astro: `<svg viewBox="0 0 240 160" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="gAst" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#090d16"/><stop offset="100%" stop-color="#1e3a5f"/></linearGradient></defs>
    <rect width="240" height="160" fill="url(#gAst)"/>
    <ellipse cx="122" cy="96" rx="86" ry="26" fill="none" stroke="#38bdf8" stroke-width="2.5" opacity="0.75"/>
    <circle cx="122" cy="86" r="24" fill="#fbbf24"/>
    <path d="M24 126 Q120 98 218 126 L240 160 L0 160 Z" fill="#e2e8f0" opacity="0.9"/>
    <text x="14" y="148" fill="#0f172a" font-size="11" font-weight="800">上海天文馆 · 苍穹球幕</text>
  </svg>`,
  scitech: `<svg viewBox="0 0 240 160" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="gSci" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0369a1"/><stop offset="100%" stop-color="#22d3ee"/></linearGradient></defs>
    <rect width="240" height="160" fill="url(#gSci)"/>
    <circle cx="120" cy="94" r="32" fill="#fef9c3" opacity="0.92"/>
    <ellipse cx="120" cy="94" rx="52" ry="14" fill="none" stroke="#fff" stroke-width="2.5"/>
    <rect x="0" y="124" width="240" height="36" fill="#0c4a6e" opacity="0.78"/>
    <text x="14" y="148" fill="#f0f9ff" font-size="11" font-weight="700">科技馆 / 上博东馆 · 室内科普</text>
  </svg>`,
  memorial: `<svg viewBox="0 0 240 160" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="gMem" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#44403c"/><stop offset="100%" stop-color="#78716c"/></linearGradient></defs>
    <rect width="240" height="160" fill="url(#gMem)"/>
    <rect x="34" y="48" width="172" height="76" fill="#d6d3d1"/>
    <rect x="56" y="66" width="22" height="18" fill="#57534e"/><rect x="108" y="66" width="22" height="18" fill="#57534e"/><rect x="160" y="66" width="22" height="18" fill="#57534e"/>
    <rect x="0" y="124" width="240" height="36" fill="#292524"/>
    <text x="14" y="148" fill="#fafaf9" font-size="11" font-weight="700">海派历史人文 · 经典地标</text>
  </svg>`,
  cruise: `<svg viewBox="0 0 240 160" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="gCru" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1e1b4b"/><stop offset="100%" stop-color="#0284c7"/></linearGradient></defs>
    <rect width="240" height="160" fill="url(#gCru)"/>
    <polygon points="44,108 196,108 178,126 62,126" fill="#f8fafc"/>
    <rect x="74" y="88" width="92" height="20" rx="4" fill="#fde047"/>
    <rect x="0" y="124" width="240" height="36" fill="#0369a1" opacity="0.8"/>
    <text x="14" y="148" fill="#e0f2fe" font-size="11" font-weight="700">浦江精华游船 · 璀璨江景</text>
  </svg>`,
  freewalk: `<svg viewBox="0 0 240 160" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="gFree" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#065f46"/><stop offset="100%" stop-color="#34d399"/></linearGradient></defs>
    <rect width="240" height="160" fill="url(#gFree)"/>
    <circle cx="182" cy="38" r="22" fill="#fef08a" opacity="0.75"/>
    <rect x="34" y="66" width="76" height="58" rx="8" fill="#ecfdf5" opacity="0.92"/>
    <rect x="122" y="76" width="84" height="48" rx="8" fill="#d1fae5" opacity="0.88"/>
    <circle cx="72" cy="92" r="11" fill="#10b981"/>
    <rect x="0" y="124" width="240" height="36" fill="#064e3b" opacity="0.8"/>
    <text x="14" y="148" fill="#ecfdf5" font-size="11" font-weight="700">🧘 自由活动 · 弹性漫步逛吃</text>
  </svg>`,
  banquet: `<svg viewBox="0 0 240 160" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="gBan" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#7c2d12"/><stop offset="100%" stop-color="#d97706"/></linearGradient></defs>
    <rect width="240" height="160" fill="url(#gBan)"/>
    <circle cx="120" cy="84" r="44" fill="#fef3c7" opacity="0.95"/>
    <circle cx="120" cy="84" r="14" fill="#dc2626" opacity="0.85"/>
    <rect x="0" y="126" width="240" height="34" fill="#431407" opacity="0.72"/>
    <text x="14" y="148" fill="#ffedd5" font-size="11" font-weight="700">地道本帮团餐 · 10人圆桌</text>
  </svg>`,
  vipbanquet: `<svg viewBox="0 0 240 160" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="gVip" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#451a03"/><stop offset="100%" stop-color="#b45309"/></linearGradient></defs>
    <rect width="240" height="160" fill="url(#gVip)"/>
    <rect x="28" y="28" width="184" height="92" rx="10" fill="none" stroke="#fcd34d" stroke-width="2" opacity="0.6"/>
    <circle cx="120" cy="78" r="34" fill="#fffbeb"/>
    <rect x="0" y="126" width="240" height="34" fill="#1c1917" opacity="0.82"/>
    <text x="14" y="148" fill="#fde68a" font-size="11" font-weight="700">世博江景包厢 · 海派融合宴</text>
  </svg>`,
  hotel4: `<svg viewBox="0 0 240 160" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="gH4" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1e3a34"/><stop offset="100%" stop-color="#3f7c6b"/></linearGradient></defs>
    <rect width="240" height="160" fill="url(#gH4)"/>
    <rect x="44" y="54" width="152" height="72" rx="8" fill="#f8fafc"/>
    <rect x="56" y="76" width="54" height="34" rx="5" fill="#cbd5e1"/>
    <rect x="128" y="76" width="54" height="34" rx="5" fill="#cbd5e1"/>
    <rect x="0" y="124" width="240" height="36" fill="#112621" opacity="0.78"/>
    <text x="14" y="148" fill="#ecfdf5" font-size="11" font-weight="700">舒适四钻双床房 · 含双早</text>
  </svg>`,
  hotel5: `<svg viewBox="0 0 240 160" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="gH5" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#172554"/><stop offset="100%" stop-color="#6d28d9"/></linearGradient></defs>
    <rect width="240" height="160" fill="url(#gH5)"/>
    <rect x="28" y="34" width="184" height="86" rx="8" fill="#1e1b4b" stroke="#fbbf24" stroke-width="2"/>
    <circle cx="166" cy="56" r="10" fill="#fde047"/>
    <rect x="48" y="88" width="144" height="26" rx="6" fill="#f8fafc"/>
    <rect x="0" y="124" width="240" height="36" fill="#0f172a" opacity="0.85"/>
    <text x="14" y="148" fill="#fde68a" font-size="11" font-weight="700">外滩五钻江景房 · 270°落地窗</text>
  </svg>`
};

// 全部供应商与自由活动库
// 每个项目支持四类人群单价：cost: { adult, student, senior, child }, quote: { adult, student, senior, child }
// 景点还支持 ticketVariants（常规门票规格切换：如常规优待票 / 含讲师研学套票 / 老年学生特惠免票预约等）
window.SUPPLIER_POOL = {
  // ==================== 景点 Attractions ====================
  "att-nat": {
    id: "att-nat",
    code: "AXLXS-SH-ATT-7742B2",
    type: "attraction",
    name: "上海自然博物馆",
    area: "静安区 · 市中心",
    zone: "puxi",
    x: 132,
    y: 146,
    durationMin: 140,
    indoor: true,
    hasConcession: true,
    art: "nature",
    tags: ["全室内", "学生半价/70岁免票", "亲子科普"],
    desc: "超万件珍稀标本与巨型恐龙骨架中庭，支持学生证半价与长者优待免票。",
    cost: { adult: 26, student: 12, senior: 0, child: 0 },
    quote: { adult: 38, student: 18, senior: 5, child: 5 },
    groupFixedFee: 0,
    ticketVariants: [
      { id: "std", label: "常规大门票（老人/儿童免票·学生半价）", addCost: 0, addQuote: 0, fixedFee: 0 },
      { id: "study", label: "大门票 + 专职科普导师耳麦精讲（2h）", addCost: 12, addQuote: 25, fixedFee: 300 },
      { id: "4d", label: "大门票 + 四维影院联票", addCost: 22, addQuote: 35, fixedFee: 0 }
    ]
  },
  "att-map": {
    id: "att-map",
    code: "AXLXS-SH-ATT-5531D4",
    type: "attraction",
    name: "浦东美术馆",
    area: "浦东 · 陆家嘴滨江",
    zone: "pudong",
    x: 176,
    y: 154,
    durationMin: 110,
    indoor: true,
    hasConcession: true,
    art: "artmuseum",
    tags: ["全室内艺术", "老人/学生优待票", "镜厅江景"],
    desc: "直面外滩万国建筑群的巨幅玻璃镜厅，60岁以上老人及在校学生享优待票。",
    cost: { adult: 85, student: 55, senior: 55, child: 40 },
    quote: { adult: 115, student: 78, senior: 78, child: 58 },
    groupFixedFee: 0,
    ticketVariants: [
      { id: "std", label: "全馆通票（含老人/学生/儿童优待）", addCost: 0, addQuote: 0, fixedFee: 0 },
      { id: "vip", label: "全馆通票 + 馆方艺术导览员专场", addCost: 15, addQuote: 30, fixedFee: 400 }
    ]
  },
  "att-bund": {
    id: "att-bund",
    code: "AXLXS-SH-ATT-2218C9",
    type: "attraction",
    name: "外滩万国建筑群漫步",
    area: "黄浦区 · 外滩滨江",
    zone: "puxi",
    x: 156,
    y: 152,
    durationMin: 75,
    indoor: false,
    hasConcession: true,
    art: "bund",
    tags: ["上海封面", "全人群免大门票", "经典地标"],
    desc: "沿黄浦江饱览52幢古典复兴建筑群与陆家嘴天际线，非常适合半日搭配组合。",
    cost: { adult: 5, student: 5, senior: 5, child: 0 },
    quote: { adult: 18, student: 15, senior: 10, child: 0 },
    groupFixedFee: 150,
    ticketVariants: [
      { id: "std", label: "常规外观漫步 + 无线耳麦讲解", addCost: 0, addQuote: 0, fixedFee: 150 },
      { id: "free", label: "纯外观打卡（不含耳麦，0门票）", addCost: -5, addQuote: -18, fixedFee: 0 }
    ]
  },
  "att-yuyuan": {
    id: "att-yuyuan",
    code: "AXLXS-SH-ATT-3391E2",
    type: "attraction",
    name: "豫园古典园林与城隍庙老街",
    area: "黄浦区 · 豫园商圈",
    zone: "puxi",
    x: 158,
    y: 168,
    durationMin: 100,
    indoor: false,
    hasConcession: true,
    art: "memorial",
    tags: ["长者最爱", "60岁+/学生半价", "江南名园"],
    desc: "明代江南古典园林代表作，毗邻城隍庙九曲桥小吃街，老人与学生均享半价门票。",
    cost: { adult: 32, student: 16, senior: 16, child: 0 },
    quote: { adult: 40, student: 20, senior: 20, child: 0 },
    groupFixedFee: 0,
    ticketVariants: [
      { id: "std", label: "豫园入园大门票（老人/学生半价）", addCost: 0, addQuote: 0, fixedFee: 0 },
      { id: "outer", label: "仅逛城隍庙九曲桥商城（免门票）", addCost: -32, addQuote: -40, fixedFee: 0 }
    ]
  },
  "att-shmuseum": {
    id: "att-shmuseum",
    code: "AXLXS-SH-ATT-6682D1",
    type: "attraction",
    name: "上海博物馆东馆（三星堆/青铜馆）",
    area: "浦东 · 世纪广场",
    zone: "pudong",
    x: 200,
    y: 164,
    durationMin: 130,
    indoor: true,
    hasConcession: true,
    art: "scitech",
    tags: ["全室内免门票", "团队绿色预约", "老少皆宜"],
    desc: "中国古代艺术馆殿堂，青铜馆与书画馆馆藏震撼，全人群免收首道门票（含团队代约）。",
    cost: { adult: 8, student: 8, senior: 0, child: 0 },
    quote: { adult: 20, student: 15, senior: 0, child: 0 },
    groupFixedFee: 200,
    ticketVariants: [
      { id: "std", label: "团队免票预约 + 导览耳麦", addCost: 0, addQuote: 0, fixedFee: 200 },
      { id: "study", label: "国宝研学导师带队精讲（2h）", addCost: 20, addQuote: 45, fixedFee: 400 }
    ]
  },
  "att-scitech": {
    id: "att-scitech",
    code: "AXLXS-SH-ATT-6610E3",
    type: "attraction",
    name: "上海科技馆（含球幕影院）",
    area: "浦东 · 世纪大道",
    zone: "pudong",
    x: 205,
    y: 168,
    durationMin: 150,
    indoor: true,
    hasConcession: true,
    art: "scitech",
    tags: ["全室内雨天首选", "学生半价/老人免票", "互动展区"],
    desc: "智慧之光与宇航天地互动展区，全日制学生享半价票，60岁以上老人优待/免票。",
    cost: { adult: 40, student: 20, senior: 10, child: 15 },
    quote: { adult: 58, student: 30, senior: 15, child: 22 },
    groupFixedFee: 0,
    ticketVariants: [
      { id: "std", label: "常规主场馆门票（老人/学生优待）", addCost: 0, addQuote: 0, fixedFee: 0 },
      { id: "imax", label: "主场馆 + 球幕科学影院联票", addCost: 22, addQuote: 32, fixedFee: 0 }
    ]
  },
  "att-pearl": {
    id: "att-pearl",
    code: "AXLXS-SH-ATT-5108P1",
    type: "attraction",
    name: "东方明珠广播电视塔（二球联票）",
    area: "浦东 · 陆家嘴核心",
    zone: "pudong",
    x: 173,
    y: 147,
    durationMin: 120,
    indoor: true,
    hasConcession: true,
    art: "bund",
    tags: ["259米悬空玻璃廊", "老人/学生/儿童优待", "地标必打卡"],
    desc: "登临263米主观光层与全透明悬空观光廊，含上海城市历史发展陈列馆。",
    cost: { adult: 145, student: 115, senior: 105, child: 85 },
    quote: { adult: 188, student: 150, senior: 135, child: 99 },
    groupFixedFee: 0,
    ticketVariants: [
      { id: "std", label: "二球观光+陈列馆联票（含老/学/童优待）", addCost: 0, addQuote: 0, fixedFee: 0 },
      { id: "buffet", label: "二球观光 + 旋转餐厅自助餐套票", addCost: 135, addQuote: 180, fixedFee: 0 }
    ]
  },
  "att-disney": {
    id: "att-disney",
    code: "AXLXS-SH-ATT-034586A8",
    type: "attraction",
    name: "上海迪士尼度假区",
    area: "浦东 · 川沙国际度假区",
    zone: "resort",
    x: 252,
    y: 198,
    durationMin: 420,
    indoor: false,
    hasConcession: true,
    art: "disney",
    tags: ["必去核心IP", "60岁老人/儿童75折票", "大学生青春票"],
    desc: "畅玩疯狂动物城、创极速光轮与晚间奇梦之光烟花秀，老人/儿童/学生均设专属票种。",
    cost: { adult: 345, student: 295, senior: 258, child: 258 },
    quote: { adult: 415, student: 358, senior: 312, child: 312 },
    groupFixedFee: 0,
    ticketVariants: [
      { id: "std", label: "一日常规团队票（60岁+老人/儿童75折·学生青春票）", addCost: 0, addQuote: 0, fixedFee: 0 },
      { id: "early", label: "一日票 + 早享优先入园卡", addCost: 125, addQuote: 159, fixedFee: 0 }
    ]
  },
  "att-astro": {
    id: "att-astro",
    code: "AXLXS-SH-ATT-9012A1",
    type: "attraction",
    name: "上海天文馆",
    area: "浦东 · 临港滴水湖",
    zone: "resort",
    x: 308,
    y: 288,
    durationMin: 170,
    indoor: true,
    hasConcession: true,
    art: "astro",
    tags: ["全球最大天文馆", "学生半价/60岁+优待", "全室内"],
    desc: "家园、宇宙、征程三大主展区，学生票15元、60岁以上长者优待/70岁免票。",
    cost: { adult: 26, student: 14, senior: 10, child: 0 },
    quote: { adult: 45, student: 25, senior: 18, child: 10 },
    groupFixedFee: 300,
    ticketVariants: [
      { id: "std", label: "常规展区门票（含学生/老人优待票）", addCost: 0, addQuote: 0, fixedFee: 100 },
      { id: "study", label: "展区门票 + 天文研学导师带队精讲", addCost: 22, addQuote: 45, fixedFee: 400 }
    ]
  },
  "att-sihang": {
    id: "att-sihang",
    code: "AXLXS-SH-ATT-1199AF6E",
    type: "attraction",
    name: "四行仓库抗战纪念馆",
    area: "静安区 · 苏州河畔",
    zone: "puxi",
    x: 138,
    y: 135,
    durationMin: 75,
    indoor: true,
    hasConcession: true,
    art: "memorial",
    tags: ["室内人文", "全人群免门票", "适合半日双点组合"],
    desc: "西墙弹孔遗址与沉浸式展厅，游览约1小时，极适合与外滩或南京路组合成半日双行程。",
    cost: { adult: 5, student: 5, senior: 0, child: 0 },
    quote: { adult: 18, student: 15, senior: 0, child: 0 },
    groupFixedFee: 200,
    ticketVariants: [
      { id: "std", label: "免票团队预约 + 专人讲解", addCost: 0, addQuote: 0, fixedFee: 200 },
      { id: "self", label: "免票自主参观（0费用）", addCost: -5, addQuote: -18, fixedFee: 0 }
    ]
  },
  "att-cruise": {
    id: "att-cruise",
    code: "AXLXS-SH-ATT-8820F1",
    type: "attraction",
    name: "浦江精华游船（十六铺码头）",
    area: "黄浦区 · 十六铺",
    zone: "puxi",
    x: 164,
    y: 166,
    durationMin: 60,
    indoor: false,
    hasConcession: true,
    art: "cruise",
    tags: ["江景甲板", "老人/儿童优待船票", "免步行轻松"],
    desc: "乘游轮穿行外滩与陆家嘴核心水域，长者与儿童无需长距离步行即可饱览夜景。",
    cost: { adult: 80, student: 70, senior: 65, child: 45 },
    quote: { adult: 118, student: 98, senior: 88, child: 65 },
    groupFixedFee: 0,
    ticketVariants: [
      { id: "std", label: "普通舱团队船票（含老人/儿童优待）", addCost: 0, addQuote: 0, fixedFee: 0 },
      { id: "vip", label: "二层VIP阳光甲板雅座含茶歇", addCost: 45, addQuote: 68, fixedFee: 0 }
    ]
  },

  // ==================== 自由活动 Free Activity (0门票，支持半日留白或半日第2站) ====================
  "free-nanjing": {
    id: "free-nanjing",
    code: "FREE-SH-01",
    type: "free",
    name: "自由活动 · 南京路步行街/外滩自由逛吃",
    area: "黄浦区 · 南京东路商圈",
    zone: "puxi",
    x: 150,
    y: 150,
    durationMin: 90,
    indoor: false,
    hasConcession: true,
    art: "freewalk",
    tags: ["🧘 自由活动", "0门票费用", "老字号自由打卡"],
    desc: "安排客人于中华商业第一街自由漫步，可打卡沈大成糕团、国际饭店蝴蝶酥或和平饭店外景。",
    cost: { adult: 0, student: 0, senior: 0, child: 0 },
    quote: { adult: 0, student: 0, senior: 0, child: 0 },
    groupFixedFee: 0
  },
  "free-xintiandi": {
    id: "free-xintiandi",
    code: "FREE-SH-02",
    type: "free",
    name: "自由活动 · 新天地石库门/思南公馆漫步",
    area: "黄浦区 · 衡复风貌区",
    zone: "puxi",
    x: 145,
    y: 164,
    durationMin: 90,
    indoor: false,
    hasConcession: true,
    art: "freewalk",
    tags: ["🧘 自由活动", "0门票费用", "梧桐街区下午茶"],
    desc: "海派石库门历史街区自由下午茶与拍照休整，节奏舒缓，深受年轻白领与长者喜爱。",
    cost: { adult: 0, student: 0, senior: 0, child: 0 },
    quote: { adult: 0, student: 0, senior: 0, child: 0 },
    groupFixedFee: 0
  },
  "free-disneytown": {
    id: "free-disneytown",
    code: "FREE-SH-03",
    type: "free",
    name: "自由活动 · 迪士尼小镇与星愿湖畔自由逛吃",
    area: "浦东 · 川沙度假区",
    zone: "resort",
    x: 250,
    y: 196,
    durationMin: 90,
    indoor: false,
    hasConcession: true,
    art: "freewalk",
    tags: ["🧘 自由活动", "免入园票", "世界商店自由选购"],
    desc: "不进乐园或半日休整优选，免费逛亚洲最大迪士尼世界商店与星愿公园湖畔步道。",
    cost: { adult: 0, student: 0, senior: 0, child: 0 },
    quote: { adult: 0, student: 0, senior: 0, child: 0 },
    groupFixedFee: 0
  },
  "free-custom": {
    id: "free-custom",
    code: "FREE-SH-04",
    type: "free",
    name: "自由活动 · 酒店半日休整 / 客户自主安排",
    area: "随当前驻地就近安排（不绕路）",
    zone: "any",
    inheritCoord: true, // 自动继承上一站坐标，零额外绕路公里数！
    x: 176,
    y: 160,
    durationMin: 120,
    indoor: true,
    hasConcession: true,
    art: "freewalk",
    tags: ["🧘 弹性留白", "0门票/0绕路", "可自定义备注"],
    desc: "预留半日弹性自由活动时间（长者午休或团队自由活动），不产生门票与额外接驳里程。",
    cost: { adult: 0, student: 0, senior: 0, child: 0 },
    quote: { adult: 0, student: 0, senior: 0, child: 0 },
    groupFixedFee: 0
  },

  // ==================== 餐厅 Restaurants ====================
  "rst-hongcheng": {
    id: "rst-hongcheng",
    code: "AXLXS-SH-RST-4102A9",
    type: "restaurant",
    name: "红城阁大酒店（宝山店）",
    area: "宝山区 · 外环北（偏远绕路）",
    zone: "suburb",
    x: 104,
    y: 58,
    durationMin: 75,
    indoor: true,
    art: "banquet",
    tags: ["老牌团餐", "大巴好停车", "⚠️ 距市中心较远"],
    desc: "传统十人桌本帮团餐（八菜一汤），场地宽敞但距市区核心景点往返车程较长。",
    cost: { adult: 50, student: 50, senior: 50, child: 32 },
    quote: { adult: 72, student: 72, senior: 72, child: 45 },
    groupFixedFee: 0
  },
  "rst-yuehucui": {
    id: "rst-yuehucui",
    code: "AXLXS-SH-RST-8831C2",
    type: "restaurant",
    name: "月湖翠餐厅（思南路店）",
    area: "黄浦区 · 思南公馆旁",
    zone: "puxi",
    x: 146,
    y: 162,
    durationMin: 75,
    indoor: true,
    art: "banquet",
    tags: ["顺路首选", "海派本帮菜", "老人儿童少油菜单"],
    desc: "紧邻自然博物馆与外滩中轴线，可按团队老人与学生比例定制少糖少油营养桌餐。",
    cost: { adult: 55, student: 55, senior: 55, child: 35 },
    quote: { adult: 78, student: 78, senior: 78, child: 48 },
    groupFixedFee: 0
  },
  "rst-songhu": {
    id: "rst-songhu",
    code: "AXLXS-SH-RST-2845082F",
    type: "restaurant",
    name: "松沪名灶·新上海菜（陆家嘴店）",
    area: "浦东 · 近美术馆/上博东馆",
    zone: "pudong",
    x: 190,
    y: 164,
    durationMin: 75,
    indoor: true,
    art: "banquet",
    tags: ["浦东顺路王", "豆浆鱼头招牌", "高性价比"],
    desc: "浦东核心段高口碑新上海菜，出餐快、包间整洁，距浦东美术馆与上博东馆仅10分钟。",
    cost: { adult: 48, student: 48, senior: 48, child: 30 },
    quote: { adult: 68, student: 68, senior: 68, child: 42 },
    groupFixedFee: 0
  },
  "rst-dongzhen": {
    id: "rst-dongzhen",
    code: "AXLXS-SH-RST-D3E898DE",
    type: "restaurant",
    name: "浦东世博馆·行东臻宴（江景包厢）",
    area: "浦东 · 世博滨江",
    zone: "pudong",
    x: 178,
    y: 192,
    durationMin: 90,
    indoor: true,
    art: "vipbanquet",
    tags: ["高端品质升级", "独立江景包房", "海派融合宴"],
    desc: "高端商务与品质定制团优选，专属服务员与时令江鲜菜谱。",
    cost: { adult: 105, student: 105, senior: 105, child: 68 },
    quote: { adult: 148, student: 148, senior: 148, child: 95 },
    groupFixedFee: 0
  },
  "rst-jinfumen": {
    id: "rst-jinfumen",
    code: "AXLXS-SH-RST-D2D32762",
    type: "restaurant",
    name: "金福门融合本帮菜（川沙店）",
    area: "浦东 · 川沙度假区旁",
    zone: "resort",
    x: 260,
    y: 190,
    durationMin: 75,
    indoor: true,
    art: "banquet",
    tags: ["迪士尼8分钟直达", "晚间热菜保温", "大团接待稳"],
    desc: "迪士尼出园后最近的高评分品质团餐厅，免去散场后长途饥饿奔波。",
    cost: { adult: 42, student: 42, senior: 42, child: 28 },
    quote: { adult: 58, student: 58, senior: 58, child: 38 },
    groupFixedFee: 0
  },
  "rst-dishui": {
    id: "rst-dishui",
    code: "AXLXS-SH-RST-9930F4",
    type: "restaurant",
    name: "滴水湖临港海鲜舫",
    area: "浦东 · 临港滴水湖畔",
    zone: "resort",
    x: 298,
    y: 278,
    durationMin: 75,
    indoor: true,
    art: "banquet",
    tags: ["天文馆步行5分钟", "东海小海鲜", "明亮大厅"],
    desc: "紧邻上海天文馆与滴水湖环湖带，新鲜东海黄鱼羹与营养餐搭配合理。",
    cost: { adult: 42, student: 42, senior: 42, child: 28 },
    quote: { adult: 58, student: 58, senior: 58, child: 38 },
    groupFixedFee: 0
  },

  // ==================== 酒店 Hotels ====================
  "htl-xingcheng": {
    id: "htl-xingcheng",
    code: "AXLXS-SH-HTL-52AA9FEF",
    type: "hotel",
    name: "星程酒店（国际度假区店）",
    area: "浦东 · 川沙度假区核心带",
    zone: "resort",
    x: 236,
    y: 190,
    durationMin: 0,
    indoor: true,
    art: "hotel4",
    tags: ["舒适四钻", "含早+迪士尼班车", "高性价比"],
    desc: "华住精选四钻，标间双床宽敞安静（成人/学生/老人按占床计，儿童不占床仅含早）。",
    cost: { adult: 112, student: 112, senior: 112, child: 0 },
    quote: { adult: 145, student: 145, senior: 145, child: 20 },
    groupFixedFee: 0
  },
  "htl-century": {
    id: "htl-century",
    code: "AXLXS-SH-HTL-7721C4",
    type: "hotel",
    name: "世纪公园美居精选酒店",
    area: "浦东 · 陆家嘴与川沙中轴",
    zone: "pudong",
    x: 212,
    y: 174,
    durationMin: 0,
    indoor: true,
    art: "hotel4",
    tags: ["高档四钻", "市区与迪士尼折中点", "中西自助早"],
    desc: "雅高集团美居品牌，兼顾市区游览与次日迪士尼进园车程平衡。",
    cost: { adult: 168, student: 168, senior: 168, child: 0 },
    quote: { adult: 220, student: 220, senior: 220, child: 30 },
    groupFixedFee: 0
  },
  "htl-bund5": {
    id: "htl-bund5",
    code: "AXLXS-SH-HTL-9910B8",
    type: "hotel",
    name: "外滩东方商旅精品江景酒店（五钻）",
    area: "黄浦区 · 外滩一线临江",
    zone: "puxi",
    x: 160,
    y: 158,
    durationMin: 0,
    indoor: true,
    art: "hotel5",
    tags: ["豪华五钻江景", "下楼即外滩", "VIP升级爆款"],
    desc: "一线俯瞰黄浦江与陆家嘴天际线，高端定制与家庭游最具仪式感升级项。",
    cost: { adult: 290, student: 290, senior: 290, child: 0 },
    quote: { adult: 380, student: 380, senior: 380, child: 50 },
    groupFixedFee: 0
  },
  "htl-qingpu": {
    id: "htl-qingpu",
    code: "AXLXS-SH-HTL-8AB7A313",
    type: "hotel",
    name: "上海青浦宾馆（西郊店）",
    area: "青浦区 · 远郊（⚠️ 跨城绕路）",
    zone: "suburb",
    x: 46,
    y: 178,
    durationMin: 0,
    indoor: true,
    art: "hotel4",
    tags: ["价格低廉", "⚠️ 距迪士尼65km+", "不建议东线使用"],
    desc: "位于上海西郊青浦，往返浦东迪士尼与天文馆单程耗时超75分钟。",
    cost: { adult: 90, student: 90, senior: 90, child: 0 },
    quote: { adult: 120, student: 120, senior: 120, child: 15 },
    groupFixedFee: 0
  }
};

// 初始行程（Day 1 下午直接示范半日 2 个行程点：浦东美术馆 + 外滩漫步/自由活动可自由增删切换！）
window.INITIAL_DAYS = [
  {
    id: "d1",
    title: "抵达上海 · 自然探索与陆家嘴外滩风光",
    nodes: [
      { uid: "n1", slot: "上午", supplierId: "att-nat", ticketVariantId: "std", customNote: "", altSupplierId: null, selectedBranch: "A" },
      { uid: "n2", slot: "中午", supplierId: "rst-hongcheng", ticketVariantId: "std", customNote: "", altSupplierId: null, selectedBranch: "A" },
      { uid: "n3", slot: "下午", supplierId: "att-map", ticketVariantId: "std", customNote: "", altSupplierId: null, selectedBranch: "A" },
      { uid: "n3b", slot: "下午", supplierId: "free-nanjing", ticketVariantId: "std", customNote: "外滩—南京东路老字号自由逛吃（约1.5小时集合）", altSupplierId: null, selectedBranch: "A" },
      { uid: "n4", slot: "晚上", supplierId: "rst-songhu", ticketVariantId: "std", customNote: "", altSupplierId: "rst-dongzhen", selectedBranch: "A" },
      { uid: "n5", slot: "夜游", supplierId: "att-bund", ticketVariantId: "std", customNote: "", altSupplierId: "att-cruise", selectedBranch: "A" },
      { uid: "n6", slot: "住宿", supplierId: "htl-xingcheng", ticketVariantId: "std", customNote: "", altSupplierId: "htl-bund5", selectedBranch: "A" }
    ]
  },
  {
    id: "d2",
    title: "奇幻童话 · 上海迪士尼度假区畅玩",
    nodes: [
      { uid: "n7", slot: "全天", supplierId: "att-disney", ticketVariantId: "std", customNote: "", altSupplierId: null, selectedBranch: "A" },
      { uid: "n8", slot: "晚上", supplierId: "rst-jinfumen", ticketVariantId: "std", customNote: "", altSupplierId: null, selectedBranch: "A" },
      { uid: "n9", slot: "住宿", supplierId: "htl-xingcheng", ticketVariantId: "std", customNote: "", altSupplierId: "htl-bund5", selectedBranch: "A" }
    ]
  },
  {
    id: "d3",
    title: "苍穹征程 · 上海天文馆研学与返程",
    nodes: [
      { uid: "n10", slot: "上午", supplierId: "att-astro", ticketVariantId: "std", customNote: "", altSupplierId: null, selectedBranch: "A" },
      { uid: "n11", slot: "中午", supplierId: "rst-dishui", ticketVariantId: "std", customNote: "", altSupplierId: null, selectedBranch: "A" },
      { uid: "n12", slot: "下午", supplierId: "att-shmuseum", ticketVariantId: "std", customNote: "", altSupplierId: null, selectedBranch: "A" }
    ]
  }
];

window.CHANNELS = {
  A: { id: "A", name: "A · 组团社同行价", quoteMultiplier: 0.94 },
  B: { id: "B", name: "B · 直客/研学标准价", quoteMultiplier: 1.0 },
  C: { id: "C", name: "C · 品质定制尊享价", quoteMultiplier: 1.08 }
};

window.PRODUCT_SCHEDULES = [
  { id: "s1", label: "12月12日 周五发团", tag: "余 14 位 · 已成团", pax: { adult: 16, student: 6, senior: 4, child: 4 }, discount: -30 },
  { id: "s2", label: "12月19日 周五发团", tag: "热门 · 余 6 位", pax: { adult: 20, student: 8, senior: 4, child: 4 }, discount: 0 },
  { id: "s3", label: "元旦专场 01月01日", tag: "节日盛典班", pax: { adult: 18, student: 6, senior: 2, child: 4 }, discount: 75 },
  { id: "s4", label: "企业/学校独立包团", tag: "18-45人随时发", pax: { adult: 20, student: 12, senior: 4, child: 4 }, discount: -45 }
];

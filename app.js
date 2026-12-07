/**
 * 和琢 · 智能旅行调度系统 (www.hezhuoai.com) 新版门户交互与动效引擎
 * 包含：
 * 1. 纯时间函数 (u) 等高线航线 Canvas 2D 背景动效（适配明暗语义 Token）
 * 2. 「一个团的一生」四阶段自动轮播 + 悬停暂停 + 阶段内人数核价跳变与小程序联动卡片
 * 3. 痛点对比双态切换（传统手工 vs 和琢系统）
 * 4. Bento 实时人数拖动联动核价体验器
 * 5. 四大角色视角切换器
 * 6. 防白屏渐进式 Scroll Reveal + 顶栏滚动进度条 + URL Fixture 快照注入钩子
 */

(function () {
  'use strict';

  // ==================== 1. 渐进式防白屏 Scroll Reveal ====================
  document.body.classList.add('js-motion-ready');
  const revealNodes = Array.from(document.querySelectorAll('[data-reveal]'));

  function revealAllFallback() {
    revealNodes.forEach((el) => el.classList.add('is-visible'));
  }

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );
    revealNodes.forEach((el, idx) => {
      el.style.transitionDelay = `${Math.min(idx % 4, 3) * 55}ms`;
      io.observe(el);
    });
    // 安全兜底：防止极端环境或后台标签页阻塞导致卡片一直透明（彻底根治原站 opacity:0 Bug）
    setTimeout(() => {
      revealNodes.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 1.15) {
          el.classList.add('is-visible');
        }
      });
    }, 600);
  } else {
    revealAllFallback();
  }

  // ==================== 2. 自适应顶栏 & 滚动进度条 ====================
  const topbar = document.getElementById('siteTopbar');
  const topbarProgress = document.getElementById('topbarProgress');

  function syncTopbarOnScroll() {
    const y = window.scrollY || window.pageYOffset;
    if (topbar) {
      topbar.classList.toggle('is-scrolled', y > 20);
    }
    if (topbarProgress) {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (y / docHeight) * 100)) : 0;
      topbarProgress.style.width = `${pct.toFixed(1)}%`;
    }
  }
  window.addEventListener('scroll', syncTopbarOnScroll, { passive: true });
  syncTopbarOnScroll();

  // ==================== 3. 三层语义主题热切换（山野晨光 / 深林夜航） ====================
  const htmlRoot = document.documentElement;
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const iconSun = document.getElementById('themeIconSun');
  const iconMoon = document.getElementById('themeIconMoon');

  function applyTheme(themeName) {
    htmlRoot.setAttribute('data-theme', themeName);
    const isNight = themeName === 'night';
    if (iconSun && iconMoon) {
      iconSun.style.display = isNight ? 'block' : 'none';
      iconMoon.style.display = isNight ? 'none' : 'block';
    }
  }

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      const next = htmlRoot.getAttribute('data-theme') === 'night' ? 'forest' : 'night';
      applyTheme(next);
    });
  }

  // ==================== 4. 纯时间函数 Canvas 2D 等高线与航线微动背景 ====================
  const canvas = document.getElementById('heroTopoCanvas');
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    let cw = 0;
    let ch = 0;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.parentElement.getBoundingClientRect();
      cw = rect.width;
      ch = rect.height;
      canvas.width = Math.floor(cw * dpr);
      canvas.height = Math.floor(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // 纯函数绘制：输入归一化时间秒数 u
    function drawTopoFrame(u) {
      if (!cw || !ch) return;
      ctx.clearRect(0, 0, cw, ch);
      const isNight = htmlRoot.getAttribute('data-theme') === 'night';
      const strokeBase = isNight ? 'rgba(82, 183, 136, 0.11)' : 'rgba(43, 91, 68, 0.075)';
      const beaconColor = isNight ? 'rgba(251, 191, 36, 0.7)' : 'rgba(217, 119, 6, 0.55)';

      ctx.lineWidth = 1.2;
      ctx.strokeStyle = strokeBase;

      // 6 条山野等高流线
      for (let i = 0; i < 6; i++) {
        const yBase = ch * (0.16 + i * 0.14);
        const phase = u * 0.38 + i * 0.85;
        ctx.beginPath();
        for (let x = 0; x <= cw; x += 28) {
          const wave1 = Math.sin(x * 0.0042 + phase) * (18 + i * 3);
          const wave2 = Math.cos(x * 0.009 - u * 0.24 + i) * 9;
          const y = yBase + wave1 + wave2;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // 在第 1、3、5 条航线上绘制滑行的调度光点
        if (i % 2 === 1) {
          const speed = 48 + i * 12;
          const bx = ((u * speed + i * 260) % (cw + 80)) - 40;
          const by =
            yBase +
            Math.sin(bx * 0.0042 + phase) * (18 + i * 3) +
            Math.cos(bx * 0.009 - u * 0.24 + i) * 9;

          ctx.save();
          ctx.fillStyle = beaconColor;
          ctx.beginPath();
          ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    if (reducedMotion) {
      drawTopoFrame(1.5);
    } else {
      const t0 = performance.now();
      const tick = (now) => {
        drawTopoFrame((now - t0) / 1000);
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }

  // ==================== 5. Hero「一个团的一生」四阶段编排器 + 小程序联动 ====================
  const workbench = document.getElementById('heroWorkbench');
  const stageTabs = Array.from(document.querySelectorAll('[data-wb-stage]'));
  const stagePanels = Array.from(document.querySelectorAll('[data-wb-panel]'));
  const mpFloatRole = document.getElementById('mpFloatRole');
  const mpFloatMsg = document.getElementById('mpFloatMsg');
  const replayBtn = document.getElementById('replayLifecycleBtn');

  const MP_SYNC_MESSAGES = [
    { role: '顾问端微信小程序', msg: '已同步调出客户 3 次历史偏好与报价单' },
    { role: '计调顺路排餐助手', msg: '按 ¥80 餐标已锁定顺路最优：老吉士餐厅' },
    { role: '导游端微信小程序', msg: '林悦导游已收到标准化《导游任务单》' },
    { role: '导游端微信小程序', msg: '随团报账单已回传核对 · 本团账目已关账' }
  ];

  let currentStage = 0;
  let stageTimer = null;
  let paxSubTimer = null;
  let isPaused = false;
  const STAGE_DURATION_MS = 4400;

  // Stage 0 内部微动画：演示人数从 28 人跳变到 32 人时全单价格实时重算
  const heroPaxBadge = document.getElementById('heroPaxBadge');
  const heroBusCost = document.getElementById('heroBusCost');
  const heroRoomRule = document.getElementById('heroRoomRule');
  const heroMarginText = document.getElementById('heroMarginText');
  const heroTotalQuote = document.getElementById('heroTotalQuote');

  function runStage0PaxMicroAnim() {
    clearTimeout(paxSubTimer);
    if (!heroPaxBadge) return;
    // 初始先展示 28 人态，1.1 秒后自动跳变为 32 人联动重算态
    heroPaxBadge.textContent = '28 人询单初稿';
    heroBusCost.textContent = '¥165 / 人';
    heroRoomRule.textContent = '14 间标间 · 协议价直调';
    heroMarginText.textContent = '¥10,080';
    heroTotalQuote.innerHTML = '¥54,600 <span style="font-size:12.5px;font-weight:500;color:rgba(255,255,255,0.78);">（¥1,950/人）</span>';

    paxSubTimer = setTimeout(() => {
      heroPaxBadge.textContent = '28人 → 32人（自动联动重算）';
      heroBusCost.textContent = '¥144 / 人 ↓';
      heroRoomRule.textContent = '16 间标间 · 自动加 2 间';
      heroMarginText.textContent = '¥11,520';
      heroTotalQuote.innerHTML = '¥61,728 <span style="font-size:12.5px;font-weight:500;color:rgba(255,255,255,0.78);">（¥1,929/人）</span>';
    }, 1250);
  }

  function setWorkbenchStage(index) {
    currentStage = (index + stageTabs.length) % stageTabs.length;
    stageTabs.forEach((tab, idx) => {
      const active = idx === currentStage;
      tab.classList.remove('is-active');
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
      if (active) {
        // 触发进度条 CSS 动画重播
        void tab.offsetWidth;
        tab.classList.add('is-active');
      }
    });

    stagePanels.forEach((panel, idx) => {
      panel.classList.toggle('is-active', idx === currentStage);
    });

    const syncInfo = MP_SYNC_MESSAGES[currentStage];
    if (syncInfo && mpFloatRole && mpFloatMsg) {
      mpFloatRole.textContent = syncInfo.role;
      mpFloatMsg.textContent = syncInfo.msg;
    }

    if (currentStage === 0) {
      runStage0PaxMicroAnim();
    }
  }

  function scheduleNextStage() {
    clearInterval(stageTimer);
    stageTimer = setInterval(() => {
      if (!isPaused) {
        setWorkbenchStage(currentStage + 1);
      }
    }, STAGE_DURATION_MS);
  }

  stageTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const idx = Number(tab.getAttribute('data-wb-stage')) || 0;
      setWorkbenchStage(idx);
      scheduleNextStage();
    });
  });

  if (workbench) {
    workbench.addEventListener('mouseenter', () => {
      isPaused = true;
      workbench.classList.add('is-paused');
    });
    workbench.addEventListener('mouseleave', () => {
      isPaused = false;
      workbench.classList.remove('is-paused');
    });
  }

  if (replayBtn) {
    replayBtn.addEventListener('click', () => {
      isPaused = false;
      if (workbench) workbench.classList.remove('is-paused');
      setWorkbenchStage(0);
      scheduleNextStage();
      workbench.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }

  setWorkbenchStage(0);
  scheduleNextStage();

  // ==================== 6. 第二屏：痛点对比切换器 ====================
  const CONTRAST_DATA = {
    hezhuo: [
      {
        scene: '场景 01 · 客户来电询价',
        pill: '秒级响应',
        isNew: true,
        title: '调出历史记录，3 分钟出专业报价',
        desc: '老客户来过几次、常去哪、餐宿偏好一查便知；直接套用公司沉淀线路微调，包团散拼都能快速给出有效报价。'
      },
      {
        scene: '场景 02 · 临时改人数改规格',
        pill: '零算错率',
        isNew: true,
        title: '改一处全单联动，核价不怕改错',
        desc: '人数从 28 改 32、或增减一晚酒店，大巴分摊、标间用房、分票种门票成本自动联动重算，彻底告别 Excel 公式串行。'
      },
      {
        scene: '场景 03 · 订资源排餐与跟进度',
        pill: '一项不漏',
        isNew: true,
        title: '顺路推荐最优餐厅，进度看板全局可视',
        desc: '按餐标与当日路线自动推荐最优餐厅；车、酒、餐、景、导游订到哪一步看板红绿分明，旺季多团并行也不漏订。'
      },
      {
        scene: '场景 04 · 交接出团与报账复盘',
        pill: '资产沉淀',
        isNew: true,
        title: '一键出单派导游，团账清晰经验留存',
        desc: '一键生成标准化导游任务单直发小程序；导游报账、应收应付、关账一目了然，全部资源合作记录留在公司系统里。'
      }
    ],
    legacy: [
      {
        scene: '场景 01 · 客户来电询价',
        pill: '翻记录慢',
        isNew: false,
        title: '到处翻微信聊天记录，重新拼凑方案',
        desc: '上次报过多少钱、客户忌口什么全靠个人记忆翻旧聊天窗；慢半拍回复，意向客户已经被响应更快的同行签走。'
      },
      {
        scene: '场景 02 · 临时改人数改规格',
        pill: '易算错账',
        isNew: false,
        title: '死磕 Excel 表格，改一处怕漏改三处',
        desc: '客户连改三次人数和酒店星级，手动改表格极易忘改车费分摊或门票优免差价，报错价只能自己硬着头皮贴钱补差。'
      },
      {
        scene: '场景 03 · 订资源排餐与跟进度',
        pill: '焦虑易漏',
        isNew: false,
        title: '满桌便利贴记进度，排餐到处打电话问',
        desc: '陌生线路找团队餐厅全靠临时打听，不顺路还不好停大巴；旺季几个团一交叉，哪家酒店没回传确认单全靠脑子记。'
      },
      {
        scene: '场景 04 · 交接出团与报账复盘',
        pill: '经验断层',
        isNew: false,
        title: '重复复制粘贴出单，完团对账拖成糊涂账',
        desc: '给客户一套文档、给导游又手敲一套任务单；完团后纸质票据堆成山，应收应付对不清，好资源也沉淀不下来。'
      }
    ]
  };

  const contrastBtns = Array.from(document.querySelectorAll('[data-contrast-mode]'));
  const contrastGrid = document.getElementById('contrastCardsGrid');

  function renderContrastMode(mode) {
    const items = CONTRAST_DATA[mode] || CONTRAST_DATA.hezhuo;
    contrastBtns.forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-contrast-mode') === mode);
    });
    if (!contrastGrid) return;

    contrastGrid.style.opacity = '0.35';
    contrastGrid.style.transform = 'translateY(6px)';

    setTimeout(() => {
      contrastGrid.innerHTML = items
        .map(
          (item) => `
        <article class="contrast-card">
          <div class="contrast-scene-tag">
            <span>${item.scene}</span>
            <span class="contrast-state-pill ${item.isNew ? 'is-new' : 'is-old'}">${item.pill}</span>
          </div>
          <h3>${item.title}</h3>
          <p>${item.desc}</p>
        </article>
      `
        )
        .join('');
      contrastGrid.style.transition = 'opacity 0.28s ease, transform 0.28s ease';
      contrastGrid.style.opacity = '1';
      contrastGrid.style.transform = 'translateY(0)';
    }, 120);
  }

  contrastBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      renderContrastMode(btn.getAttribute('data-contrast-mode'));
    });
  });

  // ==================== 7. Bento 实时核价拖动沙盒 ====================
  const paxRange = document.getElementById('bentoPaxRange');
  const paxReadout = document.getElementById('bentoPaxReadout');
  const busPerPaxEl = document.getElementById('bentoBusPerPax');
  const costPerPaxEl = document.getElementById('bentoCostPerPax');
  const totalPriceEl = document.getElementById('bentoTotalPrice');

  function updateLiveQuoteSandbox() {
    if (!paxRange) return;
    const pax = Number(paxRange.value) || 32;
    // 真实计调算账逻辑：固定大巴包车总价 4600（超过36人自动升49座大巴 5400），酒店标间 2 人一间（单数补房差）
    const busTotal = pax > 36 ? 5400 : 4600;
    const busPerPax = Math.round(busTotal / pax);
    const rooms = Math.ceil(pax / 2);
    const roomPerPax = Math.round((rooms * 1560) / pax);
    const mealAndTickets = 645;
    const costPerPax = busPerPax + roomPerPax + mealAndTickets;
    const quotePerPax = Math.round(costPerPax * 1.23);
    const totalQuote = quotePerPax * pax;

    paxReadout.textContent = `${pax} 人精品团${pax > 36 ? '（自动升49座车）' : ''}`;
    busPerPaxEl.textContent = `¥${busPerPax.toLocaleString()} / 人`;
    costPerPaxEl.textContent = `${rooms}间 · ¥${costPerPax.toLocaleString()}`;
    totalPriceEl.textContent = `¥${totalQuote.toLocaleString()}`;
  }

  if (paxRange) {
    paxRange.addEventListener('input', updateLiveQuoteSandbox);
    updateLiveQuoteSandbox();
  }

  // ==================== 8. 四大角色视角切换器 ====================
  const ROLE_CONTENT = {
    boss: {
      quote: '“经验留在公司里，每个团的利润和热门线路方向一清二楚。”',
      points: [
        '<strong>同样的咨询量成交更多：</strong>报价响应更快更专业，抓住黄金跟单窗口。',
        '<strong>团账清晰不糊涂：</strong>每个团应收应付、导游报账与关账状态随时可查，账目不漏结。',
        '<strong>资源与客户全社沉淀：</strong>优质车酒餐合作记录与客户偏好存进系统，辅助判断下季主推方向。'
      ],
      kicker: '经营者核心实感',
      metric: '快 · 准 · 全 · 存',
      note: '把零散的个人经验转化为机构可持续复用的业务底座，老带新更快上手，旺季接单更有底气。'
    },
    dispatcher: {
      quote: '“改人数不再怕 Excel 公式串行，十几个团同时跑也能一眼看清哪项没订。”',
      points: [
        '<strong>联动核价不怕改错：</strong>人数、房型、票种一动全单自动重算，告别反复按计算器。',
        '<strong>顺路排餐省时省心：</strong>按餐标、顺路线自动推荐当天最优餐厅，不用到处打电话打听。',
        '<strong>一键出单不返工：</strong>报价单、导游任务单一键标准生成，进度看板帮自己兜底不漏订。'
      ],
      kicker: '资深计调核心实感',
      metric: '少加班 · 不背锅',
      note: '系统是计调最顺手的提效副驾——把机械填表和反复核对交给系统，把精力留给好方案和好服务。'
    },
    newbie: {
      quote: '“刚入职也不用慌，前辈跑熟的线路、靠谱餐厅和协议酒店都在系统里。”',
      points: [
        '<strong>老带新省时省力：</strong>直接调用公司沉淀的成熟线路模板与供应商历史合作评价。',
        '<strong>标准化流程防踩坑：</strong>跟着行程进度看板逐项落实车、酒、餐、景、导，不怕漏项。',
        '<strong>快速报出专业水准：</strong>系统内置清晰核价结构，新人也能快速报出有竞争力的准确方案。'
      ],
      kicker: '新人计调核心实感',
      metric: '快速独立上手',
      note: '站在全公司的历史经验肩膀上接单排团，大幅缩短摸索期。'
    },
    guide: {
      quote: '“在微信小程序里就能看清每天任务单细节，带完团手机随手就把账报完了。”',
      points: [
        '<strong>导游端小程序直连接单：</strong>无需电脑注册，计调派单后手机即时收到标准化《导游任务单》。',
        '<strong>顾问端邀请码便捷协同：</strong>顾问凭机构专属邀请码绑定小程序，随时跟进客户需求。',
        '<strong>随团报账清晰省事：</strong>垫付明细与票据手机端清晰提交，回社对账关账不再扯皮。'
      ],
      kicker: '导游与顾问移动协同',
      metric: '微信小程序直达',
      note: 'PC 机构后台与微信小程序无缝咬合，外勤带团与内勤调度始终同频。'
    }
  };

  const roleBtns = Array.from(document.querySelectorAll('[data-role-key]'));
  const roleStageCard = document.getElementById('roleStageCard');
  const roleQuoteTitle = document.getElementById('roleQuoteTitle');
  const rolePointsList = document.getElementById('rolePointsList');
  const roleMetricKicker = document.getElementById('roleMetricKicker');
  const roleMetricValue = document.getElementById('roleMetricValue');
  const roleMetricNote = document.getElementById('roleMetricNote');

  function switchRole(key) {
    const data = ROLE_CONTENT[key] || ROLE_CONTENT.boss;
    roleBtns.forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-role-key') === key));
    if (!roleStageCard) return;

    roleStageCard.style.opacity = '0.4';
    setTimeout(() => {
      roleQuoteTitle.textContent = data.quote;
      rolePointsList.innerHTML = data.points
        .map((pt) => `<li><span class="check-circle">✓</span><span>${pt}</span></li>`)
        .join('');
      roleMetricKicker.textContent = data.kicker;
      roleMetricValue.textContent = data.metric;
      roleMetricNote.textContent = data.note;
      roleStageCard.style.transition = 'opacity 0.25s ease';
      roleStageCard.style.opacity = '1';
    }, 100);
  }

  roleBtns.forEach((btn) => {
    btn.addEventListener('click', () => switchRole(btn.getAttribute('data-role-key')));
  });

  // ==================== 9. 一体化机构登录 / 注册弹窗 ====================
  const authModal = document.getElementById('authModal');
  const closeAuthBtn = document.getElementById('closeAuthModalBtn');
  const authTabBtns = Array.from(document.querySelectorAll('[data-auth-tab]'));
  const loginForm = document.getElementById('authLoginForm');
  const registerForm = document.getElementById('authRegisterForm');
  const feedbackBanner = document.getElementById('authFeedbackBanner');

  function openAuthModal(tabMode) {
    if (!authModal) return;
    authModal.classList.add('is-open');
    switchAuthTab(tabMode || 'login');
    if (feedbackBanner) feedbackBanner.style.display = 'none';
  }

  function closeAuthModal() {
    if (!authModal) return;
    authModal.classList.remove('is-open');
  }

  function switchAuthTab(mode) {
    const isReg = mode === 'register';
    authTabBtns.forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-auth-tab') === mode);
    });
    if (loginForm && registerForm) {
      loginForm.style.display = isReg ? 'none' : 'block';
      registerForm.style.display = isReg ? 'block' : 'none';
    }
  }

  document.querySelectorAll('[data-open-auth]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      openAuthModal(trigger.getAttribute('data-open-auth'));
    });
  });

  authTabBtns.forEach((btn) => {
    btn.addEventListener('click', () => switchAuthTab(btn.getAttribute('data-auth-tab')));
  });

  if (closeAuthBtn) closeAuthBtn.addEventListener('click', closeAuthModal);
  if (authModal) {
    authModal.addEventListener('click', (e) => {
      if (e.target === authModal) closeAuthModal();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAuthModal();
  });

  const mockLoginSubmit = document.getElementById('mockLoginSubmit');
  const mockRegSubmit = document.getElementById('mockRegSubmit');
  function showMockAuthFeedback(msg) {
    if (!feedbackBanner) return;
    feedbackBanner.textContent = msg;
    feedbackBanner.style.display = 'block';
  }
  if (mockLoginSubmit) {
    mockLoginSubmit.addEventListener('click', () => {
      showMockAuthFeedback('✓ 原型演示：接入线上工程后此处直接调用现有登录接口跳转 /workspace');
    });
  }
  if (mockRegSubmit) {
    mockRegSubmit.addEventListener('click', () => {
      showMockAuthFeedback('✓ 原型演示：接入线上工程后此处直接调用机构注册接口开通工作台');
    });
  }

  // ==================== 10. 确定性快照注入钩子 (Fixture-Driven View Hook) ====================
  // 支持通过 ?__fixture=night | ?__fixture=register | ?__fixture=legacy | ?__stage=1 一秒直达任意边缘视图
  const params = new URLSearchParams(window.location.search);
  const fixture = params.get('__fixture');
  const stageParam = params.get('__stage');

  if (fixture === 'night') applyTheme('night');
  if (fixture === 'register') openAuthModal('register');
  if (fixture === 'login') openAuthModal('login');
  if (fixture === 'legacy') renderContrastMode('legacy');
  if (stageParam !== null && !Number.isNaN(Number(stageParam))) {
    isPaused = true;
    if (workbench) workbench.classList.add('is-paused');
    setWorkbenchStage(Number(stageParam));
  }
})();

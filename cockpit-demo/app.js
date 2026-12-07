// 和琢智能旅行调度系统 · 方案与产品交互驾驶舱核心引擎 v2
// 支持：天数自由增删、半日多行程与自由活动编排、右侧关键词搜索与多维筛选、成人/学生/老人/儿童四类门票规格核算

(function () {
  const deepClone = (obj) => JSON.parse(JSON.stringify(obj));

  let uidSeed = 200;
  const nextUid = (prefix = "n") => `${prefix}_${++uidSeed}`;

  const SLOTS = ["上午", "中午", "下午", "晚上", "夜游", "全天", "住宿"];
  const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
  const BASE_START_DATE = new Date(2026, 11, 4); // 2026-12-04

  const STATE = {
    mode: "dispatcher", // "dispatcher" | "client" | "product"
    hideSecrets: false,
    mobileSim: false,
    theme: "forest",
    channel: "B",
    // 四类常规人群（成人 / 学生 / 老人 / 儿童，初始合计 30 人）
    pax: {
      adult: 16,
      student: 6,
      senior: 4,
      child: 4
    },
    activeDayFilter: "all", // "all" | 1..N
    days: deepClone(window.INITIAL_DAYS),
    selectedNodeUid: window.innerWidth >= 1220 ? "n2" : null,
    expandedNodeUid: null,
    swapSort: "route",    // "route" | "price" | "upgrade"
    drawerQuery: "",      // 右侧实时搜索词
    drawerCat: "auto",    // "auto" | "attraction" | "free" | "restaurant" | "hotel" | "all"
    drawerAttr: "all",    // "all" | "concession" | "indoor" | "puxi" | "pudong"
    hoverCandidateId: null,
    activeScheduleId: "s1",
    clientPerms: {
      allowHeadcountSlider: true,
      allowAbSwitch: true,
      showBreakdown: false
    },
    stagedAiProposal: null,
    recentlyUpdatedUids: [],
    clientLockedSnapshot: null
  };

  let dragSourceUid = null;
  let toastTimer = null;

  function showToast(msg) {
    const el = document.getElementById("toastBox");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 3500);
  }

  function getTotalPeople(paxObj) {
    const p = paxObj || STATE.pax;
    return Math.max(1, (p.adult || 0) + (p.student || 0) + (p.senior || 0) + (p.child || 0));
  }

  function formatDayDate(dayIndexZeroBased) {
    const dt = new Date(BASE_START_DATE.getTime());
    dt.setDate(dt.getDate() + dayIndexZeroBased);
    const m = String(dt.getMonth() + 1).padStart(2, "0");
    const d = String(dt.getDate()).padStart(2, "0");
    return `${m}月${d}日 · ${WEEKDAYS[dt.getDay()]}`;
  }

  function getActiveSupplier(node) {
    if (node.altSupplierId && node.selectedBranch === "B" && window.SUPPLIER_POOL[node.altSupplierId]) {
      return window.SUPPLIER_POOL[node.altSupplierId];
    }
    return window.SUPPLIER_POOL[node.supplierId];
  }

  function getActiveTicketVariant(sup, node) {
    if (!sup || !sup.ticketVariants || !sup.ticketVariants.length) return null;
    return sup.ticketVariants.find((v) => v.id === node?.ticketVariantId) || sup.ticketVariants[0];
  }

  // 解析节点实际空间坐标（若为 inheritCoord 自由活动，自动继承上一站坐标，零虚增车程）
  function resolveNodeCoord(sup, fallbackCoord) {
    if (!sup) return fallbackCoord || { x: 160, y: 156 };
    if (sup.inheritCoord && fallbackCoord) {
      return { x: fallbackCoord.x, y: fallbackCoord.y };
    }
    return { x: sup.x, y: sup.y };
  }

  function calcRoadKmCoords(c1, c2) {
    if (!c1 || !c2) return 0;
    const raw = Math.hypot(c1.x - c2.x, c1.y - c2.y) * 0.235 * 1.28;
    return Math.round(raw * 10) / 10;
  }

  // 四类人群 + 门票规格 + 结算渠道计价引擎
  function calcNodeMoney(sup, node, paxInput, channelId) {
    if (!sup) return { cost: 0, quote: 0, fullAdultQuoteRef: 0, unitQuotes: { adult: 0, student: 0, senior: 0, child: 0 } };
    const p = paxInput || STATE.pax;
    const mult = window.CHANNELS[channelId || STATE.channel]?.quoteMultiplier || 1.0;
    const variant = getActiveTicketVariant(sup, node);
    const addCost = variant ? variant.addCost : 0;
    const addQuote = variant ? variant.addQuote : 0;
    const fixedFee = variant ? variant.fixedFee : (sup.groupFixedFee || 0);

    const uCost = {
      adult: Math.max(0, sup.cost.adult + addCost),
      student: Math.max(0, sup.cost.student + addCost),
      senior: Math.max(0, sup.cost.senior + (sup.cost.senior > 0 || addCost > 0 ? addCost : 0)),
      child: Math.max(0, sup.cost.child + (sup.cost.child > 0 || addCost > 0 ? addCost : 0))
    };
    const uQuote = {
      adult: Math.round(Math.max(0, sup.quote.adult + addQuote) * mult),
      student: Math.round(Math.max(0, sup.quote.student + addQuote) * mult),
      senior: Math.round(Math.max(0, sup.quote.senior + (sup.quote.senior > 0 || addQuote > 0 ? addQuote : 0)) * mult),
      child: Math.round(Math.max(0, sup.quote.child + (sup.quote.child > 0 || addQuote > 0 ? addQuote : 0)) * mult)
    };

    const cost =
      uCost.adult * p.adult +
      uCost.student * p.student +
      uCost.senior * p.senior +
      uCost.child * p.child +
      Math.round(fixedFee * 0.72);

    const quote =
      uQuote.adult * p.adult +
      uQuote.student * p.student +
      uQuote.senior * p.senior +
      uQuote.child * p.child +
      Math.round(fixedFee * mult);

    // 若全员按成人票购买的参考总价（用于计算老人/学生/儿童优待省了多少钱）
    const totalP = getTotalPeople(p);
    const fullAdultQuoteRef = uQuote.adult * totalP + Math.round(fixedFee * mult);

    return { cost, quote, fullAdultQuoteRef, unitQuotes: uQuote, variant };
  }

  // 全团空间+时间+价格实时重算引擎
  function calcTripMetrics(daysInput) {
    const days = daysInput || STATE.days;
    const p = STATE.pax;
    const totalPeople = getTotalPeople(p);
    const numDays = days.length;
    const mult = window.CHANNELS[STATE.channel]?.quoteMultiplier || 1;

    // 车导与综合保障（随天数 numDays 与总人数动态联动）
    const busDailyCost = totalPeople > 35 ? 1200 : 880;
    const busDailyQuote = totalPeople > 35 ? 1520 : 1120;
    const guideDailyCost = 400;
    const guideDailyQuote = 500;
    const kitPerPersonCost = 12;
    const kitPerPersonQuote = 22;

    let totalCost = (busDailyCost + guideDailyCost) * numDays + kitPerPersonCost * totalPeople;
    let totalQuote = Math.round(((busDailyQuote + guideDailyQuote) * numDays + kitPerPersonQuote * totalPeople) * mult);
    let concessionSaved = 0;

    const busLabel = totalPeople > 35 ? "49座旅游大巴" : "35座旅游大巴";
    const categoryTotals = {
      attraction: { label: "景点门票与研学导师（含老/学/童优待）", cost: 0, quote: 0 },
      restaurant: { label: "特色团餐与包厢", cost: 0, quote: 0 },
      hotel: { label: "精选酒店住宿（儿童不占床优待）", cost: 0, quote: 0 },
      transport: {
        label: `车导与保障（${busLabel}×${numDays}天 + 导游×${numDays}天 + 保险耳麦）`,
        cost: totalCost,
        quote: totalQuote
      }
    };

    let totalKm = 0;
    let detourCount = 0;
    const dayMetrics = [];
    let lastGlobalCoord = null;
    let lastGlobalSup = null;

    days.forEach((d, dayIdx) => {
      const dayNumber = dayIdx + 1;
      let dayKm = 0;
      let playMin = 0;
      let mealMin = 0;
      let hasDetour = false;
      const segments = [];
      const resolvedNodes = [];

      let prevCoord = dayIdx > 0 ? lastGlobalCoord : null;
      let prevSup = dayIdx > 0 ? lastGlobalSup : null;

      // 统计每个半日时段包含几个行程点（用于显示“下午① / 下午②”及半日时长校验）
      const slotCounts = {};
      const slotCursor = {};
      d.nodes.forEach((n) => {
        slotCounts[n.slot] = (slotCounts[n.slot] || 0) + 1;
      });

      d.nodes.forEach((node) => {
        const sup = getActiveSupplier(node);
        if (!sup) return;
        slotCursor[node.slot] = (slotCursor[node.slot] || 0) + 1;
        const slotIndex = slotCursor[node.slot];
        const slotTotal = slotCounts[node.slot];

        const coord = resolveNodeCoord(sup, prevCoord);
        const money = calcNodeMoney(sup, node, p, STATE.channel);
        totalCost += money.cost;
        totalQuote += money.quote;

        if (sup.type === "attraction") {
          concessionSaved += Math.max(0, money.fullAdultQuoteRef - money.quote);
        }

        if (categoryTotals[sup.type]) {
          categoryTotals[sup.type].cost += money.cost;
          categoryTotals[sup.type].quote += money.quote;
        }

        if (sup.type === "attraction" || sup.type === "free") playMin += sup.durationMin || 90;
        if (sup.type === "restaurant") mealMin += sup.durationMin || 75;

        if (prevCoord && prevSup) {
          const km = sup.inheritCoord ? 0 : calcRoadKmCoords(prevCoord, coord);
          dayKm += km;
          const involvesLingang = prevSup.id.includes("astro") || sup.id.includes("astro") || prevSup.id.includes("dishui") || sup.id.includes("dishui");
          const involvesExplicitDetour = prevSup.id === "rst-hongcheng" || sup.id === "rst-hongcheng" || prevSup.id === "htl-qingpu" || sup.id === "htl-qingpu";
          const segDetour = km > 0 && (involvesExplicitDetour || (!involvesLingang && km > 27.5));
          if (segDetour) {
            hasDetour = true;
            detourCount++;
          }
          segments.push({
            fromCoord: prevCoord,
            toCoord: coord,
            from: prevSup,
            to: sup,
            toUid: node.uid,
            km,
            detour: segDetour
          });
        }

        resolvedNodes.push({
          uid: node.uid,
          coord,
          sup,
          money,
          slotIndex,
          slotTotal
        });

        prevCoord = coord;
        prevSup = sup;
        lastGlobalCoord = coord;
        lastGlobalSup = sup;
      });

      dayKm = Math.round(dayKm * 10) / 10;
      totalKm += dayKm;
      const driveMin = Math.round(dayKm * 1.7 + d.nodes.length * 4);

      dayMetrics.push({
        day: dayNumber,
        dateText: formatDayDate(dayIdx),
        dayKm,
        driveMin,
        playMin,
        mealMin,
        hasDetour,
        segments,
        resolvedNodes
      });
    });

    // 满30人团体阶梯折让
    let tierDiscountQuote = 0;
    let tierDiscountCost = 0;
    if (totalPeople >= 30) {
      tierDiscountQuote = totalPeople * 35;
      tierDiscountCost = totalPeople * 18;
      totalQuote -= tierDiscountQuote;
      totalCost -= tierDiscountCost;
    }

    if (STATE.mode === "product") {
      const sched = window.PRODUCT_SCHEDULES.find((s) => s.id === STATE.activeScheduleId);
      if (sched && sched.discount) {
        totalQuote += sched.discount * totalPeople;
      }
    }

    const profit = totalQuote - totalCost;
    const marginPct = totalQuote > 0 ? Math.round((profit / totalQuote) * 1000) / 10 : 0;
    const perPerson = totalPeople > 0 ? Math.round(totalQuote / totalPeople) : 0;

    return {
      numDays,
      totalPeople,
      totalCost,
      totalQuote,
      profit,
      marginPct,
      perPerson,
      concessionSaved,
      tierDiscountQuote,
      totalKm: Math.round(totalKm * 10) / 10,
      detourCount,
      dayMetrics,
      categoryTotals
    };
  }

  function findNodeContext(uid) {
    for (let dIdx = 0; dIdx < STATE.days.length; dIdx++) {
      const d = STATE.days[dIdx];
      for (let nIdx = 0; nIdx < d.nodes.length; nIdx++) {
        if (d.nodes[nIdx].uid === uid) {
          let prevSup = null;
          let nextSup = null;
          if (nIdx > 0) prevSup = getActiveSupplier(d.nodes[nIdx - 1]);
          else if (dIdx > 0) {
            const pd = STATE.days[dIdx - 1];
            if (pd.nodes.length) prevSup = getActiveSupplier(pd.nodes[pd.nodes.length - 1]);
          }
          if (nIdx < d.nodes.length - 1) nextSup = getActiveSupplier(d.nodes[nIdx + 1]);
          return { dayObj: d, dIdx, dayNum: dIdx + 1, node: d.nodes[nIdx], nIdx, prevSup, nextSup };
        }
      }
    }
    return null;
  }

  // ==================== 天数增删改管理 ====================
  function insertNewDay(insertAtIdx) {
    const newDay = {
      id: nextUid("day"),
      title: `上海深度探索 · 新增第 ${insertAtIdx + 1} 天行程`,
      nodes: [
        { uid: nextUid("n"), slot: "上午", supplierId: "att-yuyuan", ticketVariantId: "std", customNote: "", altSupplierId: null, selectedBranch: "A" },
        { uid: nextUid("n"), slot: "中午", supplierId: "rst-yuehucui", ticketVariantId: "std", customNote: "", altSupplierId: null, selectedBranch: "A" },
        { uid: nextUid("n"), slot: "下午", supplierId: "free-xintiandi", ticketVariantId: "std", customNote: "新天地石库门街区自由漫步（1.5h）", altSupplierId: null, selectedBranch: "A" },
        { uid: nextUid("n"), slot: "住宿", supplierId: "htl-century", ticketVariantId: "std", customNote: "", altSupplierId: null, selectedBranch: "A" }
      ]
    };
    STATE.days.splice(insertAtIdx, 0, newDay);
    STATE.activeDayFilter = "all";
    STATE.recentlyUpdatedUids = newDay.nodes.map((n) => n.uid);
    showToast(`📅 已新增第 ${insertAtIdx + 1} 天！全程现为 ${STATE.days.length} 天，车导天数与日期已自动顺延重算。`);
    renderAll();
  }

  function removeDay(dIdx) {
    if (STATE.days.length <= 1) {
      showToast("⚠️ 行程至少需要保留 1 天");
      return;
    }
    const removedNum = dIdx + 1;
    STATE.days.splice(dIdx, 1);
    STATE.activeDayFilter = "all";
    if (STATE.selectedNodeUid && !findNodeContext(STATE.selectedNodeUid)) {
      STATE.selectedNodeUid = null;
    }
    showToast(`🗑️ 已删除原 Day ${removedNum}，当前共 ${STATE.days.length} 天，大巴导游与住宿已实时重算。`);
    renderAll();
  }

  // ==================== 节点增删与半日双行程/自由活动 ====================
  function addNodeAfter(dIdx, afterNIdx, slot, defaultSupId, openDrawer = true) {
    const d = STATE.days[dIdx];
    if (!d) return;
    const newNode = {
      uid: nextUid("n"),
      slot,
      supplierId: defaultSupId,
      ticketVariantId: "std",
      customNote: defaultSupId.startsWith("free-") ? "自由漫步休整（集合时间由导游现场约定）" : "",
      altSupplierId: null,
      selectedBranch: "A"
    };
    const pos = afterNIdx >= 0 ? afterNIdx + 1 : d.nodes.length;
    d.nodes.splice(pos, 0, newNode);
    STATE.recentlyUpdatedUids = [newNode.uid];
    if (openDrawer) {
      STATE.selectedNodeUid = newNode.uid;
      STATE.drawerCat = "auto";
      STATE.drawerQuery = "";
      syncDrawerSearchInput();
    }
    const sup = window.SUPPLIER_POOL[defaultSupId];
    showToast(`➕ 已在 Day ${dIdx + 1}「${slot}」新增：${sup.name}${openDrawer ? "（可在右侧搜索更换）" : ""}`);
    renderAll();
  }

  function removeNode(uid) {
    const ctx = findNodeContext(uid);
    if (!ctx) return;
    if (ctx.dayObj.nodes.length <= 1) {
      showToast("⚠️ 每天至少保留 1 个行程节点（如需删整天请点当日右上角“删本日”）");
      return;
    }
    const oldName = getActiveSupplier(ctx.node)?.name || "节点";
    ctx.dayObj.nodes.splice(ctx.nIdx, 1);
    if (STATE.selectedNodeUid === uid) STATE.selectedNodeUid = null;
    showToast(`🗑️ 已移除「${oldName}」，路线与总价已同步更新`);
    renderAll();
  }

  // ==================== 渲染顶栏与四类客群仪表盘 ====================
  function renderTopAndHud(metrics) {
    document.documentElement.setAttribute("data-theme", STATE.theme === "forest" ? "" : STATE.theme);

    document.querySelectorAll(".mode-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.mode === STATE.mode);
    });
    document.querySelectorAll(".theme-dot").forEach((dot) => {
      dot.classList.toggle("active", dot.dataset.theme === STATE.theme);
    });

    const btnHideSecrets = document.getElementById("btnHideSecrets");
    const btnMobileSim = document.getElementById("btnMobileSim");
    const btnShareConfig = document.getElementById("btnShareConfig");

    btnHideSecrets.style.display = STATE.mode === "dispatcher" ? "inline-flex" : "none";
    btnHideSecrets.classList.toggle("active-toggle", STATE.hideSecrets);
    btnHideSecrets.innerHTML = STATE.hideSecrets ? "👁️ 演示中（已隐底牌）" : "👁️ 隐藏底牌（当面谈单）";

    btnMobileSim.classList.toggle("active-toggle", STATE.mobileSim);
    btnMobileSim.innerHTML = STATE.mobileSim ? "💻 切回桌面宽屏舱" : "📱 手机 H5 视口";
    btnShareConfig.style.display = STATE.mode === "dispatcher" ? "inline-flex" : "none";

    const stageWrap = document.getElementById("stageWrap");
    const stage = document.getElementById("cockpitStage");
    stageWrap.classList.toggle("mobile-sim", STATE.mobileSim);

    const showRightDrawer = STATE.mode === "dispatcher" && !STATE.mobileSim && Boolean(STATE.selectedNodeUid);
    stage.classList.toggle("no-right-drawer", !showRightDrawer);

    const dynamicTitle = `上海 ${metrics.totalPeople}人 ${metrics.numDays}日定制之旅`;
    const hudTitleEl = document.getElementById("hudTitleBlock");
    if (STATE.mode === "product") {
      hudTitleEl.innerHTML = `
        <div class="hud-route-title">
          <span>上海海洋天文与迪士尼 ${metrics.numDays}日行</span>
          <span class="badge-pill">上架产品 · P-20261207-FB9F51</span>
        </div>
        <div class="hud-meta-row">
          <span>爱学旅行社 · 支持老人/学生/儿童优待票核算</span>
        </div>
      `;
    } else if (STATE.mode === "client") {
      hudTitleEl.innerHTML = `
        <div class="hud-route-title">
          <span>${dynamicTitle}</span>
          <span class="badge-pill">专属实时提案</span>
        </div>
        <div class="hud-meta-row">
          <span>爱学旅行社定制 · 编号 AXLXS-20261204-0001</span>
        </div>
      `;
    } else {
      hudTitleEl.innerHTML = `
        <div class="hud-route-title">
          <span>${dynamicTitle}</span>
          <span class="badge-pill">待签约 · AXLXS-20261204-0001</span>
          ${STATE.clientLockedSnapshot ? `<span class="status-dot status-good">🔔 客户已在线锁单</span>` : ""}
        </div>
        <div class="hud-meta-row">
          <span>共 ${metrics.numDays} 天行程 · 老人/学生/儿童优待门票已省 ¥${metrics.concessionSaved.toLocaleString()}</span>
        </div>
      `;
    }

    const hudGaugesEl = document.getElementById("hudGauges");
    const showInternalSecrets = STATE.mode === "dispatcher" && !STATE.hideSecrets;
    const canEditPax = STATE.mode === "dispatcher" || (STATE.mode === "client" && STATE.clientPerms.allowHeadcountSlider);

    let marginClass = "status-good";
    let marginLabel = "毛利健康";
    if (metrics.marginPct < 12) {
      marginClass = "status-bad";
      marginLabel = "低于警戒";
    } else if (metrics.marginPct < 18) {
      marginClass = "status-warn";
      marginLabel = "毛利偏薄";
    }

    const routeStatusHtml = metrics.detourCount > 0
      ? `<span class="status-dot status-warn">⚠️ ${metrics.detourCount}处绕路</span>`
      : `<span class="status-dot status-good">🟢 全程顺路</span>`;

    const paxDefs = [
      { key: "adult", label: "成人", tip: "成人全价票" },
      { key: "student", label: "学生", tip: "全日制学生优待/半价票" },
      { key: "senior", label: "老人", tip: "60/70周岁以上优待/免票" },
      { key: "child", label: "儿童", tip: "儿童票·半餐不占床" }
    ];

    let controlsHtml = "";
    if (canEditPax) {
      controlsHtml = `
        <div class="hud-control-box" style="flex-wrap:wrap;gap:8px;">
          <div class="pax-stepper-bar">
            <span style="font-size:11.5px;font-weight:700;color:var(--text-secondary);">🎟️ 客群票种 (<span class="tabular">共${metrics.totalPeople}人</span>)：</span>
            ${paxDefs.map((pd) => `
              <div class="pax-box" title="${pd.tip}">
                <span class="pax-box-label">${pd.label}</span>
                <button class="pax-step-btn" data-pax-key="${pd.key}" data-delta="-1">−</button>
                <input class="pax-num-input tabular" type="number" min="0" max="99" data-pax-input="${pd.key}" value="${STATE.pax[pd.key]}" />
                <button class="pax-step-btn" data-pax-key="${pd.key}" data-delta="1">+</button>
              </div>
            `).join("")}
          </div>
          ${showInternalSecrets ? `
            <div style="display:flex;align-items:center;gap:6px;">
              <span style="font-size:11px;color:var(--text-muted);font-weight:600;">渠道</span>
              <select id="channelSelect" class="select-mini">
                ${Object.values(window.CHANNELS).map((c) => `<option value="${c.id}" ${c.id === STATE.channel ? "selected" : ""}>${c.name}</option>`).join("")}
              </select>
            </div>
          ` : ""}
        </div>
      `;
    }

    const quoteTitle = STATE.mode === "product" ? "当前班期综合均价" : "实时方案总报价";
    const quoteMainVal = STATE.mode === "product"
      ? `¥${metrics.perPerson.toLocaleString()}<span class="gauge-sub">/人起</span>`
      : `¥${metrics.totalQuote.toLocaleString()}<span class="gauge-sub">均价 ¥${metrics.perPerson}</span>`;

    hudGaugesEl.innerHTML = `
      ${controlsHtml}
      <div class="gauge-card">
        <div class="gauge-label">
          <span>${metrics.numDays}天空间动线总车程</span>
          ${routeStatusHtml}
        </div>
        <div class="gauge-value tabular">
          ${metrics.totalKm} <span class="gauge-sub">km · 松紧适中</span>
        </div>
      </div>
      ${showInternalSecrets ? `
        <div class="gauge-card">
          <div class="gauge-label">
            <span>内部核算成本 / 毛利</span>
            <span class="status-dot ${marginClass}">${metrics.marginPct}% ${marginLabel}</span>
          </div>
          <div class="gauge-value tabular">
            ¥${metrics.profit.toLocaleString()} <span class="gauge-sub">成本 ¥${metrics.totalCost.toLocaleString()}</span>
          </div>
        </div>
      ` : ""}
      <div class="gauge-card highlight" style="cursor:pointer;" id="quoteGaugeCard" title="点击查看四类人群票种与分项明细">
        <div class="gauge-label">
          <span>${quoteTitle}</span>
          <span class="status-dot status-good">老/学/童省¥${metrics.concessionSaved} ▾</span>
        </div>
        <div class="gauge-value tabular">${quoteMainVal}</div>
      </div>
    `;

    // 绑定四类客群步进器与数字输入
    hudGaugesEl.querySelectorAll("[data-pax-key]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const k = btn.dataset.paxKey;
        const delta = Number(btn.dataset.delta);
        const nextVal = Math.max(0, Math.min(120, (STATE.pax[k] || 0) + delta));
        const nextPax = { ...STATE.pax, [k]: nextVal };
        if (getTotalPeople(nextPax) < 1) return;
        STATE.pax[k] = nextVal;
        renderAll();
      });
    });

    hudGaugesEl.querySelectorAll("[data-pax-input]").forEach((inp) => {
      inp.addEventListener("change", () => {
        const k = inp.dataset.paxInput;
        let val = parseInt(inp.value, 10);
        if (isNaN(val) || val < 0) val = 0;
        if (val > 120) val = 120;
        STATE.pax[k] = val;
        if ((STATE.pax.adult + STATE.pax.student + STATE.pax.senior + STATE.pax.child) === 0) {
          STATE.pax.adult = 1;
        }
        renderAll();
      });
    });

    const channelSelect = document.getElementById("channelSelect");
    if (channelSelect) {
      channelSelect.addEventListener("change", (e) => {
        STATE.channel = e.target.value;
        showToast(`已切换至「${window.CHANNELS[STATE.channel].name}」，全团四类票价已联动重算`);
        renderAll();
      });
    }

    const quoteCard = document.getElementById("quoteGaugeCard");
    if (quoteCard) {
      quoteCard.addEventListener("click", () => {
        if (STATE.mode === "client" && !STATE.clientPerms.showBreakdown) {
          showToast("当前方案为打包一口价展示（计调可在分享设置中开启分项明细）");
          return;
        }
        openBreakdownModal(metrics);
      });
    }
  }

  // ==================== 渲染左侧上海动态空间地图与松紧度仪表 ====================
  function renderMapAndRhythm(metrics) {
    const filterContainer = document.getElementById("dayFilterPills");
    const pills = [{ id: "all", label: "全程" }, ...metrics.dayMetrics.map((dm) => ({ id: dm.day, label: `D${dm.day}` }))];
    filterContainer.innerHTML = pills
      .map((p) => `<button class="day-pill ${String(STATE.activeDayFilter) === String(p.id) ? "active" : ""}" data-day="${p.id}">${p.label}</button>`)
      .join("");
    filterContainer.querySelectorAll(".day-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        STATE.activeDayFilter = btn.dataset.day === "all" ? "all" : Number(btn.dataset.day);
        renderAll();
      });
    });

    const dayColors = ["#10b981", "#2563eb", "#d97706", "#8b5cf6", "#ec4899", "#0891b2"];
    let routeLinesSvg = "";
    let distanceLabelsSvg = "";
    let pinsSvg = "";
    let previewSvg = "";

    metrics.dayMetrics.forEach((dm, dIdx) => {
      const isFocused = STATE.activeDayFilter === "all" || STATE.activeDayFilter === dm.day;
      const opacity = isFocused ? 1 : 0.16;
      const color = dayColors[dIdx % dayColors.length];

      dm.segments.forEach((seg) => {
        if (seg.km <= 0.1) return; // 同坐标自由活动不画折线
        const strokeColor = seg.detour ? "#ef4444" : color;
        routeLinesSvg += `
          <line x1="${seg.fromCoord.x}" y1="${seg.fromCoord.y}" x2="${seg.toCoord.x}" y2="${seg.toCoord.y}"
            stroke="${strokeColor}" stroke-width="${isFocused ? 3.1 : 1.8}" opacity="${opacity}"
            class="map-route-line" />
        `;
        if (isFocused && (seg.detour || (STATE.activeDayFilter !== "all" && seg.km >= 6))) {
          const mx = Math.max(32, Math.min(368, (seg.fromCoord.x + seg.toCoord.x) / 2));
          const my = Math.max(18, Math.min(322, (seg.fromCoord.y + seg.toCoord.y) / 2));
          distanceLabelsSvg += `
            <g transform="translate(${mx}, ${my})" opacity="${opacity}">
              <rect x="-23" y="-8.5" width="46" height="16" rx="8" fill="${seg.detour ? "#fee2e2" : "#ffffff"}" stroke="${strokeColor}" stroke-width="1.2"/>
              <text x="0" y="3" text-anchor="middle" font-size="9" font-weight="700" fill="${seg.detour ? "#dc2626" : "#1e293b"}">${seg.km}km</text>
            </g>
          `;
        }
      });
    });

    if (STATE.hoverCandidateId && STATE.selectedNodeUid) {
      const cand = window.SUPPLIER_POOL[STATE.hoverCandidateId];
      const ctx = findNodeContext(STATE.selectedNodeUid);
      if (cand && ctx && !cand.inheritCoord) {
        if (ctx.prevSup) {
          previewSvg += `<line x1="${ctx.prevSup.x}" y1="${ctx.prevSup.y}" x2="${cand.x}" y2="${cand.y}" class="map-preview-line"/>`;
        }
        if (ctx.nextSup) {
          previewSvg += `<line x1="${cand.x}" y1="${cand.y}" x2="${ctx.nextSup.x}" y2="${ctx.nextSup.y}" class="map-preview-line"/>`;
        }
        previewSvg += `
          <g transform="translate(${cand.x}, ${cand.y})">
            <circle r="13" fill="rgba(16, 185, 129, 0.25)" stroke="#059669" stroke-width="2"/>
            <circle r="5.5" fill="#059669"/>
            <rect x="-44" y="-29" width="88" height="18" rx="6" fill="#059669"/>
            <text x="0" y="-17" text-anchor="middle" fill="#fff" font-size="9.5" font-weight="700">预览: ${cand.name.replace("自由活动 · ", "").slice(0, 5)}</text>
          </g>
        `;
      }
    }

    let seq = 1;
    metrics.dayMetrics.forEach((dm, dIdx) => {
      const isFocused = STATE.activeDayFilter === "all" || STATE.activeDayFilter === dm.day;
      const opacity = isFocused ? 1 : 0.22;
      const color = dayColors[dIdx % dayColors.length];

      dm.resolvedNodes.forEach((rn, nIdx) => {
        const sup = rn.sup;
        const isSelected = STATE.selectedNodeUid === rn.uid && STATE.mode === "dispatcher";
        const isDetourNode = sup.id === "rst-hongcheng" || sup.id === "htl-qingpu";
        const isKeyLandmark = sup.id === "att-disney" || sup.id === "att-astro";
        const showLabel = isFocused && (isSelected || isDetourNode || isKeyLandmark || STATE.activeDayFilter !== "all");
        const r = isSelected ? 11.5 : 8.6;
        const shortName = sup.name.replace("自由活动 · ", "自由:").replace(/（.*?）|\(.*?\)/g, "").slice(0, 6);
        const labelOnLeft = rn.coord.x > 220 || (STATE.activeDayFilter !== "all" && nIdx % 2 === 1 && rn.coord.x > 135);
        const boxW = shortName.length * 10.2 + 10;
        const boxX = labelOnLeft ? -(boxW + 11) : 11;
        const textX = labelOnLeft ? -(boxW + 6) : 16;

        pinsSvg += `
          <g class="map-pin-group" data-uid="${rn.uid}" transform="translate(${rn.coord.x}, ${rn.coord.y})" opacity="${opacity}">
            <title>#${seq} Day${dm.day} · ${sup.name}</title>
            ${isSelected || isDetourNode ? `<circle r="17" fill="${isDetourNode ? "#ef4444" : color}" opacity="0.22"/>` : ""}
            <circle r="${r}" fill="${isSelected ? "#0f172a" : (isDetourNode ? "#dc2626" : (sup.type === "free" ? "#059669" : color))}" stroke="#ffffff" stroke-width="2"/>
            <text x="0" y="3.3" text-anchor="middle" fill="#ffffff" font-size="9" font-weight="800">${seq}</text>
            ${showLabel ? `
              <rect x="${boxX}" y="-8" width="${boxW}" height="16" rx="4" fill="${isDetourNode ? "#fef2f2" : "rgba(255,255,255,0.93)"}" stroke="${isDetourNode ? "#ef4444" : "rgba(15,23,42,0.16)"}"/>
              <text x="${textX}" y="3.4" fill="${isDetourNode ? "#b91c1c" : "#0f172a"}" font-size="9.5" font-weight="700">${shortName}</text>
            ` : ""}
          </g>
        `;
        seq++;
      });
    });

    const svgEl = document.getElementById("shanghaiMapSvg");
    svgEl.innerHTML = `
      <defs>
        <pattern id="mapGrid" width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M 32 0 L 0 0 0 32" fill="none" stroke="var(--map-grid)" stroke-width="1"/>
        </pattern>
      </defs>
      <rect width="400" height="340" fill="var(--map-land)"/>
      <rect width="400" height="340" fill="url(#mapGrid)"/>
      <path d="M 245,0 L 400,0 L 400,340 L 318,340 Q 355,295 352,235 Q 344,142 292,68 Z" fill="var(--map-water)"/>
      <circle cx="312" cy="292" r="10" fill="var(--map-water)" stroke="#93c5fd" stroke-width="1"/>
      <ellipse cx="252" cy="198" rx="28" ry="18" fill="var(--map-park)"/>
      <ellipse cx="204" cy="166" rx="16" ry="11" fill="var(--map-park)"/>
      <path d="M 88,288 Q 145,238 164,190 Q 172,164 162,146 Q 175,112 222,42" fill="none" stroke="var(--map-water)" stroke-width="13" stroke-linecap="round"/>
      <path d="M 16,144 Q 88,136 162,146" fill="none" stroke="var(--map-water)" stroke-width="5" stroke-linecap="round"/>
      <text x="92" y="34" fill="var(--text-muted)" font-size="10" font-weight="700" opacity="0.65">宝山北郊</text>
      <text x="26" y="198" fill="var(--text-muted)" font-size="10" font-weight="700" opacity="0.65">青浦西郊</text>
      <text x="86" y="176" fill="var(--text-muted)" font-size="10" font-weight="700" opacity="0.7">浦西外滩核心</text>
      <text x="184" y="142" fill="var(--text-muted)" font-size="10" font-weight="700" opacity="0.7">陆家嘴</text>
      <text x="224" y="226" fill="var(--text-muted)" font-size="10" font-weight="700" opacity="0.75">川沙度假区</text>
      <text x="262" y="316" fill="var(--text-muted)" font-size="10" font-weight="700" opacity="0.78">临港·滴水湖</text>

      ${routeLinesSvg}
      ${previewSvg}
      ${distanceLabelsSvg}
      ${pinsSvg}
    `;

    svgEl.querySelectorAll(".map-pin-group").forEach((g) => {
      g.addEventListener("click", () => {
        const uid = g.dataset.uid;
        if (STATE.mode === "dispatcher") STATE.selectedNodeUid = uid;
        else STATE.expandedNodeUid = STATE.expandedNodeUid === uid ? null : uid;
        renderAll();
        const card = document.querySelector(`.node-card[data-uid="${uid}"]`);
        if (card) card.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    });

    const mapLegend = document.getElementById("mapLegendBar");
    mapLegend.innerHTML = `
      <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
        ${metrics.dayMetrics.map((dm, i) => `
          <span style="display:inline-flex;align-items:center;gap:3px;"><i style="width:8px;height:8px;border-radius:50%;background:${dayColors[i % dayColors.length]};display:inline-block;"></i>D${dm.day}</span>
        `).join("")}
      </div>
      <span style="color:var(--text-secondary);font-weight:600;font-size:11px;">
        ${STATE.mode === "dispatcher" ? "悬停候选卡预览路线" : "点击站点定位详情"}
      </span>
    `;

    const rhythmEl = document.getElementById("rhythmBox");
    rhythmEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;font-weight:700;">
        <span>📊 每日松紧度与车程占比仪表</span>
        <span style="font-size:10.5px;color:var(--text-muted);font-weight:500;">绿=游/自由 · 橙=餐 · 灰=车</span>
      </div>
      ${metrics.dayMetrics.map((dm) => {
        const totalM = Math.max(1, dm.playMin + dm.mealMin + dm.driveMin);
        const pPlay = Math.round((dm.playMin / totalM) * 100);
        const pMeal = Math.round((dm.mealMin / totalM) * 100);
        const pDrive = Math.max(5, 100 - pPlay - pMeal);
        return `
          <div class="rhythm-row">
            <span class="rhythm-day-label">Day ${dm.day}</span>
            <div class="rhythm-track">
              <div class="seg-play" style="width:${pPlay}%"></div>
              <div class="seg-meal" style="width:${pMeal}%"></div>
              <div class="seg-drive ${dm.hasDetour ? "detour" : ""}" style="width:${pDrive}%"></div>
            </div>
            <span class="rhythm-km tabular" style="color:${dm.hasDetour ? "var(--bad)" : "var(--text-secondary)"}">
              ${dm.hasDetour ? "⚠️ " : ""}${dm.dayKm} km
            </span>
          </div>
        `;
      }).join("")}
    `;
  }

  // ==================== 渲染中间日程积木流（天数增删 + 半日双点 + 自由活动 + 门票规格） ====================
  function renderTimeline(metrics) {
    const toolbarEl = document.getElementById("timelineToolbar");
    if (STATE.mode === "dispatcher") {
      toolbarEl.innerHTML = `
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <span style="font-weight:700;font-size:13px;">🧩 行程积木舱（共 ${metrics.numDays} 天）</span>
          <button class="btn-chip" id="btnAddFirstDay" title="在第一天前插入一天">📅 +首日</button>
          <button class="btn-chip" id="btnAddLastDay" title="在末尾增加一天">📅 +新增一天</button>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <button class="btn-chip" id="btnResetDemo">↺ 还原初始单</button>
          <button class="btn-primary" id="btnAutoReplan">⚡ 一键顺路优排餐宿</button>
        </div>
      `;
      document.getElementById("btnAddFirstDay").addEventListener("click", () => insertNewDay(0));
      document.getElementById("btnAddLastDay").addEventListener("click", () => insertNewDay(STATE.days.length));
      document.getElementById("btnAutoReplan").addEventListener("click", runAutoReplan);
      document.getElementById("btnResetDemo").addEventListener("click", () => {
        STATE.days = deepClone(window.INITIAL_DAYS);
        STATE.pax = { adult: 16, student: 6, senior: 4, child: 4 };
        STATE.selectedNodeUid = window.innerWidth >= 1220 ? "n2" : null;
        STATE.stagedAiProposal = null;
        showToast("已还原至初始 3 天方案（Day 1 下午含双行程示范）");
        renderAll();
      });
    } else if (STATE.mode === "client") {
      toolbarEl.innerHTML = `
        <div style="display:flex;align-items:center;gap:8px;">
          <span style="font-weight:700;font-size:13px;">✨ 每日行程实景与自选升级舱（${metrics.numDays}天）</span>
        </div>
        <button class="btn-chip" id="btnExportPdf">📄 导出 PDF / 长图</button>
      `;
      document.getElementById("btnExportPdf").addEventListener("click", () => {
        showToast("已按机构品牌配置导出高清 PDF 报价行程单！");
      });
    } else {
      toolbarEl.innerHTML = `
        <div style="display:flex;align-items:center;gap:8px;">
          <span style="font-weight:700;font-size:13px;">🏪 机构线上动态产品画册（${metrics.numDays}日标准产品）</span>
        </div>
        <button class="btn-primary" id="btnSpawnCustom">✨ 按此产品派生定制单</button>
      `;
      document.getElementById("btnSpawnCustom").addEventListener("click", () => {
        STATE.mode = "dispatcher";
        showToast("已从产品母版派生新定制单，进入计调操盘态！");
        renderAll();
      });
    }

    const scrollEl = document.getElementById("timelineScroll");
    let html = "";

    if (STATE.mode === "product") {
      html += `
        <div class="product-hero-card">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
            <div>
              <div style="font-size:14.5px;font-weight:800;">精选发团班期与四类人群阶梯价</div>
              <div style="font-size:12px;color:var(--text-secondary);">支持成人/学生/老人/儿童同团差异化门票优待自动结算</div>
            </div>
            <span class="badge-pill">散拼 & 独立包团通用</span>
          </div>
          <div class="schedule-pills">
            ${window.PRODUCT_SCHEDULES.map((s) => `
              <button class="sched-pill ${STATE.activeScheduleId === s.id ? "active" : ""}" data-sched="${s.id}">
                <span style="font-weight:700;font-size:12.5px;">${s.label}</span>
                <span style="font-size:11px;color:var(--brand);font-weight:600;">${s.tag}</span>
              </button>
            `).join("")}
          </div>
        </div>
      `;
    }

    if (STATE.stagedAiProposal && STATE.mode === "dispatcher") {
      html += `
        <div class="ai-diff-banner">
          <div style="display:flex;flex-direction:column;gap:2px;">
            <div style="font-weight:800;font-size:13px;">🤖 AI 副驾局部改单预览：${STATE.stagedAiProposal.title}</div>
            <div style="font-size:12px;color:var(--text-secondary);">${STATE.stagedAiProposal.summary}</div>
          </div>
          <div style="display:flex;gap:6px;flex-shrink:0;">
            <button class="btn-chip" id="btnCancelAi">撤销</button>
            <button class="btn-primary" id="btnApplyAi">✅ 采纳生效</button>
          </div>
        </div>
      `;
    }

    const typeLabels = { attraction: "景点", free: "自由活动", restaurant: "餐饮", hotel: "住宿" };
    const circleNums = ["①", "②", "③", "④"];
    let globalSeq = 0;

    STATE.days.forEach((d, dIdx) => {
      const dm = metrics.dayMetrics[dIdx];
      if (STATE.activeDayFilter !== "all" && STATE.activeDayFilter !== dm.day) {
        globalSeq += d.nodes.length;
        return;
      }

      html += `
        <div class="day-section" data-day="${dm.day}">
          <div class="day-header" style="flex-wrap:wrap;">
            <div class="day-badge-wrap" style="flex-wrap:wrap;">
              <span class="day-num-badge">DAY ${dm.day}</span>
              <span class="day-title-text">${d.title}</span>
              ${STATE.mode === "dispatcher" ? `<button class="icon-btn" data-edit-day-title="${dIdx}" title="修改当日主题标题">✎</button>` : ""}
              <span style="font-size:12px;color:var(--text-muted);">${dm.dateText}</span>
            </div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <span class="day-stats-pill tabular">
                ${dm.hasDetour ? `<strong style="color:var(--bad);">⚠️ 绕路 ${dm.dayKm} km</strong>` : `🚗 ${dm.dayKm} km`}
                · ${Math.round(((dm.playMin + dm.mealMin) / 60) * 10) / 10}h
              </span>
              ${STATE.mode === "dispatcher" ? `
                <button class="icon-btn" data-insert-day-after="${dIdx}" title="在此日后插入新的一天">+插1天</button>
                <button class="icon-btn" data-delete-day="${dIdx}" title="删除本日全部行程" style="color:var(--bad);">🗑️删本日</button>
              ` : ""}
            </div>
          </div>
      `;

      d.nodes.forEach((node, nIdx) => {
        globalSeq++;
        const rn = dm.resolvedNodes[nIdx];
        const sup = rn.sup;
        const money = rn.money;
        const seg = dm.segments.find((s) => s.toUid === node.uid);
        const isSelected = STATE.mode === "dispatcher" && STATE.selectedNodeUid === node.uid;
        const isUpdated = STATE.recentlyUpdatedUids.includes(node.uid);
        const isExpanded = STATE.mode !== "dispatcher" && STATE.expandedNodeUid === node.uid;
        const showSecrets = STATE.mode === "dispatcher" && !STATE.hideSecrets;

        // 半日多行程标识（如 下午① / 下午②）
        const multiSlotSuffix = rn.slotTotal > 1 ? (circleNums[rn.slotIndex - 1] || `(${rn.slotIndex})`) : "";

        // 景点常规门票规格选择条（展示成人/学生/老人/儿童四档单价）
        let ticketOrFreeBarHtml = "";
        if (sup.type === "attraction" && sup.ticketVariants) {
          const uq = money.unitQuotes;
          const priceSummary = `成¥${uq.adult} · 学¥${uq.student} · 老¥${uq.senior} · 童¥${uq.child}`;
          if (STATE.mode === "dispatcher") {
            ticketOrFreeBarHtml = `
              <div class="ticket-variant-bar">
                <span style="font-weight:700;color:var(--brand);flex-shrink:0;">🎟️ 门票规格：</span>
                <select class="ticket-select" data-variant-uid="${node.uid}">
                  ${sup.ticketVariants.map((tv) => `<option value="${tv.id}" ${tv.id === (money.variant?.id || "std") ? "selected" : ""}>${tv.label}</option>`).join("")}
                </select>
                <span class="tabular" style="color:var(--text-secondary);font-weight:600;">${priceSummary}</span>
              </div>
            `;
          } else {
            ticketOrFreeBarHtml = `
              <div class="ticket-variant-bar">
                <span>🎟️ 已含规格：<strong>${money.variant?.label || "常规团体优待票"}</strong></span>
                ${STATE.clientPerms.showBreakdown ? `<span class="tabular" style="color:var(--text-muted);">${priceSummary}</span>` : ""}
              </div>
            `;
          }
        } else if (sup.type === "free") {
          if (STATE.mode === "dispatcher") {
            ticketOrFreeBarHtml = `
              <div class="ticket-variant-bar" style="background:var(--good-soft);border-color:rgba(5,150,105,0.25);">
                <span style="font-weight:700;color:var(--good);flex-shrink:0;">🧘 自由活动说明：</span>
                <input class="free-note-input" type="text" data-free-note-uid="${node.uid}" value="${(node.customNote || sup.desc).replace(/"/g, "&quot;")}" placeholder="填写集合时间、推荐逛吃动线或注意事项…" />
              </div>
            `;
          } else if (node.customNote) {
            ticketOrFreeBarHtml = `
              <div class="ticket-variant-bar" style="background:var(--good-soft);">
                <span>🧘 <strong>活动安排：</strong>${node.customNote}</span>
              </div>
            `;
          }
        }

        // A/B 备选舱位
        const hasAb = Boolean(node.altSupplierId && window.SUPPLIER_POOL[node.altSupplierId]);
        const showAbBar = hasAb && (STATE.mode === "dispatcher" || (STATE.mode === "client" && STATE.clientPerms.allowAbSwitch));
        let abHtml = "";
        if (showAbBar) {
          const supA = window.SUPPLIER_POOL[node.supplierId];
          const supB = window.SUPPLIER_POOL[node.altSupplierId];
          const mA = calcNodeMoney(supA, node, STATE.pax, STATE.channel);
          const mB = calcNodeMoney(supB, node, STATE.pax, STATE.channel);
          const diffTotal = mB.quote - mA.quote;
          const diffPer = Math.round(diffTotal / metrics.totalPeople);

          abHtml = `
            <div class="ab-switcher-bar">
              <span style="font-size:11.5px;font-weight:700;color:var(--brand);">🎛️ 可选舱位：</span>
              <div class="ab-options">
                <button class="ab-option-btn ${node.selectedBranch !== "B" ? "active" : ""}" data-ab-uid="${node.uid}" data-branch="A">
                  <span>A. ${supA.name.split("（")[0]}</span>
                  <span style="font-size:11px;color:var(--text-muted);">标准已含</span>
                </button>
                <button class="ab-option-btn ${node.selectedBranch === "B" ? "active" : ""}" data-ab-uid="${node.uid}" data-branch="B">
                  <span>B. ${supB.name.split("（")[0]}</span>
                  <span style="font-size:11px;color:var(--accent);font-weight:700;">${diffPer >= 0 ? `+¥${diffPer}/人` : `-¥${Math.abs(diffPer)}/人`}</span>
                </button>
              </div>
              ${STATE.mode === "dispatcher" ? `<button class="icon-btn" data-clear-ab="${node.uid}" title="移除B备选">✕</button>` : ""}
            </div>
          `;
        }

        html += `
          <div class="node-card ${isSelected ? "selected" : ""} ${isUpdated ? "just-updated" : ""}"
               data-uid="${node.uid}"
               ${STATE.mode === "dispatcher" ? `draggable="true"` : ""}>
            <div class="node-main" data-click-uid="${node.uid}">
              <div class="node-thumb">
                ${window.HEZHUO_ARTS[sup.art] || window.HEZHUO_ARTS.nature}
                ${STATE.mode === "dispatcher" ? `
                  <div style="position:absolute;top:4px;left:4px;display:flex;align-items:center;gap:2px;">
                    <select class="slot-inline-select" data-slot-uid="${node.uid}" title="切换时段（同半日可排2个行程）">
                      ${SLOTS.map((sl) => `<option value="${sl}" ${sl === node.slot ? "selected" : ""}>#${globalSeq} ${sl}${sl === node.slot ? multiSlotSuffix : ""}</option>`).join("")}
                    </select>
                  </div>
                ` : `<span class="node-slot-tag">#${globalSeq} · ${node.slot}${multiSlotSuffix}</span>`}
              </div>
              <div class="node-body">
                <div class="node-top-row">
                  <div class="node-name">
                    <span class="type-tag type-${sup.type}">${typeLabels[sup.type] || "节点"}</span>
                    <span>${sup.name}</span>
                    ${rn.slotTotal > 1 ? `<span class="badge-pill" style="font-size:10.5px;">${node.slot}第${rn.slotIndex}站</span>` : ""}
                  </div>
                  <div class="tabular" style="text-align:right;flex-shrink:0;">
                    ${sup.type === "free" ? `
                      <span style="font-weight:800;font-size:13px;color:var(--good);">¥0 免门票</span>
                    ` : showSecrets ? `
                      <span style="font-weight:800;font-size:13.5px;color:var(--brand);">¥${money.quote.toLocaleString()}</span>
                      <span style="font-size:11px;color:var(--text-muted);display:block;">成本 ¥${money.cost.toLocaleString()}</span>
                    ` : (STATE.mode === "client" && STATE.clientPerms.showBreakdown ? `
                      <span style="font-weight:700;font-size:13px;color:var(--brand);">¥${money.quote.toLocaleString()}</span>
                    ` : `<span class="mini-tag">${sup.area}</span>`)}
                  </div>
                </div>
                <div class="node-desc">${node.customNote || sup.desc}</div>
                ${ticketOrFreeBarHtml}
                <div class="node-bottom-row">
                  <div class="node-chips">
                    ${sup.inheritCoord ? `
                      <span class="mini-tag good-route">🧘 就近自由活动 · 0 km</span>
                    ` : seg ? `
                      <span class="mini-tag ${seg.detour ? "warn-detour" : "good-route"}">
                        ${seg.detour ? `⚠️ 距上站绕行 ${seg.km} km` : `🚗 距上站 ${seg.km} km`}
                      </span>
                    ` : `<span class="mini-tag">🏁 当日首站</span>`}
                    ${sup.durationMin > 0 ? `<span class="mini-tag">⏱️ ${sup.durationMin}分钟</span>` : `<span class="mini-tag">🌙 连住休整</span>`}
                    ${sup.tags.slice(0, 2).map((t) => `<span class="mini-tag">${t}</span>`).join("")}
                  </div>
                  ${STATE.mode === "dispatcher" ? `
                    <div class="node-actions">
                      ${node.slot !== "住宿" ? `<button class="icon-btn" data-add-same-slot="${node.uid}" title="在当前半日（${node.slot}）再增加第2个行程点或自由活动">+同半日加1站</button>` : ""}
                      ${sup.type === "attraction" ? `<button class="icon-btn" data-to-free="${node.uid}" title="将此半日一键改为自由活动">🧘设自由</button>` : ""}
                      ${nIdx > 0 ? `<button class="icon-btn" data-move-uid="${node.uid}" data-dir="-1" title="上移">↑</button>` : ""}
                      ${nIdx < d.nodes.length - 1 ? `<button class="icon-btn" data-move-uid="${node.uid}" data-dir="1" title="下移">↓</button>` : ""}
                      <button class="icon-btn" data-swap-uid="${node.uid}">⇄ 换舱</button>
                      <button class="icon-btn" data-del-uid="${node.uid}" title="删除此行程点" style="color:var(--bad);">✕</button>
                    </div>
                  ` : `
                    <span style="font-size:11.5px;color:var(--brand);font-weight:600;">${isExpanded ? "收起详情 ▴" : "实景亮点 ▾"}</span>
                  `}
                </div>
              </div>
            </div>
            ${abHtml}
            ${isExpanded ? `
              <div class="node-expanded-detail">
                <div><strong>📍 所在区域：</strong>${sup.area}（编码：${sup.code}）</div>
                <div><strong>🌟 体验亮点：</strong>${node.customNote || sup.desc}</div>
                <div><strong>🏷️ 票务与接待：</strong>${sup.tags.join(" · ")}</div>
              </div>
            ` : ""}
          </div>
        `;
      });

      // 每日底部快捷加站条（景点 / 半日自由活动 / 餐饮 / 住宿）
      if (STATE.mode === "dispatcher") {
        html += `
          <div class="day-add-strip">
            <span style="font-size:11.5px;font-weight:700;color:var(--text-muted);">Day ${dm.day} 快捷加项：</span>
            <button class="icon-btn" data-day-add="${dIdx}" data-slot="下午" data-sup="att-yuyuan">+ 添加景点(可排半日双站)</button>
            <button class="icon-btn" data-day-add="${dIdx}" data-slot="下午" data-sup="free-nanjing" style="color:var(--good);border-color:rgba(5,150,105,0.35);">🧘 + 插入半日自由活动</button>
            <button class="icon-btn" data-day-add="${dIdx}" data-slot="中午" data-sup="rst-yuehucui">🍽️ + 添加餐饮</button>
            <button class="icon-btn" data-day-add="${dIdx}" data-slot="住宿" data-sup="htl-xingcheng">🏨 + 添加住宿</button>
          </div>
        `;
      }

      html += `</div>`;
    });

    scrollEl.innerHTML = html;

    // 绑定产品班期切换
    scrollEl.querySelectorAll("[data-sched]").forEach((btn) => {
      btn.addEventListener("click", () => {
        STATE.activeScheduleId = btn.dataset.sched;
        const s = window.PRODUCT_SCHEDULES.find((item) => item.id === STATE.activeScheduleId);
        if (s && s.pax) STATE.pax = deepClone(s.pax);
        renderAll();
      });
    });

    // AI 采纳/撤销
    const btnApplyAi = document.getElementById("btnApplyAi");
    if (btnApplyAi) {
      btnApplyAi.addEventListener("click", () => {
        STATE.days = STATE.stagedAiProposal.nextDays;
        STATE.recentlyUpdatedUids = STATE.stagedAiProposal.changedUids || [];
        showToast(`✅ 已应用 AI 改单：${STATE.stagedAiProposal.title}`);
        STATE.stagedAiProposal = null;
        renderAll();
      });
    }
    const btnCancelAi = document.getElementById("btnCancelAi");
    if (btnCancelAi) {
      btnCancelAi.addEventListener("click", () => {
        STATE.stagedAiProposal = null;
        renderAll();
      });
    }

    // 绑定天数增删与改标题
    scrollEl.querySelectorAll("[data-insert-day-after]").forEach((btn) => {
      btn.addEventListener("click", () => insertNewDay(Number(btn.dataset.insertDayAfter) + 1));
    });
    scrollEl.querySelectorAll("[data-delete-day]").forEach((btn) => {
      btn.addEventListener("click", () => removeDay(Number(btn.dataset.deleteDay)));
    });
    scrollEl.querySelectorAll("[data-edit-day-title]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.editDayTitle);
        const nextTitle = window.prompt(`修改 Day ${idx + 1} 行程主题标题：`, STATE.days[idx].title);
        if (nextTitle && nextTitle.trim()) {
          STATE.days[idx].title = nextTitle.trim();
          renderAll();
        }
      });
    });

    // 绑定每日底部快捷加项
    scrollEl.querySelectorAll("[data-day-add]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const dIdx = Number(btn.dataset.dayAdd);
        const slot = btn.dataset.slot;
        const supId = btn.dataset.sup;
        // 若加住宿放末尾，否则插在住宿之前
        const nodes = STATE.days[dIdx].nodes;
        let insertAfter = nodes.length - 1;
        if (slot !== "住宿" && nodes.length > 0 && nodes[nodes.length - 1].slot === "住宿") {
          insertAfter = nodes.length - 2;
        }
        addNodeAfter(dIdx, insertAfter, slot, supId, true);
      });
    });

    // 绑定卡片内时段切换、门票规格切换、自由活动备注输入
    scrollEl.querySelectorAll("[data-slot-uid]").forEach((sel) => {
      sel.addEventListener("click", (e) => e.stopPropagation());
      sel.addEventListener("change", (e) => {
        e.stopPropagation();
        const ctx = findNodeContext(sel.dataset.slotUid);
        if (ctx) {
          ctx.node.slot = sel.value;
          STATE.recentlyUpdatedUids = [ctx.node.uid];
          showToast(`已调整为「${sel.value}」时段`);
          renderAll();
        }
      });
    });

    scrollEl.querySelectorAll("[data-variant-uid]").forEach((sel) => {
      sel.addEventListener("click", (e) => e.stopPropagation());
      sel.addEventListener("change", (e) => {
        e.stopPropagation();
        const ctx = findNodeContext(sel.dataset.variantUid);
        if (ctx) {
          ctx.node.ticketVariantId = sel.value;
          STATE.recentlyUpdatedUids = [ctx.node.uid];
          showToast("🎟️ 已切换门票规格，成人/学生/老人/儿童票价已联动重算！");
          renderAll();
        }
      });
    });

    scrollEl.querySelectorAll("[data-free-note-uid]").forEach((inp) => {
      inp.addEventListener("click", (e) => e.stopPropagation());
      inp.addEventListener("change", () => {
        const ctx = findNodeContext(inp.dataset.freeNoteUid);
        if (ctx) {
          ctx.node.customNote = inp.value;
          showToast("已保存自由活动说明");
        }
      });
    });

    // 绑定卡片点击、同半日加1站、一键改自由活动、删除、上下移、换舱
    scrollEl.querySelectorAll("[data-click-uid]").forEach((el) => {
      el.addEventListener("click", (e) => {
        if (e.target.closest("button, select, input")) return;
        const uid = el.dataset.clickUid;
        if (STATE.mode === "dispatcher") {
          STATE.selectedNodeUid = uid;
          STATE.drawerCat = "auto";
        } else {
          STATE.expandedNodeUid = STATE.expandedNodeUid === uid ? null : uid;
        }
        renderAll();
      });
    });

    scrollEl.querySelectorAll("[data-add-same-slot]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const ctx = findNodeContext(btn.dataset.addSameSlot);
        if (!ctx) return;
        // 默认在同一半日插入一个互补景点或自由活动，并打开右侧抽屉任选
        const defaultNext = ctx.node.supplierId === "att-sihang" ? "free-nanjing" : "att-sihang";
        addNodeAfter(ctx.dIdx, ctx.nIdx, ctx.node.slot, defaultNext, true);
      });
    });

    scrollEl.querySelectorAll("[data-to-free]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const ctx = findNodeContext(btn.dataset.toFree);
        if (!ctx) return;
        ctx.node.supplierId = "free-custom";
        ctx.node.altSupplierId = null;
        ctx.node.selectedBranch = "A";
        ctx.node.customNote = `${ctx.node.slot}自由活动 · 客人自主休整或商圈漫步（0门票）`;
        STATE.recentlyUpdatedUids = [ctx.node.uid];
        showToast(`🧘 已将 Day ${ctx.dayNum}${ctx.node.slot} 设为自由活动（可在右侧抽屉切换其他商圈自由活动）`);
        renderAll();
      });
    });

    scrollEl.querySelectorAll("[data-del-uid]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        removeNode(btn.dataset.delUid);
      });
    });

    scrollEl.querySelectorAll("[data-move-uid]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        moveNodeOrder(btn.dataset.moveUid, Number(btn.dataset.dir));
      });
    });

    scrollEl.querySelectorAll("[data-swap-uid]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        STATE.selectedNodeUid = btn.dataset.swapUid;
        STATE.drawerCat = "auto";
        if (STATE.mobileSim) STATE.mobileSim = false;
        renderAll();
      });
    });

    scrollEl.querySelectorAll("[data-ab-uid]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const ctx = findNodeContext(btn.dataset.abUid);
        if (ctx) {
          ctx.node.selectedBranch = btn.dataset.branch;
          STATE.recentlyUpdatedUids = [ctx.node.uid];
          renderAll();
        }
      });
    });

    scrollEl.querySelectorAll("[data-clear-ab]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const ctx = findNodeContext(btn.dataset.clearAb);
        if (ctx) {
          ctx.node.altSupplierId = null;
          ctx.node.selectedBranch = "A";
          showToast("已移除 B 备选方案");
          renderAll();
        }
      });
    });

    // 拖拽调序
    if (STATE.mode === "dispatcher") {
      scrollEl.querySelectorAll(".node-card").forEach((card) => {
        card.addEventListener("dragstart", () => {
          dragSourceUid = card.dataset.uid;
          card.style.opacity = "0.5";
        });
        card.addEventListener("dragend", () => {
          card.style.opacity = "1";
          dragSourceUid = null;
        });
        card.addEventListener("dragover", (e) => e.preventDefault());
        card.addEventListener("drop", (e) => {
          e.preventDefault();
          const targetUid = card.dataset.uid;
          if (dragSourceUid && targetUid && dragSourceUid !== targetUid) {
            const c1 = findNodeContext(dragSourceUid);
            const c2 = findNodeContext(targetUid);
            if (c1 && c2) {
              const [moved] = c1.dayObj.nodes.splice(c1.nIdx, 1);
              const newDst = findNodeContext(targetUid);
              newDst.dayObj.nodes.splice(newDst.nIdx, 0, moved);
              STATE.recentlyUpdatedUids = [dragSourceUid];
              showToast(`已拖拽至 Day ${newDst.dayNum}，路线与费用已实时重算`);
              renderAll();
            }
          }
        });
      });
    }
  }

  function moveNodeOrder(uid, dir) {
    const ctx = findNodeContext(uid);
    if (!ctx) return;
    const arr = ctx.dayObj.nodes;
    const targetIdx = ctx.nIdx + dir;
    if (targetIdx < 0 || targetIdx >= arr.length) return;
    const temp = arr[ctx.nIdx];
    arr[ctx.nIdx] = arr[targetIdx];
    arr[targetIdx] = temp;
    STATE.recentlyUpdatedUids = [uid];
    showToast("已调整节点顺序，地图动线与里程已实时重算");
    renderAll();
  }

  // ==================== 渲染底部操控舱 ====================
  function renderBottomDock(metrics) {
    const dockEl = document.getElementById("bottomDock");
    if (STATE.mode === "dispatcher") {
      dockEl.innerHTML = `
        <div class="ai-preset-row">
          <span style="font-size:11.5px;font-weight:700;color:var(--brand);flex-shrink:0;">✨ AI 局部改单：</span>
          <button class="ai-chip" data-prompt="增加第4天江南豫园与新天地自由活动">📅 增加第4天豫园+自由活动</button>
          <button class="ai-chip" data-prompt="把D1下午改成全室内科技馆+上博双场馆">🌧️ D1下午排室内双场馆</button>
          <button class="ai-chip" data-prompt="适合老人和学生：优选免票与半价景点并顺路排餐">👴🎓 优选老人/学生优待景点</button>
          <button class="ai-chip" data-prompt="夜游换成浦江精华游船">🚢 夜游升级浦江游船</button>
        </div>
        <div class="ai-input-row">
          <input id="aiPromptInput" class="ai-input" type="text" placeholder="输入自然语言改单，如：加第4天行程 / D3下午改自由活动 / 升级外滩五钻酒店…" />
          <button class="btn-primary" id="btnRunAi">AI 预览改单</button>
        </div>
      `;
      dockEl.querySelectorAll(".ai-chip").forEach((chip) => {
        chip.addEventListener("click", () => runAiCopilot(chip.dataset.prompt));
      });
      const input = document.getElementById("aiPromptInput");
      document.getElementById("btnRunAi").addEventListener("click", () => {
        if (input.value.trim()) runAiCopilot(input.value.trim());
      });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && input.value.trim()) runAiCopilot(input.value.trim());
      });
    } else if (STATE.mode === "client") {
      const p = STATE.pax;
      dockEl.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div>
            <div style="font-size:12px;color:var(--text-secondary);">
              当前客群：<strong class="tabular">成${p.adult} · 学${p.student} · 老${p.senior} · 童${p.child}（共${metrics.totalPeople}人 / ${metrics.numDays}天）</strong>
              · 总报价 <strong class="tabular" style="color:var(--brand);font-size:15px;">¥${metrics.totalQuote.toLocaleString()}</strong>
            </div>
            <div style="font-size:11px;color:var(--text-muted);">老人、学生及儿童优待门票已自动核减 ¥${metrics.concessionSaved.toLocaleString()}</div>
          </div>
          <div style="display:flex;gap:8px;">
            <button class="btn-chip" id="btnClientAsk">💬 留言微调</button>
            <button class="btn-primary" id="btnClientConfirm">✅ 锁定当前方案</button>
          </div>
        </div>
      `;
      document.getElementById("btnClientAsk").addEventListener("click", () => {
        showToast("已唤起专属计调企微窗口，携带当前人数结构与 A/B 选项！");
      });
      document.getElementById("btnClientConfirm").addEventListener("click", () => {
        STATE.clientLockedSnapshot = { time: "刚刚", quote: metrics.totalQuote };
        showToast("🎉 方案已在线锁定并回传计调工作台！");
        renderTopAndHud(metrics);
      });
    } else {
      dockEl.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div style="font-size:12.5px;color:var(--text-secondary);">
            综合参考价：<strong class="tabular" style="color:var(--brand);font-size:15px;">¥${metrics.perPerson}/人起</strong> · 老人/学生凭有效证件自动减免优待票差
          </div>
          <button class="btn-primary" id="btnProductConsult">📞 生成本团专属实时报价舱</button>
        </div>
      `;
      document.getElementById("btnProductConsult").addEventListener("click", () => {
        STATE.mode = "client";
        showToast("已切换至 1 对 1 客户专属实时提案视图！");
        renderAll();
      });
    }
  }

  // ==================== 右侧智能换舱抽屉（实时搜索 + 品类切换 + 属性快筛） ====================
  function syncDrawerSearchInput() {
    const inp = document.getElementById("drawerSearchInput");
    const clearBtn = document.getElementById("btnClearSearch");
    if (inp && inp.value !== STATE.drawerQuery) inp.value = STATE.drawerQuery;
    if (clearBtn) clearBtn.style.display = STATE.drawerQuery ? "inline-block" : "none";
  }

  function renderRightSwapDrawer() {
    const drawerTitleEl = document.getElementById("drawerTitle");
    const sortGroupEl = document.getElementById("drawerSortGroup");
    const typeTabsEl = document.getElementById("drawerTypeTabs");
    const attrFiltersEl = document.getElementById("drawerAttrFilters");
    const drawerScrollEl = document.getElementById("drawerScroll");

    if (STATE.mode !== "dispatcher" || !STATE.selectedNodeUid) {
      drawerScrollEl.innerHTML = "";
      return;
    }

    const ctx = findNodeContext(STATE.selectedNodeUid);
    if (!ctx) return;

    const currentSup = getActiveSupplier(ctx.node);
    const typeNames = { attraction: "景点", free: "自由活动", restaurant: "餐厅", hotel: "酒店" };
    drawerTitleEl.innerHTML = `⇄ D${ctx.dayNum}${ctx.node.slot}换舱`;

    sortGroupEl.innerHTML = [
      { id: "route", label: "顺路" },
      { id: "price", label: "省钱" },
      { id: "upgrade", label: "升级" }
    ]
      .map((t) => `<button class="day-pill ${STATE.swapSort === t.id ? "active" : ""}" data-sort="${t.id}">${t.label}</button>`)
      .join("");

    sortGroupEl.querySelectorAll("[data-sort]").forEach((btn) => {
      btn.addEventListener("click", () => {
        STATE.swapSort = btn.dataset.sort;
        renderRightSwapDrawer();
      });
    });

    // 默认匹配当前节点类型（景点节点默认同时展示“景点+自由活动”方便互换！）
    const activeCat = STATE.drawerCat === "auto"
      ? (currentSup.type === "attraction" || currentSup.type === "free" ? "act_and_free" : currentSup.type)
      : STATE.drawerCat;

    const catTabs = [
      { id: "act_and_free", label: "景点+自由" },
      { id: "attraction", label: "纯景点" },
      { id: "free", label: "🧘自由活动" },
      { id: "restaurant", label: "餐厅" },
      { id: "hotel", label: "酒店" }
    ];
    typeTabsEl.innerHTML = catTabs
      .map((ct) => `<button class="filter-chip ${activeCat === ct.id ? "active" : ""}" data-dcat="${ct.id}">${ct.label}</button>`)
      .join("");

    typeTabsEl.querySelectorAll("[data-dcat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        STATE.drawerCat = btn.dataset.dcat;
        renderRightSwapDrawer();
      });
    });

    const attrTabs = [
      { id: "all", label: "全部属性" },
      { id: "concession", label: "老人/学生优待" },
      { id: "indoor", label: "全室内" },
      { id: "puxi", label: "浦西市中心" },
      { id: "pudong", label: "浦东/度假区" }
    ];
    attrFiltersEl.innerHTML = attrTabs
      .map((at) => `<button class="filter-chip ${STATE.drawerAttr === at.id ? "active" : ""}" data-dattr="${at.id}">${at.label}</button>`)
      .join("");

    attrFiltersEl.querySelectorAll("[data-dattr]").forEach((btn) => {
      btn.addEventListener("click", () => {
        STATE.drawerAttr = btn.dataset.dattr;
        renderRightSwapDrawer();
      });
    });

    syncDrawerSearchInput();
    renderDrawerCandidateCards(ctx, currentSup, activeCat);
  }

  function renderDrawerCandidateCards(ctx, currentSup, activeCat) {
    const drawerScrollEl = document.getElementById("drawerScroll");
    const q = STATE.drawerQuery.trim().toLowerCase();

    const curMoney = calcNodeMoney(currentSup, ctx.node, STATE.pax, STATE.channel);
    const curCoord = resolveNodeCoord(currentSup, ctx.prevSup);
    const curLegKm =
      (ctx.prevSup && !currentSup.inheritCoord ? calcRoadKmCoords(ctx.prevSup, curCoord) : 0) +
      (ctx.nextSup && !currentSup.inheritCoord ? calcRoadKmCoords(curCoord, ctx.nextSup) : 0);

    const candidates = Object.values(window.SUPPLIER_POOL)
      .filter((s) => {
        // 如果有搜索关键词且原分类没搜到，仍按当前选定分类过滤；用户也可切分类tab跨类搜
        if (activeCat === "act_and_free") {
          if (s.type !== "attraction" && s.type !== "free") return false;
        } else if (s.type !== activeCat) {
          return false;
        }
        // 属性筛选
        if (STATE.drawerAttr === "concession" && !s.hasConcession) return false;
        if (STATE.drawerAttr === "indoor" && !s.indoor) return false;
        if (STATE.drawerAttr === "puxi" && s.zone !== "puxi") return false;
        if (STATE.drawerAttr === "pudong" && s.zone !== "pudong" && s.zone !== "resort") return false;

        // 实时关键词检索（名称 / 区域 / 标签 / 描述 / 编码）
        if (q) {
          const hay = `${s.name} ${s.area} ${s.code} ${s.desc} ${(s.tags || []).join(" ")}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((s) => {
        const m = calcNodeMoney(s, { ticketVariantId: "std" }, STATE.pax, STATE.channel);
        const legKm = s.inheritCoord
          ? (ctx.prevSup && ctx.nextSup ? calcRoadKmCoords(ctx.prevSup, ctx.nextSup) : 0)
          : (ctx.prevSup ? calcRoadKmCoords(ctx.prevSup, s) : 0) + (ctx.nextSup ? calcRoadKmCoords(s, ctx.nextSup) : 0);
        const kmDiff = Math.round((legKm - curLegKm) * 10) / 10;
        const quoteDiff = m.quote - curMoney.quote;
        return { sup: s, money: m, kmDiff, quoteDiff };
      });

    candidates.sort((a, b) => {
      if (a.sup.id === currentSup.id) return -1;
      if (b.sup.id === currentSup.id) return 1;
      if (STATE.swapSort === "route") return a.kmDiff - b.kmDiff;
      if (STATE.swapSort === "price") return a.quoteDiff - b.quoteDiff;
      return b.quoteDiff - a.quoteDiff;
    });

    if (candidates.length === 0) {
      drawerScrollEl.innerHTML = `
        <div style="padding:26px 14px;text-align:center;color:var(--text-muted);font-size:12.5px;">
          未搜到匹配「<strong>${STATE.drawerQuery}</strong>」的候选点<br/>
          <button class="btn-chip" id="btnResetDrawerFilter" style="margin-top:10px;">清空搜索与筛选条件</button>
        </div>
      `;
      const resetBtn = document.getElementById("btnResetDrawerFilter");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          STATE.drawerQuery = "";
          STATE.drawerAttr = "all";
          syncDrawerSearchInput();
          renderRightSwapDrawer();
        });
      }
      return;
    }

    drawerScrollEl.innerHTML = candidates
      .map((c) => {
        const isCurrent = c.sup.id === currentSup.id;
        const isAlt = ctx.node.altSupplierId === c.sup.id;
        const uq = c.money.unitQuotes;

        const kmBadge = isCurrent
          ? `<span class="delta-badge delta-neutral">当前已选</span>`
          : c.sup.inheritCoord
          ? `<span class="delta-badge delta-save">🧘 0绕路就近自由</span>`
          : c.kmDiff <= -2
          ? `<span class="delta-badge delta-save">🟢 顺路省 ${Math.abs(c.kmDiff)} km</span>`
          : c.kmDiff >= 8
          ? `<span class="delta-badge delta-add">⚠️ 多绕 ${c.kmDiff} km</span>`
          : `<span class="delta-badge delta-neutral">路程 ${c.kmDiff >= 0 ? "+" : ""}${c.kmDiff}km</span>`;

        const priceBadge = isCurrent
          ? `<span class="tabular" style="font-weight:700;">¥${c.money.quote.toLocaleString()}</span>`
          : c.quoteDiff < 0
          ? `<span class="delta-badge delta-save tabular">总价 -¥${Math.abs(c.quoteDiff).toLocaleString()}</span>`
          : c.quoteDiff > 0
          ? `<span class="delta-badge delta-add tabular">总价 +¥${c.quoteDiff.toLocaleString()}</span>`
          : `<span class="delta-badge delta-neutral">¥0 平价替换</span>`;

        return `
          <div class="candidate-card ${isCurrent ? "current-item" : ""}" data-cand-id="${c.sup.id}">
            <div class="cand-top">
              <div class="cand-thumb">${window.HEZHUO_ARTS[c.sup.art] || window.HEZHUO_ARTS.nature}</div>
              <div style="flex:1;min-width:0;">
                <div style="font-weight:700;font-size:12.8px;line-height:1.35;">${c.sup.name}</div>
                <div style="font-size:11px;color:var(--text-muted);margin-top:1px;">${c.sup.area}</div>
                ${c.sup.type === "attraction" ? `
                  <div class="tabular" style="font-size:10.5px;color:var(--brand);font-weight:600;margin-top:2px;">
                    成¥${uq.adult} / 学¥${uq.student} / 老¥${uq.senior} / 童¥${uq.child}
                  </div>
                ` : ""}
                <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:3px;">
                  ${c.sup.tags.slice(0, 2).map((t) => `<span class="mini-tag">${t}</span>`).join("")}
                </div>
              </div>
            </div>
            <div class="cand-metrics">
              ${kmBadge}
              ${priceBadge}
            </div>
            ${!isCurrent ? `
              <div style="display:flex;gap:5px;">
                <button class="btn-primary" style="flex:1;justify-content:center;padding:5px 8px;font-size:11.8px;" data-do-replace="${c.sup.id}">
                  替换为当前站
                </button>
                <button class="btn-chip" style="padding:5px 8px;font-size:11.2px;" data-add-as-second="${c.sup.id}" title="保留原站，将此项直接加为同一半日的第2站">
                  +加为同半日第2站
                </button>
                <button class="btn-chip" style="padding:5px 7px;font-size:11.2px;" data-pin-ab="${c.sup.id}" title="设为客户在线可选的 B 备选方案">
                  ${isAlt ? "✓B备选" : "+B备选"}
                </button>
              </div>
            ` : ""}
          </div>
        `;
      })
      .join("");

    drawerScrollEl.querySelectorAll(".candidate-card").forEach((card) => {
      const cid = card.dataset.candId;
      if (cid === currentSup.id) return;
      card.addEventListener("mouseenter", () => {
        STATE.hoverCandidateId = cid;
        renderMapAndRhythm(calcTripMetrics());
      });
      card.addEventListener("mouseleave", () => {
        STATE.hoverCandidateId = null;
        renderMapAndRhythm(calcTripMetrics());
      });
    });

    drawerScrollEl.querySelectorAll("[data-do-replace]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const newId = btn.dataset.doReplace;
        const oldName = currentSup.name;
        const newSup = window.SUPPLIER_POOL[newId];
        ctx.node.supplierId = newId;
        ctx.node.ticketVariantId = "std";
        ctx.node.customNote = newSup.type === "free" ? newSup.desc : "";
        ctx.node.selectedBranch = "A";
        if (ctx.node.altSupplierId === newId) ctx.node.altSupplierId = null;
        STATE.hoverCandidateId = null;
        STATE.recentlyUpdatedUids = [ctx.node.uid];
        if (window.innerWidth < 1220) STATE.selectedNodeUid = null;
        showToast(`已将「${oldName}」替换为「${newSup.name}」！`);
        renderAll();
      });
    });

    // 直接从右侧抽屉把候选点加为同一半日（如“下午”）的第 2 个行程！
    drawerScrollEl.querySelectorAll("[data-add-as-second]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const addId = btn.dataset.addAsSecond;
        STATE.hoverCandidateId = null;
        addNodeAfter(ctx.dIdx, ctx.nIdx, ctx.node.slot, addId, false);
        if (window.innerWidth < 1220) {
          STATE.selectedNodeUid = null;
          renderAll();
        }
      });
    });

    drawerScrollEl.querySelectorAll("[data-pin-ab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const altId = btn.dataset.pinAb;
        ctx.node.altSupplierId = ctx.node.altSupplierId === altId ? null : altId;
        STATE.recentlyUpdatedUids = [ctx.node.uid];
        showToast(ctx.node.altSupplierId ? "已挂载为客户在线可选的 B 备选方案！" : "已取消 B 备选");
        renderAll();
      });
    });
  }

  // ==================== 一键顺路优排 & AI 副驾 ====================
  function runAutoReplan() {
    const before = calcTripMetrics();
    let changedCount = 0;
    const updatedUids = [];

    STATE.days.forEach((d) => {
      d.nodes.forEach((node) => {
        const sup = getActiveSupplier(node);
        if (sup.id === "rst-hongcheng") {
          node.supplierId = "rst-yuehucui";
          node.selectedBranch = "A";
          changedCount++;
          updatedUids.push(node.uid);
        } else if (sup.id === "htl-qingpu") {
          node.supplierId = "htl-xingcheng";
          node.selectedBranch = "A";
          changedCount++;
          updatedUids.push(node.uid);
        }
      });
    });

    if (changedCount === 0) {
      showToast("🟢 当前全团餐宿已处于顺路最优区间！");
      return;
    }

    const after = calcTripMetrics();
    const savedKm = Math.round((before.totalKm - after.totalKm) * 10) / 10;
    STATE.recentlyUpdatedUids = updatedUids;
    showToast(`⚡ 已按顺路原则优排 ${changedCount} 处餐宿：减少绕路 ${savedKm} km，全团已达全程顺路！`);
    renderAll();
  }

  function runAiCopilot(promptText) {
    const p = promptText.toLowerCase();
    const before = calcTripMetrics();
    const nextDays = deepClone(STATE.days);
    const changedUids = [];
    let title = "";

    if (p.includes("第4天") || p.includes("加1天") || p.includes("加一天") || p.includes("增加")) {
      title = `新增第 ${nextDays.length + 1} 天：豫园古典园林 + 新天地半日自由活动`;
      const nA = nextUid("n");
      const nB = nextUid("n");
      const nC = nextUid("n");
      nextDays.push({
        id: nextUid("day"),
        title: "江南古韵 · 豫园城隍庙与新天地自由漫步",
        nodes: [
          { uid: nA, slot: "上午", supplierId: "att-yuyuan", ticketVariantId: "std", customNote: "", altSupplierId: null, selectedBranch: "A" },
          { uid: nB, slot: "中午", supplierId: "rst-yuehucui", ticketVariantId: "std", customNote: "", altSupplierId: null, selectedBranch: "A" },
          { uid: nC, slot: "下午", supplierId: "free-xintiandi", ticketVariantId: "std", customNote: "新天地石库门街区半日自由活动（返程集合前休整）", altSupplierId: null, selectedBranch: "A" }
        ]
      });
      changedUids.push(nA, nB, nC);
    } else if (p.includes("双场馆") || p.includes("室内") || p.includes("雨")) {
      title = "Day 1 下午排入全室内双场馆（科技馆 + 上博东馆）";
      nextDays[0].nodes.forEach((n) => {
        if (n.slot === "下午" && n.supplierId === "att-map") {
          n.supplierId = "att-scitech";
          changedUids.push(n.uid);
        } else if (n.slot === "下午" && n.supplierId.startsWith("free-")) {
          n.supplierId = "att-shmuseum";
          n.customNote = "";
          changedUids.push(n.uid);
        }
      });
    } else if (p.includes("老人") || p.includes("学生") || p.includes("免票") || p.includes("优待")) {
      title = "适配老人+学生团：优选免票/半价场馆并顺路排餐";
      nextDays.forEach((d) => {
        d.nodes.forEach((n) => {
          if (n.supplierId === "att-map") {
            n.supplierId = "att-yuyuan";
            changedUids.push(n.uid);
          }
          if (n.supplierId === "rst-hongcheng") {
            n.supplierId = "rst-yuehucui";
            changedUids.push(n.uid);
          }
        });
      });
    } else if (p.includes("自由")) {
      title = "将最后一日下午调整为弹性半日自由活动";
      const lastD = nextDays[nextDays.length - 1];
      lastD.nodes.forEach((n) => {
        if (n.slot === "下午") {
          n.supplierId = "free-nanjing";
          n.customNote = "返程前南京路老字号伴手礼自由选购（0门票）";
          changedUids.push(n.uid);
        }
      });
    } else if (p.includes("游船") || p.includes("夜游")) {
      title = "外滩夜游升级为十六铺浦江精华游船（含老人/儿童优待船票）";
      nextDays[0].nodes.forEach((n) => {
        if (n.supplierId === "att-bund" || n.slot === "夜游") {
          n.supplierId = "att-cruise";
          changedUids.push(n.uid);
        }
      });
    } else {
      title = `按指令「${promptText}」顺路优化餐宿与动线`;
      nextDays[0].nodes.forEach((n) => {
        if (n.supplierId === "rst-hongcheng") {
          n.supplierId = "rst-yuehucui";
          changedUids.push(n.uid);
        }
      });
    }

    const after = calcTripMetrics(nextDays);
    const diffQuote = after.totalQuote - before.totalQuote;
    const diffKm = Math.round((after.totalKm - before.totalKm) * 10) / 10;

    STATE.stagedAiProposal = {
      title,
      nextDays,
      changedUids,
      summary: `总天数 ${after.numDays} 天 · 总报价 ${diffQuote >= 0 ? `+¥${diffQuote.toLocaleString()}` : `-¥${Math.abs(diffQuote).toLocaleString()}`}（新总价 ¥${after.totalQuote.toLocaleString()}，毛利率 ${after.marginPct}%）· 车程变化 ${diffKm >= 0 ? `+${diffKm}` : diffKm} km。`
    };
    renderAll();
  }

  // ==================== 弹窗：四类票种明细 / 分享权限 / 原系统对接 ====================
  function openBreakdownModal(metrics) {
    const showSecrets = STATE.mode === "dispatcher" && !STATE.hideSecrets;
    const p = STATE.pax;
    const modal = document.getElementById("genericModal");
    document.getElementById("modalTitle").textContent = `📊 费用构成与四类票种核算（成${p.adult}·学${p.student}·老${p.senior}·童${p.child}，共${metrics.numDays}天）`;

    const rows = Object.values(metrics.categoryTotals)
      .map((cat) => `
        <tr>
          <td><strong>${cat.label}</strong></td>
          ${showSecrets ? `<td class="tabular">¥${cat.cost.toLocaleString()}</td>` : ""}
          <td class="tabular" style="font-weight:700;color:var(--brand);">¥${cat.quote.toLocaleString()}</td>
        </tr>
      `)
      .join("");

    document.getElementById("modalBody").innerHTML = `
      <div style="padding:9px 12px;border-radius:8px;background:var(--good-soft);color:var(--good);font-size:12px;font-weight:600;">
        🎟️ 四类人群门票自动优待：相比全员按成人全价核算，本团学生票、敬老优待/免票及儿童票共为您节省 <strong>¥${metrics.concessionSaved.toLocaleString()}</strong>
      </div>
      <table class="price-table">
        <thead>
          <tr>
            <th>费用模块</th>
            ${showSecrets ? `<th>内部核算成本</th>` : ""}
            <th>对客报价小计</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
          ${metrics.tierDiscountQuote > 0 ? `
            <tr>
              <td><span class="status-dot status-good">🎉 满30人团体阶梯规则减免</span></td>
              ${showSecrets ? `<td class="tabular">-¥${(metrics.totalPeople * 18).toLocaleString()}</td>` : ""}
              <td class="tabular" style="color:var(--good);font-weight:700;">-¥${metrics.tierDiscountQuote.toLocaleString()}</td>
            </tr>
          ` : ""}
          <tr style="background:var(--brand-soft);">
            <td><strong>总计（综合均价 ¥${metrics.perPerson.toLocaleString()}/人）</strong></td>
            ${showSecrets ? `<td class="tabular"><strong>¥${metrics.totalCost.toLocaleString()}</strong></td>` : ""}
            <td class="tabular" style="font-size:16px;font-weight:800;color:var(--brand);">¥${metrics.totalQuote.toLocaleString()}</td>
          </tr>
        </tbody>
      </table>
    `;
    document.getElementById("modalFooter").innerHTML = `<button class="btn-primary" onclick="document.getElementById('genericModal').classList.remove('open')">关闭</button>`;
    modal.classList.add("open");
  }

  function openShareConfigModal() {
    const modal = document.getElementById("genericModal");
    document.getElementById("modalTitle").textContent = "🔗 发布客户线上实时 HTML · 交互权限开关";
    document.getElementById("modalBody").innerHTML = `
      <label class="switch-row">
        <div>
          <div style="font-weight:700;">1. 允许客户在线调整「成人/学生/老人/儿童」人数实时试算</div>
          <div style="font-size:11.5px;color:var(--text-muted);">自动按各景点老人/学生优待票规则与30人阶梯价实时跳价</div>
        </div>
        <input type="checkbox" id="chkSlider" ${STATE.clientPerms.allowHeadcountSlider ? "checked" : ""} style="width:18px;height:18px;accent-color:var(--brand);" />
      </label>
      <label class="switch-row">
        <div>
          <div style="font-weight:700;">2. 允许客户在线切换预设的 A/B 备选酒店与餐标</div>
          <div style="font-size:11.5px;color:var(--text-muted);">给选择题不给填空题，既高透明又不泄露单项底牌</div>
        </div>
        <input type="checkbox" id="chkAb" ${STATE.clientPerms.allowAbSwitch ? "checked" : ""} style="width:18px;height:18px;accent-color:var(--brand);" />
      </label>
      <label class="switch-row">
        <div>
          <div style="font-weight:700;">3. 对客户展示分项费用与四类单价明细</div>
          <div style="font-size:11.5px;color:var(--text-muted);">关闭时仅展示打包总价；公对公研学或老年团需要明细时可开启</div>
        </div>
        <input type="checkbox" id="chkBreak" ${STATE.clientPerms.showBreakdown ? "checked" : ""} style="width:18px;height:18px;accent-color:var(--brand);" />
      </label>
    `;
    document.getElementById("modalFooter").innerHTML = `
      <button class="btn-chip" onclick="document.getElementById('genericModal').classList.remove('open')">取消</button>
      <button class="btn-primary" id="btnSaveShareGoClient">保存并体验「客户实时HTML视图」 →</button>
    `;
    document.getElementById("btnSaveShareGoClient").addEventListener("click", () => {
      STATE.clientPerms.allowHeadcountSlider = document.getElementById("chkSlider").checked;
      STATE.clientPerms.allowAbSwitch = document.getElementById("chkAb").checked;
      STATE.clientPerms.showBreakdown = document.getElementById("chkBreak").checked;
      modal.classList.remove("open");
      STATE.mode = "client";
      showToast("🔗 已切换至客户线上实时 HTML 视图！");
      renderAll();
    });
    modal.classList.add("open");
  }

  function openSystemBridgeModal() {
    const metrics = calcTripMetrics();
    const modal = document.getElementById("genericModal");
    document.getElementById("modalTitle").textContent = "🔌 与 www.hezhuoai.com 原系统数据快照映射";

    const payload = {
      quotation_code: "AXLXS-20261204-0001",
      days_count: metrics.numDays,
      channel: STATE.channel,
      pax_breakdown: STATE.pax,
      concession_saved_cny: metrics.concessionSaved,
      financial_snapshot: {
        total_cost: metrics.totalCost,
        total_quote: metrics.totalQuote,
        gross_margin_pct: metrics.marginPct
      },
      days: STATE.days.map((d, idx) => ({
        day: idx + 1,
        title: d.title,
        items: d.nodes.map((n) => {
          const s = getActiveSupplier(n);
          return {
            slot: n.slot,
            type: s.type,
            code: s.code,
            name: s.name,
            ticket_variant: n.ticketVariantId || "std",
            note: n.customNote || undefined
          };
        })
      }))
    };

    document.getElementById("modalBody").innerHTML = `
      <div style="font-size:12.5px;color:var(--text-secondary);line-height:1.6;">
        天数增减、半日双站/自由活动及「成人/学生/老人/儿童」四类票种均已对齐 <code>hezhuoai.com</code> 现有的预约详情与三价票务结构，定稿后可一键写回进入签约、导游派单与团账：
      </div>
      <div class="code-block">${JSON.stringify(payload, null, 2)}</div>
    `;
    document.getElementById("modalFooter").innerHTML = `
      <button class="btn-chip" onclick="document.getElementById('genericModal').classList.remove('open')">关闭</button>
      <button class="btn-primary" id="btnSimulateWriteback">⚡ 模拟回写至 hezhuoai.com 原系统</button>
    `;
    document.getElementById("btnSimulateWriteback").addEventListener("click", () => {
      modal.classList.remove("open");
      showToast("✅ 已将当前多日行程与四类客群票价快照同步至原系统！");
    });
    modal.classList.add("open");
  }

  function renderAll() {
    const metrics = calcTripMetrics();
    renderTopAndHud(metrics);
    renderMapAndRhythm(metrics);
    renderTimeline(metrics);
    renderBottomDock(metrics);
    renderRightSwapDrawer();
  }

  function initGlobalBindings() {
    document.querySelectorAll(".mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        STATE.mode = btn.dataset.mode;
        STATE.hoverCandidateId = null;
        renderAll();
      });
    });

    document.querySelectorAll(".theme-dot").forEach((dot) => {
      dot.addEventListener("click", () => {
        STATE.theme = dot.dataset.theme;
        renderAll();
      });
    });

    document.getElementById("btnHideSecrets").addEventListener("click", () => {
      STATE.hideSecrets = !STATE.hideSecrets;
      renderAll();
    });

    document.getElementById("btnMobileSim").addEventListener("click", () => {
      STATE.mobileSim = !STATE.mobileSim;
      renderAll();
    });

    document.getElementById("btnShareConfig").addEventListener("click", openShareConfigModal);
    document.getElementById("btnBridgeApi").addEventListener("click", openSystemBridgeModal);
    document.getElementById("btnCloseDrawer").addEventListener("click", () => {
      STATE.selectedNodeUid = null;
      STATE.hoverCandidateId = null;
      renderAll();
    });

    // 右侧抽屉实时搜索框（独立更新候选卡片，不重绘输入框以完美兼容中文输入法 IME！）
    const searchInput = document.getElementById("drawerSearchInput");
    const clearBtn = document.getElementById("btnClearSearch");
    searchInput.addEventListener("input", () => {
      STATE.drawerQuery = searchInput.value;
      clearBtn.style.display = STATE.drawerQuery ? "inline-block" : "none";
      const ctx = STATE.selectedNodeUid ? findNodeContext(STATE.selectedNodeUid) : null;
      if (ctx) {
        const currentSup = getActiveSupplier(ctx.node);
        const activeCat = STATE.drawerCat === "auto"
          ? (currentSup.type === "attraction" || currentSup.type === "free" ? "act_and_free" : currentSup.type)
          : STATE.drawerCat;
        renderDrawerCandidateCards(ctx, currentSup, activeCat);
      }
    });

    clearBtn.addEventListener("click", () => {
      STATE.drawerQuery = "";
      searchInput.value = "";
      clearBtn.style.display = "none";
      searchInput.focus();
      renderRightSwapDrawer();
    });

    document.getElementById("genericModal").addEventListener("click", (e) => {
      if (e.target.id === "genericModal") e.target.classList.remove("open");
    });
  }

  window.addEventListener("DOMContentLoaded", () => {
    initGlobalBindings();
    renderAll();
  });
})();

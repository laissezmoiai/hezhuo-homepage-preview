/**
 * 和琢 · 智能旅行调度系统 — 旗舰空间界面交互控制器 (v3)
 * 职责：
 * 1. 启动 WebGL2 四通道 HDR 物理渲染巨幕并与「破晓金峦 / 暮色霞蔚 / 星河夜航」天光预设联动
 * 2. 首屏直登舱「账号登录 / 注册机构」丝滑切换
 * 3. 下拉区卡片鼠标跟随径向鎏金聚光灯（Spotlight）与渐进式入场
 */

(function () {
  'use strict';

  // 1. 启动 WebGL2 多通道 FBO 物理渲染引擎
  const engine = window.HezhuoWebGL2Engine ? window.HezhuoWebGL2Engine.init() : null;

  // 2. 物理天光预设切换（驱动二阶弹簧天体高度角与体积云散射）
  const skyBtns = Array.from(document.querySelectorAll('[data-sky-preset]'));
  function selectSkyPreset(preset) {
    skyBtns.forEach((btn) => {
      const active = btn.getAttribute('data-sky-preset') === preset;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    if (engine) {
      engine.setSkyPreset(preset);
    }
  }

  skyBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectSkyPreset(btn.getAttribute('data-sky-preset'));
    });
  });

  // 3. 悬浮顶栏滚动收束
  const topbar = document.getElementById('siteTopbar');
  function syncTopbar() {
    if (!topbar) return;
    topbar.classList.toggle('is-scrolled', (window.scrollY || window.pageYOffset) > 20);
  }
  window.addEventListener('scroll', syncTopbar, { passive: true });
  syncTopbar();

  // 4. 首屏空间玻璃登录舱 Tab 切换
  const modeBtns = Array.from(document.querySelectorAll('[data-mode-tab]'));
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const authHeading = document.getElementById('authHeading');
  const authSubheading = document.getElementById('authSubheading');
  const authFeedback = document.getElementById('authFeedback');

  function switchAuthMode(mode, shouldFocus) {
    const isReg = mode === 'register';
    modeBtns.forEach((btn) => {
      const active = btn.getAttribute('data-mode-tab') === mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    if (authHeading && authSubheading) {
      authHeading.textContent = isReg ? '注册旅游机构' : '登录工作台';
      authSubheading.textContent = isReg
        ? '开通您的机构专属管理后台与协同空间'
        : '输入旅游机构账号，开启今日调度作业';
    }

    if (loginForm && registerForm) {
      loginForm.style.display = isReg ? 'none' : 'block';
      registerForm.style.display = isReg ? 'block' : 'none';
    }

    if (authFeedback) authFeedback.style.display = 'none';

    if (shouldFocus) {
      const el = document.getElementById(isReg ? 'regOrg' : 'loginUser');
      if (el) el.focus();
    }
  }

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      switchAuthMode(btn.getAttribute('data-mode-tab'), true);
    });
  });

  const jumpBtn = document.getElementById('jumpToRegisterBtn');
  if (jumpBtn) {
    jumpBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => switchAuthMode('register', true), 420);
    });
  }

  function showFeedback(msg) {
    if (!authFeedback) return;
    authFeedback.textContent = msg;
    authFeedback.style.display = 'block';
  }

  const loginSubmitBtn = document.getElementById('loginSubmitBtn');
  const regSubmitBtn = document.getElementById('regSubmitBtn');
  if (loginSubmitBtn) {
    loginSubmitBtn.addEventListener('click', () => {
      showFeedback('✓ 预览就绪：合入线上工程后直连机构认证接口进入 /workspace');
    });
  }
  if (regSubmitBtn) {
    regSubmitBtn.addEventListener('click', () => {
      showFeedback('✓ 预览就绪：合入线上工程后直连机构注册接口初始化工作台');
    });
  }

  // 5. 卡片鼠标跟随径向鎏金聚光灯 (Spotlight)
  const spotlightCards = Array.from(document.querySelectorAll('.spotlight-card'));
  spotlightCards.forEach((card) => {
    card.addEventListener(
      'pointermove',
      (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        card.style.setProperty('--my', `${e.clientY - rect.top}px`);
      },
      { passive: true }
    );
  });

  // 6. 渐进式防白屏滚动显现
  document.body.classList.add('js-ready');
  const reveals = Array.from(document.querySelectorAll('[data-reveal]'));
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
      { threshold: 0.1 }
    );
    reveals.forEach((el, idx) => {
      el.style.transitionDelay = `${(idx % 2) * 75}ms`;
      io.observe(el);
    });
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  // 7. URL 快照参数 (?__sky=dawn|dusk|night & ?__fixture=register)
  const params = new URLSearchParams(window.location.search);
  const skyParam = params.get('__sky');
  if (skyParam) selectSkyPreset(skyParam);
  if (params.get('__fixture') === 'register') switchAuthMode('register', false);
})();

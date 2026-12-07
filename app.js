/**
 * 和琢 · 智能旅行调度系统 (www.hezhuoai.com) — 舒展直登版交互与静谧动效引擎 (v2)
 * 设计重点：
 * 1. 首屏无干扰直达登录/注册，零弹窗阻塞
 * 2. 极简柔和的山野等高线流转 Canvas（低对比度、耐看、不刺眼）
 * 3. 协同轨道微状态呼吸提示
 * 4. 明暗主题语义切换 + 渐进式防白屏滚动入场
 */

(function () {
  'use strict';

  // ==================== 1. 顶栏轻毛玻璃滚动状态 ====================
  const topbar = document.getElementById('siteTopbar');
  function onScroll() {
    if (!topbar) return;
    topbar.classList.toggle('is-scrolled', (window.scrollY || window.pageYOffset) > 16);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ==================== 2. 明暗主题切换（山野晨光 / 深林夜航） ====================
  const root = document.documentElement;
  const themeBtn = document.getElementById('themeToggleBtn');
  const iconSun = document.getElementById('iconSun');
  const iconMoon = document.getElementById('iconMoon');

  function setTheme(theme) {
    root.setAttribute('data-theme', theme);
    const isNight = theme === 'night';
    if (iconSun && iconMoon) {
      iconSun.style.display = isNight ? 'block' : 'none';
      iconMoon.style.display = isNight ? 'none' : 'block';
    }
  }

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      setTheme(root.getAttribute('data-theme') === 'night' ? 'forest' : 'night');
    });
  }

  // ==================== 3. 首屏右侧「账号登录 / 注册机构」平滑切换 ====================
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
        ? '开通您的机构管理后台与团队协同空间'
        : '输入旅游机构账号，进入今日调度作业';
    }

    if (loginForm && registerForm) {
      loginForm.style.display = isReg ? 'none' : 'block';
      registerForm.style.display = isReg ? 'block' : 'none';
    }

    if (authFeedback) {
      authFeedback.style.display = 'none';
    }

    if (shouldFocus) {
      const targetInput = document.getElementById(isReg ? 'regOrg' : 'loginUser');
      if (targetInput) targetInput.focus();
    }
  }

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      switchAuthMode(btn.getAttribute('data-mode-tab'), true);
    });
  });

  const jumpToRegisterBtn = document.getElementById('jumpToRegisterBtn');
  if (jumpToRegisterBtn) {
    jumpToRegisterBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => switchAuthMode('register', true), 420);
    });
  }

  const loginSubmitBtn = document.getElementById('loginSubmitBtn');
  const regSubmitBtn = document.getElementById('regSubmitBtn');
  function showFeedback(text) {
    if (!authFeedback) return;
    authFeedback.textContent = text;
    authFeedback.style.display = 'block';
  }
  if (loginSubmitBtn) {
    loginSubmitBtn.addEventListener('click', () => {
      showFeedback('✓ 预览演示：接入正式环境后直接验证账号并进入 /workspace 工作台');
    });
  }
  if (regSubmitBtn) {
    regSubmitBtn.addEventListener('click', () => {
      showFeedback('✓ 预览演示：接入正式环境后提交机构注册并初始化管理后台');
    });
  }

  // ==================== 4. 左栏协同轨道轻提示轮换（克制呼吸感） ====================
  const whisperEl = document.getElementById('liveStageWhisper');
  const WHISPERS = [
    '● 行程进度与派单同步',
    '● 车酒餐景共享资源随时调用',
    '● 导游微信小程序实时接单',
    '● 团队权限与单团账目清晰归档'
  ];
  let wIdx = 0;
  if (whisperEl) {
    setInterval(() => {
      whisperEl.style.opacity = '0.25';
      setTimeout(() => {
        wIdx = (wIdx + 1) % WHISPERS.length;
        whisperEl.textContent = WHISPERS[wIdx];
        whisperEl.style.opacity = '1';
      }, 260);
    }, 4200);
  }

  // ==================== 5. 极简舒缓等高线背景 Canvas（低干扰日常耐看型） ====================
  const canvas = document.getElementById('ambientCanvas');
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    let w = 0;
    let h = 0;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.parentElement.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function draw(u) {
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);
      const isNight = root.getAttribute('data-theme') === 'night';
      ctx.strokeStyle = isNight ? 'rgba(88, 184, 138, 0.075)' : 'rgba(43, 91, 68, 0.055)';
      ctx.lineWidth = 1.15;

      // 仅绘 4 条开阔舒缓的等高曲线，留出充足空气感
      for (let i = 0; i < 4; i++) {
        const baseY = h * (0.2 + i * 0.2);
        const phase = u * 0.22 + i * 1.1;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 32) {
          const y =
            baseY +
            Math.sin(x * 0.0032 + phase) * (22 + i * 4) +
            Math.cos(x * 0.0068 - u * 0.14 + i) * 10;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }

    resize();
    window.addEventListener('resize', resize);

    if (reduced) {
      draw(1.0);
    } else {
      const start = performance.now();
      const loop = (now) => {
        draw((now - start) / 1000);
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
  }

  // ==================== 6. 防白屏渐进式 Scroll Reveal ====================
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
      el.style.transitionDelay = `${(idx % 2) * 70}ms`;
      io.observe(el);
    });
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  // URL 快照参数支持 (?__fixture=night | ?__fixture=register)
  const params = new URLSearchParams(window.location.search);
  const fx = params.get('__fixture');
  if (fx === 'night') setTheme('night');
  if (fx === 'register') switchAuthMode('register', false);
})();

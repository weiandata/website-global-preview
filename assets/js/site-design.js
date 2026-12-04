(() => {
  const rawLang = (document.documentElement.lang || 'en').toLowerCase();
  const lang = rawLang.startsWith('zh') ? 'zh' : rawLang.startsWith('de') ? 'de' : 'en';
  const english = lang === 'en';
  const tr3 = (enText, zhText, deText) => (lang === 'zh' ? zhText : lang === 'de' ? deText : enText);

  function updateDraft(section) {
    if (!section) return;
    const topicEl = section.querySelector('.wd-topic');
    const mailEl = section.querySelector('.wd-mail');
    if (!topicEl || !mailEl) return;
    const topic = topicEl.value;
    const subject = tr3('Project enquiry — ' + topic, '项目咨询 · ' + topic, 'Projektanfrage — ' + topic);
    const body = tr3(
      'Our project goal:\n\nAvailable materials:\n\nPreferred timeline:\n',
      '项目目标：\n\n已有资料：\n\n期望时间：\n',
      'Projektziel:\n\nVorhandene Unterlagen:\n\nGewünschter Zeitplan:\n'
    );
    mailEl.href =
      'mailto:contact@weiandata.com?subject=' +
      encodeURIComponent(subject) +
      '&body=' +
      encodeURIComponent(body);
  }

  document.querySelectorAll('.wd-contact').forEach(updateDraft);
  document.addEventListener('change', event => {
    if (event.target.matches('.wd-topic')) {
      updateDraft(event.target.closest('.wd-contact'));
    }
  });
  document.addEventListener('click', event => {
    const draft = event.target.closest('.wd-mail');
    if (draft) updateDraft(draft.closest('.wd-contact'));

    const copyBtn = event.target.closest('.wd-copy-email');
    if (copyBtn) {
      const email = copyBtn.getAttribute('data-email') || 'contact@weiandata.com';
      const done = (copied = true) => {
        if (!copyBtn.dataset.origLabel) copyBtn.dataset.origLabel = copyBtn.textContent;
        copyBtn.textContent = copied
          ? tr3('Copied ✓', '已复制 ✓', 'Kopiert ✓')
          : tr3('Select the address to copy', '请选中邮箱地址复制', 'Adresse zum Kopieren auswählen');
        clearTimeout(copyBtn._copyTimer);
        copyBtn._copyTimer = setTimeout(() => {
          copyBtn.textContent = copyBtn.dataset.origLabel;
        }, 1800);
      };
      const fallbackCopy = () => {
        const ta = document.createElement('textarea');
        ta.value = email;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
          done(document.execCommand('copy'));
        } catch {
          done(false);
        } finally {
          ta.remove();
          copyBtn.focus({ preventScroll: true });
        }
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(email).then(() => done(), fallbackCopy);
      } else {
        fallbackCopy();
      }
    }

    document.querySelectorAll('.wd-menu[open]').forEach(menu => {
      if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false;
    });
  });
  document.addEventListener('keydown', event => {
    const menu = document.querySelector('.wd-menu[open]');
    if (menu && event.key === 'Escape') {
      menu.open = false;
      const summary = menu.querySelector('summary');
      if (summary) summary.focus();
    }
  });

  // Keep the visitor on the contact section while inspecting the QR code.
  document.addEventListener('click', event => {
    const link = event.target.closest('a.wd-wecom-qr');
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const dialog = document.createElement('dialog');
    if (!dialog.showModal) return;
    event.preventDefault();
    dialog.className = 'wd-qr-dialog';
    dialog.setAttribute('aria-labelledby', 'wd-qr-title');
    const heading = document.createElement('h2');
    heading.id = 'wd-qr-title';
    heading.textContent = tr3('Scan to connect on WeCom', '扫码添加企业微信', 'QR-Code für WeCom scannen');
    const image = document.createElement('img');
    image.src = link.href;
    image.alt = link.querySelector('img').alt;
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = tr3('Close', '关闭', 'Schließen');
    close.autofocus = true;
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
      dialog.remove();
      link.focus({preventScroll: true});
    });
    dialog.append(heading, image, close);
    document.body.append(dialog);
    dialog.showModal();
  });

  // Motion Plan 3: Floating Pill Navbar
  const mast = document.querySelector('.wd-mast');

  function onScrollEffects() {
    const y = window.scrollY || window.pageYOffset || 0;
    if (mast) mast.classList.toggle('is-floating', y > 48);
  }
  window.addEventListener('scroll', onScrollEffects, { passive: true });
  onScrollEffects();

  // Interactive 4-in-1 Platform Switcher + Sliding Tab Underline
  const tabButtons = document.querySelectorAll('[data-wd-tab]');
  const tabPanels = document.querySelectorAll('[data-wd-panel]');
  const tabLine = document.querySelector('.wd-tab-line');
  let drawChartFn = null;

  function syncTabLine(activeBtn) {
    if (!tabLine || !activeBtn) return;
    tabLine.style.width = activeBtn.offsetWidth + 'px';
    tabLine.style.transform = 'translateX(' + activeBtn.offsetLeft + 'px)';
  }

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-wd-tab');
      tabButtons.forEach(b => b.setAttribute('aria-selected', b === btn ? 'true' : 'false'));
      syncTabLine(btn);
      tabPanels.forEach(panel => {
        panel.hidden = panel.getAttribute('data-wd-panel') !== target;
      });
      if (target === 'irt' && typeof drawChartFn === 'function') {
        requestAnimationFrame(drawChartFn);
      }
    });
  });

  if (tabButtons.length) {
    syncTabLine(document.querySelector('[data-wd-tab][aria-selected="true"]') || tabButtons[0]);
    window.addEventListener('resize', () => {
      const active = document.querySelector('[data-wd-tab][aria-selected="true"]');
      if (active) syncTabLine(active);
    });
  }

  // Panel 2: CRAN Pipeline Switcher
  const cranButtons = document.querySelectorAll('[data-wd-cran]');
  const cranTitle = document.getElementById('wd-cran-title');
  const cranSub = document.getElementById('wd-cran-sub');
  const cranCode = document.getElementById('wd-cran-code');
  const cranLink = document.getElementById('wd-cran-link');

  cranButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      cranButtons.forEach(b => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
      if (cranTitle) cranTitle.textContent = btn.getAttribute('data-title') || '';
      if (cranSub) cranSub.textContent = btn.getAttribute('data-sub') || '';
      if (cranCode) cranCode.textContent = btn.getAttribute('data-code') || '';
      if (cranLink && btn.getAttribute('data-href')) {
        cranLink.setAttribute('href', btn.getAttribute('data-href'));
      }
    });
  });

  // Panel 3: Education AI Role Switcher
  const roleButtons = document.querySelectorAll('[data-wd-role]');
  const roleQ = document.getElementById('wd-role-q');
  const roleA = document.getElementById('wd-role-a');

  roleButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      roleButtons.forEach(b => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
      if (roleQ) roleQ.textContent = btn.getAttribute('data-q') || '';
      if (roleA) roleA.textContent = btn.getAttribute('data-a') || '';
    });
  });

  // Panel 4: Enterprise AI Skills Filter
  const skillButtons = document.querySelectorAll('[data-wd-skill-cat]');
  const skillItems = document.querySelectorAll('[data-wd-skill-item]');

  skillButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-wd-skill-cat');
      skillButtons.forEach(b => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
      skillItems.forEach(item => {
        const itemCat = item.getAttribute('data-wd-skill-item');
        item.hidden = cat !== 'all' && itemCat !== cat;
      });
    });
  });

  // Dual-Parameter IRT Canvas (ICC + IIF + Interactive Crosshair Probe)
  const canvas = document.getElementById('irt-chart');
  if (!canvas) return;
  const chartStage = canvas.parentElement;
  const probeTip = document.getElementById('irt-probe-tip');
  const sliderB = document.getElementById('difficulty');
  const sliderA = document.getElementById('discrimination');
  let hoverTheta = null;

  function draw() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;

    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const ctx = canvas.getContext('2d');
    ctx.scale(ratio, ratio);

    const b = sliderB ? Number(sliderB.value) : 0;
    const a = sliderA ? Number(sliderA.value) : 1.3;
    const padL = 38;
    const padR = 16;
    const padT = 14;
    const padB = 26;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const x = t => padL + plotW * (t + 3) / 6;
    const y = p => padT + plotH * (1 - p);
    const probability = t => 1 / (1 + Math.exp(-a * (t - b)));
    const info = t => {
      const p = probability(t);
      return a * a * p * (1 - p);
    };

    ctx.clearRect(0, 0, width, height);
    ctx.font = '11px ui-monospace, Menlo, sans-serif';
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#d1d9e5';
    ctx.lineWidth = 1;

    for (let i = 0; i <= 4; i++) {
      const p = i / 4;
      ctx.beginPath();
      ctx.moveTo(padL, y(p));
      ctx.lineTo(width - padR, y(p));
      ctx.stroke();
      ctx.fillText(i * 25 + '%', 2, y(p) + 4);
    }

    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x(i), padT);
      ctx.lineTo(x(i), height - padB);
      ctx.stroke();
      ctx.fillText(String(i), x(i) - 4, height - 7);
    }

    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, height - padB);
    ctx.lineTo(width - padR, height - padB);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // IIF dashed curve (scaled against theoretical 2PL peak at a=2.5 -> 1.5625)
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const t = i / 20 - 3;
      const val = Math.min(info(t) / 1.5625, 1);
      const px = x(t);
      const py = y(val);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = '#9a3412';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Primary ICC gradient curve
    const grad = ctx.createLinearGradient(padL, 0, width - padR, 0);
    grad.addColorStop(0, '#2563EB');
    grad.addColorStop(1, '#4338CA');

    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const t = i / 20 - 3;
      const px = x(t);
      const py = y(probability(t));
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = grad;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Hover Crosshair Probe or default θ = 0 marker
    if (hoverTheta !== null) {
      const hx = x(hoverTheta);
      const hp = probability(hoverTheta);
      const hi = info(hoverTheta);
      ctx.save();
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(hx, padT);
      ctx.lineTo(hx, height - padB);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(hx, y(hp), 6, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#2563EB';
      ctx.stroke();
      ctx.restore();
      if (probeTip) {
        probeTip.textContent =
          'θ = ' + hoverTheta.toFixed(2) + ' | P = ' + Math.round(hp * 100) + '% | I = ' + hi.toFixed(2);
      }
    } else {
      ctx.beginPath();
      ctx.arc(x(0), y(probability(0)), 5, 0, Math.PI * 2);
      ctx.fillStyle = '#2563EB';
      ctx.fill();
    }

    const bOut = document.getElementById('difficulty-value');
    if (bOut) bOut.value = b.toFixed(1);
    const aOut = document.getElementById('discrimination-value');
    if (aOut) aOut.value = a.toFixed(1);

    const p0 = Math.round(100 * probability(0)) + '%';
    const p1 = Math.round(100 * probability(1)) + '%';
    const r0 = document.getElementById('irt-readout');
    const r1 = document.getElementById('irt-readout-1');
    if (r0) {
      r0.textContent = r1
        ? p0
        : tr3('At θ = 0, probability correct: ' + p0, '能力 θ = 0 时，答对概率为 ' + p0, 'Bei θ = 0 beträgt die Lösungswahrscheinlichkeit ' + p0);
    }
    if (r1) r1.textContent = p1;
  }

  if (chartStage) {
    chartStage.addEventListener('pointermove', event => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width) return;
      const relX = event.clientX - rect.left;
      const padL = 38;
      const padR = 16;
      const plotW = rect.width - padL - padR;
      if (plotW <= 0) return;
      hoverTheta = Math.min(Math.max(((relX - padL) / plotW) * 6 - 3, -3), 3);
      if (probeTip) probeTip.classList.add('is-active');
      draw();
    });
    chartStage.addEventListener('pointerleave', () => {
      hoverTheta = null;
      if (probeTip) probeTip.classList.remove('is-active');
      draw();
    });
  }

  drawChartFn = draw;
  if (sliderB) sliderB.addEventListener('input', draw);
  if (sliderA) sliderA.addEventListener('input', draw);
  if (window.ResizeObserver) new ResizeObserver(draw).observe(chartStage);
  else window.addEventListener('resize', draw);
  draw();
})();

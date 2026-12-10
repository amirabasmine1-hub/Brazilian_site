/* Componentes de interface reutilizáveis (toasts, modais, gráficos, calendário, partículas, tema). */
(function (EB) {
  const { esc, $, $$, icon, store } = EB.u;
  const reduce = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ----- Selos ----- */
  const badgeBackend = () => '<span class="badge-gold" title="Esta função precisa do servidor conectado">REQUER BACKEND / HOSPEDAGEM</span>';
  const badgeDemo = () => '<span class="badge-demo">Dados de demonstração</span>';
  const demoTags = (demo) => demo ? `${badgeBackend()} ${badgeDemo()}` : '';

  /* ----- Toasts ----- */
  function toast(msg, type = 'ok', ms = 4200) {
    const root = $('#toasts');
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.setAttribute('role', type === 'err' ? 'alert' : 'status');
    el.innerHTML = icon(type === 'err' ? 'alert' : type === 'gold' ? 'star' : 'check') + `<div>${esc(msg)}</div>`;
    root.appendChild(el);
    while (root.children.length > 4) root.firstChild.remove();
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, ms);
  }

  /* ----- Modais ----- */
  let lastFocus = null;
  function mount(html, bgClass, innerClass) {
    const root = $('#overlay-root');
    lastFocus = document.activeElement;
    const bg = document.createElement('div');
    bg.className = bgClass;
    bg.innerHTML = html;
    root.appendChild(bg);
    const close = () => { bg.remove(); document.removeEventListener('keydown', onKey, true); if (lastFocus && lastFocus.focus) lastFocus.focus(); };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    document.addEventListener('keydown', onKey, true);
    bg.addEventListener('mousedown', (e) => { if (e.target === bg) close(); });
    return { el: bg, close };
  }
  function modal({ title, body = '', actions = [], wide = false }) {
    const m = mount(`<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><h3>${esc(title)}</h3><div class="mbody">${body}</div><div class="actions"></div></div>`, 'modal-bg');
    const bar = $('.actions', m.el);
    actions.forEach((a) => {
      const b = document.createElement('button');
      b.className = 'btn ' + (a.cls || '');
      b.innerHTML = esc(a.label);
      b.addEventListener('click', async () => { const keep = a.onClick ? await a.onClick(m) : false; if (!keep) m.close(); });
      bar.appendChild(b);
    });
    const first = $('input,select,textarea,button', m.el); if (first) first.focus();
    return m;
  }
  const confirm = ({ title, body, confirmLabel = 'Confirmar', danger = false }) => new Promise((res) => {
    let done = false;
    const m = modal({ title, body, actions: [
      { label: 'Cancelar', onClick: () => { done = true; res(false); } },
      { label: confirmLabel, cls: danger ? 'danger' : 'gold', onClick: () => { done = true; res(true); } }
    ] });
    const obs = new MutationObserver(() => { if (!document.body.contains(m.el) && !done) { res(false); obs.disconnect(); } });
    obs.observe($('#overlay-root'), { childList: true });
  });
  const successModal = (title, msg) => modal({
    title, body: `<div style="text-align:center"><svg class="check-anim" viewBox="0 0 84 84"><circle cx="42" cy="42" r="30"/><path d="M29 43l10 10 18-20"/></svg><p class="muted">${esc(msg)}</p></div>`,
    actions: [{ label: 'Fechar', cls: 'gold' }]
  });
  function drawer(html) {
    const m = mount(`<div class="drawer" role="dialog" aria-modal="true">${html}</div>`, 'drawer-bg');
    return m;
  }

  /* ----- Contadores animados ----- */
  function counters(root = document) {
    $$('[data-count]', root).forEach((el) => {
      const to = Number(el.dataset.count) || 0;
      if (reduce() || to === 0) { el.textContent = EB.u.fmt(to); return; }
      const t0 = performance.now(), dur = 900;
      const step = (t) => { const p = Math.min(1, (t - t0) / dur); el.textContent = EB.u.fmt(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
    requestAnimationFrame(() => $$('.progress i[data-w]', root).forEach((i) => { i.style.width = i.dataset.w + '%'; }));
    requestAnimationFrame(() => $$('.ring .fg[data-off]', root).forEach((c) => { c.style.strokeDashoffset = c.dataset.off; }));
  }
  const progress = (pct) => `<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><i data-w="${Math.max(0, Math.min(100, pct))}"></i></div>`;
  const ring = (pct, inner) => {
    const C = 2 * Math.PI * 54, off = C * (1 - Math.max(0, Math.min(100, pct)) / 100);
    return `<div class="ring"><svg viewBox="0 0 132 132"><circle class="bg" cx="66" cy="66" r="54"/><circle class="fg" cx="66" cy="66" r="54" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${C.toFixed(1)}" data-off="${off.toFixed(1)}"/></svg><div class="num"><div>${inner}</div></div></div>`;
  };

  /* ----- Gráficos SVG (leves, sem bibliotecas) ----- */
  function bars(values, labels, unit = '') {
    const W = 520, H = 220, pl = 8, pb = 26, pt = 12, max = Math.max(...values, 1) * 1.1;
    const bw = (W - pl * 2) / values.length;
    let out = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de barras">`;
    for (let g = 0; g <= 3; g++) { const y = pt + (H - pb - pt) * g / 3; out += `<line class="grid-l" x1="${pl}" x2="${W - pl}" y1="${y}" y2="${y}"/>`; }
    values.forEach((v, i) => {
      const h = (H - pb - pt) * v / max, x = pl + i * bw + bw * .18, w = bw * .64;
      out += `<rect class="bar" style="animation-delay:${i * 70}ms" x="${x.toFixed(1)}" y="${(H - pb - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="7" data-tip="${esc(labels[i])}: ${EB.u.fmt(v)}${esc(unit)}"/>`;
      out += `<text x="${(x + w / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle">${esc(labels[i])}</text>`;
    });
    return out + '</svg>';
  }
  function line(values, labels, unit = '') {
    const W = 520, H = 220, pl = 14, pr = 14, pb = 26, pt = 14, max = Math.max(...values, 1) * 1.15;
    const X = (i) => pl + (W - pl - pr) * i / Math.max(1, values.length - 1), Y = (v) => H - pb - (H - pb - pt) * v / max;
    const pts = values.map((v, i) => [X(i), Y(v)]);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    let out = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de linha">`;
    for (let g = 0; g <= 3; g++) { const y = pt + (H - pb - pt) * g / 3; out += `<line class="grid-l" x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}"/>`; }
    out += `<path class="area" d="${d} L${X(values.length - 1).toFixed(1)} ${H - pb} L${X(0).toFixed(1)} ${H - pb}Z"/><path class="line" d="${d}"/>`;
    pts.forEach((p, i) => { out += `<circle class="pt" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="5" data-tip="${esc(labels[i])}: ${EB.u.fmt(values[i])}${esc(unit)}"/><text x="${p[0].toFixed(1)}" y="${H - 8}" text-anchor="middle">${esc(labels[i])}</text>`; });
    return out + '</svg>';
  }
  /* Tooltip delegado (mouse e toque) */
  function initTooltip() {
    const tip = $('#tooltip');
    const show = (e) => { const t = e.target.closest && e.target.closest('[data-tip]'); if (!t) return hide(); const r = t.getBoundingClientRect(); tip.textContent = t.dataset.tip; tip.style.left = (r.left + r.width / 2) + 'px'; tip.style.top = r.top + 'px'; tip.classList.add('on'); };
    const hide = () => tip.classList.remove('on');
    document.addEventListener('mouseover', show); document.addEventListener('mouseout', hide);
    document.addEventListener('touchstart', show, { passive: true }); document.addEventListener('scroll', hide, true);
  }

  /* ----- Calendário interativo ----- */
  function calendar(host, events, onPick) {
    let cur = new Date(); cur.setDate(1);
    let sel = new Date(); sel.setHours(0, 0, 0, 0);
    const key = (d) => d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate();
    const evMap = {};
    events.forEach((e) => { const d = new Date(e.at); (evMap[key(d)] = evMap[key(d)] || []).push(e); });
    const draw = () => {
      const first = new Date(cur.getFullYear(), cur.getMonth(), 1), start = first.getDay();
      const days = new Date(cur.getFullYear(), cur.getMonth() + 1, 0).getDate();
      const prevDays = new Date(cur.getFullYear(), cur.getMonth(), 0).getDate();
      const today = new Date();
      let cells = '';
      for (let i = 0; i < 42; i++) {
        let n = i - start + 1, d, out = false;
        if (n < 1) { d = new Date(cur.getFullYear(), cur.getMonth() - 1, prevDays + n); out = true; }
        else if (n > days) { d = new Date(cur.getFullYear(), cur.getMonth() + 1, n - days); out = true; }
        else d = new Date(cur.getFullYear(), cur.getMonth(), n);
        const cls = ['cal-day', out ? 'out' : '', key(d) === key(today) ? 'today' : '', key(d) === key(sel) ? 'sel' : '', evMap[key(d)] ? 'ev' : ''].join(' ');
        cells += `<button class="${cls}" data-d="${d.getTime()}" aria-label="${d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}">${d.getDate()}</button>`;
      }
      host.innerHTML = `<div class="cal-head"><b style="font-family:var(--f-display);font-size:1.25rem">${cur.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</b><div class="row" style="gap:6px"><button class="btn icon sm" data-nav="-1" aria-label="Mês anterior">${icon('left')}</button><button class="btn icon sm" data-nav="1" aria-label="Próximo mês">${icon('right')}</button></div></div><div class="cal-grid">${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((x) => `<div class="dow">${x}</div>`).join('')}${cells}</div><div class="cal-list stack" style="margin-top:14px"></div>`;
      const list = $('.cal-list', host), evs = evMap[key(sel)] || [];
      list.innerHTML = evs.length ? evs.map((e) => `<div class="row between"><span>${esc(e.title)}</span><span class="chip gold">${new Date(e.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span></div>`).join('') : '<p class="muted small">Nenhum evento neste dia.</p>';
      if (onPick) onPick(sel, evs);
    };
    host.addEventListener('click', (e) => {
      const n = e.target.closest('[data-nav]'), d = e.target.closest('[data-d]');
      if (n) { cur.setMonth(cur.getMonth() + Number(n.dataset.nav)); draw(); }
      else if (d) { sel = new Date(Number(d.dataset.d)); if (sel.getMonth() !== cur.getMonth()) { cur = new Date(sel.getFullYear(), sel.getMonth(), 1); } draw(); }
    });
    draw();
  }

  /* ----- Partículas (canvas leve) ----- */
  const particles = {
    raf: 0, run: false,
    start() {
      const c = $('#particles'); if (!c || this.run) return;
      const ctx = c.getContext('2d'); let w, h, ps = [], skip = 0;
      const size = () => { w = c.width = innerWidth; h = c.height = innerHeight; };
      size(); addEventListener('resize', size);
      const n = Math.min(30, Math.round(innerWidth / 50));
      for (let i = 0; i < n; i++) ps.push({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.8 + .5, v: Math.random() * .35 + .12, a: Math.random() * .5 + .2, g: Math.random() > .4 });
      this.run = true;
      const loop = () => {
        if (!this.run) return;
        this.raf = requestAnimationFrame(loop);
        if (document.hidden || (skip ^= 1)) return;
        ctx.clearRect(0, 0, w, h);
        ps.forEach((p) => {
          p.y -= p.v; p.x += Math.sin(p.y / 60) * .15; if (p.y < -4) { p.y = h + 4; p.x = Math.random() * w; }
          ctx.fillStyle = p.g ? `rgba(245,197,66,${p.a})` : `rgba(167,139,250,${p.a})`;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
        });
      };
      loop();
    },
    stop() { this.run = false; cancelAnimationFrame(this.raf); const c = $('#particles'); if (c) c.getContext('2d').clearRect(0, 0, c.width, c.height); }
  };

  /* ----- Preferências visuais ----- */
  const prefs = {
    get() { return Object.assign({ theme: 'dark', perf: 'auto', particles: true, collapsed: false, widgets: { stats: true, chart: true, activities: true, trainings: true, news: true, calendar: true } }, store.get('prefs', {})); },
    save(p) { store.set('prefs', p); },
    apply() {
      const p = this.get();
      document.documentElement.dataset.theme = p.theme;
      const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = p.theme === 'dark' ? '#0a0418' : '#f6f2fd';
      const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 2;
      const low = p.perf === 'on' || (p.perf === 'auto' && weak);
      document.documentElement.classList.toggle('lowpower', low);
      if (low || !p.particles || reduce()) particles.stop(); else particles.start();
    },
    set(patch) { const p = Object.assign(this.get(), patch); this.save(p); this.apply(); return p; },
    isLow() { return document.documentElement.classList.contains('lowpower'); }
  };

  EB.ui = { toast, modal, confirm, successModal, drawer, counters, progress, ring, bars, line, calendar, particles, prefs, initTooltip, badgeBackend, badgeDemo, demoTags };
})(window.EB);

/* Inicialização: carregamento (3 s) → portal Roblox → aplicação. Router, menu, notificações e paleta de comandos. */
(function (EB) {
  const { esc, $, $$, icon, logo, safeAvatar } = EB.u;
  const ui = EB.ui, api = EB.api;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const withTimeout = (p, ms, fb) => Promise.race([p, sleep(ms).then(() => fb)]);
  const reduce = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = () => matchMedia('(max-width:900px)').matches;
  const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  EB.state = { user: null, preview: false, backend: false, oauth: false };
  EB.app = { notifs: [], notifDemo: true, refresh: () => route(), markAllRead, applySidebar, navigate: (id) => { location.hash = '#/' + id; } };

  /* ------------------------------ Sessão ------------------------------ */
  async function checkSession() {
    const [st, me] = await Promise.all([api.status(), api.me()]);
    const u = me.ok && me.data && me.data.id && me.data.username ? me.data : null;
    return { backend: st.ok, oauth: !!(st.data && st.data.oauthConfigured), user: u };
  }

  /* ------------------------------ Portal de login ------------------------------ */
  const MSG = {
    cancelado: ['info', 'Autorização cancelada. Você não concedeu acesso no Roblox. Quando quiser, tente novamente.'],
    erro: ['err', 'Não foi possível verificar sua conta com o Roblox. Tente novamente em instantes.']
  };
  function showGateway(note) {
    const g = $('#gateway'); g.classList.remove('hidden'); $('#app').classList.add('hidden');
    const m = note && MSG[note];
    g.innerHTML = `<section class="gw-brand">${logo('logo')}<h1>EB Manager <em>2.0</em></h1><p>Gestão militar com ranking, promoções e carreira em um só lugar.</p><div class="gw-stripes" aria-hidden="true"><i></i><i></i><i></i></div></section>
    <section class="gw-card"><h2>Acesse sua conta</h2><p>Use sua conta Roblox para entrar com segurança.</p>
      ${m ? `<div class="gw-alert ${m[0] === 'info' ? 'info' : ''}" role="alert">${icon(m[0] === 'info' ? 'info' : 'alert')}<span>${esc(m[1])}</span></div>` : ''}
      <button class="btn gold btn-roblox" id="go-rbx"><svg class="rbx" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5.2 1.5 1.5 18.8l17.3 3.7L22.5 5.2zm7.6 9.6 3.5.8-.8 3.5-3.5-.8z"/></svg>Entrar com Roblox</button>
      <ul class="secure-list"><li>${icon('shield')}<span><b>Página oficial do Roblox.</b> Você faz login diretamente no Roblox, nunca aqui.</span></li><li>${icon('lock')}<span><b>Sua senha é só sua.</b> O EB Manager não pede nem guarda senhas.</span></li><li>${icon('check')}<span><b>Você autoriza.</b> Recebemos apenas seu perfil público: usuário, nome de exibição, ID e avatar.</span></li></ul>
      <div class="gw-foot"><span>Requer conta Roblox com 13 anos ou mais.</span><button class="linkbtn" id="go-prev">Ver pré-visualização</button></div></section>`;
    $('#go-rbx').onclick = (e) => {
      if (EB.state.backend && EB.state.oauth) { e.currentTarget.disabled = true; e.currentTarget.textContent = 'Abrindo o Roblox…'; location.href = (EB.config.apiBase || '') + '/auth/login'; }
      else showUnavailable();
    };
    $('#go-prev').onclick = startPreview;
  }
  function showUnavailable() {
    const g = $('#gateway'); g.classList.remove('hidden');
    g.innerHTML = `<section class="gw-brand">${logo('logo')}<h1>EB Manager <em>2.0</em></h1><p>O painel continua disponível em modo de pré-visualização.</p></section>
    <section class="gw-card unavail"><div class="big">${icon('lock')}</div><h2>Autenticação indisponível</h2><p class="muted" style="margin:8px 0 14px">O login oficial com o Roblox ainda não está ativo neste servidor. Para ativar, o administrador precisa hospedar o backend e cadastrar o aplicativo OAuth 2.0 no Roblox.</p>${ui.badgeBackend()}
      <div class="actions"><button class="btn gold" id="u-prev">Continuar em modo de pré-visualização</button><button class="btn" id="u-retry">Tentar novamente</button></div></section>`;
    $('#u-prev').onclick = startPreview;
    $('#u-retry').onclick = async () => { const s = await checkSession(); Object.assign(EB.state, { backend: s.backend, oauth: s.oauth }); if (s.user) enterApp(s.user, false); else showGateway(); if (!s.user && !(s.backend && s.oauth)) showUnavailable(); };
  }
  function startPreview() { sessionStorage.setItem('eb.preview', '1'); enterApp({ id: null, username: 'visitante', displayName: 'Visitante', avatarUrl: null, permissions: [] }, true); }

  /* ------------------------------ Aplicação ------------------------------ */
  const GROUPS = [['main', 'MENU PRINCIPAL'], ['career', 'MINHA CARREIRA'], ['admin', 'ADMINISTRAÇÃO']];
  async function enterApp(user, preview) {
    EB.state.user = user; EB.state.preview = preview;
    $('#gateway').classList.add('hidden'); $('#gateway').innerHTML = '';
    $('#app').classList.remove('hidden');
    buildSidebar(); buildTopbar(); applySidebar();
    const strip = $('#preview-strip'); strip.classList.toggle('hidden', !preview);
    if (preview) { strip.innerHTML = `<b>Modo de pré-visualização</b><span class="muted">Dados de demonstração. Nenhuma ação é executada.</span>${ui.badgeBackend()}<button class="linkbtn" id="strip-login">Entrar com Roblox</button>`; $('#strip-login').onclick = () => { sessionStorage.removeItem('eb.preview'); showGateway(); }; }
    const n = await withTimeout(api.load('/notifications', EB.demo.notifications), 1800, { demo: true, data: EB.demo.notifications() });
    EB.app.notifs = (n && n.data && Array.isArray(n.data.items)) ? n.data.items : []; EB.app.notifDemo = !n || n.demo !== false; updateBell();
    if (!location.hash || /^#\/auth\//.test(location.hash)) history.replaceState(null, '', '#/inicio');
    route();
    if (preview) sleep(1400).then(() => ui.toast('Você está na pré-visualização. Os dados são de demonstração.', 'gold', 5200));
  }
  function buildSidebar() {
    const sb = $('#sidebar'), u = EB.state.user;
    const link = (p) => `<a class="nav-link" href="#/${p.id}" data-id="${p.id}" title="${esc(p.title)}">${icon(p.icon)}<span class="lbl">${esc(p.title)}</span></a>`;
    sb.innerHTML = `<div class="sb-brand">${logo()}<div><b>EB Manager</b><small>2.0 ULTIMATE</small></div></div>` +
      GROUPS.map(([g, t]) => `<div class="sb-group"><h4>${t}</h4>${EB.pages.filter((p) => p.group === g).map(link).join('')}</div>`).join('') +
      `<div class="sb-user"><img class="avatar sm" src="${esc(safeAvatar(u.avatarUrl, u.displayName))}" alt="" width="32" height="32" referrerpolicy="no-referrer"><div class="meta"><b>${esc(u.displayName)}</b><span>@${esc(u.username)}</span></div></div>`;
  }
  function buildTopbar() {
    const t = $('#topbar'), light = document.documentElement.dataset.theme === 'light';
    t.innerHTML = `<button class="btn icon" id="menu-btn" aria-label="Abrir ou recolher menu">${icon('menu')}</button>
      <button class="top-search" id="open-pal" aria-label="Buscar e comandos">${icon('search')}<span class="txt">Buscar páginas e comandos…</span><kbd>Ctrl K</kbd></button><div class="top-spacer"></div>
      <div class="top-actions"><button class="btn icon" id="theme-btn" aria-label="Alternar tema">${icon(light ? 'moon' : 'sun')}</button>
      <button class="btn icon bell" id="bell-btn" aria-label="Notificações">${icon('bell')}<span class="count hidden" id="bell-n">0</span></button>
      <button class="btn icon" id="out-btn" aria-label="${EB.state.preview ? 'Voltar ao login' : 'Sair'}">${icon('logout')}</button></div>`;
    $('#menu-btn').onclick = () => { const a = $('#app'); if (isMobile()) a.classList.toggle('open'); else { a.classList.toggle('collapsed'); ui.prefs.set({ collapsed: a.classList.contains('collapsed') }); } };
    $('#open-pal').onclick = openPalette;
    $('#theme-btn').onclick = () => { const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'; ui.prefs.set({ theme: next }); $('#theme-btn').innerHTML = icon(next === 'light' ? 'moon' : 'sun'); };
    $('#bell-btn').onclick = (e) => { e.stopPropagation(); toggleNotifs(); };
    $('#out-btn').onclick = logout;
    $('#scrim').onclick = () => $('#app').classList.remove('open');
  }
  function applySidebar() { $('#app').classList.toggle('collapsed', !isMobile() && ui.prefs.get().collapsed); }
  async function logout() {
    if (EB.state.preview) { sessionStorage.removeItem('eb.preview'); history.replaceState(null, '', location.pathname); showGateway(); return; }
    await api.logout(); history.replaceState(null, '', location.pathname); EB.state.user = null; showGateway();
  }

  /* ------------------------------ Notificações ------------------------------ */
  function updateBell() { const n = EB.app.notifs.filter((x) => !x.read).length, b = $('#bell-n'); if (!b) return; b.textContent = n > 9 ? '9+' : n; b.classList.toggle('hidden', !n); }
  function markAllRead() { EB.app.notifs.forEach((n) => { n.read = true; }); updateBell(); if (!EB.state.preview && !EB.app.notifDemo) api.post('/notifications/read'); }
  function toggleNotifs() {
    const p = $('#notif-panel');
    if (!p.classList.contains('hidden')) return p.classList.add('hidden');
    p.innerHTML = `<div class="row between" style="padding:4px 8px 10px"><b style="font-family:var(--f-display);font-size:1.3rem">Notificações</b><button class="linkbtn small" id="np-read">Marcar como lidas</button></div>${EB.notifHtml(EB.app.notifs.slice(0, 6))}<button class="btn sm" style="width:100%;margin-top:8px" id="np-all">Ver todas</button>`;
    p.classList.remove('hidden');
    $('#np-read').onclick = () => { markAllRead(); toggleNotifs(); toggleNotifs(); };
    $('#np-all').onclick = () => { p.classList.add('hidden'); EB.app.navigate('notificacoes'); };
  }
  document.addEventListener('click', (e) => { const p = $('#notif-panel'); if (p && !p.classList.contains('hidden') && !e.target.closest('#notif-panel')) p.classList.add('hidden'); });

  /* ------------------------------ Router ------------------------------ */
  let seq = 0;
  async function route() {
    if (!EB.state.user) return;
    const id = (location.hash.replace(/^#\//, '').split('?')[0]) || 'inicio';
    if (/^auth\//.test(id)) return EB.app.navigate('inicio');
    const page = EB.pageMap[id]; const me = ++seq; const view = $('#view');
    $$('.nav-link').forEach((a) => { const on = a.dataset.id === id; a.classList.toggle('active', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    $('#app').classList.remove('open');
    view.classList.add('leaving'); if (!reduce()) await sleep(130);
    if (me !== seq) return;
    const ctx = {}; let html;
    if (!page) html = `<div class="card locked-view">${icon('search')}<h2 style="margin:10px 0 6px">Página não encontrada</h2><p class="muted">O endereço não existe. Use o menu para navegar.</p><button class="btn gold" style="margin-top:14px" data-go="inicio">Ir para o Início</button></div>`;
    else { try { html = await page.render(ctx); } catch (err) { console.error(err); html = `<div class="card locked-view">${icon('alert')}<h2 style="margin:10px 0 6px">Algo deu errado</h2><p class="muted">Não foi possível carregar esta página. Tente novamente.</p><button class="btn gold" style="margin-top:14px" id="retry">Tentar novamente</button></div>`; ctx.after = (r) => { $('#retry', r).onclick = route; }; } }
    if (me !== seq) return;
    view.innerHTML = html; view.classList.remove('leaving'); view.classList.remove('entering'); void view.offsetWidth; view.classList.add('entering');
    document.title = (page ? page.title + ' · ' : '') + 'EB Manager 2.0';
    window.scrollTo(0, 0); view.focus({ preventScroll: true });
    if (ctx.after) ctx.after(view);
  }
  window.addEventListener('hashchange', route);
  document.addEventListener('click', (e) => { const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); EB.app.navigate(g.dataset.go); } });

  /* ------------------------------ Paleta de comandos / busca global ------------------------------ */
  function commands() {
    const nav = EB.pages.map((p) => ({ label: p.title, hint: 'Ir para', icon: p.icon, run: () => EB.app.navigate(p.id) }));
    return nav.concat([
      { label: 'Alternar tema claro/escuro', hint: 'Comando', icon: 'sun', run: () => $('#theme-btn').click() },
      { label: 'Mostrar notificações', hint: 'Comando', icon: 'bell', run: () => $('#bell-btn').click() },
      { label: 'Personalizar painel do Início', hint: 'Comando', icon: 'sliders', run: () => { EB.app.navigate('configuracoes'); } },
      { label: EB.state.preview ? 'Voltar ao login' : 'Sair da conta', hint: 'Comando', icon: 'logout', run: logout }
    ]);
  }
  function openPalette() {
    if ($('.palette')) return;
    const all = commands(); let list = all, idx = 0;
    const root = $('#overlay-root'); const bg = document.createElement('div'); bg.className = 'palette-bg';
    bg.innerHTML = `<div class="palette" role="dialog" aria-modal="true" aria-label="Busca global"><input id="pal-in" placeholder="Digite para buscar…" aria-label="Buscar" autocomplete="off"><ul id="pal-list" role="listbox"></ul></div>`;
    root.appendChild(bg);
    const input = $('#pal-in', bg), ul = $('#pal-list', bg);
    const close = () => { bg.remove(); document.removeEventListener('keydown', key, true); };
    const draw = () => { ul.innerHTML = list.length ? list.map((c, i) => `<li role="option" data-i="${i}" class="${i === idx ? 'on' : ''}">${icon(c.icon)}<span>${esc(c.label)}</span><small>${c.hint}</small></li>`).join('') : '<li class="muted">Nada encontrado.</li>'; const on = $('.on', ul); if (on) on.scrollIntoView({ block: 'nearest' }); };
    const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (e.key === 'ArrowDown') { e.preventDefault(); idx = Math.min(list.length - 1, idx + 1); draw(); } else if (e.key === 'ArrowUp') { e.preventDefault(); idx = Math.max(0, idx - 1); draw(); } else if (e.key === 'Enter' && list[idx]) { e.preventDefault(); const c = list[idx]; close(); c.run(); } };
    document.addEventListener('keydown', key, true);
    input.addEventListener('input', () => { const q = norm(input.value.trim()); list = q ? all.filter((c) => norm(c.label).includes(q)) : all; idx = 0; draw(); });
    ul.addEventListener('click', (e) => { const li = e.target.closest('[data-i]'); if (li) { const c = list[li.dataset.i]; close(); c.run(); } });
    bg.addEventListener('mousedown', (e) => { if (e.target === bg) close(); });
    draw(); input.focus();
  }
  document.addEventListener('keydown', (e) => {
    if (!EB.state.user) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); }
    else if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); openPalette(); }
  });
  window.addEventListener('resize', applySidebar);

  /* ------------------------------ Inicialização segura ------------------------------ */
  async function boot() {
    const loader = $('#loader');
    try {
      // A interface não depende da API para abrir. O servidor pode estar offline
      // (por exemplo, quando o site está hospedado apenas no GitHub Pages).
      try { ui.prefs.apply(); } catch (err) { console.warn('[EB] Preferências visuais:', err); }
      try { ui.initTooltip(); } catch (err) { console.warn('[EB] Tooltip:', err); }
      const logoTarget = $('#loader-logo');
      if (logoTarget) logoTarget.innerHTML = logo();

      const note = (location.hash.match(/^#\/auth\/(\w+)/) || [])[1];
      const sessionPromise = withTimeout(
        checkSession().catch((err) => {
          console.warn('[EB] API indisponível:', err);
          return { backend: false, oauth: false, user: null };
        }),
        2200,
        { backend: false, oauth: false, user: null }
      );

      // Tempo visual curto e previsível; nunca aguarde indefinidamente pela API.
      await sleep(Math.max(0, Math.min(Number(EB.config.loadingMs) || 900, 1800)));
      const s = await sessionPromise;
      Object.assign(EB.state, { backend: !!s.backend, oauth: !!s.oauth });

      if (loader) {
        loader.classList.add('out');
        await sleep(reduce() ? 0 : 350);
        loader.classList.add('hidden');
      }

      if (s.user) return await enterApp(s.user, false);
      if (note === 'indisponivel') return showUnavailable();
      if (sessionStorage.getItem('eb.preview') === '1' && !note) return await startPreview();
      return showGateway(note);
    } catch (err) {
      console.error('[EB] Falha ao iniciar:', err);
      if (loader) loader.classList.add('hidden');
      // Mesmo se uma função opcional falhar, o visitante ainda consegue abrir a prévia.
      try {
        Object.assign(EB.state, { backend: false, oauth: false, user: null });
        showGateway();
      } catch (fallbackError) {
        console.error('[EB] Falha ao exibir o portal:', fallbackError);
        const gateway = $('#gateway');
        if (gateway) {
          gateway.classList.remove('hidden');
          gateway.innerHTML = '<section class="gw-card"><h2>Não foi possível iniciar o painel</h2><p>Atualize a página. Se o problema continuar, verifique os arquivos JavaScript publicados.</p><button class="btn gold" onclick="location.reload()">Recarregar</button></section>';
        }
      }
    }
  }
  document.addEventListener('DOMContentLoaded', boot);
})(window.EB);

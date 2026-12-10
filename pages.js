/* Páginas do EB Manager. Cada página: { id, title, group, icon, admin?, render(ctx) }.
   ctx.after(root) é executado depois de inserir o HTML. */
(function (EB) {
  const { esc, $, $$, icon, fmt, fmtDate, fmtDateTime, ago, safeAvatar, store } = EB.u;
  const ui = EB.ui, api = EB.api;
  const ranks = () => EB.config.ranks;
  const head = (t, s, tools = '') => `<div class="page-head"><div><h2>${esc(t)}</h2>${s ? `<p>${esc(s)}</p>` : ''}</div><div class="tools">${tools}</div></div>`;
  const av = (p, cls = '') => `<img class="avatar ${cls}" src="${esc(safeAvatar(p.avatarUrl, p.displayName || p.username))}" alt="" width="40" height="40" loading="lazy" referrerpolicy="no-referrer">`;
  const who = (p) => `<div class="who">${av(p, 'sm')}<div style="min-width:0"><b>${esc(p.displayName || p.username)}</b><span>@${esc(p.username || '—')}</span></div></div>`;
  const empty = (ic, t) => `<div class="empty">${icon(ic)}<p>${esc(t)}</p></div>`;
  const can = (perm) => EB.state.preview || (EB.state.user && (EB.state.user.permissions || []).includes(perm));
  const rankIdx = (n) => ranks().indexOf(n);
  const move = (m) => m > 0 ? `<span class="move up">${icon('up')}${m}</span>` : m < 0 ? `<span class="move down">${icon('down')}${-m}</span>` : `<span class="move same">${icon('minus')}</span>`;
  const rankOptions = (sel) => ranks().map((r) => `<option ${r === sel ? 'selected' : ''}>${esc(r)}</option>`).join('');
  const tbl = (cols, rows, emptyMsg) => rows.length ? `<div class="table-wrap"><table><thead><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>` : empty('file', emptyMsg);
  const csv = (rows) => rows.map((r) => r.map((v) => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(';')).join('\r\n');
  const download = (name, text, mime) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + text], { type: mime })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  const locked = () => `<div class="card locked-view">${icon('lock', '')}<h2 style="margin:10px 0 6px">Acesso restrito</h2><p class="muted">Esta área é exclusiva para a administração. Se você deveria ter acesso, peça a um administrador para liberar sua conta.</p></div>`;
  const report = async (res, okTitle, okMsg) => { if (res.ok) { ui.successModal(okTitle, okMsg); return true; } ui.toast(res.message, 'err', 6000); return false; };

  const pages = [];
  const add = (p) => pages.push(p);

  /* ------------------------------ INÍCIO ------------------------------ */
  add({ id: 'inicio', title: 'Início', group: 'main', icon: 'home', async render(ctx) {
    const { demo, data: d } = await api.load('/dashboard', EB.demo.dashboard);
    const u = EB.state.user, w = ui.prefs.get().widgets, s = d.stats || {};
    const stat = (ic, v, l) => `<div class="card stat"><div class="ico">${icon(ic)}</div><div><div class="v" data-count="${Number(v) || 0}">0</div><div class="l">${l}</div></div></div>`;
    const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    const lbls = (d.weekly || []).map((_, i, a) => days[(new Date().getDay() - (a.length - 1 - i) + 7 * 2) % 7]);
    ctx.after = (root) => {
      ui.counters(root);
      const host = $('#home-cal', root); if (host) ui.calendar(host, (d.trainings || []).map((t) => ({ at: t.at, title: t.title })));
      const cb = $('#customize', root); if (cb) cb.onclick = openCustomize;
    };
    return `${head('Início', '', ui.demoTags(demo) + `<button class="btn sm" id="customize">${icon('sliders')} Personalizar painel</button>`)}
    <div class="stack" style="gap:18px">
      <section class="hero">
        <img class="avatar lg" src="${esc(safeAvatar(u.avatarUrl, u.displayName))}" alt="Avatar de ${esc(u.displayName)}" width="96" height="96" referrerpolicy="no-referrer">
        <div><h2>Bem-vindo, ${esc(u.displayName)}</h2>
          <p class="sub">@${esc(u.username)}${u.id ? ' · ID Roblox ' + esc(u.id) : ''}</p>
          <div class="meta"><span class="chip gold">${icon('shield')} Patente: ${esc(d.rank || '—')}</span><span class="chip">${icon('up')} Próxima: ${esc(d.nextRank || '—')}</span></div></div>
        ${ui.ring(d.progress || 0, `${Math.round(d.progress || 0)}%<small>da carreira</small>`)}
      </section>
      ${ui.prefs.get().widgets.stats ? `<div class="grid g4">${stat('pulse', s.points, 'Pontos')}${stat('medal', s.promotions, 'Promoções')}${stat('cap', s.trainings, 'Treinamentos')}${stat('userplus', s.recruits, 'Recrutas')}</div>` : ''}
      <div class="card"><h3><span class="t">${icon('rocket')} Ações rápidas</span></h3><div class="quick">
        <button class="btn" data-go="entregar-patente">${icon('medal')}Entregar patente</button><button class="btn" data-go="registro">${icon('file')}Novo registro</button>
        <button class="btn" data-go="ranking">${icon('trophy')}Ver ranking</button><button class="btn" data-go="codigos">${icon('ticket')}Resgatar código</button><button class="btn" data-go="loja-ebcoin">${icon('coin')}Loja EBCOIN</button></div></div>
      <div class="grid g-main">
        <div class="stack" style="gap:18px">
          ${w.chart ? `<div class="card"><h3><span class="t">${icon('chart')} Desempenho semanal</span></h3>${ui.bars(d.weekly || [], lbls, ' pts')}</div>` : ''}
          ${w.activities ? `<div class="card"><h3><span class="t">${icon('pulse')} Atividades recentes</span></h3>${(d.activities || []).length ? `<ul class="timeline">${d.activities.map((a) => `<li><div>${esc(a.text)}</div><time>${esc(ago(a.at))}</time></li>`).join('')}</ul>` : empty('pulse', 'Nenhuma atividade recente.')}</div>` : ''}
          ${w.news ? `<div class="card"><h3><span class="t">${icon('bell')} Últimos comunicados</span></h3><div class="stack">${(d.announcements || []).map((a) => `<div><b>${esc(a.title)}</b><p class="muted small">${esc(a.body)}</p><time class="small muted">${esc(ago(a.at))}</time></div>`).join('') || empty('bell', 'Sem comunicados.')}</div></div>` : ''}
        </div>
        <div class="stack" style="gap:18px">
          <div class="card glow"><h3><span class="t">${icon('star')} Conquista</span></h3><p>${demo ? 'Veja aqui suas conquistas desbloqueadas.' : 'Acompanhe suas conquistas.'}</p><button class="btn gold sm" style="margin-top:12px" data-go="conquistas">Ver conquistas</button></div>
          ${w.trainings ? `<div class="card"><h3><span class="t">${icon('cap')} Próximos treinamentos</span></h3><div class="stack">${(d.trainings || []).map((t) => `<div class="row between"><span>${esc(t.title)}</span><span class="chip gold">${esc(fmtDateTime(t.at))}</span></div>`).join('') || empty('cap', 'Nenhum treinamento agendado.')}</div></div>` : ''}
          ${w.calendar ? `<div class="card"><h3><span class="t">${icon('calendar')} Calendário</span></h3><div id="home-cal"></div></div>` : ''}
        </div>
      </div>
    </div>`;
  } });
  function openCustomize() {
    const p = ui.prefs.get(), names = { stats: 'Cartões de estatísticas', chart: 'Gráfico semanal', activities: 'Atividades recentes', news: 'Comunicados', trainings: 'Próximos treinamentos', calendar: 'Calendário' };
    ui.modal({ title: 'Personalizar painel', body: Object.keys(names).map((k) => `<div class="setting"><b>${names[k]}</b><label class="switch"><input type="checkbox" data-w="${k}" ${p.widgets[k] ? 'checked' : ''} aria-label="${names[k]}"><i></i></label></div>`).join(''),
      actions: [{ label: 'Fechar' }, { label: 'Salvar', cls: 'gold', onClick: (m) => { const w = {}; $$('[data-w]', m.el).forEach((i) => { w[i.dataset.w] = i.checked; }); ui.prefs.set({ widgets: w }); EB.app.refresh(); ui.toast('Painel atualizado.'); } }] });
  }

  /* ------------------------- ENTREGAR PATENTE ------------------------- */
  add({ id: 'entregar-patente', title: 'Entregar Patente', group: 'main', icon: 'medal', admin: true, async render(ctx) {
    if (!can('administrar')) return locked();
    const [pp, tr] = await Promise.all([api.load('/personnel', EB.demo.personnel), api.load('/trainings', EB.demo.trainings)]);
    const items = pp.data.items || [];
    ctx.after = (root) => {
      const rows = () => $$('tbody tr', root), sel = () => $$('input.pick:checked', root);
      const upd = () => { $('#sel-count', root).textContent = sel().length; rows().forEach((r) => r.classList.toggle('sel', $('input', r).checked)); };
      root.addEventListener('change', (e) => { if (e.target.matches('.pick')) upd(); if (e.target.id === 'all') { rows().filter((r) => !r.hidden).forEach((r) => { $('input', r).checked = e.target.checked; }); upd(); } });
      $('#q', root).addEventListener('input', (e) => { const q = e.target.value.toLowerCase(); rows().forEach((r) => { r.hidden = !r.dataset.s.includes(q); }); });
      $('#give', root).onclick = async () => {
        const chosen = sel(); const to = $('#to', root).value;
        if (!chosen.length) return ui.toast('Selecione ao menos um militar.', 'err');
        const ok = await ui.confirm({ title: 'Confirmar promoção', confirmLabel: 'Entregar patente', body: `<p>Você vai entregar a patente <b class="gold-t">${esc(to)}</b> para <b>${chosen.length}</b> militar(es).</p><p class="muted small" style="margin-top:8px">O servidor valida requisitos e permissões antes de aplicar.</p>` });
        if (!ok) return;
        const res = await api.act('/promotions', { userIds: chosen.map((c) => c.value), toRank: to });
        report(res, 'Promoção registrada', 'O servidor confirmou a entrega da patente.');
      };
    };
    return `${head('Entregar Patente', 'Selecione militares, escolha a nova patente e confirme.', ui.demoTags(pp.demo))}
    <div class="grid g-main"><div class="card">
      <div class="filters"><input class="input" id="q" type="search" placeholder="Buscar por usuário Roblox…" aria-label="Buscar militar"><select class="input" id="to" aria-label="Nova patente">${rankOptions(ranks()[1])}</select><button class="btn gold" id="give">${icon('medal')} Entregar (<span id="sel-count">0</span>)</button></div>
      <div class="table-wrap"><table><thead><tr><th style="width:44px"><input type="checkbox" id="all" aria-label="Selecionar todos"></th><th>Militar</th><th>Patente atual</th><th>Divisão</th></tr></thead><tbody>
      ${items.map((p) => `<tr data-s="${esc((p.username + ' ' + p.displayName).toLowerCase())}"><td><input class="pick" type="checkbox" value="${esc(p.userId ?? p.username)}" aria-label="Selecionar ${esc(p.displayName)}"></td><td>${who(p)}</td><td>${esc(p.rank)}</td><td>${esc(p.division || '—')}</td></tr>`).join('') || `<tr><td colspan="4">${empty('users', 'Nenhum militar encontrado.')}</td></tr>`}
      </tbody></table></div></div>
      <div class="stack"><div class="card"><h3><span class="t">${icon('check')} Requisitos</span></h3><p class="muted small">Os requisitos de cada patente são definidos e validados pelo servidor. Esta tela apenas envia o pedido.</p></div>
      <div class="card"><h3><span class="t">${icon('cap')} Treinamentos para aprovar</span></h3><div class="stack">${(tr.data.items || []).slice(0, 4).map((t) => `<div class="row between"><span class="small">${esc(t.title)}</span><span class="chip">${esc(fmtDate(t.at))}</span></div>`).join('') || empty('cap', 'Nada pendente.')}</div></div></div></div>`;
  } });

  /* -------------------------------- CDP -------------------------------- */
  add({ id: 'cdp', title: 'CDP', group: 'main', icon: 'shield', async render(ctx) {
    const { demo, data } = await api.load('/trainings', EB.demo.trainings);
    ctx.after = (root) => {
      const host = $('#cdp-cal', root); if (host) ui.calendar(host, data.items.map((t) => ({ at: t.at, title: t.title })));
      root.addEventListener('click', async (e) => { const b = e.target.closest('[data-enroll]'); if (!b) return; const res = await api.act('/trainings/register', { id: b.dataset.enroll }); if (await report(res, 'Inscrição confirmada', 'Sua vaga foi reservada pelo servidor.')) b.disabled = true; });
    };
    return `${head('CDP', 'Treinamentos disponíveis e inscrições.', ui.demoTags(demo))}
    <div class="grid g-main"><div class="stack">${(data.items || []).map((t) => `<div class="card row between"><div><h3 style="margin:0">${esc(t.title)}</h3><p class="muted small">${esc(fmtDateTime(t.at))} · ${esc(t.seats ?? '—')} vagas</p></div><button class="btn gold" data-enroll="${esc(t.id)}" ${t.enrolled ? 'disabled' : ''}>${t.enrolled ? 'Inscrito' : 'Inscrever-se'}</button></div>`).join('') || `<div class="card">${empty('cap', 'Nenhum treinamento aberto.')}</div>`}</div>
    <div class="card"><h3><span class="t">${icon('calendar')} Calendário</span></h3><div id="cdp-cal"></div></div></div>`;
  } });

  /* ------------------------------ REGISTRO ------------------------------ */
  add({ id: 'registro', title: 'Registro', group: 'main', icon: 'file', async render(ctx) {
    const { demo, data } = await api.load('/records', EB.demo.records);
    ctx.after = (root) => { $('#rec-form', root).addEventListener('submit', async (e) => { e.preventDefault(); const f = new FormData(e.target); const res = await api.act('/records', Object.fromEntries(f)); if (await report(res, 'Registro enviado', 'O servidor confirmou o registro.')) e.target.reset(); }); };
    return `${head('Registro', 'Registre treinamentos, patrulhas e recrutamentos.', ui.demoTags(demo))}
    <div class="grid g-main"><form class="card stack" id="rec-form"><h3><span class="t">${icon('plus')} Novo registro</span></h3>
      <div class="field"><label for="r-t">Tipo de atividade</label><select class="input" id="r-t" name="type"><option>Treinamento</option><option>Patrulha</option><option>Recrutamento</option><option>Outro</option></select></div>
      <div class="field"><label for="r-d">Data</label><input class="input" id="r-d" name="date" type="date" required value="${new Date().toISOString().slice(0, 10)}"></div>
      <div class="field"><label for="r-p">Participantes (usuários Roblox, separados por vírgula)</label><input class="input" id="r-p" name="participants" required maxlength="400"></div>
      <div class="field"><label for="r-o">Observações</label><textarea class="input" id="r-o" name="notes" maxlength="800"></textarea></div>
      <button class="btn gold" type="submit">Enviar registro</button></form>
    <div class="card"><h3><span class="t">${icon('history')} Registros recentes</span></h3>${(data.items || []).length ? `<ul class="timeline">${data.items.map((r) => `<li><b>${esc(r.type)}</b><div class="muted small">${esc(r.notes || '')}</div><time>${esc(fmtDate(r.date || r.at))}</time></li>`).join('')}</ul>` : empty('file', 'Nenhum registro ainda.')}</div></div>`;
  } });

  /* ------------------------------- RANKING ------------------------------- */
  add({ id: 'ranking', title: 'Ranking', group: 'main', icon: 'trophy', async render(ctx) {
    let period = 'weekly', list = [], demo = true;
    const tab = (id, l) => `<button data-p="${id}" class="${id === period ? 'on' : ''}">${l}</button>`;
    ctx.after = (root) => {
      const body = $('#rk-body', root);
      const paint = () => {
        const q = $('#rk-q', root).value.toLowerCase(), rf = $('#rk-f', root).value;
        const f = list.filter((p) => (!rf || p.rank === rf) && ((p.username + ' ' + p.displayName).toLowerCase().includes(q)));
        const top = list.slice(0, 3);
        const pod = (p, n) => p ? `<div class="pod p${n}"><div>${icon('trophy', 'trophy')}</div>${av(p, n === 1 ? 'lg' : '')}<div class="name" style="max-width:120px">${esc(p.displayName)}</div><div class="pts">${fmt(p.points)} pts</div><div class="block">${n}</div></div>` : '<div></div>';
        body.innerHTML = `<div class="fade-swap">${top.length ? `<div class="podium">${pod(top[1], 2)}${pod(top[0], 1)}${pod(top[2], 3)}</div>` : ''}
          ${tbl(['#', 'Militar', 'Patente', 'Pontos', 'Promoções', 'Movimento'], f.map((p) => `<tr><td class="pos">${esc(p.pos)}</td><td>${who(p)}</td><td>${esc(p.rank)}</td><td><b>${fmt(p.points)}</b></td><td>${esc(p.promotions ?? 0)}</td><td>${move(p.move || 0)}</td></tr>`), 'Nenhum militar encontrado com esses filtros.')}</div>`;
      };
      const load = async (p) => { const r = await api.load('/ranking?period=' + p, () => EB.demo.ranking(p)); list = r.data.entries || []; demo = r.demo; $('#rk-tags', root).innerHTML = ui.demoTags(demo); paint(); };
      $('#rk-tabs', root).addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (!b) return; period = b.dataset.p; $$('#rk-tabs button', root).forEach((x) => x.classList.toggle('on', x === b)); load(period); });
      $('#rk-q', root).addEventListener('input', paint); $('#rk-f', root).addEventListener('change', paint);
      load(period);
    };
    return `${head('Ranking', 'Os militares que mais se destacam.', '<span id="rk-tags"></span>')}
    <div class="card"><div class="row between" style="margin-bottom:16px"><div class="tabs" id="rk-tabs" role="tablist">${tab('daily', 'Diário')}${tab('weekly', 'Semanal')}${tab('monthly', 'Mensal')}${tab('all', 'Geral')}</div></div>
    <div class="filters"><input class="input" id="rk-q" type="search" placeholder="Buscar militar…" aria-label="Buscar militar"><select class="input" id="rk-f" aria-label="Filtrar por patente"><option value="">Todas as patentes</option>${rankOptions('')}</select></div><div id="rk-body"></div></div>`;
  } });

  /* ---------------------------- INDIQUE E SUBA ---------------------------- */
  add({ id: 'indique-e-suba', title: 'Indique e Suba', group: 'career', icon: 'userplus', async render(ctx) {
    const { demo, data: d } = await api.load('/referrals', EB.demo.referrals);
    const link = d.code ? location.origin + '/?ref=' + encodeURIComponent(d.code) : '';
    ctx.after = (root) => { ui.counters(root); const b = $('#copy', root); if (b) b.onclick = () => navigator.clipboard.writeText(link).then(() => ui.toast('Link copiado.'), () => ui.toast('Não foi possível copiar.', 'err')); };
    return `${head('Indique e Suba', 'Convide novos militares e ganhe recompensas.', ui.demoTags(demo))}
    <div class="grid g2"><div class="card glow stack"><h3><span class="t">${icon('copy')} Seu link de indicação</span></h3>
      ${link ? `<input class="input" readonly value="${esc(link)}" aria-label="Link de indicação"><button class="btn gold" id="copy">Copiar link</button>` : `<p class="muted">O seu link será gerado pelo servidor depois do login com o Roblox.</p>`}
      <div><div class="row between small"><span>Indicados</span><b>${fmt(d.invited || 0)} / ${fmt(d.goal || 0)}</b></div>${ui.progress(d.goal ? (d.invited / d.goal) * 100 : 0)}</div></div>
    <div class="card"><h3><span class="t">${icon('star')} Recompensas</span></h3><ul class="timeline">${(d.rewards || []).map((r) => `<li><b>${esc(r.label)}</b><div class="muted small">Ao indicar ${esc(r.at)} militares</div></li>`).join('')}</ul></div></div>`;
  } });

  /* -------------------------------- CÓDIGOS -------------------------------- */
  add({ id: 'codigos', title: 'Códigos', group: 'career', icon: 'ticket', async render(ctx) {
    const { demo, data } = await api.load('/codes', EB.demo.codes);
    ctx.after = (root) => { $('#code-form', root).addEventListener('submit', async (e) => { e.preventDefault(); const code = $('#code', root).value.trim(); if (!code) return; const res = await api.act('/codes/redeem', { code }); if (await report(res, 'Código resgatado', 'O servidor validou o código.')) e.target.reset(); }); };
    return `${head('Códigos', 'Resgate códigos promocionais.', ui.demoTags(demo))}
    <div class="grid g2"><form class="card stack" id="code-form"><h3><span class="t">${icon('ticket')} Resgatar código</span></h3><div class="field"><label for="code">Digite seu código</label><input class="input" id="code" autocomplete="off" maxlength="40" required></div><button class="btn gold" type="submit">Resgatar</button><p class="muted small">Cada código é validado pelo servidor. Códigos já usados não podem ser reutilizados.</p></form>
    <div class="card"><h3><span class="t">${icon('history')} Resgatados</span></h3>${(data.items || []).length ? `<ul class="timeline">${data.items.map((c) => `<li><b>${esc(c.code)}</b><time>${esc(fmtDate(c.at))}</time></li>`).join('')}</ul>` : empty('ticket', 'Você ainda não resgatou códigos.')}</div></div>`;
  } });

  /* ----------------------------- LOJA EBCOIN ----------------------------- */
  add({ id: 'loja-ebcoin', title: 'Loja EBCOIN', group: 'career', icon: 'coin', async render(ctx) {
    const { demo, data } = await api.load('/shop/items', EB.demo.shop);
    ctx.after = (root) => { ui.counters(root); root.addEventListener('click', async (e) => { const b = e.target.closest('[data-buy]'); if (!b) return; const it = data.items.find((i) => String(i.id) === b.dataset.buy); const ok = await ui.confirm({ title: 'Confirmar compra', confirmLabel: 'Comprar', body: `<p>Comprar <b>${esc(it.name)}</b> por <b class="gold-t">${fmt(it.price)} EBCOIN</b>?</p>` }); if (!ok) return; report(await api.act('/shop/purchase', { itemId: it.id }), 'Compra concluída', 'O servidor debitou seus EBCOIN.'); }); };
    return `${head('Loja EBCOIN', 'Troque seus EBCOIN por recompensas.', ui.demoTags(demo) + `<span class="chip gold">${icon('coin')} <b data-count="${Number(data.balance) || 0}">0</b> EBCOIN</span>`)}
    <div class="grid g3">${(data.items || []).map((i) => `<div class="card stack"><div class="stat"><div class="ico">${icon('bag')}</div><div><b>${esc(i.name)}</b><div class="muted small">${esc(i.desc || '')}</div></div></div><div class="row between"><span class="gold-t" style="font-family:var(--f-display);font-size:1.5rem">${fmt(i.price)} EBCOIN</span><button class="btn gold sm" data-buy="${esc(i.id)}">Comprar</button></div></div>`).join('') || `<div class="card">${empty('bag', 'A loja está vazia.')}</div>`}</div>`;
  } });

  /* ---------------------------- MINHAS COMPRAS ---------------------------- */
  add({ id: 'minhas-compras', title: 'Minhas Compras', group: 'career', icon: 'bag', async render() {
    const { demo, data } = await api.load('/purchases', EB.demo.purchases);
    return `${head('Minhas Compras', 'Histórico de compras na Loja EBCOIN.', ui.demoTags(demo))}<div class="card">${tbl(['Item', 'Valor', 'Data'], (data.items || []).map((p) => `<tr><td>${esc(p.name)}</td><td>${fmt(p.price)} EBCOIN</td><td>${esc(fmtDate(p.at))}</td></tr>`), 'Você ainda não fez compras.')}</div>`;
  } });

  /* ----------------------------- CAPACITAÇÃO ----------------------------- */
  add({ id: 'capacitacao', title: 'Capacitação (CDP)', group: 'career', icon: 'cap', async render(ctx) {
    const [c, t] = await Promise.all([api.load('/courses', EB.demo.courses), api.load('/trainings', EB.demo.trainings)]);
    ctx.after = (root) => { ui.counters(root); const h = $('#cap-cal', root); if (h) ui.calendar(h, t.data.items.map((x) => ({ at: x.at, title: x.title }))); };
    return `${head('Capacitação (CDP)', 'Seu progresso nos módulos de formação.', ui.demoTags(c.demo))}
    <div class="grid g-main"><div class="card stack">${(c.data.items || []).map((m) => `<div><div class="row between"><b>${esc(m.title)}</b><span class="chip ${m.progress >= 100 ? 'ok' : ''}">${Math.round(m.progress)}%</span></div>${ui.progress(m.progress)}</div>`).join('') || empty('cap', 'Nenhum módulo disponível.')}</div>
    <div class="card"><h3><span class="t">${icon('calendar')} Agenda</span></h3><div id="cap-cal"></div></div></div>`;
  } });

  /* ------------------------- HISTÓRICO DE PATENTES ------------------------- */
  add({ id: 'historico-patentes', title: 'Histórico de Patentes', group: 'career', icon: 'history', async render() {
    const { demo, data } = await api.load('/promotions/history', EB.demo.promotions);
    return `${head('Histórico de Patentes', 'Todas as promoções da sua carreira.', ui.demoTags(demo))}<div class="card">${(data.items || []).length ? `<ul class="timeline">${data.items.map((p) => `<li><b>${esc(p.from)} → <span class="gold-t">${esc(p.to)}</span></b><div class="muted small">Por ${esc(p.by || '—')}${p.note ? ' · ' + esc(p.note) : ''}</div><time>${esc(fmtDate(p.at))}</time></li>`).join('')}</ul>` : empty('history', 'Você ainda não recebeu promoções.')}</div>`;
  } });

  /* ------------------------------ MEU PERFIL ------------------------------ */
  add({ id: 'meu-perfil', title: 'Meu Perfil', group: 'career', icon: 'user', async render() {
    const u = EB.state.user, d = (await api.load('/dashboard', EB.demo.dashboard));
    return `${head('Meu Perfil', 'Dados da sua conta Roblox e da sua carreira.', ui.demoTags(d.demo))}
    <div class="grid g-main"><div class="card row" style="gap:22px"><img class="avatar lg" src="${esc(safeAvatar(u.avatarUrl, u.displayName))}" alt="Seu avatar" width="96" height="96" referrerpolicy="no-referrer">
      <dl class="kv" style="flex:1;min-width:220px"><dt>Nome de exibição</dt><dd>${esc(u.displayName)}</dd><dt>Usuário Roblox</dt><dd>@${esc(u.username)}</dd><dt>ID Roblox</dt><dd>${esc(u.id || '—')}</dd><dt>Conta criada</dt><dd>${u.createdAt ? esc(fmtDate(u.createdAt)) : '—'}</dd><dt>Patente</dt><dd>${esc(d.data.rank || '—')}</dd><dt>Acesso</dt><dd>${can('administrar') ? 'Administração' : 'Membro'}</dd></dl></div>
    <div class="card stack"><h3><span class="t">${icon('shield')} Conta</span></h3>${u.profileUrl && /^https:\/\/www\.roblox\.com\//.test(u.profileUrl) ? `<a class="btn" href="${esc(u.profileUrl)}" target="_blank" rel="noopener noreferrer">Abrir perfil no Roblox</a>` : ''}<button class="btn" data-go="configuracoes">${icon('gear')} Preferências</button><p class="muted small">O EB Manager nunca vê nem guarda sua senha do Roblox.</p></div></div>`;
  } });

  /* ------------------------------- CONQUISTAS ------------------------------- */
  add({ id: 'conquistas', title: 'Conquistas', group: 'career', icon: 'star', async render(ctx) {
    const { demo, data } = await api.load('/achievements', EB.demo.achievements), it = data.items || [];
    const done = it.filter((a) => a.unlocked).length;
    ctx.after = (root) => { ui.counters(root); root.addEventListener('click', (e) => { const a = e.target.closest('.achv.unlocked'); if (a) ui.toast('Conquista desbloqueada: ' + a.dataset.t, 'gold'); }); };
    return `${head('Conquistas', 'Medalhas da sua trajetória.', ui.demoTags(demo) + `<span class="chip gold">${done} de ${it.length} desbloqueadas</span>`)}
    <div class="achv-grid">${it.map((a) => `<div class="achv ${a.unlocked ? 'unlocked' : 'locked'}" data-t="${esc(a.title)}"><div class="medal">${icon(a.unlocked ? (a.icon || 'star') : 'lock')}</div><h4>${esc(a.title)}</h4><p>${esc(a.desc)}</p>${ui.progress(a.goal ? (a.progress / a.goal) * 100 : 0)}<div class="small muted" style="margin-top:6px">${fmt(a.progress)} / ${fmt(a.goal)} · ${esc(a.category)}</div></div>`).join('') || empty('star', 'Sem conquistas por enquanto.')}</div>`;
  } });

  /* ---------------------------- MINHAS ESTATÍSTICAS ---------------------------- */
  add({ id: 'estatisticas', title: 'Minhas Estatísticas', group: 'career', icon: 'chart', async render(ctx) {
    const { demo, data: d } = await api.load('/stats', EB.demo.stats), t = d.totals || {};
    const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    ctx.after = (root) => ui.counters(root);
    const stat = (ic, v, l) => `<div class="card stat"><div class="ico">${icon(ic)}</div><div><div class="v" data-count="${Number(v) || 0}">0</div><div class="l">${l}</div></div></div>`;
    return `${head('Minhas Estatísticas', 'Seu desempenho ao longo do tempo.', ui.demoTags(demo))}
    <div class="stack" style="gap:18px"><div class="grid g4">${stat('pulse', t.points, 'Pontos')}${stat('cap', t.trainings, 'Treinamentos')}${stat('medal', t.promotions, 'Promoções')}${stat('userplus', t.recruits, 'Recrutas')}</div>
    <div class="grid g2"><div class="card"><h3><span class="t">${icon('chart')} Esta semana</span></h3>${ui.bars(d.weekly || [], (d.weekly || []).map((_, i, a) => days[(new Date().getDay() - (a.length - 1 - i) + 14) % 7]), ' pts')}</div>
    <div class="card"><h3><span class="t">${icon('pulse')} Evolução mensal</span></h3>${ui.line(d.monthly || [], d.monthLabels || [], ' pts')}</div></div></div>`;
  } });

  /* ------------------------------- HIERARQUIA ------------------------------- */
  add({ id: 'hierarquia', title: 'Hierarquia', group: 'admin', icon: 'sitemap', async render() {
    const { demo, data } = await api.load('/hierarchy', () => ({ items: ranks().map((n) => ({ name: n })) }));
    const list = (data.items || []).map((x) => x.name), mine = (await api.load('/dashboard', EB.demo.dashboard)).data.rank;
    return `${head('Hierarquia', 'Da base ao topo da carreira.', demo ? ui.badgeBackend() : '')}<div class="rank-ladder">${list.slice().reverse().map((n, i) => { const o = list.length - i; return `<div class="rank-step ${n === mine && !demo ? 'you' : ''}"><span class="ord">${o}</span><b>${esc(n)}</b><span class="stars" aria-hidden="true">${icon('star')}</span></div>`; }).join('')}</div>`;
  } });

  /* ------------------------- GERENCIAMENTO DE MILITARES ------------------------- */
  add({ id: 'militares', title: 'Gerenciamento de Militares', group: 'admin', icon: 'users', admin: true, async render(ctx) {
    if (!can('administrar')) return locked();
    const { demo, data } = await api.load('/personnel', EB.demo.personnel), items = data.items || [];
    ctx.after = (root) => {
      const body = $('tbody', root), paint = () => { const q = $('#m-q', root).value.toLowerCase(), r = $('#m-r', root).value, s = $('#m-s', root).value; $$('tr', body).forEach((tr) => { const p = items[tr.dataset.i]; if (!p) return; tr.hidden = !((p.username + ' ' + p.displayName).toLowerCase().includes(q) && (!r || p.rank === r) && (!s || p.status === s)); }); };
      ['#m-q', '#m-r', '#m-s'].forEach((s) => $(s, root).addEventListener('input', paint));
      body.addEventListener('click', async (e) => { const tr = e.target.closest('tr[data-i]'); if (!tr) return; const p = items[tr.dataset.i]; const lg = await api.load('/logs?user=' + encodeURIComponent(p.username), EB.demo.logs);
        const dr = ui.drawer(`<div class="row between"><h3 style="font-size:1.8rem">Perfil do militar</h3><button class="btn icon sm" data-x aria-label="Fechar">${icon('x')}</button></div><div class="row" style="margin:16px 0">${av(p, 'lg')}<div><b style="font-size:1.1rem">${esc(p.displayName)}</b><div class="muted">@${esc(p.username)}</div></div></div>
        <dl class="kv"><dt>Patente</dt><dd>${esc(p.rank)}</dd><dt>Divisão</dt><dd>${esc(p.division || '—')}</dd><dt>Situação</dt><dd>${esc(p.status || '—')}</dd><dt>Ingresso</dt><dd>${esc(fmtDate(p.joinedAt))}</dd></dl>
        <h3 style="margin:22px 0 10px;font-size:1.3rem">Histórico de ações administrativas</h3>${lg.data.items.length ? `<ul class="timeline">${lg.data.items.map((l) => `<li><b>${esc(l.action)}</b><div class="muted small">por ${esc(l.actor)}</div><time>${esc(fmtDateTime(l.at))}</time></li>`).join('')}</ul>` : empty('history', 'Sem ações registradas.')}
        ${lg.demo || demo ? `<p class="small muted" style="margin-top:14px">${ui.badgeBackend()} Ações administrativas só funcionam com o backend e permissão validada no servidor.</p>` : ''}`);
        dr.el.addEventListener('click', (ev) => { if (ev.target.closest('[data-x]')) dr.close(); }); });
    };
    return `${head('Gerenciamento de Militares', 'Diretório de pessoal e perfis detalhados.', ui.demoTags(demo))}<div class="card"><div class="filters"><input class="input" id="m-q" type="search" placeholder="Buscar usuário Roblox…" aria-label="Buscar militar"><select class="input" id="m-r" aria-label="Filtrar por patente"><option value="">Todas as patentes</option>${rankOptions('')}</select><select class="input" id="m-s" aria-label="Filtrar por situação"><option value="">Todas as situações</option><option>Ativo</option><option>Afastado</option></select></div>
    ${tbl(['Militar', 'Patente', 'Divisão', 'Situação'], items.map((p, i) => `<tr data-i="${i}" tabindex="0" style="cursor:pointer"><td>${who(p)}</td><td>${esc(p.rank)}</td><td>${esc(p.division || '—')}</td><td><span class="chip ${p.status === 'Ativo' ? 'ok' : 'warn'}">${esc(p.status || '—')}</span></td></tr>`), 'Nenhum militar cadastrado.')}</div>`;
  } });

  /* -------------------------------- RELATÓRIOS -------------------------------- */
  add({ id: 'relatorios', title: 'Relatórios', group: 'admin', icon: 'file', admin: true, async render(ctx) {
    if (!can('administrar')) return locked();
    ctx.after = (root) => { $('#exp', root).onclick = async () => {
      const k = $('#e-k', root).value, f = $('#e-f', root).value, per = $('#e-p', root).value;
      const src = { ranking: ['/ranking?period=' + per, () => EB.demo.ranking(per), 'entries'], militares: ['/personnel', EB.demo.personnel, 'items'], patentes: ['/promotions/history', EB.demo.promotions, 'items'], logs: ['/logs', EB.demo.logs, 'items'] }[k];
      const r = await api.load(src[0], src[1]); const rows = r.data[src[2]] || [];
      if (!rows.length) return ui.toast('Não há dados para exportar.', 'err');
      const name = `eb-${k}${r.demo ? '-demonstracao' : ''}-${new Date().toISOString().slice(0, 10)}`;
      const keys = Object.keys(rows[0]).filter((x) => x !== 'avatarUrl');
      if (f === 'csv') download(name + '.csv', csv([keys].concat(rows.map((o) => keys.map((x) => o[x])))), 'text/csv;charset=utf-8'); else download(name + '.json', JSON.stringify(rows.map((o) => { const c = Object.assign({}, o); delete c.avatarUrl; return c; }), null, 2), 'application/json');
      ui.toast(r.demo ? 'Exportado com dados de demonstração.' : 'Relatório exportado.', r.demo ? 'ok' : 'gold');
    }; };
    return `${head('Relatórios', 'Exporte dados para planilhas e análises.', ui.badgeBackend())}<div class="card stack" style="max-width:560px"><h3><span class="t">${icon('download')} Exportar dados</span></h3>
      <div class="field"><label for="e-k">Conjunto de dados</label><select class="input" id="e-k"><option value="ranking">Ranking</option><option value="militares">Militares</option><option value="patentes">Histórico de patentes</option><option value="logs">Registro de ações</option></select></div>
      <div class="field"><label for="e-p">Período do ranking</label><select class="input" id="e-p"><option value="daily">Diário</option><option value="weekly" selected>Semanal</option><option value="monthly">Mensal</option><option value="all">Geral</option></select></div>
      <div class="field"><label for="e-f">Formato</label><select class="input" id="e-f"><option value="csv">CSV (Excel)</option><option value="json">JSON</option></select></div>
      <button class="btn gold" id="exp">${icon('download')} Exportar</button><p class="muted small">Sem backend, o arquivo é gerado com dados de demonstração e marcado no nome.</p></div>`;
  } });

  /* ------------------------------- NOTIFICAÇÕES ------------------------------- */
  const notifHtml = (items) => items.length ? items.map((n) => `<div class="notif ${n.read ? '' : 'unread'}"><div class="ico">${icon(n.type === 'conquista' ? 'star' : n.type === 'treino' ? 'cap' : 'bell')}</div><div><b>${esc(n.title)}</b><p>${esc(n.body)}</p><time>${esc(ago(n.at))}</time></div></div>`).join('') : empty('bell', 'Você está em dia. Nenhuma notificação.');
  EB.notifHtml = notifHtml;
  add({ id: 'notificacoes', title: 'Notificações', group: 'admin', icon: 'bell', async render(ctx) {
    ctx.after = (root) => { $('#mark', root).onclick = () => { EB.app.markAllRead(); EB.app.refresh(); }; };
    return `${head('Notificações', 'Avisos do sistema, treinamentos e conquistas.', (EB.app.notifDemo ? ui.demoTags(true) : '') + '<button class="btn sm" id="mark">Marcar todas como lidas</button>')}<div class="card stack" style="gap:6px">${notifHtml(EB.app.notifs)}</div>`;
  } });

  /* ------------------------------- CONFIGURAÇÕES ------------------------------- */
  add({ id: 'configuracoes', title: 'Configurações', group: 'admin', icon: 'gear', async render(ctx) {
    const p = ui.prefs.get();
    const row = (id, t, d, on) => `<div class="setting"><div><b>${t}</b><span>${d}</span></div><label class="switch"><input type="checkbox" id="${id}" ${on ? 'checked' : ''} aria-label="${t}"><i></i></label></div>`;
    ctx.after = (root) => {
      $('#s-theme', root).onchange = (e) => ui.prefs.set({ theme: e.target.checked ? 'light' : 'dark' });
      $('#s-part', root).onchange = (e) => ui.prefs.set({ particles: e.target.checked });
      $('#s-perf', root).onchange = (e) => ui.prefs.set({ perf: e.target.value });
      $('#s-col', root).onchange = (e) => { ui.prefs.set({ collapsed: e.target.checked }); EB.app.applySidebar(); };
      $('#s-w', root).onclick = openCustomize;
      $('#s-reset', root).onclick = async () => { if (await ui.confirm({ title: 'Restaurar preferências', body: '<p>As preferências visuais voltarão ao padrão.</p>', confirmLabel: 'Restaurar' })) { store.del('prefs'); ui.prefs.apply(); EB.app.applySidebar(); EB.app.refresh(); ui.toast('Preferências restauradas.'); } };
    };
    return `${head('Configurações', 'Preferências salvas neste dispositivo.')}<div class="card" style="max-width:720px">
      ${row('s-theme', 'Tema claro', 'Alterna entre o tema escuro e o claro.', p.theme === 'light')}
      ${row('s-part', 'Partículas flutuantes', 'Efeito decorativo de fundo.', p.particles)}
      ${row('s-col', 'Iniciar com menu recolhido', 'Mais espaço para o conteúdo.', p.collapsed)}
      <div class="setting"><div><b>Modo de desempenho</b><span>Desliga efeitos pesados em tablets mais simples. Automático detecta o aparelho.</span></div><select class="input" id="s-perf" style="width:auto"><option value="auto" ${p.perf === 'auto' ? 'selected' : ''}>Automático</option><option value="on" ${p.perf === 'on' ? 'selected' : ''}>Ativado</option><option value="off" ${p.perf === 'off' ? 'selected' : ''}>Desativado</option></select></div>
      <div class="setting"><div><b>Idioma</b><span>Português do Brasil</span></div><span class="chip">pt-BR</span></div>
      <div class="setting"><div><b>Painel do Início</b><span>Escolha quais cartões aparecem.</span></div><button class="btn sm" id="s-w">Personalizar</button></div>
      <div class="setting"><div><b>Restaurar padrões</b><span>Volta ao visual original.</span></div><button class="btn sm danger" id="s-reset">Restaurar</button></div></div>`;
  } });

  /* --------------------------------- AJUDA --------------------------------- */
  add({ id: 'ajuda', title: 'Central de Ajuda', group: 'admin', icon: 'help', async render() {
    const q = [
      ['Como entro no sistema?', 'Clique em “Entrar com Roblox”. Você será levado à página oficial do Roblox para entrar e autorizar o aplicativo. O EB Manager nunca vê sua senha.'],
      ['Por que vejo “REQUER BACKEND / HOSPEDAGEM”?', 'Esse selo marca funções que dependem do servidor. Sem ele conectado, a tela mostra apenas uma demonstração e nenhuma ação é executada.'],
      ['Quem pode entregar patentes?', 'Somente quem tem permissão administrativa. O servidor confere a permissão a cada pedido.'],
      ['Posso usar o atalho de busca?', 'Sim. Pressione Ctrl + K (ou ⌘ + K) para abrir a busca global e a paleta de comandos.'],
      ['O sistema está lento no meu tablet.', 'Abra Configurações e ative o Modo de desempenho. Ele desliga partículas e desfoques.'],
      ['Tenho menos de 13 anos.', 'O Roblox exige conta de 13 anos ou mais para autorizar aplicativos de terceiros.']
    ];
    return `${head('Central de Ajuda', 'Respostas rápidas para as dúvidas mais comuns.', '<button class="btn sm" data-go="status">' + icon('server') + ' Status do sistema</button>')}<div class="faq stack" style="max-width:780px">${q.map((x) => `<details><summary>${esc(x[0])}${icon('plus')}</summary><p>${esc(x[1])}</p></details>`).join('')}</div>`;
  } });

  /* ------------------------------ STATUS / CALENDÁRIO ------------------------------ */
  add({ id: 'status', title: 'Status do Sistema', group: 'hidden', icon: 'server', async render() {
    const t0 = performance.now(), r = await api.status(), ms = Math.round(performance.now() - t0), d = r.data || {};
    const row = (n, ok, txt) => `<div class="setting"><div><b>${n}</b><span>${txt}</span></div><span class="chip ${ok === true ? 'ok' : ok === false ? 'bad' : 'warn'}"><i class="dot ${ok === true ? 'ok' : ok === false ? 'bad' : 'warn'}"></i>${ok === true ? 'Operacional' : ok === false ? 'Indisponível' : 'Não configurado'}</span></div>`;
    return `${head('Status do Sistema', 'Verificação em tempo real dos serviços.')}<div class="card" style="max-width:720px">
      ${row('Interface', true, 'Carregada neste dispositivo.')}
      ${row('Servidor / API', r.ok, r.ok ? `Resposta em ${ms} ms.` : 'Sem resposta. Hospede o backend para liberar os dados reais.')}
      ${row('Login com Roblox', r.ok ? (d.oauthConfigured ? true : null) : false, d.oauthConfigured ? 'Credenciais OAuth configuradas.' : 'Cadastre as credenciais OAuth no servidor (.env).')}
      ${row('Banco de dados', r.ok ? (d.database ? true : null) : false, d.database ? 'Conectado.' : 'Conecte o banco de dados para ranking, militares e promoções.')}</div>`;
  } });
  add({ id: 'calendario', title: 'Calendário', group: 'hidden', icon: 'calendar', async render(ctx) {
    const { demo, data } = await api.load('/trainings', EB.demo.trainings);
    ctx.after = (root) => ui.calendar($('#full-cal', root), (data.items || []).map((t) => ({ at: t.at, title: t.title })));
    return `${head('Calendário', 'Treinamentos e eventos.', ui.demoTags(demo))}<div class="card" style="max-width:640px"><div id="full-cal"></div></div>`;
  } });

  EB.pages = pages;
  EB.pageMap = Object.fromEntries(pages.map((p) => [p.id, p]));
})(window.EB);

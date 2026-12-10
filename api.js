/* Cliente de API. Toda lógica sensível acontece no servidor. */
(function (EB) {
  const base = () => EB.config.apiBase || '';
  async function req(method, path, body) {
    try {
      const res = await fetch(base() + '/api' + path, {
        method,
        credentials: 'include',
        headers: Object.assign({ Accept: 'application/json' }, method === 'GET' ? {} : { 'Content-Type': 'application/json', 'X-Requested-With': 'EBManager' }),
        body: body ? JSON.stringify(body) : undefined
      });
      let data = null;
      try { data = await res.json(); } catch (e) { /* sem corpo */ }
      return { ok: res.ok, status: res.status, data, offline: false };
    } catch (e) {
      return { ok: false, status: 0, data: null, offline: true };
    }
  }
  EB.api = {
    get: (p) => req('GET', p),
    post: (p, b) => req('POST', p, b || {}),
    /** Carrega dados reais; se o backend não responder, usa a demonstração e sinaliza demo=true. */
    async load(path, demoFn) {
      if (EB.state && EB.state.preview) return { demo: true, data: demoFn() };
      const r = await req('GET', path);
      if (r.ok && r.data) return { demo: false, data: r.data };
      return { demo: true, data: demoFn() };
    },
    /** Executa uma ação. Nunca finge sucesso: só retorna ok quando o servidor confirma. */
    async act(path, body) {
      if (EB.state && EB.state.preview) return { ok: false, message: 'Ação não executada: esta função requer o backend e login com Roblox.' };
      const r = await req('POST', path, body);
      if (r.ok) return { ok: true, data: r.data };
      let message = (r.data && r.data.message) || 'Não foi possível concluir a ação.';
      if (r.offline) message = 'Servidor indisponível. Esta ação requer o backend em hospedagem.';
      else if (r.status === 501) message = 'Ação não executada: esta função ainda não foi conectada ao banco de dados.';
      else if (r.status === 401) message = 'Sua sessão expirou. Entre novamente com o Roblox.';
      else if (r.status === 403) message = 'Você não tem permissão para executar esta ação.';
      return { ok: false, message };
    },
    me: () => req('GET', '/me'),
    status: () => req('GET', '/status'),
    async logout() {
      try { await fetch(base() + '/auth/logout', { method: 'POST', credentials: 'include', headers: { 'X-Requested-With': 'EBManager' } }); } catch (e) { /* ignore */ }
    }
  };
})(window.EB);

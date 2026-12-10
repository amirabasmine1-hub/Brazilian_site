/* Dados de DEMONSTRAÇÃO (formato idêntico ao esperado da API).
   Nada aqui representa pessoas reais. Tudo é rotulado como demonstração na interface. */
(function (EB) {
  const { initialsAvatar } = EB.u;
  const day = 86400000;
  const ago = (d, h = 0) => new Date(Date.now() - d * day - h * 3600000).toISOString();
  const ahead = (d, h = 0) => new Date(Date.now() + d * day + h * 3600000).toISOString();
  const ranks = () => EB.config.ranks;

  const person = (i) => ({
    userId: null, username: 'demo_' + String(i).padStart(2, '0'), displayName: 'Militar demonstrativo ' + String(i).padStart(2, '0'),
    avatarUrl: initialsAvatar('M'), rank: ranks()[i % 6], division: 'Divisão de exemplo ' + (1 + (i % 3)),
    status: i % 7 === 0 ? 'Afastado' : 'Ativo', joinedAt: ago(30 + i * 9)
  });

  EB.demo = {
    dashboard: () => ({
      rank: ranks()[0], nextRank: ranks()[1], progress: 42,
      stats: { points: 1280, promotions: 3, trainings: 12, recruits: 5 },
      weekly: [38, 52, 41, 67, 59, 83, 74],
      activities: [
        { text: 'Exemplo: treinamento concluído', at: ago(0, 2) },
        { text: 'Exemplo: pontos adicionados ao seu perfil', at: ago(1) },
        { text: 'Exemplo: novo recrutamento registrado', at: ago(2) },
        { text: 'Exemplo: patente atualizada', at: ago(5) }
      ],
      trainings: [
        { title: 'Treinamento de exemplo — Básico', at: ahead(1, 3) },
        { title: 'Treinamento de exemplo — Liderança', at: ahead(3, 1) },
        { title: 'Treinamento de exemplo — Operações', at: ahead(6) }
      ],
      announcements: [
        { title: 'Comunicado de exemplo', body: 'Os comunicados oficiais aparecerão aqui quando o backend estiver conectado.', at: ago(1) },
        { title: 'Atualização do sistema', body: 'EB Manager 2.0 — Ultimate Edition em modo de pré-visualização.', at: ago(2) }
      ]
    }),
    ranking: (period = 'weekly') => {
      const k = { daily: 0.18, weekly: 1, monthly: 4.2, all: 26 }[period] || 1;
      return { entries: Array.from({ length: 12 }, (_, i) => ({
        pos: i + 1, userId: null, username: 'demo_' + String(i + 1).padStart(2, '0'), displayName: 'Militar demonstrativo ' + String(i + 1).padStart(2, '0'),
        avatarUrl: initialsAvatar(String(i + 1)), rank: ranks()[Math.max(0, 11 - i)], points: Math.round((1500 - i * 97) * k),
        promotions: Math.max(0, 6 - Math.floor(i / 2)), move: [2, 0, -1, 1, 0, 3, -2, 0, 1, -1, 0, 2][i]
      })) };
    },
    personnel: () => ({ items: Array.from({ length: 14 }, (_, i) => person(i + 1)) }),
    notifications: () => ({ items: [
      { id: 'd1', type: 'sistema', title: 'Bem-vindo ao EB Manager 2.0', body: 'Você está explorando a pré-visualização. Conecte o backend para dados reais.', at: ago(0, 1), read: false },
      { id: 'd2', type: 'conquista', title: 'Conquista de exemplo', body: 'Assim aparecem as conquistas desbloqueadas.', at: ago(0, 3), read: false },
      { id: 'd3', type: 'treino', title: 'Treinamento de exemplo amanhã', body: 'Lembretes de treinamentos aparecem nesta central.', at: ago(1), read: true }
    ] }),
    achievements: () => ({ items: [
      { id: 'a1', title: 'Primeiro passo', desc: 'Faça seu primeiro login.', category: 'Carreira', icon: 'rocket', unlocked: true, progress: 1, goal: 1 },
      { id: 'a2', title: 'Recruta dedicado', desc: 'Conclua 5 treinamentos.', category: 'Treinamento', icon: 'cap', unlocked: false, progress: 3, goal: 5 },
      { id: 'a3', title: 'Em ascensão', desc: 'Receba sua primeira promoção.', category: 'Promoção', icon: 'up', unlocked: true, progress: 1, goal: 1 },
      { id: 'a4', title: 'Líder de tropa', desc: 'Recrute 10 militares.', category: 'Recrutamento', icon: 'userplus', unlocked: false, progress: 5, goal: 10 },
      { id: 'a5', title: 'Veterano', desc: 'Complete 100 dias de serviço.', category: 'Carreira', icon: 'shield', unlocked: false, progress: 34, goal: 100 },
      { id: 'a6', title: 'Pódio', desc: 'Alcance o top 3 do ranking.', category: 'Ranking', icon: 'trophy', unlocked: false, progress: 0, goal: 1 },
      { id: 'a7', title: 'Colecionador', desc: 'Faça 3 compras na Loja EBCOIN.', category: 'Recompensa', icon: 'bag', unlocked: false, progress: 1, goal: 3 },
      { id: 'a8', title: 'Estrela dourada', desc: 'Receba uma recompensa especial.', category: 'Especial', icon: 'star', unlocked: false, progress: 0, goal: 1 }
    ] }),
    stats: () => ({
      weekly: [38, 52, 41, 67, 59, 83, 74], monthly: [210, 260, 305, 290, 340, 410],
      monthLabels: ['Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'],
      totals: { points: 1280, trainings: 12, promotions: 3, recruits: 5, days: 34 }
    }),
    shop: () => ({ balance: 0, items: Array.from({ length: 6 }, (_, i) => ({ id: 's' + i, name: 'Item da loja (exemplo) ' + (i + 1), desc: 'Descrição de exemplo do item.', price: 100 * (i + 1) })) }),
    purchases: () => ({ items: [] }),
    codes: () => ({ items: [] }),
    referrals: () => ({ code: null, invited: 0, goal: 10, rewards: [{ at: 3, label: 'Recompensa de exemplo' }, { at: 10, label: 'Promoção por indicação (exemplo)' }] }),
    promotions: () => ({ items: [
      { at: ago(40), from: ranks()[0], to: ranks()[1], by: 'Exemplo', note: 'Registro de demonstração' },
      { at: ago(15), from: ranks()[1], to: ranks()[2], by: 'Exemplo', note: 'Registro de demonstração' }
    ] }),
    trainings: () => ({ items: [
      { id: 't1', title: 'Treinamento de exemplo — Básico', at: ahead(1, 3), seats: 20, enrolled: false },
      { id: 't2', title: 'Treinamento de exemplo — Liderança', at: ahead(3, 1), seats: 12, enrolled: false },
      { id: 't3', title: 'Treinamento de exemplo — Operações', at: ahead(6), seats: 15, enrolled: false },
      { id: 't4', title: 'Treinamento de exemplo — Instrutor', at: ahead(12), seats: 8, enrolled: false }
    ] }),
    courses: () => ({ items: [
      { title: 'Módulo básico (exemplo)', progress: 100 }, { title: 'Módulo de liderança (exemplo)', progress: 55 }, { title: 'Módulo de operações (exemplo)', progress: 10 }
    ] }),
    records: () => ({ items: [] }),
    logs: () => ({ items: [
      { at: ago(0, 2), actor: 'Sistema', action: 'Modo de pré-visualização iniciado', target: '—' },
      { at: ago(1), actor: 'Sistema', action: 'Exemplo de registro administrativo', target: 'demo_01' }
    ] })
  };
})(window.EB);

/* Configuração central. Nada secreto aqui: segredos ficam no servidor (.env). */
window.EB = window.EB || {};
EB.config = {
  appName: 'EB Manager 2.0',
  apiBase: '',            // ex.: 'https://api.seudominio.com.br' se o front ficar em outro domínio
  loadingMs: 900,         // carregamento visual curto; a API não bloqueia a abertura
  ranks: [                // Hierarquia padrão. Em produção, carregue de GET /api/hierarchy
    'Soldado', 'Cabo', '3º Sargento', '2º Sargento', '1º Sargento', 'Subtenente',
    'Aspirante a Oficial', '2º Tenente', '1º Tenente', 'Capitão', 'Major',
    'Tenente-Coronel', 'Coronel', 'General de Brigada', 'General de Divisão',
    'General de Exército', 'Marechal'
  ]
};

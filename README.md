# Brazilian_site
# EB Manager 2.0 — Ultimate Edition

Plataforma de gestão militar em HTML5 + CSS3 + JavaScript puro, com backend Node/Express para o login oficial do Roblox (OAuth 2.0 + PKCE).

## Como rodar

```bash
npm install
cp .env.example .env     # preencha as credenciais do Roblox
npm start                # http://localhost:3000
```

Sem `.env`, o sistema abre normalmente em **modo de pré-visualização** (dados de demonstração, nenhuma ação executada).

## Ativar o login com Roblox

1. No Creator Hub, registre um aplicativo OAuth 2.0 (a conta precisa ter verificação de identidade).
2. Escopos: `openid` e `profile`. Redirect URL: `https://SEU-DOMINIO/auth/callback`.
3. Coloque `ROBLOX_CLIENT_ID`, `ROBLOX_CLIENT_SECRET` e `ROBLOX_REDIRECT_URI` no `.env` (o valor deve ser idêntico ao cadastrado).
4. Defina `ADMIN_ROBLOX_IDS` com os IDs que terão acesso administrativo.

Fluxo implementado em `server/index.js`: `state` aleatório vinculado ao navegador por cookie, PKCE (S256), troca do código no servidor, perfil lido do endpoint oficial, sessão em cookie `HttpOnly`. O Client Secret nunca chega ao front-end. Se qualquer etapa falhar, o usuário vê uma mensagem de erro e nada é aceito como login.

Confira os endpoints e escopos na referência oficial: https://create.roblox.com/docs/cloud/auth/oauth2-reference

## Estrutura

```
server/index.js      OAuth, sessões, cabeçalhos de segurança, stubs da API (501)
public/index.html    Casca: carregamento, portal de login, aplicação
public/css/          Sistema visual (roxo + dourado, tema claro, modo desempenho)
public/js/config.js  Hierarquia de patentes e configurações
public/js/api.js     Cliente de API (nunca finge sucesso)
public/js/data.js    Dados de DEMONSTRAÇÃO (mesmo formato da API)
public/js/ui.js      Toasts, modais, gráficos, calendário, partículas, tema
public/js/pages.js   Todas as páginas
public/js/app.js     Boot (3 s), login, router, paleta de comandos, notificações
```

## Contrato da API (implemente no servidor)

Todas as rotas abaixo respondem `501` até você conectá-las ao banco. O front-end troca para dados reais automaticamente quando recebe `200`.

| Rota | Formato esperado |
|---|---|
| `GET /api/dashboard` | `{rank, nextRank, progress, stats:{points,promotions,trainings,recruits}, weekly:[7], activities:[{text,at}], trainings:[{title,at}], announcements:[{title,body,at}]}` |
| `GET /api/ranking?period=daily\|weekly\|monthly\|all` | `{entries:[{pos,userId,username,displayName,avatarUrl,rank,points,promotions,move}]}` |
| `GET /api/personnel` | `{items:[{userId,username,displayName,avatarUrl,rank,division,status,joinedAt}]}` |
| `POST /api/promotions` | body `{userIds:[], toRank}` — **valide permissão e requisitos no servidor** |
| `GET /api/promotions/history` | `{items:[{at,from,to,by,note}]}` |
| `GET /api/trainings`, `POST /api/trainings/register` | `{items:[{id,title,at,seats,enrolled}]}` / body `{id}` |
| `GET/POST /api/records` | `{items:[{type,date,notes}]}` / body `{type,date,participants,notes}` |
| `GET /api/shop/items`, `POST /api/shop/purchase`, `GET /api/purchases` | `{balance,items:[{id,name,desc,price}]}` / body `{itemId}` |
| `POST /api/codes/redeem`, `GET /api/codes` | body `{code}` |
| `GET /api/referrals` | `{code,invited,goal,rewards:[{at,label}]}` |
| `GET /api/notifications`, `POST /api/notifications/read` | `{items:[{id,type,title,body,at,read}]}` |
| `GET /api/achievements`, `GET /api/stats`, `GET /api/hierarchy`, `GET /api/logs`, `GET /api/courses` | veja `public/js/data.js` |

Regras importantes: a checagem de permissão no front-end é só visual. Toda ação administrativa deve ser autorizada em `server/index.js` (use `req.isAdmin` ou o cargo real do militar). Ao salvar dados, grave também um registro de atividade (`/api/logs`).

## Hospedagem independente

Use qualquer serviço que rode Node 18+ (VPS, Render, Railway, Fly.io…). Defina `NODE_ENV=production`, sirva por HTTPS (obrigatório para o cookie seguro) e use o mesmo domínio no Redirect URL do Roblox. As sessões ficam em memória; para mais de uma instância troque por Redis ou banco.

## Desempenho em tablets Android

O modo **Automático** ativa o modo de desempenho em aparelhos com 4 núcleos ou menos / pouca memória: sem desfoque, sem partículas, sem animações de fundo. Também pode ser ligado em Configurações. `prefers-reduced-motion` é respeitado.


## Correção da tela de carregamento

A inicialização agora não fica presa quando a API/backend está indisponível. O painel abre o portal de acesso ou a pré-visualização mesmo em hospedagens estáticas, como GitHub Pages. A consulta de sessão tem tempo limite e o carregamento das notificações também não bloqueia a interface.

**Importante:** o GitHub Pages hospeda somente os arquivos estáticos. Para login oficial do Roblox e dados reais, publique também o servidor Node.js em uma hospedagem compatível e configure as variáveis do arquivo `.env`.

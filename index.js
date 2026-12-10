'use strict';
/**
 * EB Manager 2.0 — Servidor (OAuth 2.0 Roblox + API)
 *
 * - Fluxo: Authorization Code + PKCE (S256), validação de "state" vinculada ao navegador.
 * - O Client Secret fica SOMENTE aqui (variáveis de ambiente). Nunca vai para o front-end.
 * - Nenhuma senha do Roblox passa por este sistema: o login acontece na página oficial do Roblox.
 * - Endpoints de dados (ranking, militares, promoções…) respondem 501 até você conectar o banco.
 */
require('dotenv').config();
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const cookieParser = require('cookie-parser');

const {
  PORT = 3000,
  NODE_ENV = 'development',
  ROBLOX_CLIENT_ID,
  ROBLOX_CLIENT_SECRET,
  ROBLOX_REDIRECT_URI,
  ADMIN_ROBLOX_IDS = '',
} = process.env;

const isProd = NODE_ENV === 'production';
const ROBLOX = {
  authorize: 'https://apis.roblox.com/oauth/v1/authorize',
  token: 'https://apis.roblox.com/oauth/v1/token',
  userinfo: 'https://apis.roblox.com/oauth/v1/userinfo',
};
const oauthConfigured = Boolean(ROBLOX_CLIENT_ID && ROBLOX_CLIENT_SECRET && ROBLOX_REDIRECT_URI);
const admins = new Set(ADMIN_ROBLOX_IDS.split(',').map((s) => s.trim()).filter(Boolean));

const b64url = (buf) => Buffer.from(buf).toString('base64url');
const rand = (n = 32) => b64url(crypto.randomBytes(n));
const safeEqual = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

/** Armazenamento em memória. Em produção com várias instâncias, troque por Redis/banco. */
const pending = new Map(); // state -> { verifier, exp }
const sessions = new Map(); // sid -> { user, exp }
const hits = new Map(); // ip -> { n, reset }
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of pending) if (v.exp < now) pending.delete(k);
  for (const [k, v] of sessions) if (v.exp < now) sessions.delete(k);
  for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
}, 60_000).unref();

const cookieBase = { httpOnly: true, sameSite: 'lax', secure: isProd, path: '/' };

const app = express();
app.disable('x-powered-by');
if (isProd) app.set('trust proxy', 1);
app.use(cookieParser());
app.use(express.json({ limit: '100kb' }));

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src https://fonts.gstatic.com",
      "img-src 'self' data: https://*.rbxcdn.com",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; ')
  );
  next();
});

/** Limite simples de requisições nas rotas de autenticação. */
function limit(max, windowMs) {
  return (req, res, next) => {
    const now = Date.now();
    const rec = hits.get(req.ip) || { n: 0, reset: now + windowMs };
    if (rec.reset < now) { rec.n = 0; rec.reset = now + windowMs; }
    rec.n += 1;
    hits.set(req.ip, rec);
    if (rec.n > max) return res.status(429).json({ error: 'muitas_requisicoes', message: 'Muitas tentativas. Aguarde um minuto.' });
    next();
  };
}

function getSession(req) {
  const sid = req.cookies.eb_sid;
  if (!sid) return null;
  const s = sessions.get(sid);
  if (!s || s.exp < Date.now()) { sessions.delete(sid); return null; }
  return s;
}

/* ------------------------------ Autenticação ------------------------------ */

app.get('/auth/login', limit(30, 60_000), (req, res) => {
  if (!oauthConfigured) return res.redirect('/#/auth/indisponivel');
  const state = rand(32);
  const verifier = rand(64);
  const challenge = b64url(crypto.createHash('sha256').update(verifier).digest());
  pending.set(state, { verifier, exp: Date.now() + 10 * 60_000 });
  // O cookie vincula o "state" a ESTE navegador (proteção contra CSRF de login).
  res.cookie('eb_oauth', state, { ...cookieBase, maxAge: 10 * 60_000 });

  const url = new URL(ROBLOX.authorize);
  url.search = new URLSearchParams({
    client_id: ROBLOX_CLIENT_ID,
    redirect_uri: ROBLOX_REDIRECT_URI,
    scope: 'openid profile',
    response_type: 'code',
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  }).toString();
  res.redirect(url.toString());
});

app.get('/auth/callback', limit(30, 60_000), async (req, res) => {
  const { code, state, error } = req.query;
  const bound = req.cookies.eb_oauth;
  res.clearCookie('eb_oauth', cookieBase);

  if (error) return res.redirect(error === 'access_denied' ? '/#/auth/cancelado' : '/#/auth/erro');

  const entry = typeof state === 'string' ? pending.get(state) : null;
  if (typeof state === 'string') pending.delete(state); // uso único
  if (!entry || entry.exp < Date.now() || !bound || !safeEqual(bound, state) || typeof code !== 'string') {
    return res.redirect('/#/auth/erro');
  }

  try {
    const tokenRes = await fetch(ROBLOX.token, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        code_verifier: entry.verifier,
        client_id: ROBLOX_CLIENT_ID,
        client_secret: ROBLOX_CLIENT_SECRET,
      }),
    });
    if (!tokenRes.ok) throw new Error('token_' + tokenRes.status);
    const tokens = await tokenRes.json();
    if (!tokens.access_token) throw new Error('sem_access_token');

    const infoRes = await fetch(ROBLOX.userinfo, { headers: { Authorization: `Bearer ${tokens.access_token}` } });
    if (!infoRes.ok) throw new Error('userinfo_' + infoRes.status);
    const info = await infoRes.json();
    if (!info.sub) throw new Error('perfil_invalido');

    const created = Number(info.created_at);
    const user = {
      id: String(info.sub),
      username: info.preferred_username || info.name || '',
      displayName: info.nickname || info.name || info.preferred_username || '',
      avatarUrl: typeof info.picture === 'string' ? info.picture : null,
      profileUrl: info.profile || `https://www.roblox.com/users/${info.sub}/profile`,
      createdAt: created ? new Date((created < 1e12 ? created * 1000 : created)).toISOString() : null,
    };

    // Só chegamos aqui com resposta verificada do Roblox. Tokens não são armazenados.
    const sid = rand(32);
    sessions.set(sid, { user, exp: Date.now() + 7 * 24 * 3600_000 });
    res.cookie('eb_sid', sid, { ...cookieBase, maxAge: 7 * 24 * 3600_000 });
    res.redirect('/#/inicio');
  } catch (err) {
    console.error('[auth] falha no callback:', err.message);
    res.redirect('/#/auth/erro');
  }
});

app.post('/auth/logout', (req, res) => {
  if (req.get('X-Requested-With') !== 'EBManager') return res.status(400).json({ error: 'requisicao_invalida' });
  const sid = req.cookies.eb_sid;
  if (sid) sessions.delete(sid);
  res.clearCookie('eb_sid', cookieBase);
  res.json({ ok: true });
});

/* --------------------------------- API ----------------------------------- */

app.get('/api/status', (req, res) => {
  res.json({
    backend: true,
    oauthConfigured,
    database: false, // altere quando conectar o banco de dados
    time: new Date().toISOString(),
  });
});

app.get('/api/me', (req, res) => {
  const s = getSession(req);
  if (!s) return res.status(401).json({ error: 'nao_autenticado', message: 'Faça login com o Roblox.' });
  const permissions = admins.has(s.user.id) ? ['membro', 'administrar'] : ['membro'];
  res.json({ ...s.user, permissions });
});

/** Tudo abaixo exige sessão válida. */
app.use('/api', (req, res, next) => {
  const s = getSession(req);
  if (!s) return res.status(401).json({ error: 'nao_autenticado', message: 'Faça login com o Roblox.' });
  req.session = s;
  req.isAdmin = admins.has(s.user.id);
  if (req.method !== 'GET' && req.get('X-Requested-With') !== 'EBManager') {
    return res.status(400).json({ error: 'requisicao_invalida', message: 'Requisição não reconhecida.' });
  }
  next();
});

/**
 * PONTOS DE INTEGRAÇÃO — implemente conforme o seu banco de dados.
 * Ações administrativas SEMPRE devem checar req.isAdmin (ou o cargo real do militar) aqui no servidor.
 *
 *   GET  /api/dashboard            GET  /api/ranking?period=daily|weekly|monthly|all
 *   GET  /api/personnel?q=         GET  /api/hierarchy
 *   POST /api/promotions           GET  /api/promotions/history
 *   GET  /api/trainings            POST /api/trainings/register
 *   POST /api/records              GET  /api/records
 *   GET  /api/shop/items           POST /api/shop/purchase       GET /api/purchases
 *   POST /api/codes/redeem         GET  /api/referrals
 *   GET  /api/notifications        GET  /api/achievements        GET /api/stats
 *   GET  /api/logs
 */
app.all('/api/*', (req, res) => {
  res.status(501).json({
    error: 'nao_implementado',
    message: 'Esta função ainda não foi conectada ao banco de dados.',
  });
});

app.use(express.static(path.join(__dirname, '..', 'public'), { extensions: ['html'], maxAge: isProd ? '1h' : 0 }));

app.listen(PORT, () => {
  console.log(`EB Manager 2.0 em http://localhost:${PORT}`);
  if (!oauthConfigured) console.warn('⚠ OAuth do Roblox não configurado (veja .env.example). O sistema abrirá em modo de pré-visualização.');
});

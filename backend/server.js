// WESKER STORE API
// حسابات (اسم + يوزر + كلمة سر)، تقييمات وتعليقات علنية، مفضلة مرتبطة بالحساب، مشاهدات، وإشعارات Web Push.
// التشغيل: npm i && npm start   (Render / Railway / VPS)
// المتغيرات: SECRET (إلزامي)، ORIGIN، SITE_URL، VAPID_*، ADMIN_NOTIFY_KEY، FIREBASE_SERVICE_ACCOUNT (اختياري لحفظ دائم)
'use strict';
const http = require('http'), crypto = require('crypto'), fs = require('fs');
let webpush = null; try { webpush = require('web-push'); } catch (e) { console.warn('web-push غير مثبت: الإشعارات معطلة'); }

const {
  SECRET, ORIGIN = '*', VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY,
  VAPID_SUBJECT = 'mailto:admin@weskerstore.com', ADMIN_NOTIFY_KEY,
  DATA_FILE = 'data.json', PORT = 3000
} = process.env;
if (!SECRET || SECRET.length < 16) { console.error('ضع المتغير SECRET (نص عشوائي طويل 16 حرفاً على الأقل)'); process.exit(1); }
const SITE_URL = (process.env.SITE_URL || 'https://weskerstore.com').replace(/\/$/, '');
const POSTS_URL = process.env.POSTS_URL || SITE_URL + '/data/posts.json';
const pushOn = () => !!(webpush && VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY);
if (pushOn()) webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

/* ================= قاعدة البيانات: ملف محلي + Firebase Realtime Database (اختياري) ================= */
// مع FIREBASE_SERVICE_ACCOUNT تُحفظ كل البيانات في Realtime Database (مسار site/) فلا تضيع عند إعادة تشغيل الاستضافة.
const KEYS = ['n', 'users', 'reviews', 'views', 'favs', 'pushSubscriptions', 'notified', 'watchInit'];
const fresh = () => ({ n: 0, users: {}, reviews: {}, views: {}, favs: {}, pushSubscriptions: [], notified: {}, watchInit: 0 });
let DB = fresh(), fdb = null, fbTimer = null, fbReady = true; const fbSent = {};
try { Object.assign(DB, JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'))); } catch (e) { /* أول تشغيل */ }

function normalize() {
  for (const k of KEYS) if (DB[k] === undefined || DB[k] === null) DB[k] = fresh()[k];
  if (!Array.isArray(DB.pushSubscriptions)) DB.pushSubscriptions = Object.values(DB.pushSubscriptions || {});
  // ترحيل النظام القديم (دخول بالبريد + تقييمات وتعليقات منفصلة) إلى المراجعات الجديدة
  for (const key of Object.keys(DB.users)) if (!DB.users[key].username) delete DB.users[key];
  if (DB.comments || DB.ratings) {
    for (const [pid, m] of Object.entries(DB.ratings || {})) for (const [uid, s] of Object.entries(m)) {
      (DB.reviews[pid] = DB.reviews[pid] || {})[uid] = { stars: s, text: '', ts: Date.now(), legacy: true };
    }
    for (const [pid, arr] of Object.entries(DB.comments || {})) for (const c of [...arr].reverse()) {
      const r = (DB.reviews[pid] = DB.reviews[pid] || {})[c.uid] = (DB.reviews[pid] || {})[c.uid] || { stars: 0, ts: c.ts, legacy: true };
      r.text = c.text; r.ts = c.ts; r.legacyName = c.name;
    }
    delete DB.comments; delete DB.ratings;
  }
  rebuildIndex();
}
let BY_ID = {};
function rebuildIndex() { BY_ID = {}; for (const u of Object.values(DB.users)) BY_ID[u.id] = u; }

function save() {
  fs.writeFile(DATA_FILE, JSON.stringify(DB), () => {});
  if (fdb) queueSync();
}
function queueSync() {
  if (fbTimer || !fbReady) return;
  fbTimer = setTimeout(async () => {
    fbTimer = null;
    try {
      const upd = {}, sent = {};
      for (const k of KEYS) { const j = JSON.stringify(DB[k]); if (fbSent[k] !== j) { upd['site/' + k] = JSON.parse(j); sent[k] = j; } }
      if (Object.keys(upd).length) { await fdb.ref().update(upd); Object.assign(fbSent, sent); }
    } catch (e) { console.error('RTDB sync failed:', e.message); setTimeout(queueSync, 5000); }
  }, 400);
}
async function initFirebase() {
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) return;
  try {
    const fa = require('firebase-admin');
    fa.initializeApp({
      credential: fa.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)),
      databaseURL: process.env.FIREBASE_DATABASE_URL || 'https://wesker-store-default-rtdb.firebaseio.com'
    });
    fdb = fa.database(); fbReady = false;
    const v = (await fdb.ref('site').once('value')).val();
    if (v) { for (const k of KEYS) if (v[k] !== undefined) DB[k] = v[k]; for (const k of KEYS) fbSent[k] = JSON.stringify(DB[k] ?? fresh()[k]); }
    normalize(); fbReady = true; queueSync();
    console.log('Firebase RTDB متصل: بيانات الموقع محفوظة بشكل دائم');
  } catch (e) { console.error('Firebase init failed:', e.message); process.exit(1); }
}
normalize();

/* ================= إطار HTTP صغير (بدون express) ================= */
const routes = [];
const add = (method, path, ...handlers) => routes.push({
  method, handlers,
  re: new RegExp('^' + path.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '/?$')
});
const get = (p, ...h) => add('GET', p, ...h), post = (p, ...h) => add('POST', p, ...h),
  put = (p, ...h) => add('PUT', p, ...h), del = (p, ...h) => add('DELETE', p, ...h);
const origins = ORIGIN.split(',').map(s => s.trim()).filter(Boolean);
function cors(req, res) {
  const o = req.headers.origin;
  if (origins.includes('*')) res.setHeader('Access-Control-Allow-Origin', '*');
  else if (o && origins.includes(o)) { res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Vary', 'Origin'); }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,x-admin-key');
  res.setHeader('Access-Control-Max-Age', '86400');
}
function readBody(req, limit = 16 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0, over = false; const chunks = [];
    req.on('data', c => { if (over) return; size += c.length; if (size > limit) { over = true; chunks.length = 0; reject(Object.assign(new Error('big'), { code: 413 })); } else chunks.push(c); });
    req.on('end', () => { if (over) return; if (!chunks.length) return resolve({}); try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch (e) { reject(Object.assign(new Error('json'), { code: 400 })); } });
    req.on('error', reject);
  });
}
const server = http.createServer(async (req, res) => {
  cors(req, res);
  res.status = n => { res.statusCode = n; return res; };
  res.json = o => { if (!res.headersSent) { res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); } res.end(JSON.stringify(o)); };
  req.get = h => req.headers[String(h).toLowerCase()];
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  req.ip = fwd || req.socket.remoteAddress || '';
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  const url = new URL(req.url, 'http://x'); req.path = url.pathname; req.query = Object.fromEntries(url.searchParams);
  let hit = null;
  for (const r of routes) { if (r.method !== req.method) continue; const m = r.re.exec(req.path); if (m) { hit = { r, params: m.groups || {} }; break; } }
  if (!hit) return res.status(404).json({ error: 'notfound' });
  req.params = hit.params;
  try {
    if (['POST', 'PUT', 'DELETE'].includes(req.method)) req.body = await readBody(req); else req.body = {};
    let i = 0; const next = () => { const h = hit.r.handlers[i++]; if (h) return h(req, res, next); };
    await next();
  } catch (e) {
    if (res.headersSent) return;
    if (e.code === 413 || e.code === 400) { res.setHeader('Connection', 'close'); return res.status(e.code).json({ error: e.code === 413 ? 'big' : 'json' }); }
    console.error(e); res.status(500).json({ error: 'server' });
  }
});

/* ================= أدوات: توقيع الجلسات، تحديد المعدل ================= */
const sign = b => crypto.createHmac('sha256', SECRET).update(b).digest('base64url');
const token = id => { const b = Buffer.from(JSON.stringify({ id, exp: Date.now() + 90 * 864e5 })).toString('base64url'); return b + '.' + sign(b); };
function userFrom(req) {
  const h = (req.headers.authorization || '').slice(7), [b, s] = h.split('.');
  if (!b || !s) return null;
  const a = Buffer.from(s), c = Buffer.from(sign(b)); if (a.length !== c.length || !crypto.timingSafeEqual(a, c)) return null;
  let p; try { p = JSON.parse(Buffer.from(b, 'base64url')); } catch (e) { return null; }
  const u = BY_ID[p.id]; return !u || p.exp < Date.now() ? null : u;
}
const auth = (req, res, next) => { const u = userFrom(req); if (!u) return res.status(401).json({ error: 'auth' }); req.u = u; next(); };
const hits = new Map();
const limit = (k, max, ms) => { const n = Date.now(), a = (hits.get(k) || []).filter(x => n - x < ms); if (a.length >= max) { hits.set(k, a); return false; } a.push(n); hits.set(k, a); return true; };
setInterval(() => { const n = Date.now(); for (const [k, a] of hits) { const f = a.filter(x => n - x < 36e5); if (f.length) hits.set(k, f); else hits.delete(k); } }, 6e5).unref();
const adminOk = req => { const a = Buffer.from(String(req.get('x-admin-key') || '')), b = Buffer.from(String(ADMIN_NOTIFY_KEY || '')); return b.length > 0 && a.length === b.length && crypto.timingSafeEqual(a, b); };
const admin = (req, res, next) => adminOk(req) ? next() : res.status(401).json({ error: 'admin_auth' });

/* ================= الحسابات: اسم + يوزر + كلمة سر ================= */
const USER_RE = /^[a-z0-9_]{3,20}$/, NAME_RE = /^[\p{L}\p{N}][\p{L}\p{N} _.\-]{1,29}$/u;
const RESERVED = new Set(['admin', 'administrator', 'root', 'system', 'support', 'wesker', 'weskerstore', 'moderator', 'mod', 'owner', 'staff']);
const pub = u => ({ id: u.id, name: u.name, username: u.username, created: u.created });
const scrypt = (pw, salt) => new Promise((res, rej) => crypto.scrypt(pw, salt, 64, (e, k) => e ? rej(e) : res(k)));
const DUMMY_SALT = crypto.randomBytes(16);
async function hashPw(pw) { const salt = crypto.randomBytes(16); return { salt: salt.toString('hex'), hash: (await scrypt(pw, salt)).toString('hex') }; }
async function checkPw(u, pw) {
  if (!u) { await scrypt(pw, DUMMY_SALT); return false; }   // يمنع كشف وجود اليوزر عبر زمن الاستجابة
  const k = await scrypt(pw, Buffer.from(u.salt, 'hex')), h = Buffer.from(u.hash, 'hex');
  return k.length === h.length && crypto.timingSafeEqual(k, h);
}
const cleanName = s => String(s || '').trim().replace(/\s+/g, ' ');
const cleanUser = s => String(s || '').trim().toLowerCase();
const goodPw = p => typeof p === 'string' && p.length >= 6 && p.length <= 64;

get('/auth/check', (req, res) => {
  if (!limit('chk' + req.ip, 40, 6e5)) return res.status(429).json({ error: 'slow' });
  const u = cleanUser(req.query.username);
  res.json({ valid: USER_RE.test(u), available: USER_RE.test(u) && !DB.users[u] && !RESERVED.has(u) });
});
post('/auth/register', async (req, res) => {
  if (!limit('reg' + req.ip, 8, 36e5)) return res.status(429).json({ error: 'slow' });
  const name = cleanName(req.body.name), username = cleanUser(req.body.username), password = req.body.password;
  if (!NAME_RE.test(name)) return res.status(400).json({ error: 'name' });
  if (!USER_RE.test(username)) return res.status(400).json({ error: 'username' });
  if (!goodPw(password)) return res.status(400).json({ error: 'password' });
  if (DB.users[username] || RESERVED.has(username)) return res.status(409).json({ error: 'taken' });
  const { salt, hash } = await hashPw(password);
  if (DB.users[username]) return res.status(409).json({ error: 'taken' });   // سباق متزامن
  const u = DB.users[username] = { id: 'WK-' + String(++DB.n).padStart(6, '0'), name, username, salt, hash, created: Date.now() };
  BY_ID[u.id] = u; save();
  res.json({ token: token(u.id), user: pub(u) });
});
post('/auth/login', async (req, res) => {
  const username = cleanUser(req.body.username), password = String(req.body.password || '');
  if (!limit('li' + req.ip, 30, 6e5) || !limit('lu' + username, 10, 6e5)) return res.status(429).json({ error: 'slow' });
  const u = USER_RE.test(username) ? DB.users[username] : null;
  if (!(await checkPw(u, password.slice(0, 64)))) return res.status(401).json({ error: 'bad' });
  res.json({ token: token(u.id), user: pub(u) });
});
get('/me', auth, (req, res) => res.json({ user: pub(req.u) }));
post('/auth/password', auth, async (req, res) => {
  if (!limit('pw' + req.u.id, 6, 36e5)) return res.status(429).json({ error: 'slow' });
  const old = req.body.old, nw = req.body.next;
  if (!goodPw(nw)) return res.status(400).json({ error: 'password' });
  if (!(await checkPw(req.u, String(old || '').slice(0, 64)))) return res.status(401).json({ error: 'bad' });
  Object.assign(req.u, await hashPw(nw)); save(); res.json({ ok: true });
});

/* ================= التقييمات والتعليقات (علنية القراءة، الكتابة للأعضاء) ================= */
const ID_RE = /^[A-Za-z0-9_-]{1,40}$/;
let LAST_POSTS = null;
const postExists = id => !LAST_POSTS || LAST_POSTS.some(p => p.id === id);
const nameOf = (uid, r) => { const u = BY_ID[uid]; return u ? { name: u.name, username: u.username } : { name: r.legacyName || 'عضو', username: '' }; };
function summary(pid) {
  const m = DB.reviews[pid] || {}, dist = [0, 0, 0, 0, 0]; let sum = 0, n = 0;
  for (const r of Object.values(m)) if (r.stars >= 1) { dist[r.stars - 1]++; sum += r.stars; n++; }
  return { avg: n ? sum / n : 0, n, dist };
}
get('/reviews/:id', (req, res) => {
  const pid = req.params.id; if (!ID_RE.test(pid)) return res.status(400).json({ error: 'bad' });
  const m = DB.reviews[pid] || {}, me = userFrom(req);
  const items = Object.entries(m).map(([uid, r]) => ({ uid, ...nameOf(uid, r), stars: r.stars, text: r.text || '', ts: r.ts, edited: !!r.edited }))
    .filter(x => x.stars || x.text).sort((a, b) => b.ts - a.ts).slice(0, 200);
  res.json({ ...summary(pid), items, mine: me && m[me.id] ? { stars: m[me.id].stars, text: m[me.id].text || '', ts: m[me.id].ts } : null });
});
put('/reviews/:id', auth, (req, res) => {
  const pid = req.params.id; if (!ID_RE.test(pid) || !postExists(pid)) return res.status(404).json({ error: 'notfound' });
  const stars = Math.round(+req.body.stars), text = String(req.body.text || '').trim().replace(/\n{3,}/g, '\n\n').slice(0, 500);
  if (!(stars >= 1 && stars <= 5)) return res.status(400).json({ error: 'stars' });
  if (!limit('rv' + req.u.id, 30, 36e5)) return res.status(429).json({ error: 'slow' });
  const m = DB.reviews[pid] = DB.reviews[pid] || {}, old = m[req.u.id];
  m[req.u.id] = { stars, text, ts: Date.now(), ...(old && old.ts ? { edited: true } : {}) };
  save(); res.json({ ok: true, ...summary(pid) });
});
del('/reviews/:id', auth, (req, res) => {
  const m = DB.reviews[req.params.id]; if (!m || !m[req.u.id]) return res.status(404).json({ error: 'notfound' });
  delete m[req.u.id]; if (!Object.keys(m).length) delete DB.reviews[req.params.id];
  save(); res.json({ ok: true, ...summary(req.params.id) });
});
get('/my/reviews', auth, (req, res) => {
  const out = []; for (const [pid, m] of Object.entries(DB.reviews)) if (m[req.u.id]) out.push({ postId: pid, stars: m[req.u.id].stars, text: m[req.u.id].text || '', ts: m[req.u.id].ts });
  res.json({ reviews: out.sort((a, b) => b.ts - a.ts) });
});
let statsCache = { t: 0, v: null };
get('/stats', (req, res) => {
  if (Date.now() - statsCache.t > 5000) {
    const ratings = {}; for (const pid of Object.keys(DB.reviews)) { const s = summary(pid); if (s.n) ratings[pid] = { avg: s.avg, n: s.n }; }
    statsCache = { t: Date.now(), v: { views: DB.views, ratings } };
  }
  res.json(statsCache.v);
});
post('/view/:id', (req, res) => {
  const id = req.params.id.slice(0, 40);
  if (ID_RE.test(id) && limit('v' + req.ip + id, 1, 36e5)) { DB.views[id] = (DB.views[id] || 0) + 1; save(); }
  res.json({ ok: true });
});

/* ================= المفضلة المرتبطة بالحساب ================= */
get('/favs', auth, (req, res) => res.json({ ids: DB.favs[req.u.id] || [] }));
put('/favs', auth, (req, res) => {
  const ids = Array.isArray(req.body.ids) ? [...new Set(req.body.ids.map(String).filter(x => ID_RE.test(x)))].slice(0, 500) : null;
  if (!ids) return res.status(400).json({ error: 'bad' });
  if (!limit('fv' + req.u.id, 120, 36e5)) return res.status(429).json({ error: 'slow' });
  if (ids.length) DB.favs[req.u.id] = ids; else delete DB.favs[req.u.id];
  save(); res.json({ ok: true, ids });
});

/* ================= إشعارات المنشورات الجديدة (Web Push) =================
   يصل الإشعار لكل شخص فعّل الإشعارات حتى والموقع مغلق (HTTPS + مفاتيح VAPID).
   1) مراقب تلقائي: كل دقيقة يقرأ data/posts.json، وأي منشور جديد يُرسل له إشعار مرة واحدة فقط.
   2) /push/notify: يستدعيه تطبيق الأدمن فور النشر (يمنع التكرار بحسب postId). */
async function broadcast(msg) {
  if (!pushOn()) return { sent: 0, expired: 0, total: 0 };
  const payload = JSON.stringify(msg), subs = [...DB.pushSubscriptions]; let sent = 0, expired = 0;
  const topic = String(msg.tag || 'wesker').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32) || undefined;
  for (let i = 0; i < subs.length; i += 50) {
    await Promise.all(subs.slice(i, i + 50).map(async sub => {
      try { await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, payload, { TTL: 86400, urgency: 'high', topic }); sent++; }
      catch (e) { if (e.statusCode === 404 || e.statusCode === 410) { DB.pushSubscriptions = DB.pushSubscriptions.filter(x => x.endpoint !== sub.endpoint); expired++; } }
    }));
  }
  if (expired) save(); return { sent, expired, total: subs.length };
}
const money = n => Number(n).toLocaleString('en') + ' د.ع';
function postMsg(p) {
  const prices = (p.accounts || []).flatMap(a => [a.rent, a.sale]).filter(Boolean);
  return {
    title: 'حساب جديد: ' + String(p.title).slice(0, 60),
    body: `${(p.platform || []).join('/')}${prices.length ? ' · من ' + money(Math.min(...prices)) : ''}`,
    url: `${SITE_URL}/games/${p.id}.html`, image: p.images && p.images[0] ? (/^https?:/.test(p.images[0]) ? p.images[0] : `${SITE_URL}/${p.images[0]}`) : undefined,
    postId: p.id, tag: 'wesker-' + p.id
  };
}
async function notifyPost(p) { if (DB.notified[p.id]) return null; DB.notified[p.id] = 1; save(); return broadcast(postMsg(p)); }
async function loadPostsCache() {
  try { const r = await fetch(POSTS_URL + '?t=' + Date.now(), { headers: { 'Cache-Control': 'no-cache' } }); if (r.ok) { const j = await r.json(); LAST_POSTS = j.posts || []; } } catch (e) { /* يبقى آخر نسخة */ }
  return LAST_POSTS;
}
let watching = false;
async function watch() {
  if (watching) return; watching = true;
  try {
    const posts = await loadPostsCache(); if (!posts) return;
    if (!DB.watchInit) { posts.forEach(p => DB.notified[p.id] = 1); DB.watchInit = 1; save(); return; }   // أول تشغيل: لا إشعار عن القديم
    if (!pushOn()) return;
    const fr = posts.filter(p => !DB.notified[p.id]).sort((a, b) => (a.created || 0) - (b.created || 0));
    for (const p of fr.slice(-5)) await notifyPost(p);
    fr.slice(0, -5).forEach(p => DB.notified[p.id] = 1); if (fr.length) save();
  } catch (e) { /* محاولة لاحقة */ } finally { watching = false; }
}
get('/push/public-key', (req, res) => pushOn() ? res.json({ publicKey: VAPID_PUBLIC_KEY }) : res.status(503).json({ error: 'push_not_configured' }));
post('/push/subscribe', (req, res) => {
  if (!pushOn()) return res.status(503).json({ error: 'push_not_configured' });
  if (!limit('ps' + req.ip, 30, 6e5)) return res.status(429).json({ error: 'slow' });
  const sub = req.body || {};
  if (!sub.endpoint || !/^https:\/\//.test(sub.endpoint) || String(sub.endpoint).length > 600 || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) return res.status(400).json({ error: 'subscription' });
  DB.pushSubscriptions = DB.pushSubscriptions.filter(x => x.endpoint !== sub.endpoint);
  const who = userFrom(req);
  DB.pushSubscriptions.push({ endpoint: sub.endpoint, expirationTime: sub.expirationTime || null, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth }, at: Date.now(), uid: who ? who.id : null });
  if (DB.pushSubscriptions.length > 200000) DB.pushSubscriptions.shift();
  save(); res.json({ ok: true });
});
del('/push/subscribe', (req, res) => {
  const ep = String(req.body && req.body.endpoint || '');
  DB.pushSubscriptions = DB.pushSubscriptions.filter(x => x.endpoint !== ep); save(); res.json({ ok: true });
});
get('/push/stats', admin, (req, res) => res.json({ subscribers: DB.pushSubscriptions.length, watching: pushOn(), site: SITE_URL, users: Object.keys(DB.users).length }));
post('/push/notify', admin, async (req, res) => {
  if (!pushOn()) return res.status(503).json({ error: 'push_not_configured' });
  const b = req.body || {}, url = String(b.url || SITE_URL + '/').slice(0, 500);
  if (!url.startsWith(SITE_URL + '/')) return res.status(400).json({ error: 'url' });
  const msg = {
    title: String(b.title || 'WESKER STORE').slice(0, 80), body: String(b.body || 'تم نشر حساب جديد').slice(0, 140), url,
    postId: String(b.postId || '').slice(0, 60), tag: 'wesker-' + (String(b.postId || '') || Date.now()),
    image: /^https:\/\//.test(b.image || '') ? String(b.image).slice(0, 500) : undefined
  };
  const delay = Math.max(0, Math.min(300, +b.delay || 0));
  const go = async () => { if (msg.postId) { if (DB.notified[msg.postId]) return { skipped: true }; DB.notified[msg.postId] = 1; save(); } return broadcast(msg); };
  if (delay) { setTimeout(() => go().catch(() => {}), delay * 1000); return res.json({ ok: true, scheduled: delay, total: DB.pushSubscriptions.length }); }
  res.json({ ok: true, ...await go() });
});
get('/health', (req, res) => res.json({ ok: true }));

/* ================= تشغيل ================= */
module.exports = { server, DB, _test: { watch, broadcast, notifyPost } };
if (require.main === module) {
  initFirebase().then(() => {
    server.listen(PORT, () => console.log('WESKER API up on', PORT));
    setInterval(watch, 60000).unref(); setTimeout(watch, 5000).unref();
  });
}

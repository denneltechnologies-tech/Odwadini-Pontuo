const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = __dirname;
const DATA_DIR = path.join(PUBLIC_DIR, 'data');
const DATA_FILE = path.join(DATA_DIR, 'submissions.json');
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'odw-admin-2026';
const TOKEN_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.csv': 'text/csv; charset=utf-8'
};

const SUBMISSION_TYPES = {
  member: 'Membership Registration',
  partner: 'Partnership Inquiry',
  donate: 'Donation Pledge',
  contact: 'Contact Inquiry',
  newsletter: 'Newsletter Signup',
  lead: 'Landing Page Lead'
};

const REF_PREFIX = {
  member: 'MBR',
  partner: 'PRN',
  donate: 'GIV',
  contact: 'MSG',
  newsletter: 'NL',
  lead: 'LD'
};

const VALID_STATUSES = ['new', 'in-review', 'approved', 'closed'];

/* ----------------------------- Storage Layer ----------------------------- */

const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');

let submissions = [];
let orders = [];
let writeQueue = Promise.resolve();
let ordersWriteQueue = Promise.resolve();

function loadStore() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      submissions = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      if (!Array.isArray(submissions)) submissions = [];
    } else {
      submissions = [];
      persistSync();
    }
  } catch (err) {
    console.error('Failed to load submissions store, starting fresh:', err.message);
    submissions = [];
  }
}

function loadOrdersStore() {
  try {
    if (fs.existsSync(ORDERS_FILE)) {
      orders = JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf8'));
      if (!Array.isArray(orders)) orders = [];
    } else {
      orders = [];
      persistOrdersSync();
    }
  } catch (err) {
    console.error('Failed to load orders store, starting fresh:', err.message);
    orders = [];
  }
}

function persistSync() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = DATA_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(submissions, null, 2), 'utf8');
  fs.renameSync(tmp, DATA_FILE);
}

function persistOrdersSync() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = ORDERS_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(orders, null, 2), 'utf8');
  fs.renameSync(tmp, ORDERS_FILE);
}

function persist() {
  writeQueue = writeQueue.then(() => {
    try { persistSync(); }
    catch (err) { console.error('Failed to persist submissions:', err.message); }
  });
  return writeQueue;
}

function persistOrders() {
  ordersWriteQueue = ordersWriteQueue.then(() => {
    try { persistOrdersSync(); }
    catch (err) { console.error('Failed to persist orders:', err.message); }
  });
  return ordersWriteQueue;
}

function makeReference(type) {
  const prefix = REF_PREFIX[type] || 'REF';
  const year = new Date().getFullYear();
  return `${prefix}-${year}-${crypto.randomInt(100000, 999999)}`;
}

/* ------------------------------ Auth Layer ------------------------------- */

const activeTokens = new Map(); // token -> expiresAt
const loginAttempts = new Map(); // ip -> { count, resetAt }

function issueToken() {
  const token = crypto.randomBytes(32).toString('hex');
  activeTokens.set(token, Date.now() + TOKEN_TTL_MS);
  return token;
}

function revokeToken(token) {
  activeTokens.delete(token);
}

function isAuthorized(req) {
  const header = req.headers['authorization'] || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token || !activeTokens.has(token)) return false;
  const expiresAt = activeTokens.get(token);
  if (Date.now() > expiresAt) {
    activeTokens.delete(token);
    return false;
  }
  return true;
}

function pruneTokens() {
  const now = Date.now();
  for (const [token, expiresAt] of activeTokens) {
    if (now > expiresAt) activeTokens.delete(token);
  }
}
setInterval(pruneTokens, 10 * 60 * 1000).unref();

function loginRateLimited(ip) {
  const entry = loginAttempts.get(ip);
  if (!entry) return false;
  if (Date.now() > entry.resetAt) { loginAttempts.delete(ip); return false; }
  return entry.count >= 5;
}

function recordFailedLogin(ip) {
  const entry = loginAttempts.get(ip);
  if (!entry || Date.now() > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: Date.now() + 10 * 60 * 1000 });
  } else {
    entry.count += 1;
  }
}

/* ------------------------------ HTTP Helpers ----------------------------- */

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  });
  res.end(body);
}

function readBody(req, limit = 100 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {});
      } catch (err) {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function requireAdmin(req, res) {
  if (isAuthorized(req)) return true;
  sendJson(res, 401, { ok: false, error: 'Unauthorized' });
  return false;
}

function flattenForDisplay(sub) {
  const d = sub.data || {};
  const keys = Object.keys(d);
  const get = (re) => {
    const k = keys.find((key) => re.test(key));
    return k ? String(d[k]) : '';
  };

  let name = [d.firstName, d.lastName].filter(Boolean).join(' ');
  if (!name) name = get(/^(name|fullName)$|Name$/) || get(/company|organization/i) || d.email || '—';

  let detail = '';
  const detailPatterns = [/tier|package|category|interest/i, /type/i, /subject|role|sector/i, /amount|price/i, /message|note|details/i];
  for (const p of detailPatterns) {
    detail = get(p);
    if (detail) break;
  }

  return {
    name,
    email: get(/email/i),
    phone: get(/phone|whatsapp/i),
    detail
  };
}

function toCsv(rows) {
  const cols = ['reference', 'createdAt', 'type', 'status', 'name', 'email', 'phone', 'detail', 'allFields'];
  const escape = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
  const lines = [cols.join(',')];
  for (const r of rows) {
    lines.push([
      r.reference,
      r.createdAt,
      SUBMISSION_TYPES[r.type] || r.type,
      r.status,
      r.view.name,
      r.view.email,
      r.view.phone,
      r.view.detail,
      escape(JSON.stringify(r.data))
    ].map(escape).join(','));
  }
  return lines.join('\r\n');
}

/* ------------------------------ API Router ------------------------------- */

async function handleApi(req, res, pathname) {
  const method = req.method;

  // GET /api/health
  if (method === 'GET' && pathname === '/api/health') {
    sendJson(res, 200, { ok: true, status: 'healthy', version: '2.0.0', timestamp: new Date().toISOString() });
    return;
  }

  // POST /api/admin/login
  if (method === 'POST' && pathname === '/api/admin/login') {
    const ip = req.socket.remoteAddress || 'unknown';
    if (loginRateLimited(ip)) {
      sendJson(res, 429, { ok: false, error: 'Too many attempts. Try again in 10 minutes.' });
      return;
    }
    const body = await readBody(req);
    const password = String(body.password || '');
    const valid = password.length > 0 && password === ADMIN_PASSWORD;
    if (!valid) {
      recordFailedLogin(ip);
      sendJson(res, 401, { ok: false, error: 'Invalid password' });
      return;
    }
    loginAttempts.delete(ip);
    const token = issueToken();
    sendJson(res, 200, { ok: true, token, expiresAt: new Date(activeTokens.get(token)).toISOString() });
    return;
  }

  // POST /api/admin/logout
  if (method === 'POST' && pathname === '/api/admin/logout') {
    const header = req.headers['authorization'] || '';
    if (header.startsWith('Bearer ')) revokeToken(header.slice(7));
    sendJson(res, 200, { ok: true });
    return;
  }

  // POST /api/submissions  (public — anyone signing up)
  if (method === 'POST' && pathname === '/api/submissions') {
    const body = await readBody(req);
    const type = String(body.type || '');
    if (!SUBMISSION_TYPES[type]) {
      sendJson(res, 400, { ok: false, error: 'Invalid submission type' });
      return;
    }
    const data = body.data && typeof body.data === 'object' ? body.data : {};
    const record = {
      id: 'sub_' + crypto.randomBytes(8).toString('hex'),
      reference: makeReference(type),
      type,
      status: 'new',
      data,
      ua: req.headers['user-agent'] || '',
      createdAt: new Date().toISOString()
    };
    submissions.push(record);
    await persist();
    sendJson(res, 201, { ok: true, id: record.id, reference: record.reference });
    return;
  }

  // Everything below requires admin auth
  if (method === 'GET' && pathname === '/api/stats') {
    if (!requireAdmin(req, res)) return;
    const byType = {};
    for (const t of Object.keys(SUBMISSION_TYPES)) byType[t] = 0;
    const byStatus = { new: 0, 'in-review': 0, approved: 0, closed: 0 };
    const now = Date.now();
    let last24h = 0, last7d = 0;
    for (const s of submissions) {
      byType[s.type] = (byType[s.type] || 0) + 1;
      byStatus[s.status] = (byStatus[s.status] || 0) + 1;
      const age = now - new Date(s.createdAt).getTime();
      if (age <= 24 * 60 * 60 * 1000) last24h++;
      if (age <= 7 * 24 * 60 * 60 * 1000) last7d++;
    }
    sendJson(res, 200, {
      ok: true,
      total: submissions.length,
      last24h,
      last7d,
      byType,
      byStatus,
      typeLabels: SUBMISSION_TYPES
    });
    return;
  }

  // GET /api/submissions/export  (CSV)
  if (method === 'GET' && pathname === '/api/submissions/export') {
    if (!requireAdmin(req, res)) return;
    const url = new URL(req.url, 'http://localhost');
    const type = url.searchParams.get('type');
    let rows = submissions.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (type && SUBMISSION_TYPES[type]) rows = rows.filter((s) => s.type === type);
    const csv = toCsv(rows.map((r) => ({ ...r, view: flattenForDisplay(r) })));
    res.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="odwadini-submissions-${new Date().toISOString().slice(0, 10)}.csv"`
    });
    res.end(csv);
    return;
  }

  // GET /api/submissions?type=
  if (method === 'GET' && pathname === '/api/submissions') {
    if (!requireAdmin(req, res)) return;
    const url = new URL(req.url, 'http://localhost');
    const type = url.searchParams.get('type');
    let rows = submissions.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (type && SUBMISSION_TYPES[type]) rows = rows.filter((s) => s.type === type);
    sendJson(res, 200, { ok: true, submissions: rows.map((s) => ({ ...s, view: flattenForDisplay(s) })) });
    return;
  }

  // PATCH /api/submissions/:id  { status }
  const patchMatch = pathname.match(/^\/api\/submissions\/(sub_[a-f0-9]+)$/);
  if (method === 'PATCH' && patchMatch) {
    if (!requireAdmin(req, res)) return;
    const body = await readBody(req);
    const record = submissions.find((s) => s.id === patchMatch[1]);
    if (!record) { sendJson(res, 404, { ok: false, error: 'Not found' }); return; }
    if (VALID_STATUSES.includes(body.status)) {
      record.status = body.status;
      record.updatedAt = new Date().toISOString();
      await persist();
    }
    sendJson(res, 200, { ok: true, submission: record });
    return;
  }

  // POST /api/orders  (Public — Customer placing delivery order)
  if (method === 'POST' && pathname === '/api/orders') {
    const body = await readBody(req);
    const customer = body.customer || {};
    const items = Array.isArray(body.items) ? body.items : [];
    if (!items.length) {
      sendJson(res, 400, { ok: false, error: 'Cannot place an empty order' });
      return;
    }

    const year = new Date().getFullYear();
    const reference = `ORD-${year}-${crypto.randomInt(100000, 999999)}`;
    const subtotal = Number(body.subtotal || 0);
    const packagingFee = Number(body.packagingFee || 5.00);
    const deliveryFee = Number(body.deliveryFee || 25.00);
    const totalAmount = Number(body.totalAmount || (subtotal + packagingFee + deliveryFee));

    const orderRecord = {
      id: 'ord_' + crypto.randomBytes(8).toString('hex'),
      reference,
      status: 'pending', // pending, runner-assigned, picked-at-stall, at-hub-packaged, out-for-delivery, delivered, cancelled
      customer: {
        name: String(customer.name || body.customerName || 'Anonymous Customer'),
        phone: String(customer.phone || body.customerPhone || ''),
        altPhone: String(customer.altPhone || body.altPhone || ''),
        city: String(customer.city || body.deliveryCity || 'Accra Central'),
        address: String(customer.address || body.deliveryAddress || ''),
        notes: String(customer.notes || body.customerNotes || '')
      },
      deliverySpeed: String(body.deliverySpeed || 'Standard Same-Day'),
      paymentMethod: String(body.paymentMethod || 'Mobile Money (MoMo)'),
      items: items.map(item => ({
        vendorId: item.vendorId || '',
        vendorName: item.vendorName || 'Market Trader',
        market: item.market || 'Makola Market',
        stall: item.stall || 'Main Market Alley',
        product: item.product || 'Market Item',
        price: item.price || 0,
        quantity: item.quantity || 1,
        note: item.note || ''
      })),
      subtotal,
      packagingFee,
      deliveryFee,
      totalAmount,
      runner: {
        name: '',
        phone: '',
        assignedAt: null,
        collectedAt: null
      },
      rider: {
        name: '',
        phone: '',
        dispatchedAt: null,
        deliveredAt: null
      },
      adminNotes: '',
      createdAt: new Date().toISOString()
    };

    orders.push(orderRecord);
    await persistOrders();
    sendJson(res, 201, {
      ok: true,
      id: orderRecord.id,
      reference: orderRecord.reference,
      total: orderRecord.totalAmount,
      message: 'Order received by Ghana Local Markets Operations Hub'
    });
    return;
  }

  // GET /api/orders (Admin — view order dashboard)
  if (method === 'GET' && pathname === '/api/orders') {
    if (!requireAdmin(req, res)) return;
    const url = new URL(req.url, 'http://localhost');
    const status = url.searchParams.get('status');
    let list = orders.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (status && status !== 'all') {
      list = list.filter(o => o.status === status);
    }

    const stats = {
      total: orders.length,
      pending: orders.filter(o => o.status === 'pending').length,
      runnerAssigned: orders.filter(o => o.status === 'runner-assigned').length,
      pickedAtStall: orders.filter(o => o.status === 'picked-at-stall').length,
      packagedAtHub: orders.filter(o => o.status === 'at-hub-packaged').length,
      outForDelivery: orders.filter(o => o.status === 'out-for-delivery').length,
      delivered: orders.filter(o => o.status === 'delivered').length,
      totalGmv: orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0)
    };

    sendJson(res, 200, { ok: true, orders: list, stats });
    return;
  }

  // PATCH /api/orders/:id  (Admin — update status, runner, rider, notes)
  const orderPatchMatch = pathname.match(/^\/api\/orders\/(ord_[a-f0-9]+)$/);
  if (method === 'PATCH' && orderPatchMatch) {
    if (!requireAdmin(req, res)) return;
    const body = await readBody(req);
    const order = orders.find(o => o.id === orderPatchMatch[1]);
    if (!order) { sendJson(res, 404, { ok: false, error: 'Order not found' }); return; }

    const validOrderStatuses = [
      'pending',
      'runner-assigned',
      'picked-at-stall',
      'at-hub-packaged',
      'out-for-delivery',
      'delivered',
      'cancelled'
    ];

    if (body.status && validOrderStatuses.includes(body.status)) {
      order.status = body.status;
      if (body.status === 'picked-at-stall' && order.runner) order.runner.collectedAt = new Date().toISOString();
      if (body.status === 'out-for-delivery' && order.rider) order.rider.dispatchedAt = new Date().toISOString();
      if (body.status === 'delivered' && order.rider) order.rider.deliveredAt = new Date().toISOString();
    }

    if (body.runnerName || body.runnerPhone) {
      order.runner = {
        name: body.runnerName || order.runner?.name || '',
        phone: body.runnerPhone || order.runner?.phone || '',
        assignedAt: order.runner?.assignedAt || new Date().toISOString(),
        collectedAt: order.runner?.collectedAt || null
      };
      if (order.status === 'pending') order.status = 'runner-assigned';
    }

    if (body.riderName || body.riderPhone) {
      order.rider = {
        name: body.riderName || order.rider?.name || '',
        phone: body.riderPhone || order.rider?.phone || '',
        dispatchedAt: order.rider?.dispatchedAt || null,
        deliveredAt: order.rider?.deliveredAt || null
      };
    }

    if (typeof body.adminNotes === 'string') {
      order.adminNotes = body.adminNotes;
    }

    order.updatedAt = new Date().toISOString();
    await persistOrders();
    sendJson(res, 200, { ok: true, order });
    return;
  }

  // DELETE /api/orders/:id
  if (method === 'DELETE' && orderPatchMatch) {
    if (!requireAdmin(req, res)) return;
    const idx = orders.findIndex(o => o.id === orderPatchMatch[1]);
    if (idx === -1) { sendJson(res, 404, { ok: false, error: 'Order not found' }); return; }
    orders.splice(idx, 1);
    await persistOrders();
    sendJson(res, 200, { ok: true });
    return;
  }

  sendJson(res, 404, { ok: false, error: 'Unknown API endpoint' });
}

/* ---------------------------- Static Handler ----------------------------- */

function serveStatic(req, res, pathname) {
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').split(':')[0].toLowerCase();
  let reqPath = decodeURIComponent(pathname.split('?')[0].split('#')[0]);

  // Subdomain routing:
  // e.g. admin.ghanalocalmarkets.com -> serves admin portal
  // e.g. landing.ghanalocalmarkets.com or join.ghanalocalmarkets.com -> serves landing page
  if (host.startsWith('admin.')) {
    if (reqPath === '/' || reqPath === '') reqPath = '/admin.html';
  } else if (host.startsWith('landing.') || host.startsWith('join.') || host.startsWith('lead.')) {
    if (reqPath === '/' || reqPath === '') reqPath = '/landing.html';
  }

  if (reqPath === '/' || reqPath === '') reqPath = '/index.html';
  if (reqPath === '/admin' || reqPath === '/admin/') reqPath = '/admin.html';
  if (['/landing', '/lead', '/join'].includes(reqPath)) reqPath = '/landing.html';

  // Normalize path and prevent directory traversal
  const normalized = path.normalize(reqPath).replace(/^(\.\.[\/\\])+/, '');
  const filePath = path.join(PUBLIC_DIR, normalized);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Access Denied');
    return;
  }

  // Security guard: never serve sensitive files, data folder, backend code, or dotfiles
  const rel = path.relative(PUBLIC_DIR, filePath).replace(/\\/g, '/');
  if (
    rel.startsWith('data/') ||
    rel === 'data' ||
    rel === 'server.js' ||
    rel === 'package.json' ||
    rel.startsWith('.git') ||
    rel.startsWith('.') ||
    rel.includes('/.')
  ) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Access Denied');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext];
    if (!contentType) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Access Denied');
      return;
    }

    res.writeHead(200, {
      'Content-Type': contentType,
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-cache, must-revalidate'
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

/* -------------------------------- Server --------------------------------- */

loadStore();
loadOrdersStore();

const server = http.createServer(async (req, res) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400'
    });
    res.end();
    return;
  }

  let pathname = decodeURI(req.url.split('?')[0].split('#')[0]);
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').split(':')[0].toLowerCase();

  // Merge Join with Landing via 301 Permanent Redirect
  if (host.startsWith('join.')) {
    const targetUrl = 'https://landing.ghanalocalmarkets.com' + (req.url === '/' ? '' : req.url);
    res.writeHead(301, {
      'Location': targetUrl,
      'Access-Control-Allow-Origin': '*'
    });
    res.end();
    return;
  }

  // Redirect removed app. and portal. subdomains to main website
  if (host.startsWith('app.') || host.startsWith('portal.')) {
    const targetUrl = 'https://ghanalocalmarkets.com' + (req.url === '/' ? '' : req.url);
    res.writeHead(301, {
      'Location': targetUrl,
      'Access-Control-Allow-Origin': '*'
    });
    res.end();
    return;
  }

  // If accessed via api. subdomain, route to /api
  if (host.startsWith('api.') && !pathname.startsWith('/api/')) {
    pathname = '/api' + (pathname.startsWith('/') ? pathname : '/' + pathname);
  }

  try {
    if (pathname.startsWith('/api/')) {
      await handleApi(req, res, pathname);
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      sendJson(res, 405, { ok: false, error: 'Method not allowed' });
      return;
    }
    serveStatic(req, res, pathname);
  } catch (err) {
    sendJson(res, 400, { ok: false, error: err.message || 'Bad request' });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Odwadini Mpuntuo server running at http://localhost:${PORT}/`);
  console.log(`Admin portal: http://localhost:${PORT}/admin (password: ${ADMIN_PASSWORD})`);
});

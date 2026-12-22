/* ==========================================================================
   ODWADINI MPUNTUO — Master Admin Operations Script (360 Group Ltd)
   Direct WhatsApp Outreach, Instant Status Controls & Pass Generator
   ========================================================================== */

let token = sessionStorage.getItem('odw_admin_token') || '';
let packagingToken = sessionStorage.getItem('odw_packaging_token') || '';
let packagingStaff = null;
let packagingOrders = [];
let packagingFilter = 'all';
let packagingPollTimer = null;

function togglePortalSidebar(sidebarId, backdropId) {
  const sb = $(sidebarId);
  const bd = $(backdropId);
  if (!sb) return;
  const open = !sb.classList.contains('open');
  sb.classList.toggle('open', open);
  if (bd) bd.classList.toggle('open', open);
}

function closePortalSidebars() {
  ['adminSidebar', 'pkgSidebar'].forEach(id => { if ($(id)) $(id).classList.remove('open'); });
  ['adminSidebarBackdrop', 'pkgSidebarBackdrop'].forEach(id => { if ($(id)) $(id).classList.remove('open'); });
}

function selectPackagingFilter(filterKey) {
  packagingFilter = filterKey;
  const navMap = { all: 'pkgNavAll', incoming: 'pkgNavIncoming', packed: 'pkgNavPacked', out: 'pkgNavOut', delivered: 'pkgNavDelivered' };
  const titleMap = {
    all: '📦 Branding & Packaging Store Desk — All Active',
    incoming: '📥 Incoming from Field Agents',
    packed: '📦 Branded & Packed — Needs Rider',
    out: '🏍️ Out with Delivery Riders',
    delivered: '✅ Delivered & Closed Orders'
  };
  Object.entries(navMap).forEach(([k, id]) => {
    if ($(id)) $(id).classList.toggle('active', k === filterKey);
  });
  if ($('pkgTopbarTitle')) $('pkgTopbarTitle').textContent = titleMap[filterKey] || titleMap.all;
  closePortalSidebars();
  renderPackagingOrdersTable();
}
let selectedLoginRole = 'admin';
let rows = [];
let typeLabels = {};
let activeType = 'all';
let currentId = null;
let pollTimer = null;

const $ = (id) => document.getElementById(id);

document.addEventListener('DOMContentLoaded', () => {
  $('loginForm').addEventListener('submit', onLogin);
  $('searchInput').addEventListener('input', renderTable);
  $('statusFilter').addEventListener('change', renderTable);
  $('drawerBackdrop').addEventListener('click', (e) => {
    if (e.target === $('drawerBackdrop')) closeDrawer();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeDrawer();
      closePassModal();
    }
  });

  if (token) boot();
  else if (packagingToken) bootPackagingPortal();
  else showLogin();
});

function showLogin() {
  $('loginScreen').style.display = 'flex';
  $('dashboard').style.display = 'none';
  if ($('packagingDashboard')) $('packagingDashboard').style.display = 'none';
  if (pollTimer) clearInterval(pollTimer);
  if (packagingPollTimer) clearInterval(packagingPollTimer);
}

function showDashboard() {
  $('loginScreen').style.display = 'none';
  if ($('packagingDashboard')) $('packagingDashboard').style.display = 'none';
  $('dashboard').style.display = 'block';
}

function selectLoginRole(role) {
  selectedLoginRole = role;
  const tabMap = { admin: 'roleTabAdmin', packaging: 'roleTabPackaging', agent: 'roleTabAgent' };
  Object.entries(tabMap).forEach(([k, id]) => {
    const b = $(id);
    if (!b) return;
    b.style.background = k === role ? '#156632' : 'transparent';
    b.style.color = k === role ? '#ffffff' : '#475569';
  });
  $('loginError').textContent = '';

  const isAdm = role === 'admin';
  $('loginAdminFields').style.display = isAdm ? 'block' : 'none';
  $('loginStaffFields').style.display = isAdm ? 'none' : 'block';
  $('adminPassword').required = isAdm;
  $('staffIdentifier').required = !isAdm;
  $('staffPin').required = !isAdm;

  if (role === 'admin') {
    $('loginBtn').textContent = 'Access Admin Dashboard';
  } else if (role === 'packaging') {
    $('staffIdLabel').textContent = 'Packaging Store Code or Phone';
    $('staffIdentifier').placeholder = 'e.g. PKG-HUB01 or 0200001111';
    $('staffLoginHint').innerHTML = 'Default Packaging Store: <strong>PKG-HUB01</strong> (or <strong>0200001111</strong>) / PIN <strong>1234</strong>';
    $('loginBtn').textContent = 'Open Branding & Packaging Desk';
  } else {
    $('staffIdLabel').textContent = 'Field Agent Code or Phone';
    $('staffIdentifier').placeholder = 'e.g. AGT-101, 234, or Phone';
    $('staffLoginHint').innerHTML = 'Agents: <strong>AGT-101</strong> (0204473577) or your Agent Code / Phone + PIN (default <strong>1234</strong>)';
    $('loginBtn').textContent = 'Open Field & Pickup Agent App';
  }
}

/* ------------------------------ Auth ------------------------------ */

async function onLogin(e) {
  e.preventDefault();
  const btn = $('loginBtn');
  const err = $('loginError');
  err.textContent = '';
  btn.disabled = true;
  btn.textContent = 'Authenticating…';

  try {
    if (selectedLoginRole === 'admin') {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: $('adminPassword').value })
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || 'Login failed');
      token = json.token;
      sessionStorage.setItem('odw_admin_token', token);
      $('adminPassword').value = '';
      boot();
      toast('✓ Welcome to Odwadini Mpuntuo Operations Dashboard', false, 'gold');
    } else if (selectedLoginRole === 'packaging') {
      const res = await fetch('/api/packaging/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: $('staffIdentifier').value.trim(),
          pin: $('staffPin').value.trim()
        })
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || 'Packaging Store login failed');
      packagingToken = json.token;
      packagingStaff = json.staff;
      sessionStorage.setItem('odw_packaging_token', packagingToken);
      $('staffPin').value = '';
      bootPackagingPortal();
      toast(`✓ Welcome, ${packagingStaff.name}`, false, 'gold');
    } else {
      const res = await fetch('/api/agent/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: $('staffIdentifier').value.trim(),
          pin: $('staffPin').value.trim()
        })
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || 'Field Agent login failed');
      localStorage.setItem('glm_agent_token', json.token);
      window.location.href = '/agent';
      return;
    }
  } catch (err2) {
    err.textContent = err2.message;
  } finally {
    btn.disabled = false;
    selectLoginRole(selectedLoginRole);
  }
}

async function bootPackagingPortal() {
  $('loginScreen').style.display = 'none';
  $('dashboard').style.display = 'none';
  $('packagingDashboard').style.display = 'block';
  await loadPackagingOrders();
  if (packagingPollTimer) clearInterval(packagingPollTimer);
  packagingPollTimer = setInterval(loadPackagingOrders, 15000);
}

async function loadPackagingOrders() {
  try {
    const res = await fetch('/api/packaging/orders', {
      headers: { 'Authorization': 'Bearer ' + packagingToken }
    });
    if (res.status === 401) {
      logoutPackaging();
      return;
    }
    const json = await res.json();
    if (!json.ok) return;
    packagingOrders = json.orders || [];
    if (json.staff) {
      packagingStaff = json.staff;
      if ($('pkgStaffMeta')) $('pkgStaffMeta').textContent = `${json.staff.name} (${json.staff.code || ''}) • ${json.staff.market || 'Packaging Store'}`;
    }
    const s = json.stats || {};
    if ($('pkgStatIncoming')) $('pkgStatIncoming').textContent = s.incomingFromAgents || 0;
    if ($('pkgStatReadyPack')) $('pkgStatReadyPack').textContent = s.readyForPacking || 0;
    if ($('pkgStatPacked')) $('pkgStatPacked').textContent = s.packagedReadyForRider || 0;
    if ($('pkgStatDelivered')) $('pkgStatDelivered').textContent = (s.outForDelivery || 0) + (s.delivered || 0);

    if ($('pkgBadgeAll')) $('pkgBadgeAll').textContent = packagingOrders.filter(o => o.status !== 'cancelled').length;
    if ($('pkgBadgeIncoming')) $('pkgBadgeIncoming').textContent = packagingOrders.filter(o => ['pending', 'stall-notified', 'runner-assigned', 'picked-at-stall'].includes(o.status)).length;
    if ($('pkgBadgePacked')) $('pkgBadgePacked').textContent = s.packagedReadyForRider || 0;
    if ($('pkgBadgeOut')) $('pkgBadgeOut').textContent = s.outForDelivery || 0;
    if ($('pkgBadgeDelivered')) $('pkgBadgeDelivered').textContent = s.delivered || 0;

    renderPackagingOrdersTable();
  } catch (e) {}
}

function renderPackagingOrdersTable() {
  const tbody = $('packagingOrdersBody');
  const empty = $('packagingEmptyState');
  if (!tbody) return;
  tbody.innerHTML = '';

  const filtered = packagingOrders.filter(o => {
    if (o.status === 'cancelled') return false;
    if (packagingFilter === 'incoming') return ['pending', 'stall-notified', 'runner-assigned', 'picked-at-stall'].includes(o.status);
    if (packagingFilter === 'packed') return o.status === 'at-hub-packaged';
    if (packagingFilter === 'out') return o.status === 'out-for-delivery';
    if (packagingFilter === 'delivered') return o.status === 'delivered';
    return true;
  });

  if (empty) empty.style.display = filtered.length ? 'none' : 'block';

  for (const o of filtered) {
    const tr = document.createElement('tr');
    const itemsHtml = (o.items || []).map(it => `
      <div style="font-size:0.8rem; margin-bottom:3px;">
        <strong>${it.quantity}x ${esc(it.product)}</strong>
        <div style="font-size:0.72rem; color:var(--ink-muted);">${esc(it.vendorName)} • ${esc(it.market)} (${esc(it.stall)})</div>
      </div>
    `).join('') + (o.packagingLabel ? `<div style="font-size:0.72rem; font-weight:800; color:#0b3a5b; margin-top:4px;">📦 ${esc(o.packagingLabel)}</div>` : '');

    let actionBtn = '';
    if (['pending', 'stall-notified', 'runner-assigned', 'picked-at-stall'].includes(o.status)) {
      actionBtn = `<button class="btn-primary" style="padding:0.4rem 0.75rem; font-size:0.76rem; font-weight:800;" onclick="runPackagingAction('${o.id}', 'at-hub-packaged')">1. Received &amp; Branded ✓</button>`;
    } else if (o.status === 'at-hub-packaged') {
      actionBtn = `<button class="btn-primary" style="padding:0.4rem 0.75rem; font-size:0.76rem; font-weight:800; background:#d97706;" onclick="runPackagingAction('${o.id}', 'out-for-delivery')">2. Hand Over to Rider &rarr;</button>`;
    } else if (o.status === 'out-for-delivery') {
      const linkBtn = o.rider?.deliveryLink
        ? `<a href="${esc(o.rider.deliveryLink)}" target="_blank" rel="noopener" class="icon-btn" style="text-decoration:none; font-size:0.73rem;">🔗 Rider Link</a>`
        : '';
      actionBtn = `${linkBtn}<button class="btn-primary" style="padding:0.4rem 0.75rem; font-size:0.76rem; font-weight:800;" onclick="runPackagingAction('${o.id}', 'delivered')">3. Confirm Delivered ✓</button>`;
    } else {
      actionBtn = `<span style="font-size:0.76rem; font-weight:800; color:var(--green-rich);">✓ Completed</span>`;
    }

    tr.innerHTML = `
      <td>
        ${o.teamSyncCode ? `<div style="font-family:monospace; font-size:0.82rem; font-weight:900; color:#1d4ed8; background:#eff6ff; border:1px solid #bfdbfe; padding:2px 6px; border-radius:6px; display:inline-block; margin-bottom:3px;">🏷️ ${esc(o.teamSyncCode)}</div><br>` : ''}
        <span class="ref-code" style="color:var(--green-deep);">${esc(o.reference)}</span>
      </td>
      <td>
        <div class="cell-name">${esc(o.assignedAgent?.name || o.runner?.name || 'General Desk')}</div>
        <div class="cell-sub">${esc(o.assignedAgent?.phone || o.runner?.phone || '')}</div>
      </td>
      <td>${itemsHtml}</td>
      <td>
        <div class="cell-name">${esc(o.customer?.name || '')} (${esc(o.customer?.phone || '')})</div>
        <div class="cell-sub">${esc(o.customer?.city || '')} • ${esc(o.customer?.address || '')}</div>
        ${o.deliveryMapUrl ? `<div style="margin-top:2px;"><a href="${esc(o.deliveryMapUrl)}" target="_blank" rel="noopener" style="font-size:0.72rem; font-weight:800; color:#0b3a5b;">📍 GPS Map Pin</a></div>` : ''}
        <div class="cell-sub" style="font-weight:700; color:var(--green-deep);">GH₵ ${Number(o.totalAmount || 0).toFixed(2)} • ${esc(o.deliveryOptionLabel || '')}</div>
      </td>
      <td><span class="type-badge">${esc(o.status.replace(/-/g, ' ').toUpperCase())}</span></td>
      <td style="text-align:right;">
        <div class="row-actions">${actionBtn}</div>
      </td>
    `;
    tbody.appendChild(tr);
  }
}

async function runPackagingAction(orderId, action) {
  const payload = { action };
  if (action === 'out-for-delivery') {
    const rName = prompt('Hand Over to Delivery Rider — Enter Rider Name:', 'Kofi Express Rider');
    if (rName === null) return;
    const rPhone = prompt('Enter Delivery Rider Phone:', '0547652091');
    if (rPhone === null) return;
    payload.riderName = rName.trim();
    payload.riderPhone = rPhone.trim();
  }
  try {
    const res = await fetch(`/api/packaging/orders/${orderId}/action`, {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + packagingToken, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const json = await res.json();
    if (!res.ok || !json.ok) throw new Error(json.error || 'Action failed');
    toast(`✓ ${json.label}`, false, 'gold');
    await loadPackagingOrders();
    if (action === 'out-for-delivery' && json.riderWhatsAppUrl) {
      if (confirm(`Handed over to Rider!\n\nSend the 1-Tap Rider Delivery Link to ${payload.riderName} on WhatsApp now?`)) {
        window.open(json.riderWhatsAppUrl, '_blank', 'noopener');
      }
    }
    if (json.whatsappUrl && confirm(`Notify customer on WhatsApp with live update${action === 'out-for-delivery' ? ' & 4-digit Delivery PIN' : ''}?`)) {
      window.open(json.whatsappUrl, '_blank', 'noopener');
    }
  } catch (err) {
    toast('Error: ' + err.message, true);
  }
}

function logoutPackaging() {
  packagingToken = '';
  packagingStaff = null;
  sessionStorage.removeItem('odw_packaging_token');
  showLogin();
}

async function logout() {
  try {
    await fetch('/api/admin/logout', { method: 'POST', headers: authHeaders() });
  } catch (e) { /* ignore */ }
  token = '';
  sessionStorage.removeItem('odw_admin_token');
  showLogin();
}

function authHeaders() {
  return { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' };
}

async function api(url, options = {}) {
  const res = await fetch(url, { ...options, headers: { ...authHeaders(), ...(options.headers || {}) } });
  if (res.status === 401) {
    token = '';
    sessionStorage.removeItem('odw_admin_token');
    showLogin();
    throw new Error('Session expired');
  }
  return res;
}

/* ------------------------------ Boot / Load ------------------------------ */

async function boot() {
  showDashboard();
  await Promise.all([
    loadAll(),
    loadOrders(),
    loadAgents(),
    loadVendors(),
    loadSiteContent(),
    loadAdminGallery()
  ]);

  // Background auto-refresh every 12 seconds + instant refresh whenever tab regains focus
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = setInterval(async () => {
    try {
      await Promise.all([loadAll(true), loadOrders(true)]);
    } catch (e) { /* ignore silent error in poll */ }
  }, 12000);

  if (!window.__odwFocusRefreshBound) {
    window.__odwFocusRefreshBound = true;
    const instantSync = () => {
      if (document.visibilityState === 'hidden') return;
      if (token) {
        loadAll(true).catch(() => {});
        loadOrders(true).catch(() => {});
      } else if (packagingToken) {
        loadPackagingOrders().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', instantSync);
    window.addEventListener('focus', instantSync);
  }
}

async function loadAll(isSilent = false) {
  try {
    const [statsRes, listRes] = await Promise.all([api('/api/stats'), api('/api/submissions')]);
    const stats = await statsRes.json();
    const list = await listRes.json();
    if (!list.ok) return;

    typeLabels = stats.typeLabels || {};
    renderStats(stats);
    renderChips(stats);
    rows = list.submissions;
    const subBadge = $('submissionsCountBadge');
    if (subBadge) subBadge.textContent = rows.length || 0;
    renderUnreadSignupsBanner();
    renderTable();
    renderPendingVendorSignups();
    if (!isSilent) toast('Dashboard synchronized', false);
  } catch (e) {
    if (e.message !== 'Session expired' && !isSilent) toast('Failed to load data: ' + e.message, true);
  }
}

function renderStats(stats) {
  $('stTotal').textContent = stats.total || 0;
  $('stNew').textContent = (stats.byStatus && stats.byStatus['new']) || 0;
  $('stApproved').textContent = (stats.byStatus && stats.byStatus['approved']) || 0;
  $('st24').textContent = stats.last24h || 0;
}

function renderChips(stats) {
  const wrap = $('typeChips');
  wrap.innerHTML = '';
  const mk = (type, label, count) => {
    const b = document.createElement('button');
    b.className = 'chip' + (activeType === type ? ' active' : '');
    b.dataset.type = type;
    b.innerHTML = `${label} <span class="count">${count}</span>`;
    b.addEventListener('click', () => {
      activeType = type;
      renderChips(stats);
      renderTable();
    });
    wrap.appendChild(b);
  };
  mk('all', 'All Submissions', stats.total || 0);
  for (const [type, label] of Object.entries(typeLabels)) {
    mk(type, label, (stats.byType && stats.byType[type]) || 0);
  }
}

/* ------------------------------ Phone & WhatsApp Helper ------------------------------ */

function cleanPhoneForWhatsApp(rawPhone) {
  if (!rawPhone) return '';
  let cleaned = String(rawPhone).replace(/[^\d+]/g, '');
  if (cleaned.startsWith('+')) cleaned = cleaned.substring(1);
  if (cleaned.startsWith('0') && cleaned.length === 10) {
    // Ghanaian local format (e.g., 0241234567 -> 233241234567)
    cleaned = '233' + cleaned.substring(1);
  } else if (cleaned.length === 9) {
    cleaned = '233' + cleaned;
  }
  return cleaned;
}

function generateWhatsAppUrl(phone, name, ref) {
  const num = cleanPhoneForWhatsApp(phone);
  if (!num) return '#';
  const person = name ? name.trim() : 'there';
  const msg = `Hello ${person}! Greetings from 360 Group Ltd regarding your Odwadini Mpuntuo (Market Women Wellness & Fun Day) registration [Ref: ${ref}]. We look forward to welcoming you on Friday, 1st May at Makola Market!`;
  return `https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
}

/* ------------------------------ Table ------------------------------ */

function filteredRows() {
  const term = ($('searchInput').value || '').toLowerCase().trim();
  const status = $('statusFilter').value;
  return rows.filter((r) => {
    if (activeType !== 'all' && r.type !== activeType) return false;
    if (status !== 'all' && r.status !== status) return false;
    if (!term) return true;
    const hay = [r.reference, r.view.name, r.view.email, r.view.phone, r.view.detail, JSON.stringify(r.data)]
      .join(' ').toLowerCase();
    return hay.includes(term);
  });
}

function renderUnreadSignupsBanner() {
  const banner = $('adminUnreadSignupsBanner');
  const textEl = $('adminUnreadSignupsText');
  if (!banner || !textEl) return;
  const unread = (rows || []).filter(r => r.status === 'new');
  if (!unread.length) {
    banner.style.display = 'none';
    return;
  }
  const vCount = unread.filter(r => r.type === 'vendor').length;
  const pCount = unread.filter(r => r.type === 'partner').length;
  const parts = [];
  if (vCount) parts.push(`${vCount} New Store Signup${vCount > 1 ? 's' : ''}`);
  if (pCount) parts.push(`${pCount} New Partner Inquir${pCount > 1 ? 'ies' : 'y'}`);
  if (!parts.length) parts.push(`${unread.length} New Registration${unread.length > 1 ? 's' : ''}`);
  textEl.textContent = `🆕 ${parts.join(' • ')} waiting in Middleware!`;
  banner.style.display = 'flex';
}

function renderPendingVendorSignups() {
  const panel = $('pendingVendorSignupsPanel');
  const listEl = $('pendingVendorSignupsList');
  const countEl = $('pendingVendorSignupsCount');
  if (!panel || !listEl) return;

  const pendingVendors = (rows || []).filter(r => r.type === 'vendor' && !r.publishedVendorId && r.status !== 'closed');
  if (countEl) countEl.textContent = pendingVendors.length;
  if (!pendingVendors.length) {
    panel.style.display = 'none';
    return;
  }
  panel.style.display = 'block';
  listEl.innerHTML = pendingVendors.map(r => {
    const d = r.data || {};
    const ag = r.registeredByAgent || d.registeredByAgent;
    const agentBadge = ag?.name
      ? `<span style="background:rgba(41,176,84,0.14); color:var(--green-rich); padding:2px 7px; border-radius:6px; font-size:0.72rem; font-weight:800;">👤 ${esc(ag.name)}${ag.code ? ' [' + esc(ag.code) + ']' : ''}</span>`
      : (d.agentCodeEntered
        ? `<span style="background:#fef3c7; color:#92400e; padding:2px 7px; border-radius:6px; font-size:0.72rem; font-weight:700;">Code Entered: ${esc(d.agentCodeEntered)}</span>`
        : `<span style="color:var(--ink-muted); font-size:0.72rem;">Self-Registered (General Queue)</span>`);
    return `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem; flex-wrap:wrap; background:#ffffff; padding:0.65rem 0.85rem; border-radius:10px; border:1px solid #fde68a;">
        <div>
          <div style="font-weight:800; font-size:0.88rem;">${esc(d.trader_name || r.view?.name || 'New Store')} <span style="font-family:monospace; font-size:0.75rem; color:var(--green-deep);">(${esc(r.reference)})</span></div>
          <div style="font-size:0.77rem; color:var(--ink-muted); margin-top:2px;">
            📍 ${esc(d.market || '')} • ${esc(d.stall_number || '')} • 🛍️ ${esc(d.product_category || '')} • 📞 ${esc(d.phone || '')}
          </div>
          <div style="margin-top:4px;">${agentBadge}</div>
        </div>
        <button type="button" class="btn-primary" style="padding:0.45rem 0.9rem; font-size:0.78rem; font-weight:800;" onclick="approveAndPublishVendor('${r.id}')">✓ Approve &amp; Publish Live</button>
      </div>
    `;
  }).join('');
}

function renderTable() {
  const tbody = $('tableBody');
  const list = filteredRows();
  tbody.innerHTML = '';

  $('emptyState').style.display = list.length ? 'none' : 'block';

  for (const r of list) {
    const tr = document.createElement('tr');
    const date = new Date(r.createdAt);
    const dateStr = date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const waUrl = r.view.phone ? generateWhatsAppUrl(r.view.phone, r.view.name, r.reference) : null;
    const cleanPhone = cleanPhoneForWhatsApp(r.view.phone);

    tr.innerHTML = `
      <td><span class="ref-code">${esc(r.reference)}</span></td>
      <td>
        <span class="cell-name">${dateStr}</span>
        <div class="cell-sub">${timeStr}</div>
      </td>
      <td><span class="type-badge ${r.type === 'member' || r.type === 'partner' || r.type === 'donate' ? 'hot' : ''}">${esc(typeLabels[r.type] || r.type)}</span></td>
      <td>
        <span class="cell-name">${esc(r.view.name || 'Anonymous')}</span>
        <div class="cell-sub">${esc(truncate(r.view.detail, 60))}</div>
        ${(r.registeredByAgent?.name || r.data?.registeredByAgent?.name)
          ? `<div style="font-size:0.72rem; color:var(--green-rich); font-weight:700; margin-top:2px;">👤 Agent: ${esc(r.registeredByAgent?.name || r.data?.registeredByAgent?.name)}</div>`
          : ''}
      </td>
      <td>
        <div class="contact-group">
          ${waUrl ? `
            <a href="${waUrl}" target="_blank" class="btn-wa" title="Open WhatsApp Chat" onclick="event.stopPropagation()">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>
              WhatsApp
            </a>
          ` : ''}
          ${r.view.phone ? `
            <a href="tel:${cleanPhone}" class="btn-call" title="Call directly" onclick="event.stopPropagation()">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
              ${esc(r.view.phone)}
            </a>
          ` : '<span class="cell-sub">No phone</span>'}
        </div>
      </td>
      <td>
        <select class="inline-status-select status-${r.status}" data-id="${r.id}" onclick="event.stopPropagation()">
          <option value="new" ${r.status === 'new' ? 'selected' : ''}>New</option>
          <option value="in-review" ${r.status === 'in-review' ? 'selected' : ''}>In review</option>
          <option value="approved" ${r.status === 'approved' ? 'selected' : ''}>Approved</option>
          <option value="closed" ${r.status === 'closed' ? 'selected' : ''}>Closed</option>
        </select>
      </td>
      <td style="text-align:right;">
        <div class="row-actions">
          ${r.type === 'vendor' && !r.publishedVendorId ? `<button class="icon-btn primary" data-act="publish-vendor" title="Approve & Publish Live Stall Linked to Agent">Publish Stall</button>` : ''}
          ${r.publishedVendorId ? `<span style="font-size:0.72rem; font-weight:800; color:var(--green-rich); padding:2px 6px;">✓ Live</span>` : ''}
          <button class="icon-btn" data-act="pass" title="Generate Event Pass">Pass</button>
          <button class="icon-btn" data-act="view" title="View details">View</button>
          <button class="icon-btn danger" data-act="del" title="Delete record">Delete</button>
        </div>
      </td>
    `;

    // Inline status change listener
    const select = tr.querySelector('.inline-status-select');
    if (select) {
      select.addEventListener('change', async (ev) => {
        ev.stopPropagation();
        await updateRowStatus(r.id, select.value, select);
      });
    }

    // Row click listeners
    tr.addEventListener('click', (e) => {
      const act = e.target.dataset && e.target.dataset.act;
      if (act === 'publish-vendor') {
        e.stopPropagation();
        approveAndPublishVendor(r.id);
        return;
      }
      if (act === 'del') {
        e.stopPropagation();
        deleteRow(r.id);
        return;
      }
      if (act === 'pass') {
        e.stopPropagation();
        openPassModal(r.id);
        return;
      }
      openDrawer(r.id);
    });

    tbody.appendChild(tr);
  }
}

async function approveAndPublishVendor(subId) {
  if (!confirm('Approve this Trader signup and publish their stall live in the Marketplace (linked to their registering Field Agent)?')) return;
  try {
    const res = await api(`/api/admin/submissions/${subId}/approve-vendor`, { method: 'POST' });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Could not publish stall');
    toast(`✓ Stall "${json.vendor.name}" is now LIVE in ${json.vendor.marketName}!`, false, 'gold');
    await Promise.all([loadAll(true), loadVendors(true)]);
  } catch (err) {
    toast('Publish failed: ' + err.message, true);
  }
}

async function updateRowStatus(id, newStatus, selectElement) {
  try {
    const res = await api(`/api/submissions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: newStatus })
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Failed to update');

    const row = rows.find(x => x.id === id);
    if (row) row.status = newStatus;

    if (selectElement) {
      selectElement.className = `inline-status-select status-${newStatus}`;
    }

    toast(`✓ Status updated to "${statusLabel(newStatus)}"`, false);
    // Refresh counters
    const statsRes = await api('/api/stats');
    const stats = await statsRes.json();
    renderStats(stats);
  } catch (err) {
    toast('Error updating status: ' + err.message, true);
  }
}

function statusLabel(s) {
  return { 'new': 'New', 'in-review': 'In review', 'approved': 'Approved', 'closed': 'Closed' }[s] || s;
}

/* ------------------------------ Drawer ------------------------------ */

function openDrawer(id) {
  const r = rows.find((x) => x.id === id);
  if (!r) return;
  currentId = id;

  $('dRef').textContent = r.reference;
  $('dTitle').textContent = typeLabels[r.type] || r.type;
  $('dStatus').value = r.status;
  $('dMeta').innerHTML = `Submitted: ${new Date(r.createdAt).toLocaleString()}${r.updatedAt ? '<br>Last updated: ' + new Date(r.updatedAt).toLocaleString() : ''}`;

  // Quick outreach buttons in drawer
  const qa = $('dQuickActions');
  qa.innerHTML = '';
  if (r.view.phone) {
    const waUrl = generateWhatsAppUrl(r.view.phone, r.view.name, r.reference);
    const cleanPhone = cleanPhoneForWhatsApp(r.view.phone);
    qa.innerHTML = `
      <a href="${waUrl}" target="_blank" class="drawer-quick-wa">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>
        WhatsApp Outreach
      </a>
      <a href="tel:${cleanPhone}" class="drawer-quick-call">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
        Call Phone
      </a>
    `;
  }

  const grid = $('dFields');
  grid.innerHTML = '';
  for (const [key, val] of Object.entries(r.data || {})) {
    if (val === '' || val == null) continue;
    const item = document.createElement('div');
    item.className = 'detail-item';
    const k = document.createElement('div');
    k.className = 'detail-key';
    k.textContent = key.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ');
    const v = document.createElement('div');
    v.className = 'detail-val';
    v.textContent = String(val);
    item.appendChild(k);
    item.appendChild(v);
    grid.appendChild(item);
  }
  if (!grid.children.length) {
    grid.innerHTML = '<div class="detail-val">No extra details captured.</div>';
  }

  $('drawerBackdrop').classList.add('open');
}

function closeDrawer() {
  $('drawerBackdrop').classList.remove('open');
  currentId = null;
}

async function updateStatus() {
  if (!currentId) return;
  const status = $('dStatus').value;
  try {
    const res = await api(`/api/submissions/${currentId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Failed to update');
    toast(`✓ Status updated to ${statusLabel(status)}`);
    await loadAll(true);
  } catch (err) {
    toast('Update failed: ' + err.message, true);
  }
}

async function deleteRow(id) {
  const row = rows.find(x => x.id === id);
  const name = row ? (row.view.name || row.reference) : 'this record';
  if (!confirm(`Are you sure you want to delete ${name}? This cannot be undone.`)) return;
  try {
    const res = await api(`/api/submissions/${id}`, { method: 'DELETE' });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Failed to delete');
    toast('Record deleted successfully');
    await loadAll(true);
  } catch (err) {
    toast('Delete failed: ' + err.message, true);
  }
}

function deleteCurrent() {
  if (!currentId) return;
  const id = currentId;
  closeDrawer();
  deleteRow(id);
}

/* ------------------------------ Participant Pass ------------------------------ */

function openPassFromDrawer() {
  if (!currentId) return;
  const id = currentId;
  closeDrawer();
  openPassModal(id);
}

function openPassModal(id) {
  const r = rows.find(x => x.id === id);
  if (!r) return;

  $('passRef').textContent = r.reference || 'MBR-2026-000000';
  $('passName').textContent = r.view.name || 'Participant';
  $('passType').textContent = typeLabels[r.type] || r.type || 'Member';
  $('passDetail').textContent = r.view.detail || r.data.market || r.data.stallLocation || 'Makola Market';

  const initials = (r.view.name || 'OM')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('');
  $('passAvatar').textContent = initials || 'OM';

  $('passModalBackdrop').style.display = 'flex';
}

function closePassModal() {
  $('passModalBackdrop').style.display = 'none';
}

function printPass() {
  window.print();
}

/* ------------------------------ CSV Export ------------------------------ */

function exportCsv() {
  const headers = ['Reference', 'Date', 'Type', 'Name', 'Phone', 'Email', 'Detail', 'Status'];
  const csvRows = [headers.join(',')];

  for (const r of filteredRows()) {
    const fields = [
      r.reference,
      new Date(r.createdAt).toISOString(),
      typeLabels[r.type] || r.type,
      `"${(r.view.name || '').replace(/"/g, '""')}"`,
      `"${(r.view.phone || '').replace(/"/g, '""')}"`,
      `"${(r.view.email || '').replace(/"/g, '""')}"`,
      `"${(r.view.detail || '').replace(/"/g, '""')}"`,
      r.status
    ];
    csvRows.push(fields.join(','));
  }

  const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `odwadini-mpuntuo-records-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  toast('✓ Exported CSV successfully', false, 'gold');
}

/* ------------------------------ Toast ------------------------------ */

function toast(msg, isError = false, extraClass = '') {
  const wrap = $('toastWrap');
  if (!wrap) return;
  const t = document.createElement('div');
  t.className = 'toast' + (isError ? ' toast-error' : '') + (extraClass ? ` toast-${extraClass}` : '');
  t.innerHTML = `<span>${isError ? '⚠️' : '🌟'}</span> <span>${esc(msg)}</span>`;
  wrap.appendChild(t);
  setTimeout(() => {
    t.style.opacity = '0';
    t.style.transform = 'translateY(10px)';
    t.style.transition = 'all 0.25s ease';
    setTimeout(() => t.remove(), 250);
  }, 4000);
}

/* ------------------------------ Utilities ------------------------------ */

function esc(s) {
  if (s == null) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function truncate(s, n) {
  if (!s) return '';
  return s.length > n ? s.slice(0, n) + '…' : s;
}

/* ==========================================================================
   MARKETPLACE ORDERS & CONCIERGE DISPATCH DESK (MIDDLE LAYER)
   ========================================================================== */

let ordersList = [];
let ordersStats = {};
let activeOrderStatus = 'all';

function switchAdminTab(tabName) {
  const tabs = ['orders', 'vendors', 'content', 'gallery', 'submissions', 'settings'];
  const titles = {
    orders: '📦 Orders & Automated Dispatch',
    vendors: '🏪 Vendors & Stalls Directory',
    submissions: '📝 Store & Partner Signups',
    settings: '⚙️ Platform Fees, Payouts & Alerts',
    content: '🌐 Website Info & CMS',
    gallery: '📸 Media & Gallery'
  };
  tabs.forEach(t => {
    const btn = $(`tabBtn${t.charAt(0).toUpperCase() + t.slice(1)}`);
    const view = $(`adminView${t.charAt(0).toUpperCase() + t.slice(1)}`);
    if (btn) btn.classList.toggle('active', t === tabName);
    if (view) view.style.display = (t === tabName) ? 'block' : 'none';
  });
  if ($('adminTopbarTitle') && titles[tabName]) $('adminTopbarTitle').textContent = titles[tabName];
  closePortalSidebars();

  if (tabName === 'orders') {
    loadOrders(true);
    renderOrdersTable();
  } else if (tabName === 'vendors') {
    loadAll(true);
    if (!vendorsList.length) loadVendors();
    else renderVendorsTable();
  } else if (tabName === 'content') {
    loadSiteContent();
  } else if (tabName === 'gallery') {
    if (!galleryList.length) loadAdminGallery();
    else renderAdminGalleryGrid();
  } else if (tabName === 'submissions') {
    loadAll(true);
    renderTable();
  } else if (tabName === 'settings') {
    loadPlatformSettingsAdmin();
  }
}

async function loadOrders(isSilent = false) {
  try {
    const res = await api('/api/orders');
    const json = await res.json();
    if (!json.ok) return;

    ordersList = json.orders || [];
    ordersStats = json.stats || {};
    renderOrdersStats(ordersStats);
    renderOrdersTable();
  } catch (err) {
    if (err.message !== 'Session expired' && !isSilent) {
      toast('Failed to load orders: ' + err.message, true);
    }
  }
}

function renderOrdersStats(stats) {
  if ($('ordTotal')) $('ordTotal').textContent = stats.total || 0;
  if ($('ordPending')) $('ordPending').textContent = stats.pending || 0;
  if ($('ordRunnerAssigned')) $('ordRunnerAssigned').textContent = stats.runnerAssigned || 0;
  if ($('ordGmv')) $('ordGmv').textContent = `GH₵ ${(stats.totalGmv || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
  if ($('ordersPendingBadge')) $('ordersPendingBadge').textContent = stats.pending || 0;
}

function filterOrdersByStatus(status, btn) {
  activeOrderStatus = status;
  const chips = document.querySelectorAll('#orderStatusChips .chip');
  chips.forEach(c => c.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderOrdersTable();
}

function filteredOrders() {
  const term = ($('orderSearchInput')?.value || '').toLowerCase().trim();
  const queueFilter = $('orderQueueFilter')?.value || 'all';
  return ordersList.filter(o => {
    if (activeOrderStatus !== 'all' && o.status !== activeOrderStatus) return false;
    const oQueue = o.routingQueue || 'general';
    if (queueFilter !== 'all' && oQueue !== queueFilter) return false;
    if (!term) return true;

    const hay = [
      o.reference,
      oQueue,
      o.assignedAgent?.name,
      o.assignedAgent?.phone,
      o.customer?.name,
      o.customer?.phone,
      o.customer?.city,
      o.customer?.address,
      (o.items || []).map(i => `${i.product} ${i.market} ${i.stall} ${i.vendorName} ${i.vendorPhone || ''} ${i.registeredByAgent?.name || ''}`).join(' ')
    ].join(' ').toLowerCase();

    return hay.includes(term);
  });
}

function renderOrdersTable() {
  const tbody = $('ordersTableBody');
  const emptyState = $('ordersEmptyState');
  if (!tbody) return;

  const list = filteredOrders();
  tbody.innerHTML = '';
  if (emptyState) emptyState.style.display = list.length ? 'none' : 'block';

  for (const o of list) {
    const tr = document.createElement('tr');
    const date = new Date(o.createdAt);
    const dateStr = date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Buyer WhatsApp URL
    const buyerPhone = cleanPhoneForWhatsApp(o.customer?.phone);
    const buyerMsg = `Hello ${o.customer?.name || 'Customer'}! Greetings from Ghana Local Markets Operations Hub. Regarding your order *${o.reference}* (Total: GH₵ ${Number(o.totalAmount || 0).toFixed(2)}): Our team is assisting with your selected stalls. Expected delivery: ${o.deliverySpeed}.`;
    const buyerWaUrl = buyerPhone ? `https://wa.me/${buyerPhone}?text=${encodeURIComponent(buyerMsg)}` : '#';

    // Agent / Routing column
    const isAgentQueue = (o.routingQueue || 'general') === 'agent' && o.assignedAgent?.name;
    const agentPhoneClean = cleanPhoneForWhatsApp(o.assignedAgent?.phone);
    const agentOrderMsg = `AGENT ORDER ALERT [${o.reference}]\nCustomer: ${o.customer?.name || ''} (${o.customer?.phone || ''})\nItems:\n` +
      (o.items || []).map((it, idx) => `${idx + 1}. ${it.quantity}x ${it.product} — ${it.vendorName} (${it.market}, ${it.stall}, Tel: ${it.vendorPhone || 'N/A'})`).join('\n') +
      `\nTotal: GH₵ ${Number(o.totalAmount || 0).toFixed(2)}\nPlease assist this customer.`;
    const agentWaUrl = agentPhoneClean ? `https://wa.me/${agentPhoneClean}?text=${encodeURIComponent(agentOrderMsg)}` : '#';

    const routingHtml = isAgentQueue
      ? `<span style="display:inline-block; background:rgba(41,176,84,0.14); color:var(--green-rich); border:1px solid rgba(41,176,84,0.35); padding:2px 8px; border-radius:999px; font-size:0.72rem; font-weight:800;">👤 Stall Agent</span>
         <div class="cell-name" style="margin-top:3px; font-size:0.82rem;">${esc(o.assignedAgent.name)}</div>
         ${o.assignedAgent.phone ? `<div class="cell-sub" style="font-size:0.74rem;">${esc(o.assignedAgent.phone)}</div>` : ''}
         ${agentPhoneClean ? `<a href="${agentWaUrl}" target="_blank" style="display:inline-block; margin-top:3px; font-size:0.72rem; font-weight:700; color:var(--green-deep);">WhatsApp Agent &rarr;</a>` : ''}`
      : `<span style="display:inline-block; background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe; padding:2px 8px; border-radius:999px; font-size:0.72rem; font-weight:800;">🌐 General Queue</span>
         <div class="cell-sub" style="margin-top:3px; font-size:0.74rem;">Unassigned stall</div>
         <button type="button" class="icon-btn" style="margin-top:4px; font-size:0.7rem; padding:2px 7px;" onclick="assignOrderAgent('${o.id}')">Claim / Assign Agent</button>`;

    // Items list summary with seller name + phone + stall
    const itemsSummary = (o.items || []).map(it => `
      <div style="font-size:0.8rem; margin-bottom:4px; padding-bottom:3px; border-bottom:1px dashed rgba(0,0,0,0.06);">
        <strong>${it.quantity}x</strong> ${esc(it.product)}
        <div style="color:var(--ink-muted); font-size:0.73rem;">
          Seller: <strong style="color:var(--ink-primary);">${esc(it.vendorName)}</strong>${it.vendorPhone ? ` (${esc(it.vendorPhone)})` : ''} • ${esc(it.market)} • ${esc(it.stall)}
        </div>
        ${it.note ? `<div style="font-size:0.72rem; color:#92400e;">Item note: "${esc(it.note)}"</div>` : ''}
      </div>
    `).join('');

    tr.innerHTML = `
      <td>
        ${o.teamSyncCode ? `<div style="font-family:monospace; font-size:0.82rem; font-weight:900; color:#1d4ed8; background:#eff6ff; border:1px solid #bfdbfe; padding:2px 6px; border-radius:6px; display:inline-block; margin-bottom:3px;">🏷️ ${esc(o.teamSyncCode)}</div><br>` : ''}
        <span class="ref-code" style="color:var(--green-deep);">${esc(o.reference)}</span>
      </td>
      <td>
        <span class="cell-name">${dateStr} ${timeStr}</span>
        <div class="cell-sub" style="font-weight:700; color:var(--gold-warm);">${esc(o.deliverySpeed || 'Standard')}</div>
      </td>
      <td style="min-width:155px;">
        ${routingHtml}
      </td>
      <td>
        <span class="cell-name">${esc(o.customer?.name || 'Customer')}</span>
        <div class="cell-sub"><a href="tel:${buyerPhone}" style="color:var(--green-deep); font-weight:700;">${esc(o.customer?.phone || '')}</a></div>
        <div class="cell-sub" style="margin-top:2px; font-size:0.75rem;">${esc(o.customer?.city || '')} • ${esc(o.customer?.address || '')}</div>
        ${o.deliveryMapUrl ? `<div style="margin-top:3px;"><a href="${esc(o.deliveryMapUrl)}" target="_blank" rel="noopener" style="font-size:0.72rem; font-weight:800; color:#0b3a5b; text-decoration:underline;">📍 Open GPS Map Pin</a></div>` : ''}
        ${o.packagingLabel ? `<div style="font-size:0.71rem; color:var(--ink-muted); margin-top:2px;">📦 ${esc(o.packagingLabel)}</div>` : ''}
      </td>
      <td style="max-width:290px;">
        ${itemsSummary}
        ${o.customer?.notes ? `<div style="font-size:0.75rem; color:#b45309; margin-top:3px; background:#fffbeb; padding:2px 6px; border-radius:4px;">Note: "${esc(o.customer.notes)}"</div>` : ''}
        ${Array.isArray(o.notificationLog) && o.notificationLog.length ? `<div style="font-size:0.7rem; color:#156632; margin-top:3px; font-weight:700;">🔔 ${o.notificationLog.length} auto-notifications (${esc(o.notificationLog.map(n => n.party).join(', '))})</div>` : ''}
      </td>
      <td>
        <strong style="color:var(--green-deep); font-size:1rem;">GH₵ ${Number(o.totalAmount || 0).toFixed(2)}</strong>
        <div class="cell-sub" style="font-size:0.72rem;">${esc(o.paymentMethod || 'MoMo')}</div>
        <div style="font-size:0.7rem; color:#0b3a5b; margin-top:2px;">Service (${o.buyerServiceChargePct ?? 10}%): <strong>GH₵ ${Number(o.buyerServiceCharge || 0).toFixed(2)}</strong></div>
        <div style="font-size:0.7rem; color:#92400e;">Seller Net (${100 - (o.sellerCommissionPct ?? 10)}%): <strong>GH₵ ${Number(o.sellerNetPayout || 0).toFixed(2)}</strong> • <span style="font-weight:800; color:${o.payoutStatus === 'paid' ? '#156632' : '#b45309'};">${esc((o.payoutStatus || 'pending').toUpperCase())}</span></div>
        ${o.status === 'cancelled' && Number(o.cancellationFee) > 0 ? `<div style="font-size:0.7rem; color:#b91c1c; font-weight:800;">Cancel Fee: GH₵ ${Number(o.cancellationFee).toFixed(2)}</div>` : ''}
      </td>
      <td>
        ${renderOrderPipelineCell(o)}
      </td>
      <td style="text-align:right;">
        <div class="row-actions">
          <button class="icon-btn primary" onclick="openPickSlipModal('${o.id}')" title="Print Runner Pick Slip">Pick-Slip</button>
          ${o.status !== 'cancelled' && o.payoutStatus !== 'paid' ? `<button class="icon-btn" onclick="markSellerPayoutPaid('${o.id}')" title="Mark Market Woman Payout Paid via MoMo" style="color:#156632; font-weight:800;">Pay Seller</button>` : ''}
          ${o.status !== 'cancelled' && o.status !== 'delivered' ? `<button class="icon-btn" onclick="overrideOrderStage('${o.id}')" title="Manual Admin Override (Emergency Only)">Override</button>` : ''}
          ${o.status !== 'cancelled' && o.status !== 'delivered' ? `<button class="icon-btn danger" onclick="cancelOrderWithFee('${o.id}')" title="Cancel Order & Apply Cancellation Fee">Cancel</button>` : ''}
          ${buyerPhone ? `
            <a href="${buyerWaUrl}" target="_blank" class="btn-wa" style="padding:0.35rem 0.6rem; font-size:0.75rem;" title="Notify Buyer on WhatsApp">
              WhatsApp
            </a>
          ` : ''}
          <button class="icon-btn danger" onclick="deleteOrder('${o.id}')" title="Delete Order">Del</button>
        </div>
      </td>
    `;

    tbody.appendChild(tr);
  }
}

function renderOrderPipelineCell(o) {
  const stageMeta = {
    'pending':          { pct: 12, label: 'Auto-Starting', cls: 'stage-hub', owner: 'System routing order...' },
    'stall-notified':   { pct: 24, label: 'Stall Preparing', cls: 'stage-hub', owner: 'Waiting on Field Agent to claim in /agent' },
    'runner-assigned':  { pct: 40, label: 'Agent Dispatched', cls: 'stage-hub', owner: `Waiting on Agent: ${o.runner?.name || o.assignedAgent?.name || 'Field Agent'}` },
    'picked-at-stall':  { pct: 58, label: 'En Route to Hub', cls: 'stage-hub', owner: 'Picked by Agent → Heading to Packaging Store' },
    'at-hub-packaged':  { pct: 76, label: 'Packed at Hub', cls: 'stage-hub', owner: 'Owned by Packaging Store → Assign Rider' },
    'out-for-delivery': { pct: 90, label: 'Out with Rider', cls: 'stage-rider', owner: `With Rider: ${o.rider?.name || 'Dispatch Rider'} (Auto-closes via PIN)` },
    'delivered':        { pct: 100, label: '✓ Delivered', cls: '', owner: 'Completed & Closed Automatically' },
    'cancelled':        { pct: 100, label: '✖ Cancelled', cls: 'stage-cancelled', owner: o.cancelReason || 'Order cancelled' }
  };
  const m = stageMeta[o.status] || stageMeta['pending'];
  const pinHtml = o.deliveryPin && o.status !== 'cancelled'
    ? `<span class="pipeline-pin" title="Customer 4-digit delivery PIN">PIN: ${esc(o.deliveryPin)}</span>`
    : '';
  const riderLinkHtml = o.rider?.deliveryLink && o.status === 'out-for-delivery'
    ? ` <a href="${esc(o.rider.deliveryLink)}" target="_blank" rel="noopener" style="font-size:0.7rem; font-weight:800; color:#1d4ed8; margin-left:4px;">🔗 Rider Link</a>`
    : '';
  return `
    <div class="pipeline-card">
      <div class="pipeline-top">
        <span class="pipeline-stage-pill ${m.cls}">${m.label}</span>
        <span style="font-size:0.68rem; font-weight:800; color:#64748b;">${m.pct}%</span>
      </div>
      <div class="pipeline-bar"><div class="pipeline-bar-fill" style="width:${m.pct}%; ${o.status === 'cancelled' ? 'background:#ef4444;' : ''}"></div></div>
      <div class="pipeline-owner">${esc(m.owner)}</div>
      <div>${pinHtml}${riderLinkHtml}</div>
    </div>
  `;
}

async function overrideOrderStage(orderId) {
  const o = ordersList.find(x => x.id === orderId);
  if (!o) return;
  const target = prompt(
    `Manual Admin Override for ${o.reference} (Current: ${o.status})\n\n` +
    `Normally this advances automatically via Agent, Packaging Store & Rider.\n` +
    `Enter target stage to force-advance:\n` +
    `stall-notified | runner-assigned | picked-at-stall | at-hub-packaged | out-for-delivery | delivered`,
    o.status === 'at-hub-packaged' ? 'out-for-delivery' : 'delivered'
  );
  if (!target) return;
  await updateOrderStatus(orderId, target.trim(), null);
}

function getOrderNextActionBtnHtml(o) {
  const nextLabelMap = {
    'pending': '1. Notify Stall to Prepare →',
    'stall-notified': '2. Dispatch Agent to Pick →',
    'runner-assigned': '3. Confirm Agent Picked →',
    'picked-at-stall': '4. Mark Prepared at Hub →',
    'at-hub-packaged': '5. Hand Over to Rider →',
    'out-for-delivery': '6. Confirm Delivered ✓'
  };
  const label = nextLabelMap[o.status];
  if (!label) return '';
  return `<button type="button" class="btn-primary" onclick="advanceOrderStage('${o.id}')" style="margin-top:5px; width:100%; padding:0.34rem 0.55rem; font-size:0.72rem; font-weight:800; border-radius:7px; text-align:center;">${label}</button>`;
}

async function advanceOrderStage(orderId) {
  const o = ordersList.find(x => x.id === orderId);
  if (!o) return;

  const extra = {};
  if (o.status === 'at-hub-packaged') {
    const rName = prompt(`Hand Over Order ${o.reference} to Delivery Rider:\nEnter Rider Name:`, o.rider?.name || 'Kofi Dispatch Rider');
    if (rName === null) return;
    const rPhone = prompt(`Enter Rider Phone Number:`, o.rider?.phone || '0547652091');
    if (rPhone === null) return;
    extra.riderName = rName.trim();
    extra.riderPhone = rPhone.trim();
  }

  try {
    const res = await api(`/api/orders/${orderId}/advance`, {
      method: 'POST',
      body: JSON.stringify(extra)
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Could not advance workflow');

    toast(`✓ ${o.reference}: ${json.stageLabel}`, false, 'gold');
    await loadOrders(true);

    if (json.notification && json.notification.whatsappUrl) {
      const targetLabel = json.notification.target === 'stall'
        ? `Stall (${json.notification.recipientName}) to prepare items`
        : json.notification.target === 'agent'
          ? `Field Agent (${json.notification.recipientName}) to pick items`
          : `Customer (${json.notification.recipientName}) with status update`;
      if (confirm(`Stage updated to "${json.stageLabel}"!\n\nOpen WhatsApp now to notify ${targetLabel}?`)) {
        window.open(json.notification.whatsappUrl, '_blank', 'noopener');
      }
    }
  } catch (err) {
    toast('Workflow advance error: ' + err.message, true);
  }
}

function openManualOrderModal() {
  const modal = $('manualOrderModalBackdrop');
  const sel = $('moVendorId');
  if (!modal || !sel) return;
  if (!vendorsList.length) {
    toast('Loading market stalls...', false);
    loadVendors().then(() => openManualOrderModal());
    return;
  }
  sel.innerHTML = vendorsList.map(v =>
    `<option value="${esc(v.id)}">${esc(v.name)} — ${esc(v.marketName)} (${esc(v.location)}) [${v.registeredByAgent?.name ? 'Agent: ' + esc(v.registeredByAgent.name) : 'General Queue'}]</option>`
  ).join('');
  if (vendorsList[0]) onManualOrderVendorChange(vendorsList[0].id);
  modal.style.display = 'flex';
}

function closeManualOrderModal() {
  const modal = $('manualOrderModalBackdrop');
  if (modal) modal.style.display = 'none';
}

function onManualOrderVendorChange(vendorId) {
  const v = vendorsList.find(x => x.id === vendorId);
  if (!v) return;
  if ($('moProduct')) $('moProduct').value = v.product || '';
  if ($('moPrice')) $('moPrice').value = v.rawPrice || 0;
}

async function handleManualOrderSubmit(e) {
  e.preventDefault();
  const vendorId = $('moVendorId')?.value;
  const v = vendorsList.find(x => x.id === vendorId);
  const qty = Math.max(1, parseInt($('moQty')?.value || '1', 10));
  const unitPrice = parseFloat($('moPrice')?.value || '0') || 0;
  const deliveryFee = parseFloat($('moDeliveryFee')?.value || '0') || 0;
  const packagingFee = 5.00;
  const subtotal = qty * unitPrice;
  const totalAmount = subtotal + packagingFee + deliveryFee;

  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        channel: 'whatsapp-admin-logged',
        customerName: $('moCustomerName').value.trim(),
        customerPhone: $('moCustomerPhone').value.trim(),
        deliveryCity: $('moCity').value.trim(),
        deliveryAddress: $('moAddress').value.trim(),
        deliveryOption: 'motorbike',
        deliveryOptionLabel: 'Dispatch Rider (Motorbike)',
        deliverySpeed: 'Standard Same-Day',
        paymentMethod: 'Mobile Money (MoMo)',
        customerNotes: $('moNotes').value.trim(),
        items: [{
          vendorId: v ? v.id : '',
          vendorName: v ? v.name : 'Market Stall',
          vendorPhone: v ? v.phone : '0204473577',
          market: v ? v.marketName : 'Makola Market',
          stall: v ? v.location : 'Main Lane',
          product: $('moProduct').value.trim(),
          price: unitPrice,
          quantity: qty
        }],
        subtotal,
        packagingFee,
        deliveryFee,
        totalAmount
      })
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Could not log order');

    closeManualOrderModal();
    $('manualOrderForm').reset();
    toast(`✓ WhatsApp order ${json.reference} logged (${json.routingQueue === 'agent' ? 'Agent: ' + json.assignedAgent.name : 'General Queue'})!`, false, 'gold');
    await loadOrders(true);
  } catch (err) {
    toast('Error logging order: ' + err.message, true);
  }
}

async function assignOrderAgent(orderId) {
  const o = ordersList.find(x => x.id === orderId);
  if (!o) return;
  const agentListHint = agentsList.length
    ? '\nRegistered Agents:\n' + agentsList.map((a, i) => `${i + 1}. ${a.name} (${a.phone})`).join('\n')
    : '';
  const choice = prompt(`Assign Field Agent for Order ${o.reference}:${agentListHint}\n\nEnter Agent Name (or type "general" to return to General Queue):`, o.assignedAgent?.name || (agentsList[0]?.name || ''));
  if (choice === null) return;
  const trimmed = choice.trim();
  if (!trimmed) return;

  try {
    let payload;
    if (trimmed.toLowerCase() === 'general') {
      payload = { routingQueue: 'general' };
    } else {
      const matched = agentsList.find(a => a.name.toLowerCase() === trimmed.toLowerCase() || a.name.toLowerCase().includes(trimmed.toLowerCase()));
      const phone = matched ? matched.phone : (prompt(`Enter WhatsApp Phone for Agent "${trimmed}":`, o.assignedAgent?.phone || '0204473577') || '');
      payload = {
        routingQueue: 'agent',
        assignedAgentId: matched ? matched.id : 'agent-manual',
        assignedAgentName: matched ? matched.name : trimmed,
        assignedAgentPhone: phone
      };
    }
    const res = await api(`/api/orders/${orderId}`, { method: 'PATCH', body: JSON.stringify(payload) });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Failed to update order routing');
    toast(`✓ Order ${o.reference} routing updated!`, false, 'gold');
    await loadOrders(true);
  } catch (err) {
    toast('Routing update failed: ' + err.message, true);
  }
}

async function exportOrdersBackup(format) {
  try {
    const res = await api(`/api/orders/export?format=${format}`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ghana-local-markets-orders-${new Date().toISOString().slice(0, 10)}.${format}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast(`✓ Orders ${format.toUpperCase()} backup downloaded!`, false, 'gold');
  } catch (err) {
    toast('Export failed: ' + err.message, true);
  }
}

/* ----------------- Field Agents Registry ----------------- */
let agentsList = [];

async function loadAgents() {
  try {
    const res = await api('/api/admin/agents');
    const json = await res.json();
    if (json.ok && Array.isArray(json.agents)) {
      agentsList = json.agents;
      populateVendorAgentDropdown();
      renderAgentsModalList();
    }
  } catch (err) {
    console.warn('Could not load field agents:', err.message);
  }
}

function populateVendorAgentDropdown() {
  const sel = $('vRegisteredAgentId');
  if (!sel) return;
  const currentVal = sel.value;
  sel.innerHTML = `<option value="">General Queue (No Specific Agent)</option>` +
    agentsList.map(a => `<option value="${esc(a.id)}">${esc(a.name)} (${esc(a.phone)}) — ${esc(a.market || 'All Markets')}</option>`).join('');
  if (currentVal) sel.value = currentVal;
}

function onVendorAgentSelectChange(agentId) {
  const matched = agentsList.find(a => a.id === agentId);
  if ($('vRegisteredAgentName')) $('vRegisteredAgentName').value = matched ? matched.name : '';
  if ($('vRegisteredAgentPhone')) $('vRegisteredAgentPhone').value = matched ? matched.phone : '';
}

function openAgentsModal() {
  const modal = $('agentsModalBackdrop');
  if (!modal) return;
  renderAgentsModalList();
  modal.style.display = 'flex';
}

function closeAgentsModal() {
  const modal = $('agentsModalBackdrop');
  if (modal) modal.style.display = 'none';
}

function renderAgentsModalList() {
  const box = $('agentsListContainer');
  if (!box) return;
  if (!agentsList.length) {
    box.innerHTML = `<div style="padding:1rem; text-align:center; color:var(--ink-muted); font-size:0.84rem;">No field agents added yet. Add an agent above to generate their Agent Code &amp; /agent login PIN.</div>`;
    return;
  }
  const agentPortalUrl = `${window.location.origin}/agent`;
  box.innerHTML = agentsList.map(a => {
    const waPhone = cleanPhoneForWhatsApp(a.phone);
    const inviteMsg = `Hello ${a.name}! Your Ghana Local Markets Field & Pickup Agent account is ready.\n\n• Agent Portal: ${agentPortalUrl}\n• Login Phone/Code: ${a.phone} (or ${a.code || ''})\n• PIN: ${a.pin || '1234'}\n• Referral Code for Stores: *${a.code || ''}*\n\nOpen the link on your phone, tap "Enable Alerts", and add it to your Home Screen!`;
    return `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem; flex-wrap:wrap; padding:0.65rem 0.85rem; background:var(--surface-soft, #f8fafc); border:1px solid var(--line); border-radius:10px;">
        <div>
          <div style="font-weight:800; font-size:0.88rem;">
            ${esc(a.name)}
            <span style="font-family:monospace; background:#fef3c7; color:#92400e; padding:2px 6px; border-radius:5px; font-size:0.74rem; margin-left:4px;">${esc(a.code || 'NO-CODE')}</span>
            <span style="background:${String(a.role || '').toLowerCase().includes('packaging') ? '#dbeafe; color:#1d4ed8;' : 'rgba(41,176,84,0.14); color:var(--green-rich);'} padding:2px 6px; border-radius:5px; font-size:0.7rem; font-weight:800; margin-left:4px;">${esc(a.role || 'Field & Pickup Agent')}</span>
          </div>
          <div style="font-size:0.76rem; color:var(--ink-muted);">📞 ${esc(a.phone)} • 🔑 PIN: <strong>${esc(a.pin || '1234')}</strong> • 📍 ${esc(a.market || 'All Markets')}</div>
        </div>
        <div style="display:flex; gap:0.4rem; align-items:center;">
          ${waPhone ? `<a href="https://wa.me/${waPhone}?text=${encodeURIComponent(inviteMsg)}" target="_blank" class="btn-wa" style="padding:0.32rem 0.65rem; font-size:0.74rem; text-decoration:none;">WhatsApp Login</a>` : ''}
          <button type="button" class="icon-btn danger" onclick="deleteAgent('${esc(a.id)}')">Remove</button>
        </div>
      </div>
    `;
  }).join('');
}

async function handleAddAgent(e) {
  e.preventDefault();
  const name = $('newAgentName')?.value.trim();
  const phone = $('newAgentPhone')?.value.trim();
  const role = $('newAgentRole')?.value || 'Field & Pickup Agent';
  const market = $('newAgentMarket')?.value.trim() || 'All Markets';
  const code = ($('newAgentCode')?.value || '').trim().toUpperCase();
  const pin = ($('newAgentPin')?.value || '1234').trim() || '1234';
  if (!name || !phone) return;
  try {
    const res = await api('/api/admin/agents', {
      method: 'POST',
      body: JSON.stringify({ name, phone, role, market, code, pin })
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Could not add agent');
    agentsList = json.agents || agentsList;
    $('addAgentForm').reset();
    if ($('newAgentPin')) $('newAgentPin').value = '1234';
    populateVendorAgentDropdown();
    renderAgentsModalList();
    toast(`✓ Field Agent "${name}" added (Code: ${json.agent?.code || ''}, PIN: ${pin})!`, false, 'gold');
  } catch (err) {
    toast('Error adding agent: ' + err.message, true);
  }
}

async function deleteAgent(agentId) {
  if (!confirm('Remove this field agent from the registry?')) return;
  try {
    const res = await api(`/api/admin/agents/${agentId}`, { method: 'DELETE' });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Could not remove agent');
    agentsList = json.agents || agentsList;
    populateVendorAgentDropdown();
    renderAgentsModalList();
    toast('Field agent removed', false);
  } catch (err) {
    toast('Error: ' + err.message, true);
  }
}

async function updateOrderStatus(orderId, newStatus, selectEl) {
  try {
    const res = await api(`/api/orders/${orderId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: newStatus })
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Failed to update order status');

    const o = ordersList.find(x => x.id === orderId);
    if (o) o.status = newStatus;

    if (selectEl) {
      selectEl.className = `inline-status-select status-${newStatus}`;
    }

    toast(`✓ Order status updated to "${newStatus.replace(/-/g, ' ').toUpperCase()}"`, false, 'gold');
    await loadOrders(true);
  } catch (err) {
    toast('Error updating order: ' + err.message, true);
  }
}

async function assignRunner(orderId) {
  const o = ordersList.find(x => x.id === orderId);
  if (!o) return;

  const currentRunner = o.runner?.name || '';
  const runnerName = prompt(`Assign Ground Runner for Order ${o.reference}:\nEnter Runner Name:`, currentRunner || 'Kofi Makola Runner');
  if (!runnerName) return;

  const currentPhone = o.runner?.phone || '';
  const runnerPhone = prompt(`Enter Runner Phone Number:`, currentPhone || '0547652091');

  try {
    const res = await api(`/api/orders/${orderId}`, {
      method: 'PATCH',
      body: JSON.stringify({ runnerName, runnerPhone, status: 'runner-assigned' })
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Failed to assign runner');

    toast(`✓ Runner "${runnerName}" assigned to ${o.reference}`, false, 'gold');
    await loadOrders(true);

    // Option to send WhatsApp pick list to runner
    const cleanRPhone = cleanPhoneForWhatsApp(runnerPhone);
    if (cleanRPhone) {
      const itemsText = (o.items || []).map((it, idx) => `${idx + 1}. ${it.quantity}x ${it.product} from ${it.market} (Stall: ${it.stall}) - Trader: ${it.vendorName}`).join('\n');
      const runnerMsg = `RUNNER PICK-UP ASSIGNMENT [Order: ${o.reference}]:\nPlease collect the following items:\n${itemsText}\nCustomer Destination: ${o.customer?.city || ''} (${o.customer?.address || ''})\nBring items to Makola Hub Micro-Pod for inspection and branded packaging.`;
      const runnerWaUrl = `https://wa.me/${cleanRPhone}?text=${encodeURIComponent(runnerMsg)}`;
      if (confirm(`Would you like to send this pick-list directly to runner ${runnerName} on WhatsApp?`)) {
        window.open(runnerWaUrl, '_blank');
      }
    }
  } catch (err) {
    toast('Error: ' + err.message, true);
  }
}

async function deleteOrder(orderId) {
  const o = ordersList.find(x => x.id === orderId);
  if (!confirm(`Are you sure you want to delete order ${o?.reference || orderId}? This action cannot be undone.`)) return;

  try {
    const res = await api(`/api/orders/${orderId}`, { method: 'DELETE' });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Failed to delete order');

    toast('Order deleted successfully', false);
    await loadOrders(true);
  } catch (err) {
    toast('Delete failed: ' + err.message, true);
  }
}

function openPickSlipModal(orderId) {
  const o = ordersList.find(x => x.id === orderId);
  if (!o) return;

  const content = $('pickslipContent');
  if (!content) return;

  const date = new Date(o.createdAt).toLocaleString('en-GB');

  content.innerHTML = `
    <div style="border-bottom:2px solid var(--green-deep); padding-bottom:1rem; margin-bottom:1.5rem; display:flex; justify-content:space-between; align-items:flex-start;">
      <div>
        <h2 style="font-family:'Playfair Display', serif; font-size:1.5rem; color:var(--green-deep); margin:0 0 0.25rem 0;">Ghana Local Markets</h2>
        <div style="font-size:0.85rem; font-weight:700; color:var(--gold-warm); text-transform:uppercase; letter-spacing:0.05em;">Official Runner Pick-Slip &amp; Quality Inspection</div>
        <div style="font-size:0.8rem; color:#64748b; margin-top:2px;">Makola Central Operations Hub • 360 Group Ltd</div>
      </div>
      <div style="text-align:right;">
        <span class="ref-code" style="font-size:1.1rem; padding:0.35rem 0.75rem; background:#f1f5f9; border-radius:8px;">${esc(o.reference)}</span>
        <div style="font-size:0.8rem; color:#64748b; margin-top:4px;">${date}</div>
      </div>
    </div>

    <div style="display:grid; grid-template-columns:1fr 1fr; gap:1.25rem; background:#f8fafc; border:1px solid #e2e8f0; padding:1rem; border-radius:12px; margin-bottom:1.5rem;">
      <div>
        <div style="font-size:0.75rem; font-weight:800; text-transform:uppercase; color:#64748b; margin-bottom:0.25rem;">Customer Destination</div>
        <div style="font-size:0.95rem; font-weight:800; color:#0f172a;">${esc(o.customer?.name)}</div>
        <div style="font-size:0.85rem; color:#334155;">${esc(o.customer?.phone)}</div>
        <div style="font-size:0.85rem; color:#334155; margin-top:2px;">${esc(o.customer?.city)} • ${esc(o.customer?.address)}</div>
      </div>
      <div>
        <div style="font-size:0.75rem; font-weight:800; text-transform:uppercase; color:#64748b; margin-bottom:0.25rem;">Assigned Personnel</div>
        <div style="font-size:0.88rem;">Runner: <strong>${esc(o.runner?.name || 'Unassigned')}</strong> (${esc(o.runner?.phone || 'No phone')})</div>
        <div style="font-size:0.88rem; margin-top:3px;">Speed: <strong style="color:var(--gold-warm);">${esc(o.deliverySpeed)}</strong></div>
        <div style="font-size:0.88rem; margin-top:3px;">Payment: <strong>${esc(o.paymentMethod)}</strong></div>
      </div>
    </div>

    <h4 style="font-size:0.95rem; font-weight:800; color:#0f172a; margin-bottom:0.6rem;">Items to Collect from Stalls</h4>
    <table style="width:100%; border-collapse:collapse; margin-bottom:1.5rem;">
      <thead>
        <tr style="background:#f1f5f9; text-align:left; font-size:0.78rem; text-transform:uppercase;">
          <th style="padding:0.6rem 0.8rem; border:1px solid #e2e8f0;">Stall &amp; Market</th>
          <th style="padding:0.6rem 0.8rem; border:1px solid #e2e8f0;">Trader Name</th>
          <th style="padding:0.6rem 0.8rem; border:1px solid #e2e8f0;">Item &amp; Notes</th>
          <th style="padding:0.6rem 0.8rem; border:1px solid #e2e8f0; text-align:center;">Qty</th>
          <th style="padding:0.6rem 0.8rem; border:1px solid #e2e8f0; text-align:right;">Est. Cost</th>
        </tr>
      </thead>
      <tbody>
        ${(o.items || []).map(it => `
          <tr style="font-size:0.85rem; border-bottom:1px solid #e2e8f0;">
            <td style="padding:0.6rem 0.8rem; border:1px solid #e2e8f0;">
              <strong>${esc(it.stall)}</strong><br>
              <span style="font-size:0.75rem; color:#64748b;">${esc(it.market)}</span>
            </td>
            <td style="padding:0.6rem 0.8rem; border:1px solid #e2e8f0;">${esc(it.vendorName)}</td>
            <td style="padding:0.6rem 0.8rem; border:1px solid #e2e8f0;">
              <strong>${esc(it.product)}</strong>
              ${it.note ? `<br><span style="font-size:0.75rem; color:#b45309;">Note: "${esc(it.note)}"</span>` : ''}
            </td>
            <td style="padding:0.6rem 0.8rem; border:1px solid #e2e8f0; text-align:center; font-weight:800;">${it.quantity}</td>
            <td style="padding:0.6rem 0.8rem; border:1px solid #e2e8f0; text-align:right;">GH₵ ${(it.price * it.quantity).toFixed(2)}</td>
          </tr>
        `).join('')}
      </tbody>
      <tfoot>
        <tr style="font-weight:800; background:#f8fafc;">
          <td colspan="4" style="padding:0.6rem 0.8rem; text-align:right; border:1px solid #e2e8f0;">Order Grand Total:</td>
          <td style="padding:0.6rem 0.8rem; text-align:right; color:var(--green-deep); font-size:1rem; border:1px solid #e2e8f0;">GH₵ ${Number(o.totalAmount || 0).toFixed(2)}</td>
        </tr>
      </tfoot>
    </table>

    <div style="border:1px solid #cbd5e1; border-radius:10px; padding:1rem; background:#fff; margin-bottom:1.5rem;">
      <h5 style="margin:0 0 0.5rem 0; font-size:0.85rem; font-weight:800; color:#334155; text-transform:uppercase;">Quality Assurance &amp; Packaging Checklist</h5>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.5rem; font-size:0.82rem; color:#475569;">
        <div>[ &nbsp; ] Physical weight &amp; count inspected at stall</div>
        <div>[ &nbsp; ] Freshness / fabric authenticity verified</div>
        <div>[ &nbsp; ] Trader paid MoMo / Voucher handed over</div>
        <div>[ &nbsp; ] Sealed with official GLM tamper-evident tag</div>
      </div>
    </div>

    <div style="display:flex; justify-content:space-between; margin-top:2rem; font-size:0.82rem; color:#64748b; border-top:1px dashed #cbd5e1; padding-top:1rem;">
      <div>Runner Signature: _______________________</div>
      <div>Hub Inspector: _______________________</div>
      <div>Dispatch Time: _________________</div>
    </div>
  `;

  $('pickslipModalBackdrop').style.display = 'flex';
}

function closePickSlipModal() {
  if ($('pickslipModalBackdrop')) $('pickslipModalBackdrop').style.display = 'none';
}

/* ==========================================================================
   IMAGE UPLOAD & REMOVE HELPER (NO EXTERNAL URLS / REAL FILES ONLY)
   ========================================================================== */

async function uploadFileToServer(file) {
  if (!file) throw new Error('No file selected');
  if (file.size > 12 * 1024 * 1024) throw new Error('File exceeds 12MB limit');

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const base64Data = e.target.result;
        const res = await api('/api/admin/upload', {
          method: 'POST',
          body: JSON.stringify({ filename: file.name, data: base64Data })
        });
        const json = await res.json();
        if (!json.ok) throw new Error(json.error || 'Upload failed');
        resolve(json.url);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

/* ==========================================================================
   VENDORS & STALLS MANAGEMENT (FULL CRUD WITH REAL FILE UPLOADS)
   ========================================================================== */

let vendorsList = [];
let activeVendorMarket = 'all';
let activeVendorCategory = 'all';
let vendorSearchQuery = '';
let vendorCurrentPage = 1;
const vendorPageSize = 25;
let editingVendorId = null;
let currentVendorCatalog = [];

async function loadVendors(isSilent = false) {
  try {
    const res = await api('/api/admin/vendors');
    const json = await res.json();
    if (!json.ok) return;

    vendorsList = json.vendors || [];
    
    // Update stats counters
    const badge = $('vendorsCountBadge');
    if (badge) badge.textContent = vendorsList.length;

    const stTotal = $('vStatTotal');
    if (stTotal) stTotal.textContent = vendorsList.length;

    const stVer = $('vStatVerified');
    if (stVer) stVer.textContent = vendorsList.filter(v => v.verified).length;

    const stCat = $('vStatCatalogItems');
    if (stCat) {
      const itemsCount = vendorsList.reduce((sum, v) => sum + (v.catalog?.length || 0), 0);
      stCat.textContent = itemsCount > 0 ? itemsCount.toLocaleString() : '1,200+';
    }

    renderVendorsTable();
    if (!isSilent) toast('Market vendors synchronized', false, 'gold');
  } catch (err) {
    if (err.message !== 'Session expired' && !isSilent) {
      toast('Failed to load vendors: ' + err.message, true);
    }
  }
}

function filterVendorsByMarket(market, btn) {
  activeVendorMarket = market;
  const container = $('vendorMarketChips');
  if (container) {
    container.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    if (btn) btn.classList.add('active');
  }
  vendorCurrentPage = 1;
  renderVendorsTable();
}

function filterVendorsByCategory(cat) {
  activeVendorCategory = cat;
  vendorCurrentPage = 1;
  renderVendorsTable();
}

function handleVendorSearch(query) {
  vendorSearchQuery = (query || '').toLowerCase().trim();
  vendorCurrentPage = 1;
  renderVendorsTable();
}

function filteredVendorsList() {
  return vendorsList.filter(v => {
    // Market filter
    if (activeVendorMarket !== 'all') {
      const vMarket = (v.market || '').toLowerCase();
      if (activeVendorMarket === 'night-market') {
        if (!vMarket.includes('night') && !v.isNightMarket) return false;
      } else {
        if (vMarket !== activeVendorMarket.toLowerCase()) return false;
      }
    }

    // Category filter
    if (activeVendorCategory !== 'all') {
      const vCat = (v.category || '').toLowerCase();
      const vCatName = (v.categoryName || '').toLowerCase();
      const targetCat = activeVendorCategory.toLowerCase();
      if (!vCat.includes(targetCat) && !vCatName.includes(targetCat)) return false;
    }

    // Search query
    if (vendorSearchQuery) {
      const hay = [
        v.name,
        v.contactPerson,
        v.location,
        v.marketName,
        v.product,
        v.phone,
        v.altPhone,
        v.categoryName
      ].filter(Boolean).join(' ').toLowerCase();

      if (!hay.includes(vendorSearchQuery)) return false;
    }

    return true;
  });
}

function renderVendorsTable() {
  const tbody = $('vendorsTableBody');
  const emptyState = $('vendorsEmptyState');
  const pagination = $('vendorsPagination');
  if (!tbody) return;

  const filtered = filteredVendorsList();
  tbody.innerHTML = '';

  if (!filtered.length) {
    if (emptyState) emptyState.style.display = 'block';
    if (pagination) pagination.innerHTML = '';
    return;
  }
  if (emptyState) emptyState.style.display = 'none';

  // Pagination slice
  const totalPages = Math.ceil(filtered.length / vendorPageSize);
  if (vendorCurrentPage > totalPages) vendorCurrentPage = totalPages || 1;
  const startIdx = (vendorCurrentPage - 1) * vendorPageSize;
  const pageItems = filtered.slice(startIdx, startIdx + vendorPageSize);

  for (const v of pageItems) {
    const tr = document.createElement('tr');

    const cleanP = cleanPhoneForWhatsApp(v.phone);
    const waUrl = v.whatsappUrl || (cleanP ? `https://wa.me/${cleanP}` : '#');
    const photoSrc = v.image || 'assets/images/products/produce_fresh_tomatoes.jpg';
    const logoSrc = v.logo || 'assets/images/logo.png';
    const catalogCount = Array.isArray(v.catalog) ? v.catalog.length : 0;

    tr.innerHTML = `
      <td>
        <div class="admin-vendor-cell">
          <div class="admin-vendor-thumb-wrap">
            <img src="${photoSrc}" alt="${esc(v.name)}" class="admin-vendor-thumb" loading="lazy" onerror="this.src='assets/images/products/produce_fresh_tomatoes.jpg'">
            <img src="${logoSrc}" alt="${esc(v.name)} Logo" class="admin-vendor-logo-thumb" loading="lazy" onerror="this.style.display='none'">
          </div>
          <div class="admin-vendor-info">
            <div class="admin-vendor-name">
              ${esc(v.name)}
              ${v.verified ? `<span class="badge-verified-sm" title="Verified Trader Stall">&#10003;</span>` : ''}
              ${((v.market || '').toLowerCase().includes('night') || v.isNightMarket) ? `<span style="background:#0f172a; color:#fbbf24; border:1px solid #d97706; padding:1px 6px; border-radius:6px; font-size:0.68rem; font-weight:800; margin-left:4px;" title="24 Hour Market Trader">⏰ 24 Hr</span>` : ''}
            </div>
            <span class="admin-cat-pill">${esc(v.categoryName || v.category || 'General')}</span>
          </div>
        </div>
      </td>
      <td>
        <div style="font-weight:700; color:var(--green-rich); font-size:0.85rem;">${esc(v.marketName || v.market)}</div>
        <div class="admin-stall-pill"><i class="fa fa-map-marker-alt" style="color:var(--gold-deep);"></i> ${esc(v.location || 'Central Lane')}</div>
        ${v.registeredByAgent?.name
          ? `<div style="font-size:0.71rem; color:var(--green-rich); font-weight:700; margin-top:2px;">👤 Agent: ${esc(v.registeredByAgent.name)}</div>`
          : `<div style="font-size:0.7rem; color:var(--ink-muted); margin-top:2px;">🌐 General Queue</div>`}
      </td>
      <td>
        <div style="font-weight:700; font-size:0.85rem; color:var(--ink-primary);">${esc(v.contactPerson || v.name)}</div>
        <div class="admin-phone-row">
          <a href="tel:${esc(v.phone)}" class="admin-phone-link">📞 ${esc(v.phone)}</a>
          ${v.altPhone ? `<span style="color:var(--ink-muted); font-size:0.75rem;">Alt: ${esc(v.altPhone)}</span>` : ''}
        </div>
      </td>
      <td>
        ${cleanP ? `
          <a href="${waUrl}" target="_blank" class="btn-wa" style="padding:0.35rem 0.65rem; font-size:0.75rem; text-decoration:none;" title="Chat with trader on WhatsApp">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" style="vertical-align:middle; margin-right:3px;"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2z"/></svg>
            Chat Trader
          </a>
        ` : '<span style="color:var(--ink-muted); font-size:0.75rem;">No WhatsApp</span>'}
      </td>
      <td>
        <div style="font-weight:700; font-size:0.85rem; color:var(--ink-primary);">${esc(v.product || 'Standard Goods')}</div>
        <div style="font-size:0.8rem; color:var(--green-rich); font-weight:700;">
          ${esc(v.price || 'GH₵ ' + (v.rawPrice || 0))} 
          <span style="font-weight:normal; font-size:0.72rem; color:var(--ink-muted);">(${esc(v.unit || 'piece')})</span>
        </div>
        <div style="font-size:0.72rem; color:var(--ink-muted); margin-top:2px;">
          📚 ${catalogCount} Catalog Product${catalogCount !== 1 ? 's' : ''}
        </div>
      </td>
      <td style="text-align:right;">
        <div class="row-actions">
          <button class="icon-btn primary" onclick="openVendorModal('${esc(v.id)}')" title="Edit Vendor, Contact & Images">Edit</button>
          <button class="icon-btn danger" onclick="deleteVendor('${esc(v.id)}')" title="Delete Vendor">Del</button>
        </div>
      </td>
    `;

    tbody.appendChild(tr);
  }

  // Render pagination bar
  if (pagination) {
    pagination.innerHTML = `
      <div>Showing <strong>${startIdx + 1}–${Math.min(startIdx + vendorPageSize, filtered.length)}</strong> of <strong>${filtered.length}</strong> vendors</div>
      <div class="pagination-controls">
        <button class="btn-sm btn-outline" onclick="changeVendorPage(-1)" ${vendorCurrentPage <= 1 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''}>&larr; Prev</button>
        <span style="font-weight:700; padding:0 0.5rem;">Page ${vendorCurrentPage} of ${totalPages || 1}</span>
        <button class="btn-sm btn-outline" onclick="changeVendorPage(1)" ${vendorCurrentPage >= totalPages ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''}>Next &rarr;</button>
      </div>
    `;
  }
}

function changeVendorPage(delta) {
  vendorCurrentPage += delta;
  renderVendorsTable();
  const tableWrap = document.querySelector('#adminViewVendors .table-wrap');
  if (tableWrap) tableWrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ----------------- Vendor Modal (Add/Edit) ----------------- */

function openVendorModal(vId = null) {
  editingVendorId = vId;
  const modal = $('vendorModalBackdrop');
  if (!modal) return;

  if (vId) {
    const v = vendorsList.find(x => x.id === vId);
    if (!v) return;

    $('vmBadgeId').textContent = v.id;
    $('vmTitle').textContent = `Edit Vendor: ${v.name}`;
    $('vName').value = v.name || '';
    $('vMarket').value = (v.market || 'makola').toLowerCase();
    $('vMarketName').value = v.marketName || 'Makola Market (Accra)';
    $('vLocation').value = v.location || '';
    $('vCategory').value = (v.category || 'produce').toLowerCase();
    $('vCategoryName').value = v.categoryName || 'Fresh Produce';
    $('vEstablished').value = v.established || '';
    $('vVerified').checked = v.verified !== false;
    if ($('vIsNightMarket')) $('vIsNightMarket').checked = !!v.isNightMarket || (v.market || '').toLowerCase().includes('night');
    if ($('vIsFeatured')) $('vIsFeatured').checked = !!v.isFeatured;
    if ($('vFeaturedUntil')) $('vFeaturedUntil').value = v.featuredUntil ? String(v.featuredUntil).slice(0, 10) : '';
    if ($('vFeaturedFeePaid')) $('vFeaturedFeePaid').value = v.featuredFeePaid || '';
    if ($('vSubscriptionPlan')) $('vSubscriptionPlan').value = v.subscriptionPlan || 'free-promo';
    $('vContactPerson').value = v.contactPerson || '';
    $('vPhone').value = v.phone || '';
    $('vAltPhone').value = v.altPhone || '';
    $('vHours').value = v.hours || '';
    $('vDeliveryOptions').value = v.deliveryOptions || '';
    populateVendorAgentDropdown();
    if ($('vRegisteredAgentId')) $('vRegisteredAgentId').value = v.registeredByAgent?.id || '';
    if ($('vRegisteredAgentName')) $('vRegisteredAgentName').value = v.registeredByAgent?.name || '';
    if ($('vRegisteredAgentPhone')) $('vRegisteredAgentPhone').value = v.registeredByAgent?.phone || '';
    $('vProduct').value = v.product || '';
    $('vRawPrice').value = v.rawPrice || '';
    $('vUnit').value = v.unit || '';
    $('vDescription').value = v.description || '';

    // Images
    const pUrl = v.image || 'assets/images/products/produce_fresh_tomatoes.jpg';
    $('vPhotoPreview').src = pUrl;
    $('vPhotoUrl').value = pUrl;

    const lUrl = v.logo || 'assets/images/logo.png';
    $('vLogoPreview').src = lUrl;
    $('vLogoUrl').value = lUrl;

    currentVendorCatalog = JSON.parse(JSON.stringify(v.catalog || []));
  } else {
    $('vmBadgeId').textContent = 'NEW VENDOR';
    $('vmTitle').textContent = 'Add New Market Vendor';
    $('vendorEditForm').reset();
    $('vMarketName').value = 'Makola Market (Accra)';
    $('vCategoryName').value = 'Fresh Produce';
    $('vVerified').checked = true;
    if ($('vIsNightMarket')) $('vIsNightMarket').checked = false;
    if ($('vIsFeatured')) $('vIsFeatured').checked = false;
    if ($('vFeaturedUntil')) $('vFeaturedUntil').value = '';
    if ($('vFeaturedFeePaid')) $('vFeaturedFeePaid').value = '';
    if ($('vSubscriptionPlan')) $('vSubscriptionPlan').value = 'free-promo';
    populateVendorAgentDropdown();
    if ($('vRegisteredAgentId')) $('vRegisteredAgentId').value = '';
    if ($('vRegisteredAgentName')) $('vRegisteredAgentName').value = '';
    if ($('vRegisteredAgentPhone')) $('vRegisteredAgentPhone').value = '';

    $('vPhotoPreview').src = 'assets/images/products/produce_fresh_tomatoes.jpg';
    $('vPhotoUrl').value = 'assets/images/products/produce_fresh_tomatoes.jpg';

    $('vLogoPreview').src = 'assets/images/logo.png';
    $('vLogoUrl').value = 'assets/images/logo.png';

    currentVendorCatalog = [
      {
        name: 'Standard Stall Item',
        price: 'GH₵ 50',
        unit: 'per piece',
        image: 'assets/images/products/produce_fresh_tomatoes.jpg',
        status: 'In Stock • Stall Verified'
      }
    ];
  }

  renderCatalogRows();
  modal.style.display = 'flex';
}

function closeVendorModal() {
  const modal = $('vendorModalBackdrop');
  if (modal) modal.style.display = 'none';
  editingVendorId = null;
}

function updateMarketNameFromKey(key) {
  const map = {
    'makola': 'Makola Market (Accra)',
    'kejetia': 'Kejetia Market (Kumasi)',
    'kaneshie': 'Kaneshie Market Complex (Accra)',
    'takoradi': 'Takoradi Market Circle (Takoradi)',
    'tamale': 'Tamale Central Market (Tamale)',
    'agbogbloshie': 'Agbogbloshie Market (Accra)',
    'techiman': 'Techiman Central Market (Techiman)',
    'kotokuraba': 'Kotokuraba Market (Cape Coast)',
    'night-market': '24 Hour Market (Available Anytime)'
  };
  if ($('vMarketName')) $('vMarketName').value = map[key] || (key.toUpperCase() + ' Market');
}

function updateCategoryNameFromKey(key) {
  const map = {
    'fabric': 'Fabrics & Prints',
    'produce': 'Fresh Produce',
    'grain': 'Grains & Flour',
    'craft': 'Traditional Crafts',
    'spices': 'Spices & Seasoning',
    'oil': 'Cooking Oils',
    'fish': 'Fish & Seafood',
    'cosmetic': 'Cosmetics & Beauty',
    'smock': 'Traditional Smocks'
  };
  if ($('vCategoryName')) $('vCategoryName').value = map[key] || 'General Merchandise';
}

/* ----------------- Vendor Photo & Logo Uploads ----------------- */

async function uploadVendorPhoto(input) {
  const file = input?.files?.[0];
  if (!file) return;

  try {
    toast('Uploading vendor photo...', false);
    const url = await uploadFileToServer(file);
    $('vPhotoPreview').src = url;
    $('vPhotoUrl').value = url;
    toast('✓ Vendor photo uploaded successfully!', false, 'gold');
  } catch (err) {
    toast('Photo upload error: ' + err.message, true);
  } finally {
    input.value = '';
  }
}

function removeVendorPhoto() {
  $('vPhotoPreview').src = 'assets/images/products/produce_fresh_tomatoes.jpg';
  $('vPhotoUrl').value = 'assets/images/products/produce_fresh_tomatoes.jpg';
  toast('Vendor photo reset to default', false);
}

async function uploadVendorLogo(input) {
  const file = input?.files?.[0];
  if (!file) return;

  try {
    toast('Uploading vendor logo...', false);
    const url = await uploadFileToServer(file);
    $('vLogoPreview').src = url;
    $('vLogoUrl').value = url;
    toast('✓ Vendor logo emblem uploaded!', false, 'gold');
  } catch (err) {
    toast('Logo upload error: ' + err.message, true);
  } finally {
    input.value = '';
  }
}

function removeVendorLogo() {
  $('vLogoPreview').src = 'assets/images/logo.png';
  $('vLogoUrl').value = 'assets/images/logo.png';
  toast('Vendor logo reset to default', false);
}

/* ----------------- Vendor Catalog Items (With Image Uploads) ----------------- */

function renderCatalogRows() {
  const container = $('vCatalogContainer');
  if (!container) return;

  if (!currentVendorCatalog.length) {
    container.innerHTML = `
      <div style="padding:1rem; text-align:center; color:var(--ink-muted); font-size:0.85rem; border:1px dashed var(--line); border-radius:8px;">
        No catalog items yet. Click "+ Add Product to Catalog" above to add products.
      </div>
    `;
    return;
  }

  container.innerHTML = currentVendorCatalog.map((it, idx) => `
    <div class="vmodal-catalog-row">
      <div class="vmodal-catalog-thumb-box">
        <img src="${it.image || 'assets/images/products/produce_fresh_tomatoes.jpg'}" id="catPreview_${idx}" alt="${esc(it.name || 'Catalog Item')}">
      </div>
      <div>
        <input type="text" class="cms-input" style="padding:0.45rem 0.6rem; font-size:0.82rem;" placeholder="Product Name (e.g. 5kg Derma Tomatoes)" value="${esc(it.name || '')}" onchange="updateCatalogItem(${idx}, 'name', this.value)" required>
      </div>
      <div>
        <input type="text" class="cms-input" style="padding:0.45rem 0.6rem; font-size:0.82rem;" placeholder="Price (e.g. GH₵ 75)" value="${esc(it.price || '')}" onchange="updateCatalogItem(${idx}, 'price', this.value)">
      </div>
      <div>
        <input type="text" class="cms-input" style="padding:0.45rem 0.6rem; font-size:0.82rem;" placeholder="Unit (e.g. per crate)" value="${esc(it.unit || '')}" onchange="updateCatalogItem(${idx}, 'unit', this.value)">
      </div>
      <div style="display:flex; align-items:center; gap:0.4rem;">
        <input type="file" id="catFileInput_${idx}" accept="image/*" style="display:none;" onchange="uploadCatalogPhoto(${idx}, this)">
        <button type="button" class="btn-sm btn-outline" onclick="$('catFileInput_${idx}').click()" title="Upload actual image file for this product">
          Image
        </button>
        <button type="button" class="icon-btn danger" onclick="removeCatalogRow(${idx})" title="Delete Product">&times;</button>
      </div>
    </div>
  `).join('');
}

function addCatalogRow() {
  currentVendorCatalog.push({
    name: '',
    price: '',
    unit: 'per piece',
    image: 'assets/images/products/produce_fresh_tomatoes.jpg',
    status: 'In Stock • Stall Verified'
  });
  renderCatalogRows();
}

function updateCatalogItem(idx, field, val) {
  if (currentVendorCatalog[idx]) {
    currentVendorCatalog[idx][field] = val;
  }
}

async function uploadCatalogPhoto(idx, input) {
  const file = input?.files?.[0];
  if (!file) return;

  try {
    toast(`Uploading photo for product #${idx + 1}...`, false);
    const url = await uploadFileToServer(file);
    if (currentVendorCatalog[idx]) {
      currentVendorCatalog[idx].image = url;
    }
    const preview = $(`catPreview_${idx}`);
    if (preview) preview.src = url;
    toast(`✓ Product #${idx + 1} photo uploaded!`, false, 'gold');
  } catch (err) {
    toast('Error uploading catalog image: ' + err.message, true);
  } finally {
    input.value = '';
  }
}

function removeCatalogRow(idx) {
  currentVendorCatalog.splice(idx, 1);
  renderCatalogRows();
}

/* ----------------- Vendor Form Submit ----------------- */

async function handleVendorFormSubmit(e) {
  e.preventDefault();
  const btn = $('btnSaveVendor');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Saving Vendor...';
  }

  try {
    const rawP = parseFloat($('vRawPrice').value) || 0;
    const vendorPayload = {
      name: $('vName').value.trim(),
      market: $('vMarket').value,
      marketName: $('vMarketName').value,
      location: $('vLocation').value.trim(),
      category: $('vCategory').value,
      categoryName: $('vCategoryName').value,
      established: $('vEstablished').value.trim(),
      verified: $('vVerified').checked,
      isNightMarket: $('vIsNightMarket') ? $('vIsNightMarket').checked : false,
      isFeatured: $('vIsFeatured') ? $('vIsFeatured').checked : false,
      featuredUntil: $('vFeaturedUntil') ? $('vFeaturedUntil').value : '',
      featuredFeePaid: $('vFeaturedFeePaid') ? (Number($('vFeaturedFeePaid').value) || 0) : 0,
      subscriptionPlan: $('vSubscriptionPlan') ? $('vSubscriptionPlan').value : 'free-promo',
      contactPerson: $('vContactPerson').value.trim(),
      phone: $('vPhone').value.trim(),
      altPhone: $('vAltPhone').value.trim(),
      hours: $('vHours').value.trim(),
      deliveryOptions: $('vDeliveryOptions').value.trim(),
      registeredByAgent: ($('vRegisteredAgentName')?.value.trim() || $('vRegisteredAgentId')?.value)
        ? {
            id: $('vRegisteredAgentId')?.value || 'agent-custom',
            name: $('vRegisteredAgentName')?.value.trim() || '',
            phone: $('vRegisteredAgentPhone')?.value.trim() || ''
          }
        : null,
      product: $('vProduct').value.trim(),
      price: `GH₵ ${rawP}`,
      rawPrice: rawP,
      unit: $('vUnit').value.trim() || 'per piece',
      description: $('vDescription').value.trim(),
      image: $('vPhotoUrl').value,
      logo: $('vLogoUrl').value,
      catalog: currentVendorCatalog
    };

    let res;
    if (editingVendorId) {
      res = await api(`/api/admin/vendors/${editingVendorId}`, {
        method: 'PUT',
        body: JSON.stringify(vendorPayload)
      });
    } else {
      res = await api('/api/admin/vendors', {
        method: 'POST',
        body: JSON.stringify(vendorPayload)
      });
    }

    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Failed to save vendor');

    toast(editingVendorId ? '✓ Vendor updated successfully!' : '✓ New vendor added successfully!', false, 'gold');
    closeVendorModal();
    await loadVendors(true);
  } catch (err) {
    toast('Error saving vendor: ' + err.message, true);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Save Vendor Details';
    }
  }
}

async function deleteVendor(vId) {
  const v = vendorsList.find(x => x.id === vId);
  const name = v?.name || vId;
  if (!confirm(`Are you sure you want to permanently delete vendor "${name}"?\nThis will remove their stall and catalog from the marketplace.`)) {
    return;
  }

  try {
    const res = await api(`/api/admin/vendors/${vId}`, { method: 'DELETE' });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Failed to delete vendor');

    toast(`✓ Vendor "${name}" deleted.`, false);
    await loadVendors(true);
  } catch (err) {
    toast('Delete failed: ' + err.message, true);
  }
}

/* ==========================================================================
   WEBSITE CONTENT CMS MANAGEMENT (HERO, CONTACT, LOGO, STATS, SLIDES)
   ========================================================================== */

let siteContentData = null;

async function loadSiteContent() {
  try {
    const res = await api('/api/admin/content');
    const json = await res.json();
    if (!json.ok) return;

    siteContentData = json.content || {};

    // Branding
    if ($('cmsSiteTitle')) $('cmsSiteTitle').value = siteContentData.branding?.siteTitle || '';
    if ($('cmsSiteKicker')) $('cmsSiteKicker').value = siteContentData.branding?.kicker || '';
    if ($('cmsSiteTagline')) $('cmsSiteTagline').value = siteContentData.branding?.siteTagline || '';
    const logoUrl = siteContentData.branding?.logoUrl || 'assets/images/logo.png';
    if ($('cmsLogoPreview')) $('cmsLogoPreview').src = logoUrl;
    if ($('cmsLogoUrl')) $('cmsLogoUrl').value = logoUrl;

    // Contact
    if ($('cmsContactWa')) $('cmsContactWa').value = siteContentData.contact?.whatsapp || '';
    if ($('cmsContactPhonePrimary')) $('cmsContactPhonePrimary').value = siteContentData.contact?.phonePrimary || '';
    if ($('cmsContactPhoneSecondary')) $('cmsContactPhoneSecondary').value = siteContentData.contact?.phoneSecondary || '';
    if ($('cmsContactEmail')) $('cmsContactEmail').value = siteContentData.contact?.email || '';
    if ($('cmsContactAddress')) $('cmsContactAddress').value = siteContentData.contact?.address || '';
    if ($('cmsContactHours')) $('cmsContactHours').value = siteContentData.contact?.hours || '';

    // Hero
    if ($('cmsHeroHeadline')) $('cmsHeroHeadline').value = siteContentData.hero?.headline || '';
    if ($('cmsHeroLede')) $('cmsHeroLede').value = siteContentData.hero?.lede || '';
    if ($('cmsHeroEventDate')) $('cmsHeroEventDate').value = siteContentData.hero?.eventDate || '';
    if ($('cmsHeroEventVenue')) $('cmsHeroEventVenue').value = siteContentData.hero?.eventVenue || '';
    if ($('cmsHeroCtaPrimary')) $('cmsHeroCtaPrimary').value = siteContentData.hero?.primaryCtaText || '';
    if ($('cmsHeroCtaSecondary')) $('cmsHeroCtaSecondary').value = siteContentData.hero?.secondaryCtaText || '';

    // Stats
    if ($('cmsStatVendors')) $('cmsStatVendors').value = siteContentData.stats?.vendorsCount || '';
    if ($('cmsStatVendorsLabel')) $('cmsStatVendorsLabel').value = siteContentData.stats?.vendorsLabel || '';
    if ($('cmsStatMarkets')) $('cmsStatMarkets').value = siteContentData.stats?.marketsCount || '';
    if ($('cmsStatMarketsLabel')) $('cmsStatMarketsLabel').value = siteContentData.stats?.marketsLabel || '';
    if ($('cmsStatWomen')) $('cmsStatWomen').value = siteContentData.stats?.womenCount || '';
    if ($('cmsStatWomenLabel')) $('cmsStatWomenLabel').value = siteContentData.stats?.womenLabel || '';
    if ($('cmsStatGmv')) $('cmsStatGmv').value = siteContentData.stats?.gmvCount || '';
    if ($('cmsStatGmvLabel')) $('cmsStatGmvLabel').value = siteContentData.stats?.gmvLabel || '';

    renderHeroSlidesManager();
  } catch (err) {
    if (err.message !== 'Session expired') toast('Failed to load website content: ' + err.message, true);
  }
}

async function uploadCmsLogo(input) {
  const file = input?.files?.[0];
  if (!file) return;

  try {
    toast('Uploading new logo image...', false);
    const url = await uploadFileToServer(file);
    if ($('cmsLogoPreview')) $('cmsLogoPreview').src = url;
    if ($('cmsLogoUrl')) $('cmsLogoUrl').value = url;
    toast('✓ Logo image uploaded! Remember to click "Save All Website Changes".', false, 'gold');
  } catch (err) {
    toast('Logo upload error: ' + err.message, true);
  } finally {
    input.value = '';
  }
}

function removeCmsLogo() {
  if ($('cmsLogoPreview')) $('cmsLogoPreview').src = 'assets/images/logo.png';
  if ($('cmsLogoUrl')) $('cmsLogoUrl').value = 'assets/images/logo.png';
  toast('Logo reset to default', false);
}

/* ----------------- Hero Carousel Slides Manager ----------------- */

function renderHeroSlidesManager() {
  const container = $('cmsHeroSlidesContainer');
  if (!container || !siteContentData) return;

  const slides = siteContentData.heroSlides || [];
  if (!slides.length) {
    container.innerHTML = '<p style="color:var(--ink-muted); font-size:0.85rem;">No hero carousel slides configured. Add one below.</p>';
    return;
  }

  container.innerHTML = slides.map((s, idx) => `
    <div class="hero-slide-item">
      <div class="hero-slide-thumb-wrap">
        <img src="${s.image}" id="slideThumb_${idx}" alt="${esc(s.title)}" onerror="this.src='assets/images/hero/makola_bustle.jpg'">
      </div>
      <div class="hero-slide-details">
        <input type="text" class="cms-input" style="font-size:0.82rem;" value="${esc(s.title || '')}" onchange="updateHeroSlideTitle(${idx}, this.value)" placeholder="Slide Caption / Title">
        <div class="hero-slide-actions">
          <input type="file" id="slideFile_${idx}" accept="image/*" style="display:none;" onchange="changeHeroSlideImage(${idx}, this)">
          <button type="button" class="btn-sm btn-outline" onclick="$('slideFile_${idx}').click()">Change Photo</button>
          <button type="button" class="btn-sm btn-danger-outline" onclick="removeHeroSlide(${idx})">Delete Slide</button>
        </div>
      </div>
    </div>
  `).join('');
}

function updateHeroSlideTitle(idx, val) {
  if (siteContentData?.heroSlides?.[idx]) {
    siteContentData.heroSlides[idx].title = val;
  }
}

async function changeHeroSlideImage(idx, input) {
  const file = input?.files?.[0];
  if (!file) return;

  try {
    toast(`Uploading new photo for slide #${idx + 1}...`, false);
    const url = await uploadFileToServer(file);
    if (siteContentData?.heroSlides?.[idx]) {
      siteContentData.heroSlides[idx].image = url;
    }
    const img = $(`slideThumb_${idx}`);
    if (img) img.src = url;
    toast(`✓ Slide #${idx + 1} photo updated!`, false, 'gold');
  } catch (err) {
    toast('Error uploading slide photo: ' + err.message, true);
  } finally {
    input.value = '';
  }
}

function removeHeroSlide(idx) {
  if (!confirm(`Are you sure you want to remove slide #${idx + 1}?`)) return;
  if (siteContentData?.heroSlides) {
    siteContentData.heroSlides.splice(idx, 1);
    renderHeroSlidesManager();
    toast('Slide removed from carousel list', false);
  }
}

async function previewNewSlideImage(input) {
  const file = input?.files?.[0];
  if (!file) return;

  try {
    toast('Uploading new slide photo...', false);
    const url = await uploadFileToServer(file);
    if ($('newSlidePreview')) $('newSlidePreview').src = url;
    if ($('newSlideUrl')) $('newSlideUrl').value = url;
    toast('✓ Slide photo ready! Add title and click "Add Slide to Carousel".', false, 'gold');
  } catch (err) {
    toast('Error: ' + err.message, true);
  }
}

function addNewHeroSlide() {
  const title = ($('newSlideTitle')?.value || '').trim();
  const url = $('newSlideUrl')?.value;

  if (!url) {
    toast('Please upload a slide photo first.', true);
    return;
  }

  if (!siteContentData.heroSlides) siteContentData.heroSlides = [];
  siteContentData.heroSlides.push({
    image: url,
    title: title || 'Ghana Local Markets — Commercial Epicenter'
  });

  renderHeroSlidesManager();
  if ($('newSlideTitle')) $('newSlideTitle').value = '';
  if ($('newSlideUrl')) $('newSlideUrl').value = '';
  if ($('newSlidePreview')) $('newSlidePreview').src = 'assets/images/hero/makola_bustle.jpg';
  toast('✓ New slide added to carousel! Click "Save All Website Changes" to publish.', false, 'gold');
}

async function saveSiteContentForm() {
  const btn = $('btnSaveCmsTop');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Saving Changes...';
  }

  try {
    const payload = {
      branding: {
        siteTitle: $('cmsSiteTitle')?.value.trim() || 'Ghana Local Markets',
        kicker: $('cmsSiteKicker')?.value.trim() || '',
        siteTagline: $('cmsSiteTagline')?.value.trim() || '',
        logoUrl: $('cmsLogoUrl')?.value || 'assets/images/logo.png'
      },
      contact: {
        whatsapp: $('cmsContactWa')?.value.trim() || '0204473577',
        phonePrimary: $('cmsContactPhonePrimary')?.value.trim() || '0204473577',
        phoneSecondary: $('cmsContactPhoneSecondary')?.value.trim() || '054 765 2091',
        email: $('cmsContactEmail')?.value.trim() || 'info@ghanalocalmarkets.com',
        address: $('cmsContactAddress')?.value.trim() || 'Makola Central Operations Hub, Okaishie Lane, Accra',
        hours: $('cmsContactHours')?.value.trim() || 'Mon – Sat: 6:00 AM – 6:30 PM'
      },
      hero: {
        headline: $('cmsHeroHeadline')?.value.trim() || '',
        lede: $('cmsHeroLede')?.value.trim() || '',
        eventDate: $('cmsHeroEventDate')?.value.trim() || '',
        eventVenue: $('cmsHeroEventVenue')?.value.trim() || '',
        primaryCtaText: $('cmsHeroCtaPrimary')?.value.trim() || 'Register Free to Attend',
        secondaryCtaText: $('cmsHeroCtaSecondary')?.value.trim() || 'Partner With Us'
      },
      stats: {
        vendorsCount: $('cmsStatVendors')?.value.trim() || '400+',
        vendorsLabel: $('cmsStatVendorsLabel')?.value.trim() || 'Verified Market Stalls',
        marketsCount: $('cmsStatMarkets')?.value.trim() || '8',
        marketsLabel: $('cmsStatMarketsLabel')?.value.trim() || 'Regional Commercial Hubs',
        womenCount: $('cmsStatWomen')?.value.trim() || '10,000+',
        womenLabel: $('cmsStatWomenLabel')?.value.trim() || 'Market Women Empowered',
        gmvCount: $('cmsStatGmv')?.value.trim() || 'GH₵ 2.5M+',
        gmvLabel: $('cmsStatGmvLabel')?.value.trim() || 'Projected Annual GMV'
      },
      heroSlides: siteContentData?.heroSlides || []
    };

    const res = await api('/api/admin/content', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Failed to save content');

    siteContentData = json.content;
    toast('✓ All website information and images saved successfully!', false, 'gold');
  } catch (err) {
    toast('Save error: ' + err.message, true);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Save All Website Changes';
    }
  }
}

/* ==========================================================================
   MEDIA & PHOTO GALLERY MANAGEMENT (ADD/REMOVE IMAGES)
   ========================================================================== */

let galleryList = [];
let activeGalleryCategory = 'all';
let gallerySearchQuery = '';

async function loadAdminGallery() {
  try {
    const res = await api('/api/admin/gallery');
    const json = await res.json();
    if (!json.ok) return;

    galleryList = json.gallery || [];
    const countEl = $('galleryTotalCount');
    if (countEl) countEl.textContent = `Total: ${galleryList.length} Photos`;

    const badge = $('galleryCountBadge');
    if (badge) badge.textContent = galleryList.length;

    renderAdminGalleryGrid();
  } catch (err) {
    if (err.message !== 'Session expired') toast('Failed to load gallery: ' + err.message, true);
  }
}

function filterGalleryByCategory(cat, btn) {
  activeGalleryCategory = cat;
  const wrap = $('galleryCategoryChips');
  if (wrap) {
    wrap.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    if (btn) btn.classList.add('active');
  }
  renderAdminGalleryGrid();
}

function handleGallerySearch(query) {
  gallerySearchQuery = (query || '').toLowerCase().trim();
  renderAdminGalleryGrid();
}

function filteredGalleryList() {
  return galleryList.filter(g => {
    if (activeGalleryCategory !== 'all') {
      if ((g.category || '').toLowerCase() !== activeGalleryCategory.toLowerCase()) return false;
    }
    if (gallerySearchQuery) {
      const hay = [g.title, g.caption, g.category, g.year].filter(Boolean).join(' ').toLowerCase();
      if (!hay.includes(gallerySearchQuery)) return false;
    }
    return true;
  });
}

function renderAdminGalleryGrid() {
  const container = $('adminGalleryGrid');
  if (!container) return;

  const filtered = filteredGalleryList();
  if (!filtered.length) {
    container.innerHTML = `
      <div style="grid-column:1/-1; padding:2rem; text-align:center; color:var(--ink-muted);">
        No photos found matching your search.
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(g => `
    <div class="admin-gallery-card">
      <div class="admin-gallery-thumb-wrap">
        <img src="${g.src}" alt="${esc(g.title)}" loading="lazy" onerror="this.src='assets/images/celebration.jpg'">
      </div>
      <div class="admin-gallery-meta">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="admin-cat-pill">${esc(g.category || 'Event')}</span>
          <span style="font-size:0.75rem; font-weight:700; color:var(--gold-deep);">${esc(g.year || '2026')}</span>
        </div>
        <div class="admin-gallery-title" title="${esc(g.title)}">${esc(g.title)}</div>
        <div class="admin-gallery-card-foot">
          <span style="font-size:0.72rem; color:var(--ink-faint); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:130px;" title="${esc(g.src)}">${esc(g.src)}</span>
          <button class="icon-btn danger" onclick="deleteGalleryPhoto('${esc(g.id)}')" title="Delete Photo from Gallery">&times; Del</button>
        </div>
      </div>
    </div>
  `).join('');
}

async function previewGalleryUpload(input) {
  const file = input?.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    if ($('galNewPreview')) $('galNewPreview').src = e.target.result;
  };
  reader.readAsDataURL(file);
}

async function handleGalleryPhotoUpload(e) {
  e.preventDefault();
  const fileInput = $('galNewFileInput');
  const file = fileInput?.files?.[0];
  if (!file) {
    toast('Please select an image file to upload', true);
    return;
  }

  const btn = $('btnUploadGallery');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Uploading Photo...';
  }

  try {
    toast('Uploading photo to server...', false);
    const url = await uploadFileToServer(file);

    const payload = {
      src: url,
      title: $('galNewTitle').value.trim(),
      category: $('galNewCategory').value,
      year: $('galNewYear').value.trim() || '2026',
      caption: $('galNewCaption').value.trim()
    };

    const res = await api('/api/admin/gallery', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Failed to add photo');

    toast('✓ Photo uploaded and added to gallery!', false, 'gold');
    $('galleryUploadForm').reset();
    if ($('galNewPreview')) $('galNewPreview').src = 'assets/images/celebration.jpg';
    await loadAdminGallery();
  } catch (err) {
    toast('Gallery upload error: ' + err.message, true);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Upload Photo to Gallery';
    }
  }
}

async function deleteGalleryPhoto(id) {
  const item = galleryList.find(x => String(x.id) === String(id));
  const title = item?.title || 'this photo';
  if (!confirm(`Are you sure you want to delete "${title}" from the gallery?`)) return;

  try {
    const res = await api(`/api/admin/gallery/${id}`, { method: 'DELETE' });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Failed to delete photo');

    toast('✓ Photo deleted from gallery.', false);
    await loadAdminGallery();
  } catch (err) {
    toast('Error deleting photo: ' + err.message, true);
  }
}

/* ==========================================================================
   PLATFORM FEES, PAYOUTS, PACKAGING & AUTO-NOTIFICATIONS SETTINGS
   ========================================================================== */
let adminPlatformSettings = null;

function toggleCustomPayoutFields() {
  const sel = $('setSellerPayoutTiming');
  const wrap = $('customPayoutWrap');
  if (sel && wrap) wrap.style.display = sel.value === 'custom' ? 'block' : 'none';
}

async function loadPlatformSettingsAdmin() {
  try {
    const res = await api('/api/admin/settings');
    const json = await res.json();
    if (!json.ok || !json.settings) return;
    adminPlatformSettings = json.settings;
    const s = json.settings;
    const dr = s.deliveryRates || {};
    const n = s.notifications || {};

    if ($('setBuyerServicePct')) $('setBuyerServicePct').value = s.buyerServiceChargePct ?? 5;
    if ($('setEscrowPct')) $('setEscrowPct').value = s.escrowProtectionPct ?? 1.5;
    if ($('setSellerFeeMode')) $('setSellerFeeMode').value = s.sellerFeeMode || 'flat';
    if ($('setSellerFlatFee')) $('setSellerFlatFee').value = s.sellerFlatFee ?? 5;
    if ($('setSellerCommissionPct')) $('setSellerCommissionPct').value = s.sellerCommissionPct ?? 10;
    if ($('setMarketRunFee')) $('setMarketRunFee').value = s.marketRunFee ?? 20;
    if ($('setVerifiedBadgeFee')) $('setVerifiedBadgeFee').value = s.verifiedBadgeFee ?? 30;
    if ($('setB2bMarkupPct')) $('setB2bMarkupPct').value = s.b2bMarkupPct ?? 6;
    if ($('setSellerPayoutTiming')) $('setSellerPayoutTiming').value = s.sellerPayoutTiming || 'at-pickup';
    if ($('setCustomPayoutVal')) $('setCustomPayoutVal').value = s.sellerPayoutCustomValue ?? 3;
    if ($('setCustomPayoutUnit')) $('setCustomPayoutUnit').value = s.sellerPayoutCustomUnit || 'days';
    if ($('setCustomPayoutLabel')) $('setCustomPayoutLabel').value = s.sellerPayoutCustomLabel || '';
    toggleCustomPayoutFields();
    if ($('setCancelFeeType')) $('setCancelFeeType').value = s.cancellationFeeType || 'flat';
    if ($('setCancelFeeVal')) $('setCancelFeeVal').value = s.cancellationFeeValue ?? 15;
    if ($('setTopAdWeekly')) $('setTopAdWeekly').value = s.topAdWeeklyFee ?? 50;
    if ($('setTopAdMonthly')) $('setTopAdMonthly').value = s.topAdMonthlyFee ?? 150;
    if ($('setSubPromoFree')) $('setSubPromoFree').checked = s.subscriptionPromoFree !== false;
    if ($('setSubMonthlyFee')) $('setSubMonthlyFee').value = s.subscriptionMonthlyFee ?? 30;

    if ($('setDelBase')) $('setDelBase').value = dr.baseFee ?? 15;
    if ($('setDelPerKm')) $('setDelPerKm').value = dr.perKmFee ?? 2;
    if ($('setDelMin')) $('setDelMin').value = dr.minFee ?? 20;
    if ($('setDelCarExtra')) $('setDelCarExtra').value = dr.carExtra ?? 25;
    if ($('setDelExpress')) $('setDelExpress').value = dr.expressFee ?? 15;
    if ($('setDelSaver')) $('setDelSaver').value = dr.morningSaverDiscount ?? 5;

    if ($('setAutoNotify')) $('setAutoNotify').checked = n.autoNotifyOnPurchase !== false;
    if ($('setNotifCustomer')) $('setNotifCustomer').checked = n.notifyCustomer !== false;
    if ($('setNotifStall')) $('setNotifStall').checked = n.notifyStall !== false;
    if ($('setNotifAgent')) $('setNotifAgent').checked = n.notifyAgent !== false;
    if ($('setNotifRider')) $('setNotifRider').checked = n.notifyRider !== false;
    if ($('setNotifHub')) $('setNotifHub').checked = n.notifyPackagingHub !== false;
    if ($('setNotifBackend')) $('setNotifBackend').checked = n.notifyBackend !== false;
    if ($('setNotifHubPhone')) $('setNotifHubPhone').value = n.packagingHubPhone || '0200001111';
    if ($('setNotifRiderPhone')) $('setNotifRiderPhone').value = n.riderDispatchPhone || '0547652091';
    if ($('setNotifBackendPhone')) $('setNotifBackendPhone').value = n.backendOpsPhone || '0204473577';
    if ($('setEvoEnabled')) $('setEvoEnabled').checked = !!n.evolutionEnabled;
    if ($('setEvoAutoReply')) $('setEvoAutoReply').checked = n.evolutionAutoReply !== false;
    if ($('setEvoBaseUrl')) $('setEvoBaseUrl').value = n.evolutionBaseUrl || '';
    if ($('setEvoInstance')) $('setEvoInstance').value = n.evolutionInstance || 'ghanalocalmarkets';
    if ($('setEvoApiKey')) $('setEvoApiKey').value = n.evolutionApiKey || '';
    if ($('setGeminiKey')) $('setGeminiKey').value = (s.ai && s.ai.geminiApiKey) || '';
    if ($('setSmsProvider')) $('setSmsProvider').value = n.smsProvider || 'none';
    if ($('setSmsSenderId')) $('setSmsSenderId').value = n.smsSenderId || 'GhanaMkts';
    if ($('setArkeselKey')) $('setArkeselKey').value = n.arkeselApiKey || '';
    if ($('setHubtelId')) $('setHubtelId').value = n.hubtelClientId || '';
    if ($('setHubtelSecret')) $('setHubtelSecret').value = n.hubtelClientSecret || '';
    if ($('setWaCloudEnabled')) $('setWaCloudEnabled').checked = !!n.whatsappCloudEnabled;
    if ($('setWaPhoneId')) $('setWaPhoneId').value = n.whatsappPhoneNumberId || '';
    if ($('setWaToken')) $('setWaToken').value = n.whatsappAccessToken || '';

    renderSettingsPackagingInputs(s.packagingTypes || []);
  } catch (err) {
    toast('Failed to load settings: ' + err.message, true);
  }
}

function renderSettingsPackagingInputs(list) {
  const wrap = $('settingsPackagingList');
  if (!wrap) return;
  wrap.innerHTML = list.map((p, i) => `
    <div data-pkg-idx="${i}" data-pkg-id="${esc(p.id)}" style="background:#f8fafc; padding:0.8rem; border-radius:10px; border:1px solid #e2e8f0;">
      <div class="cms-field-group" style="margin-bottom:0.45rem;">
        <label class="cms-label">Box / Pack Name</label>
        <input type="text" class="cms-input pkg-name" value="${esc(p.name)}">
      </div>
      <div class="form-row-2" style="margin-bottom:0.45rem;">
        <div class="cms-field-group" style="margin:0;">
          <label class="cms-label">Price (GH₵)</label>
          <input type="number" step="1" min="0" class="cms-input pkg-price" value="${Number(p.price) || 0}">
        </div>
        <div class="cms-field-group" style="margin:0;">
          <label class="cms-label">Transport Mode</label>
          <select class="cms-input pkg-transport">
            <option value="motorbike" ${p.transport === 'motorbike' ? 'selected' : ''}>Motorbike</option>
            <option value="car" ${p.transport === 'car' ? 'selected' : ''}>Car / Van</option>
            <option value="cargo" ${p.transport === 'cargo' ? 'selected' : ''}>Bus Cargo</option>
          </select>
        </div>
      </div>
      <div class="cms-field-group" style="margin:0;">
        <label class="cms-label">Description</label>
        <input type="text" class="cms-input pkg-desc" value="${esc(p.description || '')}">
      </div>
    </div>
  `).join('');
}

async function savePlatformSettings() {
  const btn = $('saveSettingsBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Saving...'; }

  const packagingTypes = [];
  document.querySelectorAll('#settingsPackagingList [data-pkg-id]').forEach(card => {
    packagingTypes.push({
      id: card.getAttribute('data-pkg-id'),
      name: card.querySelector('.pkg-name')?.value.trim() || 'Branded Box',
      price: Number(card.querySelector('.pkg-price')?.value) || 0,
      transport: card.querySelector('.pkg-transport')?.value || 'motorbike',
      description: card.querySelector('.pkg-desc')?.value.trim() || ''
    });
  });

  const payload = {
    buyerServiceChargePct: Number($('setBuyerServicePct')?.value) || 0,
    escrowProtectionPct: Number($('setEscrowPct')?.value) || 0,
    sellerFeeMode: $('setSellerFeeMode')?.value || 'flat',
    sellerFlatFee: Number($('setSellerFlatFee')?.value) || 0,
    sellerCommissionPct: Number($('setSellerCommissionPct')?.value) || 0,
    marketRunFee: Number($('setMarketRunFee')?.value) || 20,
    verifiedBadgeFee: Number($('setVerifiedBadgeFee')?.value) || 30,
    b2bMarkupPct: Number($('setB2bMarkupPct')?.value) || 6,
    sellerPayoutTiming: $('setSellerPayoutTiming')?.value || 'at-pickup',
    sellerPayoutCustomValue: Number($('setCustomPayoutVal')?.value) || 0,
    sellerPayoutCustomUnit: $('setCustomPayoutUnit')?.value || 'days',
    sellerPayoutCustomLabel: $('setCustomPayoutLabel')?.value.trim() || '',
    cancellationFeeType: $('setCancelFeeType')?.value || 'flat',
    cancellationFeeValue: Number($('setCancelFeeVal')?.value) || 0,
    topAdWeeklyFee: Number($('setTopAdWeekly')?.value) || 0,
    topAdMonthlyFee: Number($('setTopAdMonthly')?.value) || 0,
    subscriptionPromoFree: $('setSubPromoFree') ? $('setSubPromoFree').checked : true,
    subscriptionMonthlyFee: Number($('setSubMonthlyFee')?.value) || 0,
    deliveryRates: {
      baseFee: Number($('setDelBase')?.value) || 15,
      perKmFee: Number($('setDelPerKm')?.value) || 2,
      minFee: Number($('setDelMin')?.value) || 20,
      carExtra: Number($('setDelCarExtra')?.value) || 25,
      expressFee: Number($('setDelExpress')?.value) || 15,
      morningSaverDiscount: Number($('setDelSaver')?.value) || 5
    },
    packagingTypes,
    notifications: {
      autoNotifyOnPurchase: $('setAutoNotify') ? $('setAutoNotify').checked : true,
      notifyCustomer: $('setNotifCustomer') ? $('setNotifCustomer').checked : true,
      notifyStall: $('setNotifStall') ? $('setNotifStall').checked : true,
      notifyAgent: $('setNotifAgent') ? $('setNotifAgent').checked : true,
      notifyRider: $('setNotifRider') ? $('setNotifRider').checked : true,
      notifyPackagingHub: $('setNotifHub') ? $('setNotifHub').checked : true,
      notifyBackend: $('setNotifBackend') ? $('setNotifBackend').checked : true,
      packagingHubPhone: $('setNotifHubPhone')?.value.trim() || '0200001111',
      riderDispatchPhone: $('setNotifRiderPhone')?.value.trim() || '0547652091',
      backendOpsPhone: $('setNotifBackendPhone')?.value.trim() || '0204473577',
      evolutionEnabled: $('setEvoEnabled') ? $('setEvoEnabled').checked : false,
      evolutionAutoReply: $('setEvoAutoReply') ? $('setEvoAutoReply').checked : true,
      evolutionBaseUrl: $('setEvoBaseUrl')?.value.trim() || '',
      evolutionInstance: $('setEvoInstance')?.value.trim() || 'ghanalocalmarkets',
      evolutionApiKey: $('setEvoApiKey')?.value.trim() || '',
      smsProvider: $('setSmsProvider')?.value || 'none',
      smsSenderId: $('setSmsSenderId')?.value.trim() || 'GhanaMkts',
      arkeselApiKey: $('setArkeselKey')?.value.trim() || '',
      hubtelClientId: $('setHubtelId')?.value.trim() || '',
      hubtelClientSecret: $('setHubtelSecret')?.value.trim() || '',
      whatsappCloudEnabled: $('setWaCloudEnabled') ? $('setWaCloudEnabled').checked : false,
      whatsappPhoneNumberId: $('setWaPhoneId')?.value.trim() || '',
      whatsappAccessToken: $('setWaToken')?.value.trim() || ''
    },
    ai: {
      chatbotEnabled: true,
      geminiApiKey: $('setGeminiKey')?.value.trim() || ''
    }
  };

  try {
    const res = await api('/api/admin/settings', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Save failed');
    adminPlatformSettings = json.settings;
    toast('✓ All platform fees, payouts & notification settings saved live!', false, 'gold');
  } catch (err) {
    toast('Error saving settings: ' + err.message, true);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '💾 Save All Settings'; }
  }
}

async function markSellerPayoutPaid(orderId) {
  const o = ordersList.find(x => x.id === orderId);
  const net = Number(o?.sellerNetPayout || 0).toFixed(2);
  const ref = prompt(`Mark Market Woman payout of GH₵ ${net} (after ${o?.sellerCommissionPct ?? 10}% platform fee) as PAID.\n\nEnter MoMo Transaction ID / Reference:`, '');
  if (ref === null) return;
  try {
    const res = await api(`/api/orders/${orderId}/payout`, {
      method: 'POST',
      body: JSON.stringify({ status: 'paid', payoutRef: ref.trim() })
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Could not update payout');
    toast(`✓ Seller payout GH₵ ${net} marked PAID!`, false, 'gold');
    await loadOrders(true);
  } catch (err) {
    toast('Payout error: ' + err.message, true);
  }
}

async function testEvolutionApiSend() {
  const phone = ($('setEvoTestPhone')?.value || '').trim();
  if (!phone) { toast('Enter a WhatsApp phone number to test Evolution API.', true); return; }
  await savePlatformSettings();
  try {
    const res = await api('/api/admin/evolution/test', {
      method: 'POST',
      body: JSON.stringify({ phone })
    });
    const json = await res.json();
    if (!res.ok || !json.ok) throw new Error(json.error || json.result?.status || 'Evolution test failed');
    toast('✓ Test WhatsApp message sent via Evolution API!', false, 'gold');
  } catch (err) {
    toast('Evolution API test failed: ' + err.message, true);
  }
}

async function cancelOrderWithFee(orderId) {
  const o = ordersList.find(x => x.id === orderId);
  const reason = prompt(`Cancel order ${o?.reference || ''}?\n\nEnter cancellation reason (configured cancellation fee applies automatically if past free stage):`, 'Customer requested cancellation');
  if (reason === null) return;
  try {
    const res = await api(`/api/orders/${orderId}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason: reason.trim() })
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Could not cancel order');
    const feeTxt = json.cancellationFee > 0 ? `Cancellation fee applied: GH₵ ${Number(json.cancellationFee).toFixed(2)}` : 'Free cancellation (before stall prep)';
    toast(`✓ Order cancelled — ${feeTxt}`, false);
    await loadOrders(true);
  } catch (err) {
    toast('Cancel error: ' + err.message, true);
  }
}


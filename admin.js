/* ==========================================================================
   ODWADINI MPUNTUO — Master Admin Operations Script (360 Group Ltd)
   Direct WhatsApp Outreach, Instant Status Controls & Pass Generator
   ========================================================================== */

let token = sessionStorage.getItem('odw_admin_token') || '';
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
  else showLogin();
});

function showLogin() {
  $('loginScreen').style.display = 'flex';
  $('dashboard').style.display = 'none';
  if (pollTimer) clearInterval(pollTimer);
}

function showDashboard() {
  $('loginScreen').style.display = 'none';
  $('dashboard').style.display = 'block';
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
  } catch (err2) {
    err.textContent = err2.message;
  } finally {
    btn.disabled = false;
    btn.textContent = 'Access Dashboard';
  }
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
  await Promise.all([loadAll(), loadOrders()]);

  // Background auto-refresh every 20 seconds
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = setInterval(async () => {
    try {
      await Promise.all([loadAll(true), loadOrders(true)]);
    } catch (e) { /* ignore silent error in poll */ }
  }, 20000);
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
    renderTable();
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
          <button class="icon-btn primary" data-act="pass" title="Generate Event Pass">Pass</button>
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
  const btnOrders = $('tabBtnOrders');
  const btnSubs = $('tabBtnSubmissions');
  const viewOrders = $('adminViewOrders');
  const viewSubs = $('adminViewSubmissions');

  if (tabName === 'orders') {
    if (btnOrders) btnOrders.classList.add('active');
    if (btnSubs) btnSubs.classList.remove('active');
    if (viewOrders) viewOrders.style.display = 'block';
    if (viewSubs) viewSubs.style.display = 'none';
    renderOrdersTable();
  } else {
    if (btnOrders) btnOrders.classList.remove('active');
    if (btnSubs) btnSubs.classList.add('active');
    if (viewOrders) viewOrders.style.display = 'none';
    if (viewSubs) viewSubs.style.display = 'block';
    renderTable();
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
  return ordersList.filter(o => {
    if (activeOrderStatus !== 'all' && o.status !== activeOrderStatus) return false;
    if (!term) return true;

    const hay = [
      o.reference,
      o.customer?.name,
      o.customer?.phone,
      o.customer?.city,
      o.customer?.address,
      (o.items || []).map(i => `${i.product} ${i.market} ${i.stall} ${i.vendorName}`).join(' ')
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
    const buyerMsg = `Hello ${o.customer?.name || 'Customer'}! Greetings from Ghana Local Markets Operations Hub. Regarding your delivery order *${o.reference}* (Total: GH₵ ${Number(o.totalAmount || 0).toFixed(2)}): Our runner is currently processing your items from the market stalls. Expected delivery: ${o.deliverySpeed}.`;
    const buyerWaUrl = buyerPhone ? `https://wa.me/${buyerPhone}?text=${encodeURIComponent(buyerMsg)}` : '#';

    // Items list summary
    const itemsSummary = (o.items || []).map(it => `
      <div style="font-size:0.8rem; margin-bottom:2px;">
        <strong>${it.quantity}x</strong> ${esc(it.product)}
        <span style="color:var(--ink-muted); font-size:0.75rem;">(${esc(it.market)} • ${esc(it.stall)})</span>
      </div>
    `).join('');

    tr.innerHTML = `
      <td><span class="ref-code" style="color:var(--green-deep);">${esc(o.reference)}</span></td>
      <td>
        <span class="cell-name">${dateStr} ${timeStr}</span>
        <div class="cell-sub" style="font-weight:700; color:var(--gold-warm);">${esc(o.deliverySpeed || 'Standard')}</div>
      </td>
      <td>
        <span class="cell-name">${esc(o.customer?.name || 'Customer')}</span>
        <div class="cell-sub"><a href="tel:${buyerPhone}" style="color:var(--green-deep); font-weight:700;">${esc(o.customer?.phone || '')}</a></div>
        <div class="cell-sub" style="margin-top:2px; font-size:0.75rem;">${esc(o.customer?.city || '')} • ${esc(o.customer?.address || '')}</div>
      </td>
      <td style="max-width:280px;">
        ${itemsSummary}
        ${o.customer?.notes ? `<div style="font-size:0.75rem; color:#b45309; margin-top:3px; background:#fffbeb; padding:2px 6px; border-radius:4px;">Note: "${esc(o.customer.notes)}"</div>` : ''}
      </td>
      <td>
        <strong style="color:var(--green-deep); font-size:1rem;">GH₵ ${Number(o.totalAmount || 0).toFixed(2)}</strong>
        <div class="cell-sub" style="font-size:0.75rem;">${esc(o.paymentMethod || 'MoMo')}</div>
      </td>
      <td>
        <select class="inline-status-select status-${o.status}" data-order-id="${o.id}" onchange="updateOrderStatus('${o.id}', this.value, this)" onclick="event.stopPropagation()">
          <option value="pending" ${o.status === 'pending' ? 'selected' : ''}>1. Pending Verification</option>
          <option value="runner-assigned" ${o.status === 'runner-assigned' ? 'selected' : ''}>2. Runner Assigned</option>
          <option value="picked-at-stall" ${o.status === 'picked-at-stall' ? 'selected' : ''}>3. Picked at Stall</option>
          <option value="at-hub-packaged" ${o.status === 'at-hub-packaged' ? 'selected' : ''}>4. Packaged at Hub</option>
          <option value="out-for-delivery" ${o.status === 'out-for-delivery' ? 'selected' : ''}>5. Out for Delivery</option>
          <option value="delivered" ${o.status === 'delivered' ? 'selected' : ''}>6. Delivered &amp; Closed</option>
          <option value="cancelled" ${o.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
        </select>
        ${o.runner?.name ? `<div style="font-size:0.72rem; color:var(--ink-muted); margin-top:3px;">Runner: <strong>${esc(o.runner.name)}</strong></div>` : ''}
      </td>
      <td style="text-align:right;">
        <div class="row-actions">
          <button class="icon-btn primary" onclick="openPickSlipModal('${o.id}')" title="Print Runner Pick Slip">Pick-Slip</button>
          <button class="icon-btn" onclick="assignRunner('${o.id}')" title="Assign Market Runner">Runner</button>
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


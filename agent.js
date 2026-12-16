/**
 * Ghana Local Markets — Dedicated Field & Pickup Agent Portal (/agent)
 * Phone Notifications + Sound Chime + WhatsApp Stall/Hub Dispatch + Store Registration
 */

let agentToken = localStorage.getItem('glm_agent_token') || '';
let currentAgent = null;
let myOrders = [];
let generalOrders = [];
let myStalls = [];
let myReferrals = [];
let hubWhatsapp = '0204473577';
let knownOrderIds = new Set();
let pollTimer = null;
let alertsEnabled = localStorage.getItem('glm_agent_alerts') === '1';

const $ = (id) => document.getElementById(id);

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function toWaPhone(ph) {
  const d = String(ph || '').replace(/\D/g, '');
  if (!d) return '233204473577';
  if (d.startsWith('233')) return d;
  if (d.startsWith('0')) return '233' + d.slice(1);
  return '233' + d;
}

function showAgentToast(msg) {
  const el = $('agentToast');
  if (!el) return;
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(window.__agToastTimer);
  window.__agToastTimer = setTimeout(() => { el.style.display = 'none'; }, 4000);
}

function playNotificationChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [880, 1174.66].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + idx * 0.16 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.16 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.16);
      osc.stop(ctx.currentTime + idx * 0.16 + 0.26);
    });
  } catch (e) {}
}

window.enablePhoneAlerts = async function() {
  alertsEnabled = true;
  localStorage.setItem('glm_agent_alerts', '1');
  playNotificationChime();
  if ('Notification' in window) {
    try {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        new Notification('Ghana Local Markets — Agent Alerts Active', {
          body: 'You will get instant phone notifications & sound alerts for new pickup orders.',
          icon: 'assets/images/favicon-32.png'
        });
      }
    } catch (e) {}
  }
  updateAlertButtonState();
  showAgentToast('🔔 Phone & sound alerts enabled!');
};

function updateAlertButtonState() {
  const btn = $('btnPhoneAlerts');
  if (!btn) return;
  if (alertsEnabled) {
    btn.textContent = '🔔 Alerts On';
    btn.style.background = '#29b054';
    btn.style.color = '#fff';
  } else {
    btn.textContent = '🔔 Enable Alerts';
  }
}

function triggerIncomingOrderAlert(order, isGeneral) {
  const first = (order.items || [])[0] || {};
  const title = isGeneral
    ? `🌐 New General Pickup: ${order.reference}`
    : `📦 Pickup Assigned: ${order.reference}`;
  const body = `${first.quantity || 1}x ${first.product || 'Items'} @ ${first.market || 'Market'} (${first.stall || ''}) — GH₵ ${Number(order.totalAmount || 0).toFixed(2)}`;

  if (alertsEnabled) {
    playNotificationChime();
    if ('vibrate' in navigator) {
      try { navigator.vibrate([200, 100, 200]); } catch (e) {}
    }
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(title, { body, icon: 'assets/images/favicon-32.png' });
      } catch (e) {}
    }
  }

  const banner = $('liveNewOrderBanner');
  const textEl = $('liveNewOrderText');
  if (banner && textEl) {
    textEl.textContent = `${title} — ${body}`;
    banner.style.display = 'flex';
  }
}

window.dismissNewOrderBanner = function() {
  const banner = $('liveNewOrderBanner');
  if (banner) banner.style.display = 'none';
  switchAgentTab('pickups');
};

async function agentApi(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${agentToken}`,
      ...(options.headers || {})
    }
  });
  if (res.status === 401) {
    agentLogout(true);
    throw new Error('Session expired');
  }
  return res;
}

document.addEventListener('DOMContentLoaded', () => {
  $('agentLoginForm').addEventListener('submit', handleAgentLogin);
  $('agentRegisterStallForm').addEventListener('submit', handleAgentRegisterStall);
  $('stPhotoInput').addEventListener('change', handleStallPhotoSelect);

  if (agentToken) {
    bootAgentApp();
  }
});

async function handleAgentLogin(e) {
  e.preventDefault();
  const phone = $('loginPhone').value.trim();
  const pin = $('loginPin').value.trim();
  const errEl = $('loginErrorMsg');
  const btn = $('loginSubmitBtn');
  errEl.style.display = 'none';
  btn.disabled = true;
  btn.textContent = 'Signing in...';

  try {
    const res = await fetch('/api/agent/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, pin })
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      errEl.textContent = json.error || 'Login failed';
      errEl.style.display = 'block';
      return;
    }
    agentToken = json.token;
    currentAgent = json.agent;
    localStorage.setItem('glm_agent_token', agentToken);
    await bootAgentApp();
  } catch (err) {
    errEl.textContent = 'Connection error: ' + err.message;
    errEl.style.display = 'block';
  } finally {
    btn.disabled = false;
    btn.textContent = 'Sign In to Agent Portal →';
  }
}

window.agentLogout = function(silent) {
  if (pollTimer) clearInterval(pollTimer);
  if (agentToken && !silent) {
    fetch('/api/agent/logout', { method: 'POST', headers: { 'Authorization': `Bearer ${agentToken}` } }).catch(() => {});
  }
  agentToken = '';
  currentAgent = null;
  localStorage.removeItem('glm_agent_token');
  $('agentAppShell').style.display = 'none';
  $('agentLoginScreen').style.display = 'flex';
};

async function bootAgentApp() {
  try {
    const meRes = await agentApi('/api/agent/me');
    const meJson = await meRes.json();
    if (!meJson.ok) throw new Error('Invalid session');
    currentAgent = meJson.agent;

    $('agentLoginScreen').style.display = 'none';
    $('agentAppShell').style.display = 'block';
    $('hdrAgentName').textContent = currentAgent.name;
    $('hdrAgentMeta').textContent = `${currentAgent.market || 'All Markets'} • ${currentAgent.phone}`;
    $('hdrAgentCode').textContent = currentAgent.code || currentAgent.id;
    $('formAgentCodeBadge').textContent = currentAgent.code || currentAgent.id;
    updateAlertButtonState();

    await refreshAgentData(true);
    await loadMyStalls();

    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(() => refreshAgentData(true), 10000);
  } catch (e) {
    agentLogout(true);
  }
}

window.refreshAgentData = async function(isSilent) {
  try {
    const res = await agentApi('/api/agent/orders');
    const json = await res.json();
    if (!json.ok) return;

    hubWhatsapp = json.hubWhatsapp || '0204473577';
    const nextMy = json.myOrders || [];
    const nextGen = json.generalOrders || [];

    // Detect brand new orders for phone alert & chime
    if (knownOrderIds.size > 0) {
      for (const o of nextMy) {
        if (!knownOrderIds.has(o.id)) triggerIncomingOrderAlert(o, false);
      }
      for (const o of nextGen) {
        if (!knownOrderIds.has(o.id)) triggerIncomingOrderAlert(o, true);
      }
    }
    [...nextMy, ...nextGen].forEach(o => knownOrderIds.add(o.id));

    myOrders = nextMy;
    generalOrders = nextGen;
    const s = json.stats || {};

    $('statActivePickups').textContent = s.activePickups || 0;
    $('statGeneralAvail').textContent = s.generalAvailable || 0;
    $('statHubDelivered').textContent = s.deliveredToHub || 0;
    $('statMyStalls').textContent = s.myStallsCount || 0;

    const bPick = $('badgePickups');
    if (bPick) {
      bPick.textContent = s.activePickups || 0;
      bPick.style.display = (s.activePickups || 0) > 0 ? 'inline-block' : 'none';
    }
    const sbPick = $('sideBadgePickups');
    if (sbPick) {
      sbPick.textContent = s.activePickups || 0;
      sbPick.style.display = (s.activePickups || 0) > 0 ? 'inline-block' : 'none';
    }
    const bGen = $('badgeGeneral');
    if (bGen) {
      bGen.textContent = s.generalAvailable || 0;
      bGen.style.display = (s.generalAvailable || 0) > 0 ? 'inline-block' : 'none';
    }
    const sbGen = $('sideBadgeGeneral');
    if (sbGen) {
      sbGen.textContent = s.generalAvailable || 0;
      sbGen.style.display = (s.generalAvailable || 0) > 0 ? 'inline-block' : 'none';
    }
    if ($('sideAgentCode') && currentAgent?.code) $('sideAgentCode').textContent = currentAgent.code;

    renderMyPickups();
    renderGeneralQueue();
    if (!isSilent) showAgentToast('✓ Orders refreshed');
  } catch (err) {
    if (!isSilent && err.message !== 'Session expired') {
      showAgentToast('Refresh error: ' + err.message);
    }
  }
};

function renderOrderItemsHtml(o) {
  return (o.items || []).map(it => {
    const sellerWa = toWaPhone(it.vendorPhone || hubWhatsapp);
    const prepMsg = `Hello ${it.contactPerson || it.vendorName}, this is Field Agent ${currentAgent?.name || ''}. Please prepare *${it.quantity}x ${it.product}* for Order *${o.reference}* — I am coming to your stall (${it.stall}) to collect for our Packaging Store.`;
    return `
      <div class="stall-instruction-box">
        <div class="stall-instruction-title">${it.quantity}x ${esc(it.product)} — GH₵ ${(Number(it.price || 0) * Number(it.quantity || 1)).toFixed(2)}</div>
        <div class="stall-instruction-meta">
          <strong>Seller:</strong> ${esc(it.vendorName)} (${esc(it.vendorPhone || 'Hub Verified')})<br>
          <strong>Pickup Spot:</strong> ${esc(it.market)} • <strong>${esc(it.stall)}</strong>
          ${it.note ? `<br><strong style="color:#b45309;">Note:</strong> ${esc(it.note)}` : ''}
        </div>
        <div style="display:flex; gap:0.4rem; margin-top:0.5rem;">
          <a href="tel:${esc(it.vendorPhone || hubWhatsapp)}" class="btn btn-outline btn-sm" style="flex:1;">📞 Call Stall</a>
          <a href="https://wa.me/${sellerWa}?text=${encodeURIComponent(prepMsg)}" target="_blank" rel="noopener" class="btn btn-wa btn-sm" style="flex:1;">💬 WhatsApp Stall</a>
        </div>
      </div>
    `;
  }).join('');
}

function getNextAgentAction(o) {
  if (o.status === 'pending') return { stage: 'stall-notified', label: '1. Notify Stall to Prepare (WhatsApp) →', cls: 'btn-primary' };
  if (o.status === 'stall-notified') return { stage: 'runner-assigned', label: '2. Heading to Stall for Pickup →', cls: 'btn-gold' };
  if (o.status === 'runner-assigned') return { stage: 'picked-at-stall', label: '3. Confirm Items Picked Up →', cls: 'btn-primary' };
  if (o.status === 'picked-at-stall') return { stage: 'at-hub-packaged', label: '4. Delivered to Packaging Store ✓ (WhatsApp Hub)', cls: 'btn-wa' };
  return null;
}

function renderMyPickups() {
  const box = $('myPickupsList');
  if (!box) return;
  if (!myOrders.length) {
    box.innerHTML = `<div class="empty-card">📦 No pickup orders assigned to your stores yet.<br><br>Check <strong>General Queue</strong> to claim available pickups or register new stores!</div>`;
    return;
  }

  box.innerHTML = myOrders.map(o => {
    const next = getNextAgentAction(o);
    const pillClass = o.status === 'pending' ? 'pending' : (['at-hub-packaged', 'out-for-delivery', 'delivered'].includes(o.status) ? 'hub' : '');
    const timeStr = new Date(o.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const hubWa = toWaPhone(hubWhatsapp);
    const hubMsg = `Hello Packaging Store / Hub! Field Agent *${currentAgent?.name}* updating on Order *${o.reference}* (${o.status}).`;

    return `
      <div class="pickup-card">
        <div class="pickup-card-head">
          <div>
            ${o.teamSyncCode ? `<div style="font-family:monospace; font-size:0.78rem; font-weight:900; color:#1d4ed8; background:#eff6ff; border:1px solid #bfdbfe; padding:2px 7px; border-radius:6px; display:inline-block; margin-bottom:3px;">🏷️ CODE: ${esc(o.teamSyncCode)}</div>` : ''}
            <div class="pickup-ref">${esc(o.reference)}</div>
            <div style="font-size:0.74rem; color:#64748b;">${timeStr} • ${esc(o.packagingLabel || 'Branded Box')} • ${esc(o.deliveryOptionLabel || o.deliveryOption || 'Delivery')}</div>
          </div>
          <span class="stage-pill ${pillClass}">${esc(o.status.replace(/-/g, ' '))}</span>
        </div>

        ${renderOrderItemsHtml(o)}

        <div style="font-size:0.78rem; color:#334155; background:#fefce8; border:1px solid #fde68a; padding:0.55rem 0.7rem; border-radius:9px;">
          <strong>Final Destination:</strong> ${esc(o.customer?.city || '')} (${esc(o.customer?.address || '')})<br>
          <strong>Customer:</strong> ${esc(o.customer?.name || '')} • <strong>Total:</strong> GH₵ ${Number(o.totalAmount || 0).toFixed(2)}
        </div>

        <div class="pickup-actions">
          ${next
            ? `<button type="button" class="btn ${next.cls} btn-block" onclick="progressAgentOrder('${o.id}', '${next.stage}')">${next.label}</button>`
            : `<div style="text-align:center; font-size:0.8rem; font-weight:800; color:#156632; padding:0.45rem; background:rgba(41,176,84,0.1); border-radius:9px;">✓ Handed to Packaging Store / Delivery Team</div>`}
          <a href="https://wa.me/${hubWa}?text=${encodeURIComponent(hubMsg)}" target="_blank" rel="noopener" class="btn btn-outline btn-sm btn-block">💬 Message Packaging Store / Hub on WhatsApp</a>
        </div>
      </div>
    `;
  }).join('');
}

function renderGeneralQueue() {
  const box = $('generalQueueList');
  if (!box) return;
  if (!generalOrders.length) {
    box.innerHTML = `<div class="empty-card">🌐 No unassigned orders in the General Queue right now.</div>`;
    return;
  }

  box.innerHTML = generalOrders.map(o => `
    <div class="pickup-card">
      <div class="pickup-card-head">
        <div>
          <div class="pickup-ref">${esc(o.reference)}</div>
          <div style="font-size:0.74rem; color:#64748b;">General Operations Queue • GH₵ ${Number(o.totalAmount || 0).toFixed(2)}</div>
        </div>
        <span class="stage-pill pending">Unassigned</span>
      </div>
      ${renderOrderItemsHtml(o)}
      <button type="button" class="btn btn-primary btn-block" onclick="claimGeneralOrder('${o.id}')">✋ Claim This Pickup Order</button>
    </div>
  `).join('');
}

window.claimGeneralOrder = async function(orderId) {
  try {
    const res = await agentApi(`/api/agent/orders/${orderId}/claim`, { method: 'POST' });
    const json = await res.json();
    if (!res.ok || !json.ok) throw new Error(json.error || 'Could not claim order');
    showAgentToast(`✓ Order ${json.order.reference} claimed! Added to My Pickups.`);
    await refreshAgentData(true);
    switchAgentTab('pickups');
  } catch (err) {
    showAgentToast('Error: ' + err.message);
  }
};

window.progressAgentOrder = async function(orderId, stage) {
  try {
    const res = await agentApi(`/api/agent/orders/${orderId}/progress`, {
      method: 'POST',
      body: JSON.stringify({ stage })
    });
    const json = await res.json();
    if (!res.ok || !json.ok) throw new Error(json.error || 'Update failed');

    showAgentToast(`✓ ${json.label}`);
    await refreshAgentData(true);

    if (json.whatsappUrl) {
      if (confirm(`Status updated: "${json.label}"\n\nOpen WhatsApp now to ${json.whatsappLabel || 'send update'}?`)) {
        window.open(json.whatsappUrl, '_blank', 'noopener');
      }
    }
  } catch (err) {
    showAgentToast('Error: ' + err.message);
  }
};

async function handleStallPhotoSelect(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const statusEl = $('stPhotoStatus');
  statusEl.textContent = '⏳ Uploading stall photo...';
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const res = await agentApi('/api/agent/upload', {
        method: 'POST',
        body: JSON.stringify({ filename: file.name, data: reader.result })
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || 'Upload failed');
      $('stPhotoUrl').value = json.url;
      statusEl.style.color = '#156632';
      statusEl.textContent = '✓ Photo uploaded & ready!';
    } catch (err) {
      statusEl.style.color = '#b91c1c';
      statusEl.textContent = 'Photo upload failed (default image will be used).';
    }
  };
  reader.readAsDataURL(file);
}

async function handleAgentRegisterStall(e) {
  e.preventDefault();
  const btn = $('btnRegisterStallSubmit');
  btn.disabled = true;
  btn.textContent = 'Publishing Verified Store...';

  try {
    const payload = {
      name: $('stName').value.trim(),
      market: $('stMarket').value,
      location: $('stLocation').value.trim(),
      phone: $('stPhone').value.trim(),
      contactPerson: $('stContact').value.trim() || $('stName').value.trim(),
      category: $('stCategory').value,
      product: $('stProduct').value.trim(),
      rawPrice: parseFloat($('stPrice').value) || 0,
      unit: $('stUnit').value.trim() || 'per unit',
      image: $('stPhotoUrl').value || '',
      description: $('stDesc').value.trim()
    };

    const res = await agentApi('/api/agent/stalls', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    const json = await res.json();
    if (!res.ok || !json.ok) throw new Error(json.error || 'Could not save store');

    $('agentRegisterStallForm').reset();
    $('stPhotoUrl').value = '';
    $('stPhotoStatus').textContent = 'Tap above to take a real photo of the stall or product.';
    showAgentToast(`✓ Store "${json.vendor.name}" published LIVE (${json.reference})!`);
    await Promise.all([loadMyStalls(), refreshAgentData(true)]);
    switchAgentTab('stalls');

    const traderWa = toWaPhone(payload.phone);
    const welcomeMsg = `Welcome to *Ghana Local Markets*, ${payload.name}! 🎉\nYour stall (${payload.location}) is now LIVE and verified by Field Agent *${currentAgent.name}* (${currentAgent.code}). Customers can now find your products on Google and order through our platform & WhatsApp!`;
    if (confirm(`Store "${json.vendor.name}" is now LIVE and connected to your Agent Code!\n\nSend a welcome WhatsApp message to the trader?`)) {
      window.open(`https://wa.me/${traderWa}?text=${encodeURIComponent(welcomeMsg)}`, '_blank', 'noopener');
    }
  } catch (err) {
    showAgentToast('Error: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = '✓ Save & Publish Verified Store';
  }
}

async function loadMyStalls() {
  try {
    const res = await agentApi('/api/agent/stalls');
    const json = await res.json();
    if (!json.ok) return;
    myStalls = json.stalls || [];
    myReferrals = json.referrals || [];
    renderMyStalls();
  } catch (e) {}
}

function renderMyStalls() {
  const box = $('myStallsList');
  if (!box) return;
  if (!myStalls.length && !myReferrals.length) {
    box.innerHTML = `<div class="empty-card">🏪 You haven't registered any stores yet.<br><br>Tap <strong>Add Store</strong> below or share your Agent Code (<strong>${esc(currentAgent?.code || '')}</strong>) with traders &amp; partners!</div>`;
    return;
  }

  let html = '';
  const pendingRefs = myReferrals.filter(r => !r.publishedVendorId);
  if (pendingRefs.length) {
    html += `<div style="font-size:0.76rem; font-weight:800; color:#92400e; text-transform:uppercase; letter-spacing:0.04em; margin:0 0 0.5rem;">📝 Assigned Website Signups (${pendingRefs.length})</div>`;
    html += pendingRefs.map(r => {
      const d = r.data || {};
      const badge = r.type === 'partner' ? '🤝 Partner' : (r.type === 'vendor' ? '🏪 Store Signup' : `📋 ${r.type}`);
      const phone = d.phone || r.view?.phone || '';
      const subLine = r.type === 'partner'
        ? `${d.organization || ''} • ${d.support_type || ''}`
        : `${d.market || ''} • ${d.stall_number || ''} • ${d.product_category || ''}`;
      return `
        <div class="pickup-card" style="display:flex; gap:0.75rem; align-items:center; border-left:4px solid #f59e0b;">
          <div style="min-width:0; flex:1;">
            <div style="font-size:0.7rem; font-weight:800; color:#b45309; margin-bottom:2px;">${badge} • ${esc(r.reference)} • ${esc((r.status || 'new').toUpperCase())}</div>
            <div style="font-weight:800; font-size:0.9rem;">${esc(d.trader_name || d.organization || r.view?.name || 'New Signup')}</div>
            <div style="font-size:0.76rem; color:#64748b;">${esc(subLine)}</div>
            ${phone ? `<div style="font-size:0.75rem; color:#156632; font-weight:700; margin-top:2px;">📞 ${esc(phone)}</div>` : ''}
          </div>
          ${phone ? `<a href="https://wa.me/${toWaPhone(phone)}" target="_blank" rel="noopener" class="btn btn-wa btn-sm">💬</a>` : ''}
        </div>
      `;
    }).join('');
  }

  if (myStalls.length) {
    html += `<div style="font-size:0.76rem; font-weight:800; color:#156632; text-transform:uppercase; letter-spacing:0.04em; margin:0.85rem 0 0.5rem;">✓ Live Verified Stores (${myStalls.length})</div>`;
    html += myStalls.map(v => `
      <div class="pickup-card" style="display:flex; gap:0.75rem; align-items:center;">
        <img src="${esc(v.image || 'assets/images/products/produce_fresh_tomatoes.jpg')}" alt="${esc(v.name)}" style="width:58px; height:58px; border-radius:10px; object-fit:cover; flex-shrink:0;">
        <div style="min-width:0; flex:1;">
          <div style="font-weight:800; font-size:0.9rem;">${esc(v.name)}</div>
          <div style="font-size:0.76rem; color:#64748b;">${esc(v.marketName)} • ${esc(v.location)}</div>
          <div style="font-size:0.8rem; font-weight:800; color:#156632; margin-top:2px;">${esc(v.product)} (${esc(v.price)})</div>
        </div>
        <a href="https://wa.me/${toWaPhone(v.phone)}" target="_blank" rel="noopener" class="btn btn-wa btn-sm">💬</a>
      </div>
    `).join('');
  }
  box.innerHTML = html;
}

window.toggleAgentSidebar = function() {
  const sb = $('agentSidebar');
  const bd = $('agentSidebarBackdrop');
  if (!sb) return;
  const open = !sb.classList.contains('open');
  sb.classList.toggle('open', open);
  if (bd) bd.classList.toggle('open', open);
};

window.closeAgentSidebar = function() {
  if ($('agentSidebar')) $('agentSidebar').classList.remove('open');
  if ($('agentSidebarBackdrop')) $('agentSidebarBackdrop').classList.remove('open');
};

window.switchAgentTab = function(tab) {
  const map = {
    pickups: ['viewPickups', 'navPickups', 'sideNavPickups'],
    general: ['viewGeneral', 'navGeneral', 'sideNavGeneral'],
    register: ['viewRegister', 'navRegister', 'sideNavRegister'],
    stalls: ['viewStalls', 'navStalls', 'sideNavStalls']
  };
  Object.entries(map).forEach(([key, [viewId, navId, sideId]]) => {
    const v = $(viewId);
    const n = $(navId);
    const s = $(sideId);
    if (v) v.style.display = key === tab ? 'block' : 'none';
    if (n) n.classList.toggle('active', key === tab);
    if (s) s.classList.toggle('active', key === tab);
  });
  closeAgentSidebar();
  if (tab === 'stalls') loadMyStalls();
};

window.copyMyAgentCode = function() {
  const code = currentAgent?.code || '';
  if (!code) return;
  if (navigator.clipboard) {
    navigator.clipboard.writeText(code).then(() => showAgentToast(`✓ Copied Agent Code: ${code}`));
  }
};

window.shareMyAgentCodeOnWhatsApp = function() {
  const code = currentAgent?.code || '';
  const url = `${window.location.origin}/`;
  const msg = `Hello! I'm *${currentAgent?.name}* from Ghana Local Markets.\nRegister your market stall for FREE at ${url} and enter my Agent Code *${code}* so I can verify your stall and connect you to customer orders!`;
  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
};

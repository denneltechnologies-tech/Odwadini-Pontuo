const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = __dirname;
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(PUBLIC_DIR, 'data');
const DATA_FILE = path.join(DATA_DIR, 'submissions.json');
const ORDER_WEBHOOK_URL = (process.env.ORDER_WEBHOOK_URL || '').trim();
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
  '.csv': 'text/csv; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8'
};

const SUBMISSION_TYPES = {
  vendor: 'Trader / Stall Registration',
  partner: 'Partnership Inquiry',
  exhibition: 'Exhibition Booth',
  member: 'Membership Registration',
  donate: 'Donation Pledge',
  contact: 'Contact Inquiry',
  newsletter: 'Newsletter Signup',
  lead: 'Landing Page Lead'
};

const REF_PREFIX = {
  vendor: 'VND',
  partner: 'PRN',
  exhibition: 'EXH',
  member: 'MBR',
  donate: 'GIV',
  contact: 'MSG',
  newsletter: 'NL',
  lead: 'LD'
};

const VALID_STATUSES = ['new', 'in-review', 'approved', 'closed'];

/* ----------------------------- Storage Layer ----------------------------- */

const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const ORDERS_BACKUP_FILE = path.join(DATA_DIR, 'orders.backup.json');
const ORDERS_JOURNAL_FILE = path.join(DATA_DIR, 'orders.ndjson');
const SUBMISSIONS_JOURNAL_FILE = path.join(DATA_DIR, 'submissions.ndjson');
const AGENTS_FILE = path.join(DATA_DIR, 'agents.json');
const VENDORS_SEED_FILE = path.join(PUBLIC_DIR, 'assets', 'data', 'market_vendors.json');
const VENDORS_FILE = path.join(DATA_DIR, 'vendors_store.json');
const GALLERY_FILE = path.join(PUBLIC_DIR, 'assets', 'data', 'gallery.json');
const CONTENT_FILE = path.join(DATA_DIR, 'site_content.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'platform_settings.json');
const UPLOADS_DIR = path.join(PUBLIC_DIR, 'assets', 'images', 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  try { fs.mkdirSync(UPLOADS_DIR, { recursive: true }); } catch (e) {}
}

let submissions = [];
let orders = [];
let agents = [];
let vendors = [];
let gallery = [];
let siteContent = null;
let platformSettings = null;

let writeQueue = Promise.resolve();
let ordersWriteQueue = Promise.resolve();
let agentsWriteQueue = Promise.resolve();
let vendorsWriteQueue = Promise.resolve();
let galleryWriteQueue = Promise.resolve();
let contentWriteQueue = Promise.resolve();
let settingsWriteQueue = Promise.resolve();

const DEFAULT_PLATFORM_SETTINGS = {
  buyerServiceChargePct: 5,
  escrowProtectionPct: 1.5,
  sellerFeeMode: 'flat', // 'flat' | 'percent' | 'both'
  sellerFlatFee: 5,
  sellerCommissionPct: 10,
  marketRunFee: 20,
  verifiedBadgeFee: 30,
  b2bMarkupPct: 6,
  boostTiers: {
    featuredWeekly: 30,
    vipGoldMonthly: 100,
    diamondMonthly: 250
  },
  cancellationFeeType: 'flat', // 'flat' | 'percent'
  cancellationFeeValue: 15,
  freeCancelBeforeStage: 'stall-notified',
  topAdWeeklyFee: 30,
  topAdMonthlyFee: 100,
  subscriptionPromoFree: true,
  subscriptionFreeLimit: 500,
  subscriptionMonthlyFee: 50,
  sellerPayoutTiming: 'at-pickup', // 'at-pickup' | 'same-day-qc' | 't+1' | 't+2' | 't+3' | 'custom'
  sellerPayoutCustomValue: 3,
  sellerPayoutCustomUnit: 'days', // 'hours' | 'days'
  sellerPayoutCustomLabel: '',
  deliveryRates: {
    baseFee: 15,
    perKmFee: 2,
    minFee: 20,
    carExtra: 25,
    expressFee: 15,
    morningSaverDiscount: 5,
    cargoStandard: 55,
    cargoLong: 65
  },
  packagingTypes: [
    { id: 'small', name: 'Small Branded Bag / Box', price: 5, transport: 'motorbike', description: 'Light groceries, spices, cosmetics, textiles (fits motorbike)' },
    { id: 'medium', name: 'Medium Branded Box', price: 10, transport: 'motorbike', description: 'Standard multi-item market basket (fits motorbike)' },
    { id: 'large', name: 'Large / Bulk Box or Crate', price: 20, transport: 'car', description: 'Heavy sacks, bulk foodstuffs, fragile items (Car / Van required)' },
    { id: 'cold', name: 'Insulated Cold-Chain Pack', price: 15, transport: 'motorbike', description: 'Fresh fish, meat, produce & temperature-sensitive items' }
  ],
  notifications: {
    autoNotifyOnPurchase: true,
    notifyCustomer: true,
    notifyStall: true,
    notifyAgent: true,
    notifyRider: true,
    notifyPackagingHub: true,
    notifyBackend: true,
    packagingHubPhone: '0200001111',
    riderDispatchPhone: '0547652091',
    backendOpsPhone: '0204473577',
    evolutionEnabled: false,
    evolutionBaseUrl: '',
    evolutionInstance: 'ghanalocalmarkets',
    evolutionApiKey: '',
    evolutionAutoReply: true,
    smsProvider: 'none', // 'none' | 'arkesel' | 'hubtel'
    smsSenderId: 'GhanaMkts',
    arkeselApiKey: '',
    hubtelClientId: '',
    hubtelClientSecret: '',
    whatsappCloudEnabled: false,
    whatsappPhoneNumberId: '',
    whatsappAccessToken: ''
  },
  ai: {
    chatbotEnabled: true,
    geminiApiKey: ''
  }
};

function mergeSettings(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    ...DEFAULT_PLATFORM_SETTINGS,
    ...src,
    deliveryRates: { ...DEFAULT_PLATFORM_SETTINGS.deliveryRates, ...(src.deliveryRates || {}) },
    boostTiers: { ...DEFAULT_PLATFORM_SETTINGS.boostTiers, ...(src.boostTiers || {}) },
    packagingTypes: Array.isArray(src.packagingTypes) && src.packagingTypes.length
      ? src.packagingTypes.map(p => ({
          id: String(p.id || 'box_' + crypto.randomBytes(2).toString('hex')),
          name: String(p.name || 'Branded Box').trim(),
          price: Math.max(0, Number(p.price) || 0),
          transport: ['motorbike', 'car', 'cargo'].includes(p.transport) ? p.transport : 'motorbike',
          description: String(p.description || '').trim()
        }))
      : DEFAULT_PLATFORM_SETTINGS.packagingTypes.map(p => ({ ...p })),
    notifications: { ...DEFAULT_PLATFORM_SETTINGS.notifications, ...(src.notifications || {}) },
    ai: { ...DEFAULT_PLATFORM_SETTINGS.ai, ...(src.ai || {}) }
  };
}

function getPublicSettings() {
  const s = platformSettings || DEFAULT_PLATFORM_SETTINGS;
  return {
    buyerServiceChargePct: Number(s.buyerServiceChargePct) || 0,
    escrowProtectionPct: Number(s.escrowProtectionPct) || 0,
    sellerFeeMode: ['flat', 'percent', 'both'].includes(s.sellerFeeMode) ? s.sellerFeeMode : 'flat',
    sellerFlatFee: Number(s.sellerFlatFee) || 0,
    sellerCommissionPct: Number(s.sellerCommissionPct) || 0,
    marketRunFee: Number(s.marketRunFee) || 20,
    verifiedBadgeFee: Number(s.verifiedBadgeFee) || 30,
    b2bMarkupPct: Number(s.b2bMarkupPct) || 6,
    boostTiers: s.boostTiers || DEFAULT_PLATFORM_SETTINGS.boostTiers,
    cancellationFeeType: s.cancellationFeeType || 'flat',
    cancellationFeeValue: Number(s.cancellationFeeValue) || 0,
    freeCancelBeforeStage: s.freeCancelBeforeStage || 'stall-notified',
    topAdWeeklyFee: Number(s.topAdWeeklyFee) || 0,
    topAdMonthlyFee: Number(s.topAdMonthlyFee) || 0,
    subscriptionPromoFree: s.subscriptionPromoFree !== false,
    subscriptionFreeLimit: Number(s.subscriptionFreeLimit) || 500,
    subscriptionMonthlyFee: Number(s.subscriptionMonthlyFee) || 0,
    sellerPayoutTiming: s.sellerPayoutTiming || 'at-pickup',
    sellerPayoutCustomValue: Number(s.sellerPayoutCustomValue) || 3,
    sellerPayoutCustomUnit: s.sellerPayoutCustomUnit === 'hours' ? 'hours' : 'days',
    sellerPayoutCustomLabel: String(s.sellerPayoutCustomLabel || '').trim(),
    deliveryRates: s.deliveryRates,
    packagingTypes: s.packagingTypes,
    autoNotifyOnPurchase: s.notifications?.autoNotifyOnPurchase !== false,
    chatbotEnabled: s.ai?.chatbotEnabled !== false,
    evolutionConnected: Boolean(s.notifications?.evolutionEnabled && s.notifications?.evolutionBaseUrl && s.notifications?.evolutionInstance)
  };
}

function loadSettingsStore() {
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
      platformSettings = mergeSettings(parsed);
      return;
    }
  } catch (err) {
    console.error('Failed to read platform_settings.json:', err.message);
  }
  platformSettings = mergeSettings({});
  try { writeFileDurableSync(SETTINGS_FILE, JSON.stringify(platformSettings, null, 2)); } catch (e) {}
}

function persistSettings() {
  settingsWriteQueue = settingsWriteQueue.then(() => {
    writeFileDurableSync(SETTINGS_FILE, JSON.stringify(platformSettings, null, 2));
  }).catch(err => console.error('Failed to persist platform_settings:', err.message));
  return settingsWriteQueue;
}

function roundMoney(v) {
  return Math.round((Number(v) || 0) * 100) / 100;
}

function toGhanaIntlPhone(raw) {
  const d = String(raw || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('233')) return d;
  if (d.startsWith('0')) return '233' + d.slice(1);
  return '233' + d;
}

function estimateItemWeightKg(it) {
  if (it && Number(it.weightKg) > 0) return Number(it.weightKg) * Math.max(1, Number(it.quantity) || 1);
  const text = `${it?.product || ''} ${it?.unit || ''} ${it?.selectedUnit || ''}`.toLowerCase();
  const kgMatch = text.match(/(\d+(?:\.\d+)?)\s*kg/);
  const qty = Math.max(1, Number(it?.quantity) || 1);
  if (kgMatch) return Number(kgMatch[1]) * qty;
  if (text.includes('50kg') || text.includes('sack') || text.includes('maxi bag')) return 25 * qty;
  if (text.includes('paint bucket') || text.includes('crate') || text.includes('basket')) return 6 * qty;
  if (text.includes('olonka')) return 2.5 * qty;
  return 1.5 * qty;
}

function isItemPerishable(it) {
  if (it && it.isPerishable === true) return true;
  const hay = `${it?.category || ''} ${it?.product || ''} ${it?.vendorName || ''}`.toLowerCase();
  return /(fish|tilapia|koobi|meat|beef|chicken|goat|seafood|tomato|pepper|onion|plantain|yam|cassava|fresh|produce|vegetable|fruit|kontomire|garden egg|okro|okra|ginger)/.test(hay);
}

function recommendPackagingForItems(items, packagingTypes) {
  const list = Array.isArray(items) ? items : [];
  const types = Array.isArray(packagingTypes) && packagingTypes.length ? packagingTypes : DEFAULT_PLATFORM_SETTINGS.packagingTypes;
  const totalQty = list.reduce((s, it) => s + Math.max(1, Number(it.quantity) || 1), 0);
  const totalWeightKg = roundMoney(list.reduce((s, it) => s + estimateItemWeightKg(it), 0));
  const hasPerishable = list.some(isItemPerishable);

  let chosenId = 'small';
  let reason = `Light order (${totalWeightKg} kg)`;

  if (totalWeightKg >= 15 || totalQty >= 6) {
    chosenId = 'large';
    reason = `Heavy / bulk order (~${totalWeightKg} kg, ${totalQty} units) — Car / Van recommended`;
  } else if (hasPerishable) {
    chosenId = 'cold';
    reason = `Contains fresh / perishable items (~${totalWeightKg} kg) — Insulated Cold-Chain Pack`;
  } else if (totalWeightKg >= 5 || totalQty >= 3) {
    chosenId = 'medium';
    reason = `Multi-item basket (${totalQty} items, ~${totalWeightKg} kg)`;
  }

  const def = types.find(p => p.id === chosenId) || types[0];
  return {
    packagingType: def.id,
    packagingLabel: def.name,
    packagingFee: Number(def.price) || 0,
    recommendedTransport: def.transport || (chosenId === 'large' ? 'car' : 'motorbike'),
    totalWeightKg,
    hasPerishable,
    reason
  };
}

async function sendViaEvolutionApi(toPhone, textMessage, cfg) {
  const baseUrl = String(cfg.evolutionBaseUrl || process.env.EVOLUTION_API_URL || '').trim().replace(/\/+$/, '');
  const instance = String(cfg.evolutionInstance || process.env.EVOLUTION_INSTANCE || '').trim();
  const apiKey = String(cfg.evolutionApiKey || process.env.EVOLUTION_API_KEY || '').trim();
  const intlPhone = toGhanaIntlPhone(toPhone);
  if (!baseUrl || !instance || !intlPhone) return null;
  try {
    const r = await fetch(`${baseUrl}/message/sendText/${encodeURIComponent(instance)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey ? { 'apikey': apiKey } : {})
      },
      body: JSON.stringify({
        number: intlPhone,
        text: textMessage
      })
    });
    return { channel: 'evolution-whatsapp', status: r.ok ? 'sent' : `failed(${r.status})` };
  } catch (e) {
    return { channel: 'evolution-whatsapp', status: 'error', detail: e.message };
  }
}

async function sendAutomatedMessage(toPhone, textMessage, cfg) {
  const intlPhone = toGhanaIntlPhone(toPhone);
  if (!intlPhone) return { status: 'skipped', channel: 'none', detail: 'No phone number' };

  const results = [];
  // 0. Evolution API for WhatsApp (preferred self-hosted WhatsApp line!)
  if (cfg.evolutionEnabled) {
    const evoRes = await sendViaEvolutionApi(intlPhone, textMessage, cfg);
    if (evoRes) results.push(evoRes);
  }

  // 1. Meta WhatsApp Cloud API (if configured)
  const waToken = (cfg.whatsappAccessToken || process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
  const waPhoneId = (cfg.whatsappPhoneNumberId || process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  if (cfg.whatsappCloudEnabled && waToken && waPhoneId) {
    try {
      const r = await fetch(`https://graph.facebook.com/v19.0/${encodeURIComponent(waPhoneId)}/messages`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${waToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: intlPhone,
          type: 'text',
          text: { body: textMessage }
        })
      });
      results.push({ channel: 'whatsapp-cloud', status: r.ok ? 'sent' : `failed(${r.status})` });
    } catch (e) {
      results.push({ channel: 'whatsapp-cloud', status: 'error', detail: e.message });
    }
  }

  // 2. Arkesel SMS (Ghana)
  const arkeselKey = (cfg.arkeselApiKey || process.env.ARKESEL_API_KEY || '').trim();
  if (cfg.smsProvider === 'arkesel' && arkeselKey) {
    try {
      const r = await fetch('https://sms.arkesel.com/api/v2/sms/send', {
        method: 'POST',
        headers: { 'api-key': arkeselKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender: (cfg.smsSenderId || 'GhanaMkts').slice(0, 11),
          message: textMessage,
          recipients: [intlPhone]
        })
      });
      results.push({ channel: 'arkesel-sms', status: r.ok ? 'sent' : `failed(${r.status})` });
    } catch (e) {
      results.push({ channel: 'arkesel-sms', status: 'error', detail: e.message });
    }
  }

  // 3. Hubtel SMS (Ghana)
  const hubtelId = (cfg.hubtelClientId || process.env.HUBTEL_CLIENT_ID || '').trim();
  const hubtelSecret = (cfg.hubtelClientSecret || process.env.HUBTEL_CLIENT_SECRET || '').trim();
  if (cfg.smsProvider === 'hubtel' && hubtelId && hubtelSecret) {
    try {
      const auth = Buffer.from(`${hubtelId}:${hubtelSecret}`).toString('base64');
      const r = await fetch('https://smsc.hubtel.com/v1/messages/send', {
        method: 'POST',
        headers: { 'Authorization': `Basic ${auth}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          From: (cfg.smsSenderId || 'GhanaMkts').slice(0, 11),
          To: intlPhone,
          Content: textMessage
        })
      });
      results.push({ channel: 'hubtel-sms', status: r.ok ? 'sent' : `failed(${r.status})` });
    } catch (e) {
      results.push({ channel: 'hubtel-sms', status: 'error', detail: e.message });
    }
  }

  if (results.length > 0) {
    const anySent = results.some(x => x.status === 'sent');
    return { status: anySent ? 'sent' : results[0].status, channel: results.map(x => x.channel).join('+'), detail: results.map(x => `${x.channel}:${x.status}`).join(', ') };
  }
  return {
    status: 'in-app-queued',
    channel: 'in-app-portal',
    detail: 'Logged in portal (add Arkesel/Hubtel SMS or WhatsApp Cloud API key in Admin Settings for external push)'
  };
}

async function dispatchOrderNotifications(order, eventType = 'order.created') {
  const s = platformSettings || DEFAULT_PLATFORM_SETTINGS;
  const cfg = s.notifications || DEFAULT_PLATFORM_SETTINGS.notifications;
  if (!cfg.autoNotifyOnPurchase) return;
  if (!Array.isArray(order.notificationLog)) order.notificationLog = [];

  const nowIso = new Date().toISOString();
  const syncCode = order.teamSyncCode || `GLM-${String(order.reference || '').slice(-4)}`;
  const itemsShort = (order.items || []).map(it => {
    const unitTag = it.selectedUnit ? ` [${it.selectedUnit}]` : (it.weightKg ? ` [${it.weightKg}kg]` : '');
    return `${it.quantity}x ${it.product}${unitTag}`;
  }).join(', ');
  const primaryItem = (order.items || [])[0] || {};
  const boxInfo = `${order.packagingLabel || 'Branded Box'}${order.totalWeightKg ? ` (~${order.totalWeightKg}kg)` : ''}`;

  // Shared Unified Core Message so EVERYONE on the team references the exact same code & details
  const sharedHeader =
    `*[CODE: ${syncCode}] GHANA LOCAL MARKETS*\n` +
    `• Ref: ${order.reference}\n` +
    `• Items: ${itemsShort}\n` +
    `• Stall: ${primaryItem.vendorName || 'Market Stall'} (${primaryItem.market || ''} ${primaryItem.stall || ''})\n` +
    `• Auto-Box: ${boxInfo} | Transport: ${order.deliveryOptionLabel || 'Motorbike'}\n` +
    `• Drop-off: ${order.customer?.city || ''} — ${order.customer?.address || ''}`;

  // Exact sequential 5-party team chain: 1. Vendor -> 2. Agent -> 3. Delivery Person -> 4. Packaging Team -> 5. Backend
  const targets = [];

  if (cfg.notifyStall && primaryItem.vendorPhone) {
    targets.push({
      seq: 1,
      party: 'vendor',
      name: primaryItem.vendorName || 'Market Woman / Stall',
      phone: primaryItem.vendorPhone,
      message: `${sharedHeader}\n\n*STEP 1 — VENDOR ACTION:* Please prepare these items now for Field Agent ${order.assignedAgent?.name || 'Runner'}. Your Net Payout (after ${order.sellerCommissionPct || 10}% fee): GH₵ ${Number(order.sellerNetPayout || 0).toFixed(2)}.`
    });
  }
  if (cfg.notifyAgent && order.assignedAgent?.phone) {
    targets.push({
      seq: 2,
      party: 'agent',
      name: order.assignedAgent.name || 'Field Agent',
      phone: order.assignedAgent.phone,
      message: `${sharedHeader}\n\n*STEP 2 — FIELD AGENT ACTION:* Collect from ${primaryItem.vendorName || 'Stall'} (Tel: ${primaryItem.vendorPhone || 'N/A'}) and deliver to Packaging Store using code *${syncCode}*.`
    });
  }
  if (cfg.notifyRider !== false) {
    const riderPh = order.rider?.phone || cfg.riderDispatchPhone || '0547652091';
    targets.push({
      seq: 3,
      party: 'rider',
      name: order.rider?.name || 'Delivery Dispatch Desk',
      phone: riderPh,
      message: `${sharedHeader}${order.deliveryMapUrl ? `\n• Map Pin: ${order.deliveryMapUrl}` : ''}\n\n*STEP 3 — DELIVERY RIDER ALERT:* Stand by for boxed parcel *${syncCode}* from Packaging Store. Collect/verify customer 4-digit PIN on drop-off.`
    });
  }
  if (cfg.notifyPackagingHub) {
    const pkgPhone = cfg.packagingHubPhone || (agents.find(a => String(a.role || '').toLowerCase().includes('packaging'))?.phone) || '0200001111';
    targets.push({
      seq: 4,
      party: 'packaging',
      name: 'Packaging Team',
      phone: pkgPhone,
      message: `${sharedHeader}\n\n*STEP 4 — PACKAGING TEAM ACTION:* Prepare *${boxInfo}* and clearly label parcel *${syncCode}* upon arrival from Agent.`
    });
  }
  if (cfg.notifyBackend !== false) {
    const opsPhone = cfg.backendOpsPhone || (siteContent && siteContent.contact && siteContent.contact.whatsapp) || '0204473577';
    targets.push({
      seq: 5,
      party: 'backend',
      name: 'Backend Operations Hub',
      phone: opsPhone,
      message: `${sharedHeader}\n• Total: GH₵ ${Number(order.totalAmount || 0).toFixed(2)} | Service (${order.buyerServiceChargePct || 10}%): GH₵ ${Number(order.buyerServiceCharge || 0).toFixed(2)} | Seller Net: GH₵ ${Number(order.sellerNetPayout || 0).toFixed(2)}\n\n*STEP 5 — BACKEND SYNC:* Logged & synced across Vendor → Agent → Rider → Packaging → Admin.`
    });
  }
  if (cfg.notifyCustomer && order.customer?.phone) {
    targets.push({
      seq: 6,
      party: 'customer',
      name: order.customer.name || 'Customer',
      phone: order.customer.phone,
      message: `*[CODE: ${syncCode}] Ghana Local Markets Order Confirmed!*\n• Ref: ${order.reference}\n• Items: ${itemsShort}\n• Packaging: ${boxInfo}\n• Total: GH₵ ${Number(order.totalAmount || 0).toFixed(2)} (incl. ${order.buyerServiceChargePct || 10}% service fee)${order.deliveryPin ? `\n• *Your 4-Digit Delivery PIN:* ${order.deliveryPin}` : ''}\nTrack live anytime at ghanalocalmarkets.com.`
    });
  }

  for (const t of targets) {
    const res = await sendAutomatedMessage(t.phone, t.message, cfg);
    order.notificationLog.push({
      seq: t.seq,
      syncCode,
      event: eventType,
      party: t.party,
      recipient: t.name,
      phone: t.phone,
      channel: res.channel,
      status: res.status,
      detail: res.detail || '',
      at: nowIso
    });
  }
  appendOrderJournalSync({ op: 'update', ts: new Date().toISOString(), order });
  await persistOrders();
}

async function generateShoppingAssistantReply(userText, history = []) {
  const q = String(userText || '').trim();
  const qLower = q.toLowerCase();
  const s = platformSettings || DEFAULT_PLATFORM_SETTINGS;

  // Match relevant live catalog items by keywords, market, or category
  const stopWords = new Set(['i', 'want', 'to', 'buy', 'get', 'some', 'the', 'a', 'an', 'in', 'at', 'for', 'of', 'how', 'much', 'is', 'are', 'do', 'you', 'have', 'sell', 'please', 'can', 'me', 'find', 'price', 'prices', 'cost', 'per', 'kg', 'kilo', 'kilos', 'hello', 'hi']);
  const tokens = qLower.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length >= 2 && !stopWords.has(w));

  const scored = vendors.map(v => {
    const hay = `${v.product || ''} ${v.name || ''} ${v.marketName || ''} ${v.market || ''} ${v.categoryName || ''} ${v.category || ''} ${(v.tags || []).join(' ')}`.toLowerCase();
    let score = 0;
    for (const tok of tokens) {
      if (hay.includes(tok)) score += (v.product || '').toLowerCase().includes(tok) ? 4 : 2;
    }
    if (v.isFeatured) score += 0.5;
    return { v, score };
  }).filter(x => x.score > 0).sort((a, b) => b.score - a.score);

  const topProducts = scored.slice(0, 4).map(({ v }) => ({
    id: v.id,
    name: v.product || v.name,
    vendorName: v.name,
    market: v.marketName || v.market,
    stall: v.location || '',
    price: v.price || `GH₵ ${v.rawPrice || 0}`,
    rawPrice: Number(v.rawPrice) || parseFloat(String(v.price || '0').replace(/[^\d.]/g, '')) || 0,
    unit: v.unit || 'per unit',
    image: v.image || 'assets/images/products/produce_fresh_tomatoes.jpg',
    category: v.category || 'produce',
    phone: v.phone || '',
    isPerishable: isItemPerishable(v)
  }));

  // Try Gemini AI if API key is configured
  const geminiKey = String(s.ai?.geminiApiKey || process.env.GEMINI_API_KEY || '').trim();
  if (geminiKey) {
    try {
      const catalogContext = topProducts.length
        ? topProducts.map(p => `- ${p.name} by ${p.vendorName} (${p.market}, ${p.stall}) — ${p.price} ${p.unit}${p.isPerishable ? ' [Available in kilos: 0.5kg, 1kg, 2kg, 5kg, 10kg]' : ''}`).join('\n')
        : 'Over 400 verified stalls across Makola, Kejetia, Kaneshie, Takoradi, Tamale, Agbogbloshie, Techiman, Kotokuraba, and 24 Hour Market.';

      const systemPrompt =
        `You are the helpful, friendly shopping assistant for Ghana Local Markets (powered by ODWADINI Mpuntuo).\n` +
        `Help customers find real market products, explain kilo/weight options for perishables & foodstuffs, automatic smart packaging (Cold Pack for fresh fish/produce, Large Box + Car/Van for heavy orders >=15kg), our ${s.buyerServiceChargePct ?? 10}% platform service charge, and Bolt-style location-pinned delivery.\n` +
        `Keep replies concise (2-4 short sentences), warm, and practical. Never invent fake prices; only cite the live catalog items below:\n${catalogContext}`;

      const contents = [
        ...(Array.isArray(history) ? history.slice(-6).map(m => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: String(m.text || '').slice(0, 400) }]
        })) : []),
        { role: 'user', parts: [{ text: q }] }
      ];

      const gRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: { temperature: 0.4, maxOutputTokens: 280 }
        })
      });
      if (gRes.ok) {
        const gJson = await gRes.json();
        const aiText = gJson?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (aiText) {
          return { reply: aiText.trim(), products: topProducts, engine: 'gemini-2.5-flash' };
        }
      }
    } catch (e) {
      console.warn('Gemini chatbot fallback to catalog assistant:', e.message);
    }
  }

  // Smart Built-in Live Catalog Assistant (zero API cost, always online)
  if (/(deliver|shipping|location|pin|box|packag|fee|service charge|cost|cancel)/.test(qLower) && !topProducts.length) {
    const cancelTxt = s.cancellationFeeType === 'percent' ? `${s.cancellationFeeValue}%` : `GH₵ ${s.cancellationFeeValue}`;
    return {
      reply: `Here is how checkout works on Ghana Local Markets:\n• We charge a transparent ${s.buyerServiceChargePct ?? 10}% Platform Service Charge on orders.\n• Packaging boxes are auto-selected for your items (e.g., Cold-Chain Pack for fresh fish/produce, Large Box + Car/Van for heavy bulk orders).\n• Exact delivery fee is calculated once you pick or pin your location on the map. Free cancellation before stall prep (${cancelTxt} thereafter).`,
      products: [],
      engine: 'catalog-assistant'
    };
  }

  if (topProducts.length) {
    const lines = topProducts.map((p, i) => `${i + 1}. *${p.name}* — ${p.price} (${p.market}, ${p.vendorName})${p.isPerishable ? ' • Sold in kilos & market units' : ''}`).join('\n');
    return {
      reply: `Akwaaba! Here are verified stalls matching "${q}":\n${lines}\n\nTap any product below to add it to your Market Basket (you can pick exact kilos like 1kg, 2kg, 5kg), or continue chatting with us on WhatsApp!`,
      products: topProducts,
      engine: 'catalog-assistant'
    };
  }

  return {
    reply: `Akwaaba to Ghana Local Markets! 🇬🇭 Tell me what you're looking for (e.g. "2kg fresh tilapia", "white gari in Kaneshie", "Bonwire kente", "tomatoes in Makola") and I'll find verified stalls with live prices for you.`,
    products: [],
    engine: 'catalog-assistant'
  };
}

function writeFileDurableSync(filePath, contentStr, backupPath) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (backupPath && fs.existsSync(filePath)) {
    try { fs.copyFileSync(filePath, backupPath); } catch (e) {}
  }
  const tmp = filePath + '.tmp';
  const fd = fs.openSync(tmp, 'w');
  try {
    fs.writeSync(fd, contentStr, 0, 'utf8');
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  fs.renameSync(tmp, filePath);
}

function appendOrderJournalSync(entry) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    const fd = fs.openSync(ORDERS_JOURNAL_FILE, 'a');
    try {
      fs.writeSync(fd, JSON.stringify(entry) + '\n', null, 'utf8');
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
  } catch (err) {
    console.error('Failed to append order journal:', err.message);
  }
}

function forwardOrderWebhook(orderRecord) {
  if (!ORDER_WEBHOOK_URL) return;
  try {
    fetch(ORDER_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: 'order.created', order: orderRecord })
    }).catch(err => console.warn('Order webhook forward failed:', err.message));
  } catch (err) {
    console.warn('Order webhook setup error:', err.message);
  }
}

function appendSubmissionJournalSync(entry) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    const fd = fs.openSync(SUBMISSIONS_JOURNAL_FILE, 'a');
    try {
      fs.writeSync(fd, JSON.stringify(entry) + '\n', null, 'utf8');
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
  } catch (err) {
    console.error('Failed to append submission journal:', err.message);
  }
}

function loadStore() {
  submissions = [];
  let loadedPrimary = false;
  try {
    if (fs.existsSync(DATA_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      if (Array.isArray(parsed)) {
        submissions = parsed;
        loadedPrimary = true;
      }
    }
  } catch (err) {
    console.error('Primary submissions.json unreadable, checking backup:', err.message);
  }
  if (!loadedPrimary && fs.existsSync(DATA_FILE + '.bak')) {
    try {
      const bak = JSON.parse(fs.readFileSync(DATA_FILE + '.bak', 'utf8'));
      if (Array.isArray(bak)) submissions = bak;
    } catch (e) {}
  }
  // Replay append-only journal so no vendor/partner signup is ever lost
  let replayed = 0;
  if (fs.existsSync(SUBMISSIONS_JOURNAL_FILE)) {
    try {
      const lines = fs.readFileSync(SUBMISSIONS_JOURNAL_FILE, 'utf8').split(/\r?\n/).filter(Boolean);
      const byId = new Map(submissions.map(s => [s.id, s]));
      for (const line of lines) {
        try {
          const ev = JSON.parse(line);
          if (ev && ev.op === 'create' && ev.record && ev.record.id && !byId.has(ev.record.id)) {
            byId.set(ev.record.id, ev.record);
            submissions.push(ev.record);
            replayed++;
          } else if (ev && ev.op === 'update' && ev.record && ev.record.id) {
            const idx = submissions.findIndex(s => s.id === ev.record.id);
            if (idx >= 0) {
              submissions[idx] = { ...submissions[idx], ...ev.record };
              byId.set(ev.record.id, submissions[idx]);
              replayed++;
            } else {
              byId.set(ev.record.id, ev.record);
              submissions.push(ev.record);
              replayed++;
            }
          } else if (ev && ev.op === 'delete' && ev.id && byId.has(ev.id)) {
            byId.delete(ev.id);
            submissions = submissions.filter(s => s.id !== ev.id);
          }
        } catch (e) {}
      }
    } catch (e) {}
  }
  if (!fs.existsSync(DATA_FILE) || replayed > 0) {
    try { persistSync(); } catch (e) {}
  }
  console.log(`Loaded ${submissions.length} submissions into server memory${replayed ? ` (replayed ${replayed})` : ''}.`);
}

function loadOrdersStore() {
  orders = [];
  let loadedFromPrimary = false;
  try {
    if (fs.existsSync(ORDERS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf8'));
      if (Array.isArray(parsed)) {
        orders = parsed;
        loadedFromPrimary = true;
      }
    }
  } catch (err) {
    console.error('Primary orders.json unreadable, trying backup:', err.message);
  }

  if (!loadedFromPrimary && fs.existsSync(ORDERS_BACKUP_FILE)) {
    try {
      const parsedBackup = JSON.parse(fs.readFileSync(ORDERS_BACKUP_FILE, 'utf8'));
      if (Array.isArray(parsedBackup)) {
        orders = parsedBackup;
        console.log(`Recovered ${orders.length} orders from orders.backup.json`);
      }
    } catch (err) {
      console.error('Failed to read orders.backup.json:', err.message);
    }
  }

  // Replay append-only journal (WAL) so no committed order is ever lost
  let replayed = 0;
  if (fs.existsSync(ORDERS_JOURNAL_FILE)) {
    try {
      const lines = fs.readFileSync(ORDERS_JOURNAL_FILE, 'utf8').split(/\r?\n/).filter(Boolean);
      const byId = new Map(orders.map(o => [o.id, o]));
      for (const line of lines) {
        try {
          const ev = JSON.parse(line);
          if (ev && ev.op === 'create' && ev.order && ev.order.id && !byId.has(ev.order.id)) {
            byId.set(ev.order.id, ev.order);
            orders.push(ev.order);
            replayed++;
          } else if (ev && ev.op === 'update' && ev.order && ev.order.id && byId.has(ev.order.id)) {
            Object.assign(byId.get(ev.order.id), ev.order);
          } else if (ev && ev.op === 'delete' && ev.id && byId.has(ev.id)) {
            byId.delete(ev.id);
            orders = orders.filter(o => o.id !== ev.id);
          }
        } catch (e) {}
      }
    } catch (err) {
      console.error('Failed to replay orders journal:', err.message);
    }
  }

  if (!fs.existsSync(ORDERS_FILE) || replayed > 0) {
    try { persistOrdersSync(); } catch (e) {}
  }
  console.log(`Loaded ${orders.length} orders into server memory${replayed ? ` (replayed ${replayed} from journal)` : ''}.`);
}

function makeAgentCode(name, market) {
  const prefix = String(market || name || 'GH').replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 3) || 'AGT';
  return `AGT-${prefix}${crypto.randomInt(10, 99)}`;
}

function loadAgentsStore() {
  try {
    if (fs.existsSync(AGENTS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(AGENTS_FILE, 'utf8'));
      if (Array.isArray(parsed)) {
        let changed = false;
        agents = parsed.map((a, idx) => {
          const code = a.code || `AGT-${String(idx + 101)}`;
          if (!a.code || !a.pin) changed = true;
          return { ...a, code, pin: a.pin || '1234', role: a.role || 'Field & Pickup Agent' };
        });
        if (!agents.some(a => String(a.role || '').toLowerCase().includes('packaging'))) {
          agents.push({
            id: 'pkg-hub-01',
            code: 'PKG-HUB01',
            name: 'Makola Packaging & Branding Desk',
            phone: '0200001111',
            pin: '1234',
            market: 'Makola Central Packaging Store',
            role: 'Packaging Store Staff',
            active: true
          });
          changed = true;
        }
        if (changed) { try { persistAgentsSync(); } catch (e) {} }
        return;
      }
    }
  } catch (err) {
    console.error('Failed to load agents store:', err.message);
  }
  agents = [
    { id: 'agt-makola-01', code: 'AGT-MAK01', name: 'Abena Osei (Makola Field Officer)', phone: '0204473577', pin: '1234', market: 'Makola Market', role: 'Field & Pickup Agent', active: true },
    { id: 'agt-kejetia-01', code: 'AGT-KEJ01', name: 'Kwame Boateng (Kejetia Field Officer)', phone: '0547652091', pin: '1234', market: 'Kejetia Market', role: 'Field & Pickup Agent', active: true },
    { id: 'agt-kaneshie-01', code: 'AGT-KAN01', name: 'Esi Mensah (Kaneshie Field Officer)', phone: '0244001122', pin: '1234', market: 'Kaneshie Market', role: 'Field & Pickup Agent', active: true },
    { id: 'pkg-hub-01', code: 'PKG-HUB01', name: 'Makola Packaging & Branding Desk', phone: '0200001111', pin: '1234', market: 'Makola Central Packaging Store', role: 'Packaging Store Staff', active: true }
  ];
  try { persistAgentsSync(); } catch (e) {}
}

function loadVendorsStore() {
  try {
    let seed = [];
    if (fs.existsSync(VENDORS_SEED_FILE)) {
      const parsedSeed = JSON.parse(fs.readFileSync(VENDORS_SEED_FILE, 'utf8'));
      if (Array.isArray(parsedSeed)) seed = parsedSeed;
    }
    if (fs.existsSync(VENDORS_FILE)) {
      const persisted = JSON.parse(fs.readFileSync(VENDORS_FILE, 'utf8'));
      if (Array.isArray(persisted) && persisted.length) {
        vendors = persisted;
        // Merge any new seed items that didn't exist before
        const existingIds = new Set(vendors.map(v => v.id));
        for (const s of seed) {
          if (!existingIds.has(s.id)) vendors.push(s);
        }
        console.log(`Loaded ${vendors.length} vendors from persistent data store (${VENDORS_FILE}).`);
        return;
      }
    }
    vendors = seed;
    if (vendors.length) {
      try { persistVendorsSync(); } catch (e) {}
    }
    console.log(`Loaded ${vendors.length} seed vendors into server memory.`);
  } catch (err) {
    console.error('Failed to load vendors store:', err.message);
    vendors = [];
  }
}

function loadGalleryStore() {
  try {
    if (fs.existsSync(GALLERY_FILE)) {
      gallery = JSON.parse(fs.readFileSync(GALLERY_FILE, 'utf8'));
      if (!Array.isArray(gallery)) gallery = [];
    } else {
      gallery = [];
    }
  } catch (err) {
    console.error('Failed to load gallery store:', err.message);
    gallery = [];
  }
}

function loadContentStore() {
  try {
    if (fs.existsSync(CONTENT_FILE)) {
      siteContent = JSON.parse(fs.readFileSync(CONTENT_FILE, 'utf8'));
    }
  } catch (err) {
    console.error('Failed to load site content store:', err.message);
  }

  if (!siteContent || typeof siteContent !== 'object') {
    siteContent = {
      branding: {
        siteTitle: "Ghana Local Markets",
        siteTagline: "One Platform. All Ghana Markets. Powered by ODWADINI Mpuntuo",
        logoUrl: "assets/images/logo.png",
        kicker: "A 360 Group Ltd Initiative • Workers' Day Edition"
      },
      hero: {
        headline: "Connecting Ghana's <em>Local Markets</em> to Every Home & Business",
        lede: "Discover 400+ verified market stalls across 8 major commercial hubs. Order authentic textiles, farm-fresh produce, spices, shea butter, and traditional crafts with managed runner pickup and same-day delivery.",
        eventDate: "1st May 2026 • 6:00 AM – 6:00 PM",
        eventVenue: "Makola Market Complex, Accra",
        countdownDate: "2026-05-01T06:00:00+00:00",
        primaryCtaText: "Register Free to Attend",
        secondaryCtaText: "Partner With Us"
      },
      contact: {
        whatsapp: "0204473577",
        phonePrimary: "0204473577",
        phoneSecondary: "054 765 2091",
        email: "info@ghanalocalmarkets.com",
        address: "Makola Central Operations Hub, Okaishie Lane, Accra, Ghana",
        hours: "Mon – Sat: 6:00 AM – 6:30 PM (Sun: 8:00 AM – 2:00 PM)"
      },
      stats: {
        vendorsCount: "400+",
        vendorsLabel: "Verified Market Stalls",
        marketsCount: "8",
        marketsLabel: "Regional Commercial Hubs",
        womenCount: "10,000+",
        womenLabel: "Market Women Empowered",
        gmvCount: "GH₵ 2.5M+",
        gmvLabel: "Projected Annual GMV"
      },
      heroSlides: [
        { image: "assets/images/hero/makola_bustle.jpg", title: "Makola Market — Accra Commercial Epicenter & African Prints" },
        { image: "assets/images/hero/kejetia_market.jpg", title: "Kejetia Market — Kumasi Ultra-Modern Trading Complex & Stalls" },
        { image: "assets/images/hero/fresh_produce.jpg", title: "Techiman & Agbogbloshie — Farm-Fresh Commodities & Spices" },
        { image: "assets/images/hero/kente_heritage.jpg", title: "Bonwire & Ashanti — Handwoven Heritage Kente Textiles" },
        { image: "assets/images/hero/tamale_crafts.jpg", title: "Tamale Central Market — Authentic Northern Fugu & Shea" },
        { image: "assets/images/hero/takoradi_fisheries.jpg", title: "Takoradi Market Circle — Coastal Fisheries & Smoked Seafood" }
      ]
    };
    persistContentSync();
  }
}

function persistSync() {
  writeFileDurableSync(DATA_FILE, JSON.stringify(submissions, null, 2), DATA_FILE + '.bak');
}

function persistOrdersSync() {
  writeFileDurableSync(ORDERS_FILE, JSON.stringify(orders, null, 2), ORDERS_BACKUP_FILE);
}

function persistAgentsSync() {
  writeFileDurableSync(AGENTS_FILE, JSON.stringify(agents, null, 2), AGENTS_FILE + '.bak');
}

function persistVendorsSync() {
  writeFileDurableSync(VENDORS_FILE, JSON.stringify(vendors, null, 2), VENDORS_FILE + '.bak');
}

function persistGallerySync() {
  const dir = path.dirname(GALLERY_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const tmp = GALLERY_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(gallery, null, 2), 'utf8');
  fs.renameSync(tmp, GALLERY_FILE);
}

function persistContentSync() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = CONTENT_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(siteContent, null, 2), 'utf8');
  fs.renameSync(tmp, CONTENT_FILE);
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

function persistAgents() {
  agentsWriteQueue = agentsWriteQueue.then(() => {
    try { persistAgentsSync(); }
    catch (err) { console.error('Failed to persist agents:', err.message); }
  });
  return agentsWriteQueue;
}

function persistVendors() {
  vendorsWriteQueue = vendorsWriteQueue.then(() => {
    try { persistVendorsSync(); }
    catch (err) { console.error('Failed to persist vendors:', err.message); }
  });
  return vendorsWriteQueue;
}

function persistGallery() {
  galleryWriteQueue = galleryWriteQueue.then(() => {
    try { persistGallerySync(); }
    catch (err) { console.error('Failed to persist gallery:', err.message); }
  });
  return galleryWriteQueue;
}

function persistContent() {
  contentWriteQueue = contentWriteQueue.then(() => {
    try { persistContentSync(); }
    catch (err) { console.error('Failed to persist content:', err.message); }
  });
  return contentWriteQueue;
}

function makeReference(type) {
  const prefix = REF_PREFIX[type] || 'REF';
  const year = new Date().getFullYear();
  return `${prefix}-${year}-${crypto.randomInt(100000, 999999)}`;
}

/* ------------------------------ Auth Layer ------------------------------- */

const activeTokens = new Map(); // token -> expiresAt
const activeAgentTokens = new Map(); // token -> { agentId, expiresAt }
const loginAttempts = new Map(); // ip -> { count, resetAt }

function normalizePhoneDigits(phone) {
  const d = String(phone || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('233') && d.length >= 12) return '0' + d.slice(3);
  return d;
}

function issueAgentToken(agentId) {
  const token = 'agt_' + crypto.randomBytes(28).toString('hex');
  activeAgentTokens.set(token, { agentId, expiresAt: Date.now() + 24 * 60 * 60 * 1000 });
  return token;
}

function getAuthenticatedAgent(req) {
  const header = req.headers['authorization'] || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token || !activeAgentTokens.has(token)) return null;
  const session = activeAgentTokens.get(token);
  if (Date.now() > session.expiresAt) {
    activeAgentTokens.delete(token);
    return null;
  }
  return agents.find(a => a.id === session.agentId && a.active !== false) || null;
}

function requireAgent(req, res) {
  const agent = getAuthenticatedAgent(req);
  if (agent) return agent;
  sendJson(res, 401, { ok: false, error: 'Agent session expired. Please sign in again.' });
  return null;
}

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

  // GET /api/agents/verify/:code  (Public — verify an Agent Referral Code without exposing phone numbers)
  const verifyAgentMatch = pathname.match(/^\/api\/agents\/verify\/([A-Za-z0-9\-_]+)$/);
  if (method === 'GET' && verifyAgentMatch) {
    const qCode = verifyAgentMatch[1].trim().toUpperCase();
    const matched = agents.find(a => a.active !== false && String(a.code || '').toUpperCase() === qCode);
    if (!matched) {
      sendJson(res, 404, { ok: false, error: 'Agent code not found' });
      return;
    }
    sendJson(res, 200, {
      ok: true,
      agent: { id: matched.id, code: matched.code, name: matched.name, market: matched.market || 'All Markets' }
    });
    return;
  }

  // GET /api/agents  (Public — list active Field Agents)
  if (method === 'GET' && pathname === '/api/agents') {
    const publicAgents = agents.filter(a => a.active !== false).map(a => ({
      id: a.id,
      code: a.code || '',
      name: a.name,
      phone: a.phone,
      market: a.market || 'All Markets'
    }));
    sendJson(res, 200, { ok: true, agents: publicAgents });
    return;
  }

  // POST /api/submissions  (public — Vendor, Partner, Exhibition, Membership signups)
  if (method === 'POST' && pathname === '/api/submissions') {
    const body = await readBody(req);
    const type = String(body.type || '');
    if (!SUBMISSION_TYPES[type]) {
      sendJson(res, 400, { ok: false, error: 'Invalid submission type' });
      return;
    }
    let data = body.data && typeof body.data === 'object' ? { ...body.data } : {};
    if (Object.keys(data).length === 0) {
      for (const [k, v] of Object.entries(body || {})) {
        if (k !== 'type' && k !== 'data' && k !== 'clientSubmissionId') data[k] = v;
      }
    }

    // Idempotency guard so silent sendBeacon + fetch retries never duplicate a signup
    const clientSubmissionId = String(body.clientSubmissionId || data.clientSubmissionId || '').trim();
    if (clientSubmissionId) {
      const existing = submissions.find(s => s.clientSubmissionId === clientSubmissionId);
      if (existing) {
        sendJson(res, 200, {
          ok: true,
          deduped: true,
          id: existing.id,
          reference: existing.reference,
          registeredByAgent: existing.registeredByAgent || null
        });
        return;
      }
    }

    // Resolve Field Agent by Agent Code (preferred), Agent ID, or Agent Name/Phone
    let linkedAgent = null;
    const rawAgentCode = String(data.agentCode || data.agent_code || '').trim().toUpperCase();
    if (rawAgentCode) {
      const byCode = agents.find(a => String(a.code || '').toUpperCase() === rawAgentCode);
      if (byCode) {
        linkedAgent = { id: byCode.id, code: byCode.code, name: byCode.name, phone: byCode.phone };
      } else {
        data.agentCodeEntered = rawAgentCode;
      }
    }
    if (!linkedAgent && data.agentId) {
      const existingAgent = agents.find(a => a.id === data.agentId);
      if (existingAgent) {
        linkedAgent = { id: existingAgent.id, code: existingAgent.code || '', name: existingAgent.name, phone: existingAgent.phone };
      }
    }
    if (!linkedAgent && data.agentName && String(data.agentName).trim()) {
      const aName = String(data.agentName).trim();
      const aPhone = String(data.agentPhone || '').trim();
      let existing = agents.find(a => a.name.toLowerCase() === aName.toLowerCase() || (aPhone && a.phone.replace(/\D/g, '') === aPhone.replace(/\D/g, '')));
      if (!existing && aPhone) {
        existing = {
          id: 'agt-' + crypto.randomBytes(4).toString('hex'),
          code: makeAgentCode(aName, data.market),
          name: aName,
          phone: aPhone,
          pin: '1234',
          market: String(data.market || 'All Markets').trim(),
          role: 'Field & Pickup Agent',
          active: true,
          createdAt: new Date().toISOString()
        };
        agents.push(existing);
        await persistAgents();
      }
      linkedAgent = existing
        ? { id: existing.id, code: existing.code || '', name: existing.name, phone: existing.phone }
        : { id: 'agent-custom', code: rawAgentCode || '', name: aName, phone: aPhone };
    }
    if (linkedAgent) {
      data.registeredByAgent = linkedAgent;
    }

    const record = {
      id: 'sub_' + crypto.randomBytes(8).toString('hex'),
      clientSubmissionId: clientSubmissionId || undefined,
      reference: makeReference(type),
      type,
      status: 'new',
      data,
      registeredByAgent: linkedAgent,
      ua: req.headers['user-agent'] || '',
      createdAt: new Date().toISOString()
    };
    submissions.push(record);
    appendSubmissionJournalSync({ op: 'create', ts: record.createdAt, record });
    await persist();
    sendJson(res, 201, { ok: true, id: record.id, reference: record.reference, registeredByAgent: linkedAgent });
    return;
  }

  // POST /api/admin/submissions/:id/approve-vendor (Admin — 1-click publish vendor signup as live stall linked to its Field Agent)
  const approveVendorMatch = pathname.match(/^\/api\/admin\/submissions\/(sub_[a-f0-9]+)\/approve-vendor$/);
  if (method === 'POST' && approveVendorMatch) {
    if (!requireAdmin(req, res)) return;
    const sub = submissions.find(s => s.id === approveVendorMatch[1]);
    if (!sub) { sendJson(res, 404, { ok: false, error: 'Submission not found' }); return; }

    const d = sub.data || {};
    const traderName = String(d.trader_name || d.businessName || d.name || 'Verified Market Trader').trim();
    const rawMarket = String(d.market || 'Makola').trim();
    const marketLower = rawMarket.toLowerCase();
    const marketKey = marketLower.includes('24') || marketLower.includes('night') ? 'night-market'
      : marketLower.includes('kejetia') ? 'kejetia'
      : marketLower.includes('kaneshie') ? 'kaneshie'
      : marketLower.includes('takoradi') ? 'takoradi'
      : marketLower.includes('tamale') ? 'tamale'
      : marketLower.includes('agbogbloshie') ? 'agbogbloshie'
      : marketLower.includes('techiman') ? 'techiman'
      : marketLower.includes('kotokuraba') ? 'kotokuraba'
      : 'makola';
    const marketNameMap = {
      makola: 'Makola Market (Accra)',
      kejetia: 'Kejetia Market (Kumasi)',
      kaneshie: 'Kaneshie Market Complex (Accra)',
      takoradi: 'Takoradi Market Circle (Takoradi)',
      tamale: 'Tamale Central Market (Tamale)',
      agbogbloshie: 'Agbogbloshie Market (Accra)',
      techiman: 'Techiman Central Market (Techiman)',
      kotokuraba: 'Kotokuraba Market (Cape Coast)',
      'night-market': '24 Hour Market (Available Anytime)'
    };
    const phone = String(d.phone || '0204473577').trim();
    const cleanPhone = phone.replace(/\D/g, '');
    const intlPhone = cleanPhone.startsWith('0') ? '233' + cleanPhone.slice(1) : (cleanPhone.startsWith('233') ? cleanPhone : '233' + cleanPhone);
    const product = String(d.product_category || d.product || 'Assorted Local Goods').trim();
    const stall = String(d.stall_number || d.stall || 'Main Market Lane').trim();
    const rawPrice = parseFloat(String(d.starting_price || d.price || '50').replace(/[^\d.]/g, '')) || 50;
    const waUrl = `https://wa.me/${intlPhone}?text=${encodeURIComponent(`Hello ${traderName}, I found your stall ${stall} at ${marketNameMap[marketKey]} on Ghana Local Markets. I would like to order: ${product}.`)}`;

    const newVendor = {
      id: `${marketKey.replace(/[^a-z0-9]/g, '')}-${crypto.randomInt(100, 999)}`,
      name: traderName,
      market: marketKey,
      marketName: marketNameMap[marketKey],
      location: stall,
      category: 'produce',
      categoryName: 'Verified Stall Goods',
      product,
      price: `GH₵ ${rawPrice}`,
      rawPrice,
      unit: 'per order',
      phone,
      whatsappUrl: waUrl,
      rating: 5.0,
      reviews: 1,
      verified: true,
      isVerifiedBadge: d.verified_badge === 'yes' || d.verified_badge === true || d.isVerifiedBadge === true,
      boostTier: ['featured', 'vip-gold', 'diamond'].includes(String(d.boost_tier || d.boostTier || '').toLowerCase()) ? String(d.boost_tier || d.boostTier).toLowerCase() : 'none',
      isFeatured: ['featured', 'vip-gold', 'diamond'].includes(String(d.boost_tier || d.boostTier || '').toLowerCase()),
      isNightMarket: marketKey === 'night-market',
      logo: 'assets/images/logo.png',
      description: `Verified stall onboarded via Ghana Local Markets (${sub.reference}).`,
      tags: [marketKey, product.toLowerCase(), traderName.toLowerCase()],
      image: 'assets/images/products/produce_fresh_tomatoes.jpg',
      hours: marketKey === 'night-market' ? 'Open 24 Hours Daily (Available Anytime)' : 'Mon – Sat: 6:30 AM – 6:30 PM',
      contactPerson: traderName,
      altPhone: '',
      registeredByAgent: sub.registeredByAgent || d.registeredByAgent || null,
      paymentMethods: ['MTN Mobile Money', 'Telecel Cash', 'Cash at Stall'],
      deliveryOptions: 'Same-day courier within municipality • Inter-city dispatch via Lorry Station',
      established: `Est. ${new Date().getFullYear()}`,
      catalog: [
        {
          name: product,
          price: `GH₵ ${rawPrice}`,
          unit: 'per order',
          image: 'assets/images/products/produce_fresh_tomatoes.jpg',
          status: 'In Stock • Stall Verified',
          orderUrl: waUrl
        }
      ]
    };

    vendors.unshift(newVendor);
    sub.status = 'approved';
    sub.publishedVendorId = newVendor.id;
    appendSubmissionJournalSync({ op: 'update', ts: new Date().toISOString(), record: sub });
    await persistVendors();
    await persist();

    sendJson(res, 201, { ok: true, vendor: newVendor, submission: sub });
    return;
  }

  // GET /api/orders/track/:reference  (Public — Live 5-Stage Order Tracking for Customers)
  const trackMatch = pathname.match(/^\/api\/orders\/track\/([A-Za-z0-9\-]+)$/);
  if (method === 'GET' && trackMatch) {
    const refQuery = trackMatch[1].toUpperCase();
    const order = orders.find(o => String(o.reference || '').toUpperCase() === refQuery);
    if (!order) {
      sendJson(res, 404, { ok: false, error: 'Order reference not found. Please check your ORD-... code.' });
      return;
    }
    sendJson(res, 200, {
      ok: true,
      order: {
        reference: order.reference,
        status: order.status,
        routingQueue: order.routingQueue || 'general',
        assignedAgent: order.assignedAgent ? { name: order.assignedAgent.name } : null,
        deliveryOptionLabel: order.deliveryOptionLabel || order.deliveryOption || 'Dispatch Rider',
        deliverySpeed: order.deliverySpeed,
        deliveryCity: order.customer?.city || '',
        totalAmount: order.totalAmount,
        itemCount: (order.items || []).reduce((s, i) => s + (i.quantity || 1), 0),
        items: (order.items || []).map(i => ({ product: i.product, quantity: i.quantity, market: i.market, vendorName: i.vendorName })),
        workflowLog: order.workflowLog || [],
        createdAt: order.createdAt,
        updatedAt: order.updatedAt || order.createdAt
      }
    });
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

  // POST /api/orders  (Public — Customer placing order through middleware)
  if (method === 'POST' && pathname === '/api/orders') {
    const body = await readBody(req);
    const customer = body.customer || {};
    const items = Array.isArray(body.items) ? body.items : [];
    if (!items.length) {
      sendJson(res, 400, { ok: false, error: 'Cannot place an empty order' });
      return;
    }

    // Idempotency protection: if client retries after a network drop, return existing order
    const clientOrderId = body.clientOrderId ? String(body.clientOrderId).trim() : '';
    if (clientOrderId) {
      const existing = orders.find(o => o.clientOrderId === clientOrderId);
      if (existing) {
        sendJson(res, 200, {
          ok: true,
          deduplicated: true,
          id: existing.id,
          reference: existing.reference,
          total: existing.totalAmount,
          order: existing,
          message: 'Order already saved in Ghana Local Markets Operations Hub'
        });
        return;
      }
    }

    const hubWhatsapp = (siteContent && siteContent.contact && siteContent.contact.whatsapp) || '0204473577';
    const year = new Date().getFullYear();
    const reference = `ORD-${year}-${crypto.randomInt(100000, 999999)}`;

    // Enrich each cart item with authoritative seller + registering agent details
    const enrichedItems = items.map(item => {
      const matchedVendor = item.vendorId
        ? vendors.find(v => v.id === item.vendorId)
        : null;

      let regAgent = null;
      const rawAgent = (matchedVendor && matchedVendor.registeredByAgent) || item.registeredByAgent || null;
      if (rawAgent && (rawAgent.name || rawAgent.id)) {
        const lookupAgent = rawAgent.id ? agents.find(a => a.id === rawAgent.id) : null;
        regAgent = {
          id: (lookupAgent && lookupAgent.id) || rawAgent.id || 'agent-custom',
          name: (lookupAgent && lookupAgent.name) || String(rawAgent.name || '').trim(),
          phone: (lookupAgent && lookupAgent.phone) || String(rawAgent.phone || '').trim()
        };
      }

      const qty = Math.max(1, Number(item.quantity || 1));
      const unitPrice = Number(item.price != null ? item.price : (matchedVendor ? matchedVendor.rawPrice : 0)) || 0;

      return {
        vendorId: item.vendorId || (matchedVendor ? matchedVendor.id : ''),
        vendorName: (matchedVendor && matchedVendor.name) || item.vendorName || 'Market Trader',
        vendorPhone: (matchedVendor && matchedVendor.phone) || item.vendorPhone || '',
        contactPerson: (matchedVendor && matchedVendor.contactPerson) || item.contactPerson || (matchedVendor && matchedVendor.name) || item.vendorName || '',
        market: (matchedVendor && matchedVendor.marketName) || item.market || 'Makola Market',
        stall: (matchedVendor && matchedVendor.location) || item.stall || 'Main Market Alley',
        product: item.product || (matchedVendor && matchedVendor.product) || 'Market Item',
        category: item.category || (matchedVendor && matchedVendor.category) || '',
        unit: item.unit || (matchedVendor && matchedVendor.unit) || 'piece',
        selectedUnit: String(item.selectedUnit || '').trim(),
        weightKg: Number(item.weightKg) > 0 ? Number(item.weightKg) : null,
        isPerishable: Boolean(item.isPerishable || isItemPerishable(item) || (matchedVendor && isItemPerishable(matchedVendor))),
        price: unitPrice,
        quantity: qty,
        lineTotal: unitPrice * qty,
        note: String(item.note || '').trim(),
        registeredByAgent: regAgent
      };
    });

    const s = platformSettings || DEFAULT_PLATFORM_SETTINGS;
    const computedSubtotal = enrichedItems.reduce((sum, it) => sum + (it.price * it.quantity), 0);
    const subtotal = roundMoney(body.subtotal != null ? body.subtotal : computedSubtotal);

    const buyerServiceChargePct = Number(s.buyerServiceChargePct != null ? s.buyerServiceChargePct : 5);
    const buyerServiceCharge = roundMoney(
      body.buyerServiceCharge != null ? body.buyerServiceCharge : (subtotal * buyerServiceChargePct / 100)
    );
    const escrowProtectionPct = Number(s.escrowProtectionPct != null ? s.escrowProtectionPct : 1.5);
    const escrowProtectionFee = roundMoney(
      body.escrowProtectionFee != null ? body.escrowProtectionFee : (subtotal * escrowProtectionPct / 100)
    );

    const autoPkg = recommendPackagingForItems(enrichedItems, s.packagingTypes);
    const pkgTypeId = String(body.packagingType || autoPkg.packagingType || 'small');
    const pkgDef = (s.packagingTypes || []).find(p => p.id === pkgTypeId) || (s.packagingTypes || [])[0] || { id: 'small', name: 'Small Branded Bag / Box', price: 5, transport: 'motorbike' };
    const packagingFee = roundMoney(body.packagingFee != null ? body.packagingFee : pkgDef.price);
    const packagingLabel = String(body.packagingLabel || pkgDef.name);
    const totalWeightKg = Number(body.totalWeightKg) > 0 ? Number(body.totalWeightKg) : autoPkg.totalWeightKg;
    const packagingAutoReason = String(body.packagingAutoReason || autoPkg.reason);

    const deliveryFee = roundMoney(body.deliveryFee != null ? body.deliveryFee : 0);
    const totalAmount = roundMoney(
      body.totalAmount != null ? body.totalAmount : (subtotal + buyerServiceCharge + escrowProtectionFee + packagingFee + deliveryFee)
    );

    const sellerFeeMode = ['flat', 'percent', 'both'].includes(s.sellerFeeMode) ? s.sellerFeeMode : 'flat';
    const sellerFlatFee = Number(s.sellerFlatFee != null ? s.sellerFlatFee : 5);
    const sellerCommissionPct = Number(s.sellerCommissionPct != null ? s.sellerCommissionPct : 10);
    let sellerCommissionAmount = 0;
    if (sellerFeeMode === 'flat') {
      sellerCommissionAmount = roundMoney(Math.min(subtotal, sellerFlatFee));
    } else if (sellerFeeMode === 'both') {
      sellerCommissionAmount = roundMoney(Math.min(subtotal, sellerFlatFee + (subtotal * sellerCommissionPct / 100)));
    } else {
      sellerCommissionAmount = roundMoney(subtotal * sellerCommissionPct / 100);
    }
    const sellerNetPayout = roundMoney(Math.max(0, subtotal - sellerCommissionAmount));
    const payoutTiming = s.sellerPayoutTiming || 'at-pickup';
    let payoutDelayMs = 0;
    let payoutTimingLabel = payoutTiming;
    if (payoutTiming === 'custom') {
      const cVal = Math.max(0, Number(s.sellerPayoutCustomValue) || 0);
      const cUnit = s.sellerPayoutCustomUnit === 'hours' ? 'hours' : 'days';
      payoutDelayMs = cUnit === 'hours' ? cVal * 60 * 60 * 1000 : cVal * 24 * 60 * 60 * 1000;
      payoutTimingLabel = (s.sellerPayoutCustomLabel || '').trim() || `Custom (${cVal} ${cUnit})`;
    } else if (payoutTiming === 't+3') {
      payoutDelayMs = 3 * 24 * 60 * 60 * 1000;
    } else if (payoutTiming === 't+2') {
      payoutDelayMs = 2 * 24 * 60 * 60 * 1000;
    } else if (payoutTiming === 't+1') {
      payoutDelayMs = 1 * 24 * 60 * 60 * 1000;
    }
    const payoutDueAt = new Date(Date.now() + payoutDelayMs).toISOString();

    const rawCoords = body.deliveryCoords && typeof body.deliveryCoords === 'object' ? body.deliveryCoords : null;
    const deliveryCoords = rawCoords && typeof rawCoords.lat === 'number' && typeof rawCoords.lng === 'number'
      ? { lat: Number(rawCoords.lat), lng: Number(rawCoords.lng) }
      : null;
    const deliveryMapUrl = deliveryCoords
      ? `https://maps.google.com/?q=${deliveryCoords.lat.toFixed(6)},${deliveryCoords.lng.toFixed(6)}`
      : '';

    // Determine Agent Attribution vs General Middleware Queue
    const agentMap = new Map();
    for (const it of enrichedItems) {
      if (it.registeredByAgent && it.registeredByAgent.name) {
        const key = it.registeredByAgent.id || it.registeredByAgent.name.toLowerCase();
        if (!agentMap.has(key)) {
          agentMap.set(key, it.registeredByAgent);
        }
      }
    }
    const involvedAgents = Array.from(agentMap.values());
    const routingQueue = involvedAgents.length > 0 ? 'agent' : 'general';
    const assignedAgent = involvedAgents.length > 0
      ? involvedAgents[0]
      : { id: 'general', name: 'General Operations Queue', phone: hubWhatsapp };

    const nowIso = new Date().toISOString();
    const deliveryPin = String(crypto.randomInt(1000, 9999));
    const teamSyncCode = `GLM-${crypto.randomInt(1000, 9999)}`;
    const riderDeliveryToken = 'rdr_' + crypto.randomBytes(10).toString('hex');
    // Automated Pipeline Start: skip manual Pending/Stall-Notify clicks!
    // If stall has an assigned Field Agent -> auto-dispatch to that Agent ('runner-assigned').
    // Otherwise -> auto-notify stall & drop into General Agent Queue ('stall-notified').
    const initialStatus = routingQueue === 'agent' ? 'runner-assigned' : 'stall-notified';

    const orderRecord = {
      id: 'ord_' + crypto.randomBytes(8).toString('hex'),
      clientOrderId: clientOrderId || null,
      reference,
      teamSyncCode,
      channel: String(body.channel || 'web-basket'),
      status: initialStatus,
      deliveryPin,
      riderDeliveryToken,
      totalWeightKg,
      packagingAutoReason,
      routingQueue, // 'agent' | 'general'
      assignedAgent,
      involvedAgents,
      customer: {
        name: String(customer.name || body.customerName || 'Anonymous Customer').trim(),
        phone: String(customer.phone || body.customerPhone || '').trim(),
        altPhone: String(customer.altPhone || body.altPhone || '').trim(),
        city: String(customer.city || body.deliveryCity || 'Accra Central').trim(),
        address: String(customer.address || body.deliveryAddress || '').trim(),
        notes: String(customer.notes || body.customerNotes || '').trim()
      },
      deliveryOption: String(body.deliveryOption || 'motorbike'),
      deliveryOptionLabel: String(body.deliveryOptionLabel || 'Dispatch Rider (Motorbike)'),
      deliveryOriginMarket: String(body.deliveryOriginMarket || ''),
      deliveryDistanceKm: body.deliveryDistanceKm != null ? Number(body.deliveryDistanceKm) : null,
      deliveryCoords,
      deliveryMapUrl,
      deliverySpeed: String(body.deliverySpeed || 'Standard Same-Day'),
      speedFee: Number(body.speedFee || 0),
      paymentMethod: String(body.paymentMethod || 'Mobile Money (MoMo)'),
      items: enrichedItems,
      subtotal,
      buyerServiceChargePct,
      buyerServiceCharge,
      escrowProtectionPct,
      escrowProtectionFee,
      packagingType: pkgTypeId,
      packagingLabel,
      packagingFee,
      deliveryFee,
      totalAmount,
      sellerFeeMode,
      sellerFlatFee,
      sellerCommissionPct,
      sellerCommissionAmount,
      sellerNetPayout,
      payoutTiming,
      payoutTimingLabel,
      payoutDueAt,
      payoutStatus: 'pending', // pending | due | paid
      payoutPaidAt: null,
      payoutRef: '',
      cancellationFee: 0,
      cancelReason: '',
      cancelledAt: null,
      notificationLog: [],
      runner: routingQueue === 'agent'
        ? { name: assignedAgent.name, phone: assignedAgent.phone || '', assignedAt: nowIso, collectedAt: null }
        : { name: '', phone: '', assignedAt: null, collectedAt: null },
      rider: {
        name: '',
        phone: '',
        dispatchedAt: null,
        deliveredAt: null
      },
      workflowLog: [
        {
          stage: initialStatus,
          label: routingQueue === 'agent'
            ? `Auto-Notified Stall & Auto-Dispatched to Field Agent (${assignedAgent.name})`
            : 'Auto-Notified Stall & Queued for Next Available Field Agent',
          detail: `Delivery PIN generated (${deliveryPin}) • Zero manual admin dispatch needed`,
          at: nowIso
        }
      ],
      adminNotes: '',
      createdAt: nowIso
    };

    orders.push(orderRecord);
    // Write to append-only journal synchronously FIRST, then flush atomic snapshot + backup
    appendOrderJournalSync({ op: 'create', ts: orderRecord.createdAt, order: orderRecord });
    await persistOrders();
    forwardOrderWebhook(orderRecord);
    // Automatically notify Customer, Stall, Assigned Field Agent & Packaging Hub
    await dispatchOrderNotifications(orderRecord, 'order.created');

    sendJson(res, 201, {
      ok: true,
      id: orderRecord.id,
      reference: orderRecord.reference,
      total: orderRecord.totalAmount,
      routingQueue: orderRecord.routingQueue,
      assignedAgent: orderRecord.assignedAgent,
      involvedAgents: orderRecord.involvedAgents,
      hubWhatsapp,
      order: orderRecord,
      message: 'Order securely saved by Ghana Local Markets Operations Middleware'
    });
    return;
  }

  // GET /api/orders/export (Admin — download full CSV or JSON backup of all saved orders)
  if (method === 'GET' && pathname === '/api/orders/export') {
    if (!requireAdmin(req, res)) return;
    const url = new URL(req.url, 'http://localhost');
    const format = (url.searchParams.get('format') || 'csv').toLowerCase();
    const sorted = orders.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    if (format === 'json') {
      const payload = JSON.stringify({ exportedAt: new Date().toISOString(), count: sorted.length, orders: sorted }, null, 2);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="ghana-local-markets-orders-${new Date().toISOString().slice(0, 10)}.json"`,
        'Access-Control-Allow-Origin': '*'
      });
      res.end(payload);
      return;
    }

    const cols = ['reference', 'createdAt', 'status', 'routingQueue', 'assignedAgent', 'assignedAgentPhone', 'customerName', 'customerPhone', 'city', 'address', 'paymentMethod', 'deliverySpeed', 'itemsDetail', 'subtotal', 'deliveryFee', 'totalAmount', 'notes'];
    const escCsv = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const lines = [cols.join(',')];
    for (const o of sorted) {
      const itemsDetail = (o.items || []).map(it => `${it.quantity}x ${it.product} @ ${it.vendorName} (${it.market}, ${it.stall}, Tel:${it.vendorPhone || 'N/A'})`).join(' | ');
      lines.push([
        o.reference,
        o.createdAt,
        o.status,
        o.routingQueue || 'general',
        o.assignedAgent?.name || 'General Operations Queue',
        o.assignedAgent?.phone || '',
        o.customer?.name || '',
        o.customer?.phone || '',
        o.customer?.city || '',
        o.customer?.address || '',
        o.paymentMethod || '',
        o.deliverySpeed || '',
        itemsDetail,
        o.subtotal || 0,
        o.deliveryFee || 0,
        o.totalAmount || 0,
        o.customer?.notes || ''
      ].map(escCsv).join(','));
    }
    res.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="ghana-local-markets-orders-${new Date().toISOString().slice(0, 10)}.csv"`,
      'Access-Control-Allow-Origin': '*'
    });
    res.end(lines.join('\r\n'));
    return;
  }

  // GET /api/orders (Admin — view order dashboard & middleware queues)
  if (method === 'GET' && pathname === '/api/orders') {
    if (!requireAdmin(req, res)) return;
    const url = new URL(req.url, 'http://localhost');
    const status = url.searchParams.get('status');
    const queue = url.searchParams.get('queue');
    let list = orders.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (status && status !== 'all') {
      list = list.filter(o => o.status === status);
    }
    if (queue && queue !== 'all') {
      list = list.filter(o => (o.routingQueue || 'general') === queue);
    }

    const stats = {
      total: orders.length,
      pending: orders.filter(o => o.status === 'pending').length,
      stallNotified: orders.filter(o => o.status === 'stall-notified').length,
      runnerAssigned: orders.filter(o => o.status === 'runner-assigned').length,
      pickedAtStall: orders.filter(o => o.status === 'picked-at-stall').length,
      packagedAtHub: orders.filter(o => o.status === 'at-hub-packaged').length,
      outForDelivery: orders.filter(o => o.status === 'out-for-delivery').length,
      delivered: orders.filter(o => o.status === 'delivered').length,
      cancelled: orders.filter(o => o.status === 'cancelled').length,
      agentAssigned: orders.filter(o => (o.routingQueue || 'general') === 'agent').length,
      generalQueue: orders.filter(o => (o.routingQueue || 'general') === 'general').length,
      totalGmv: roundMoney(orders.filter(o => o.status !== 'cancelled').reduce((sum, o) => sum + (o.totalAmount || 0), 0)),
      totalServiceCharges: roundMoney(orders.filter(o => o.status !== 'cancelled').reduce((sum, o) => sum + (o.buyerServiceCharge || 0), 0)),
      totalSellerCommissions: roundMoney(orders.filter(o => o.status !== 'cancelled').reduce((sum, o) => sum + (o.sellerCommissionAmount || 0), 0)),
      totalSellerPayoutsPending: roundMoney(orders.filter(o => o.status !== 'cancelled' && o.payoutStatus !== 'paid').reduce((sum, o) => sum + (o.sellerNetPayout || 0), 0)),
      totalCancellationFees: roundMoney(orders.filter(o => o.status === 'cancelled').reduce((sum, o) => sum + (o.cancellationFee || 0), 0))
    };

    sendJson(res, 200, { ok: true, orders: list, stats });
    return;
  }

  // POST /api/orders/:id/cancel  (Admin — Cancel order & apply configured cancellation fee if past free stage)
  const orderCancelMatch = pathname.match(/^\/api\/orders\/(ord_[a-f0-9]+)\/cancel$/);
  if (method === 'POST' && orderCancelMatch) {
    if (!requireAdmin(req, res)) return;
    const body = await readBody(req);
    const order = orders.find(o => o.id === orderCancelMatch[1]);
    if (!order) { sendJson(res, 404, { ok: false, error: 'Order not found' }); return; }

    const s = platformSettings || DEFAULT_PLATFORM_SETTINGS;
    const stages = ['pending', 'stall-notified', 'runner-assigned', 'picked-at-stall', 'at-hub-packaged', 'out-for-delivery', 'delivered'];
    const currIdx = stages.indexOf(order.status);
    const freeIdx = Math.max(0, stages.indexOf(s.freeCancelBeforeStage || 'stall-notified'));
    const feeApplies = currIdx >= freeIdx;
    const computedFee = feeApplies
      ? (s.cancellationFeeType === 'percent'
        ? roundMoney((order.subtotal || 0) * (Number(s.cancellationFeeValue) || 0) / 100)
        : roundMoney(Number(s.cancellationFeeValue) || 0))
      : 0;
    const finalCancelFee = body.overrideFee != null ? roundMoney(body.overrideFee) : computedFee;
    const nowIso = new Date().toISOString();

    order.status = 'cancelled';
    order.cancellationFee = finalCancelFee;
    order.cancelReason = String(body.reason || 'Cancelled by customer / operations').trim();
    order.cancelledAt = nowIso;
    order.payoutStatus = 'cancelled';
    if (!Array.isArray(order.workflowLog)) order.workflowLog = [];
    order.workflowLog.push({
      stage: 'cancelled',
      label: finalCancelFee > 0 ? `Order Cancelled (Fee: GH₵ ${finalCancelFee.toFixed(2)})` : 'Order Cancelled (Free Cancellation)',
      detail: order.cancelReason,
      at: nowIso
    });
    appendOrderJournalSync({ op: 'update', ts: nowIso, order });
    await persistOrders();
    sendJson(res, 200, { ok: true, order, cancellationFee: finalCancelFee });
    return;
  }

  // POST /api/orders/:id/payout  (Admin — Mark Market Woman / Seller payout as paid via MoMo)
  const orderPayoutMatch = pathname.match(/^\/api\/orders\/(ord_[a-f0-9]+)\/payout$/);
  if (method === 'POST' && orderPayoutMatch) {
    if (!requireAdmin(req, res)) return;
    const body = await readBody(req);
    const order = orders.find(o => o.id === orderPayoutMatch[1]);
    if (!order) { sendJson(res, 404, { ok: false, error: 'Order not found' }); return; }

    const nowIso = new Date().toISOString();
    order.payoutStatus = String(body.status || 'paid');
    order.payoutRef = String(body.payoutRef || '').trim();
    if (order.payoutStatus === 'paid') order.payoutPaidAt = nowIso;
    if (!Array.isArray(order.workflowLog)) order.workflowLog = [];
    order.workflowLog.push({
      stage: 'payout-' + order.payoutStatus,
      label: `Seller Payout ${order.payoutStatus.toUpperCase()} (GH₵ ${Number(order.sellerNetPayout || 0).toFixed(2)})`,
      detail: order.payoutRef ? `MoMo / Ref: ${order.payoutRef}` : `After ${order.sellerCommissionPct || 10}% platform commission`,
      at: nowIso
    });
    appendOrderJournalSync({ op: 'update', ts: nowIso, order });
    await persistOrders();
    sendJson(res, 200, { ok: true, order });
    return;
  }

  // POST /api/orders/:id/advance  (Admin — 1-click automated next fulfillment step + WhatsApp dispatch generator)
  const orderAdvanceMatch = pathname.match(/^\/api\/orders\/(ord_[a-f0-9]+)\/advance$/);
  if (method === 'POST' && orderAdvanceMatch) {
    if (!requireAdmin(req, res)) return;
    const body = await readBody(req);
    const order = orders.find(o => o.id === orderAdvanceMatch[1]);
    if (!order) { sendJson(res, 404, { ok: false, error: 'Order not found' }); return; }

    const flow = ['pending', 'stall-notified', 'runner-assigned', 'picked-at-stall', 'at-hub-packaged', 'out-for-delivery', 'delivered'];
    const currIdx = flow.indexOf(order.status);
    const nextStage = body.targetStatus && flow.includes(body.targetStatus)
      ? body.targetStatus
      : (currIdx >= 0 && currIdx < flow.length - 1 ? flow[currIdx + 1] : order.status);

    const nowIso = new Date().toISOString();
    order.status = nextStage;
    if (!Array.isArray(order.workflowLog)) order.workflowLog = [];

    const toIntlWa = (ph) => {
      const d = String(ph || '').replace(/\D/g, '');
      if (!d) return '';
      if (d.startsWith('233')) return d;
      if (d.startsWith('0')) return '233' + d.slice(1);
      return '233' + d;
    };

    const itemsSummary = (order.items || [])
      .map((it, i) => `${i + 1}. ${it.quantity}x ${it.product} (${it.market} — ${it.stall}, Seller: ${it.vendorName})`)
      .join('\n');

    let stageLabel = nextStage;
    let stageDetail = '';
    let notification = null;

    if (nextStage === 'stall-notified') {
      stageLabel = 'Stall notified to prepare items';
      const primaryItem = (order.items || [])[0] || {};
      const stallPhone = toIntlWa(primaryItem.vendorPhone || '0204473577');
      stageDetail = `Preparation alert sent to ${primaryItem.vendorName || 'Market Stall'}`;
      const msg =
        `*PREPARE ORDER — GHANA LOCAL MARKETS*\n` +
        `*Order Ref:* ${order.reference}\n` +
        `Hello ${primaryItem.contactPerson || primaryItem.vendorName || 'Trader'}, please prepare the following items for pickup by our Field Agent:\n\n` +
        `${itemsSummary}\n\n` +
        `Our agent (${order.assignedAgent?.name || 'Operations Runner'}) will arrive shortly to collect and pay/confirm.`;
      notification = {
        target: 'stall',
        recipientName: primaryItem.vendorName || 'Market Stall',
        phone: stallPhone,
        message: msg,
        whatsappUrl: stallPhone ? `https://wa.me/${stallPhone}?text=${encodeURIComponent(msg)}` : ''
      };
    } else if (nextStage === 'runner-assigned') {
      stageLabel = 'Field Agent dispatched to pick items from stall';
      const agentName = body.runnerName || order.runner?.name || order.assignedAgent?.name || 'Field Agent';
      const agentPhone = body.runnerPhone || order.runner?.phone || order.assignedAgent?.phone || '0204473577';
      order.runner = {
        name: agentName,
        phone: agentPhone,
        assignedAt: nowIso,
        collectedAt: order.runner?.collectedAt || null
      };
      stageDetail = `Agent ${agentName} (${agentPhone}) dispatched to stalls`;
      const waPhone = toIntlWa(agentPhone);
      const msg =
        `*FIELD AGENT PICKUP DISPATCH [${order.reference}]*\n` +
        `Hi ${agentName}, please collect these prepared items from the stall(s) and bring them to the Delivery Hub:\n\n` +
        `${itemsSummary}\n\n` +
        `Customer: ${order.customer?.name || ''} • Destination: ${order.customer?.city || ''}`;
      notification = {
        target: 'agent',
        recipientName: agentName,
        phone: waPhone,
        message: msg,
        whatsappUrl: waPhone ? `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}` : ''
      };
    } else if (nextStage === 'picked-at-stall') {
      stageLabel = 'Items picked up by Field Agent (en route to Delivery Hub)';
      if (order.runner) order.runner.collectedAt = nowIso;
      stageDetail = `Collected from stall(s) by ${order.runner?.name || order.assignedAgent?.name || 'Field Agent'}`;
    } else if (nextStage === 'at-hub-packaged') {
      stageLabel = 'Prepared & sealed at Delivery Hub';
      stageDetail = 'Inspected, quality-checked, and packed in branded Ghana Local Markets packaging';
      const custPhone = toIntlWa(order.customer?.phone);
      const msg =
        `Hello ${order.customer?.name || 'Customer'}! Good news from Ghana Local Markets 🇬🇭\n` +
        `Your order *${order.reference}* has been collected from the market stall(s) and is now inspected & packaged at our Delivery Hub. We are handing it to your delivery rider next!`;
      notification = {
        target: 'customer',
        recipientName: order.customer?.name || 'Customer',
        phone: custPhone,
        message: msg,
        whatsappUrl: custPhone ? `https://wa.me/${custPhone}?text=${encodeURIComponent(msg)}` : ''
      };
    } else if (nextStage === 'out-for-delivery') {
      stageLabel = 'Handed over to Delivery Rider (Out for Delivery)';
      const riderName = body.riderName || order.rider?.name || 'Hub Dispatch Rider';
      const riderPhone = body.riderPhone || order.rider?.phone || '0547652091';
      order.rider = {
        name: riderName,
        phone: riderPhone,
        dispatchedAt: nowIso,
        deliveredAt: null
      };
      stageDetail = `Handed to rider ${riderName} (${riderPhone}) for drop-off at ${order.customer?.city || ''}`;
      const custPhone = toIntlWa(order.customer?.phone);
      const msg =
        `Hello ${order.customer?.name || 'Customer'}! Your Ghana Local Markets order *${order.reference}* is now *OUT FOR DELIVERY* 🚚\n` +
        `• Rider: ${riderName} (${riderPhone})\n` +
        `• Destination: ${order.customer?.city || ''} — ${order.customer?.address || ''}\n` +
        `• Total: GH₵ ${Number(order.totalAmount || 0).toFixed(2)} (${order.paymentMethod || 'MoMo'})`;
      notification = {
        target: 'customer',
        recipientName: order.customer?.name || 'Customer',
        phone: custPhone,
        message: msg,
        whatsappUrl: custPhone ? `https://wa.me/${custPhone}?text=${encodeURIComponent(msg)}` : ''
      };
    } else if (nextStage === 'delivered') {
      stageLabel = 'Delivered to Customer & Closed';
      if (order.rider) order.rider.deliveredAt = nowIso;
      stageDetail = 'Confirmed delivered to customer';
      const custPhone = toIntlWa(order.customer?.phone);
      const msg =
        `Thank you for shopping with *Ghana Local Markets*! 🎉\n` +
        `Your order *${order.reference}* has been marked *DELIVERED*. We appreciate your support for local Ghanaian market traders!`;
      notification = {
        target: 'customer',
        recipientName: order.customer?.name || 'Customer',
        phone: custPhone,
        message: msg,
        whatsappUrl: custPhone ? `https://wa.me/${custPhone}?text=${encodeURIComponent(msg)}` : ''
      };
    }

    order.workflowLog.push({ stage: nextStage, label: stageLabel, detail: stageDetail, at: nowIso });
    order.updatedAt = nowIso;
    appendOrderJournalSync({ op: 'update', ts: nowIso, order });
    await persistOrders();
    forwardOrderWebhook(order);

    sendJson(res, 200, { ok: true, order, nextStage, stageLabel, notification });
    return;
  }

  // PATCH /api/orders/:id  (Admin — update status, assigned agent, runner, rider, notes)
  const orderPatchMatch = pathname.match(/^\/api\/orders\/(ord_[a-f0-9]+)$/);
  if (method === 'PATCH' && orderPatchMatch) {
    if (!requireAdmin(req, res)) return;
    const body = await readBody(req);
    const order = orders.find(o => o.id === orderPatchMatch[1]);
    if (!order) { sendJson(res, 404, { ok: false, error: 'Order not found' }); return; }

    const validOrderStatuses = [
      'pending',
      'stall-notified',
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
      if (!Array.isArray(order.workflowLog)) order.workflowLog = [];
      order.workflowLog.push({ stage: body.status, label: `Stage updated to ${body.status}`, detail: 'Updated in Operations Hub', at: new Date().toISOString() });
    }

    if (body.routingQueue === 'general') {
      const hubWhatsapp = (siteContent && siteContent.contact && siteContent.contact.whatsapp) || '0204473577';
      order.routingQueue = 'general';
      order.assignedAgent = { id: 'general', name: 'General Operations Queue', phone: hubWhatsapp };
    } else if (body.assignedAgentName || body.assignedAgentId) {
      const lookup = body.assignedAgentId ? agents.find(a => a.id === body.assignedAgentId) : null;
      order.routingQueue = 'agent';
      order.assignedAgent = {
        id: (lookup && lookup.id) || body.assignedAgentId || 'agent-manual',
        name: (lookup && lookup.name) || String(body.assignedAgentName || '').trim(),
        phone: (lookup && lookup.phone) || String(body.assignedAgentPhone || '').trim()
      };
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
    appendOrderJournalSync({ op: 'update', ts: order.updatedAt, order });
    await persistOrders();
    sendJson(res, 200, { ok: true, order });
    return;
  }

  // DELETE /api/orders/:id
  if (method === 'DELETE' && orderPatchMatch) {
    if (!requireAdmin(req, res)) return;
    const idx = orders.findIndex(o => o.id === orderPatchMatch[1]);
    if (idx === -1) { sendJson(res, 404, { ok: false, error: 'Order not found' }); return; }
    const removedId = orders[idx].id;
    orders.splice(idx, 1);
    appendOrderJournalSync({ op: 'delete', ts: new Date().toISOString(), id: removedId });
    await persistOrders();
    sendJson(res, 200, { ok: true });
    return;
  }

  // Field Agents Registry Endpoints (Admin)
  if (method === 'GET' && pathname === '/api/admin/agents') {
    if (!requireAdmin(req, res)) return;
    sendJson(res, 200, { ok: true, agents });
    return;
  }

  if (method === 'POST' && pathname === '/api/admin/agents') {
    if (!requireAdmin(req, res)) return;
    const body = await readBody(req);
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();
    const market = String(body.market || 'All Markets').trim();
    if (!name || !phone) {
      sendJson(res, 400, { ok: false, error: 'Agent name and phone number are required' });
      return;
    }
    const rawCode = String(body.code || '').trim().toUpperCase().replace(/[^A-Z0-9\-]/g, '');
    const newAgent = {
      id: 'agt-' + crypto.randomBytes(4).toString('hex'),
      code: rawCode || makeAgentCode(name, market),
      name,
      phone,
      pin: String(body.pin || '1234').trim() || '1234',
      market,
      role: String(body.role || 'Field & Pickup Agent').trim(),
      active: true,
      createdAt: new Date().toISOString()
    };
    agents.push(newAgent);
    await persistAgents();
    sendJson(res, 201, { ok: true, agent: newAgent, agents });
    return;
  }

  const agentMatch = pathname.match(/^\/api\/admin\/agents\/([a-zA-Z0-9_\-]+)$/);
  if (method === 'DELETE' && agentMatch) {
    if (!requireAdmin(req, res)) return;
    const idx = agents.findIndex(a => a.id === agentMatch[1]);
    if (idx === -1) { sendJson(res, 404, { ok: false, error: 'Agent not found' }); return; }
    agents.splice(idx, 1);
    await persistAgents();
    sendJson(res, 200, { ok: true, agents });
    return;
  }

  // ==========================================
  // DEDICATED FIELD & PICKUP AGENT PORTAL API (/agent)
  // ==========================================

  if (method === 'POST' && pathname === '/api/agent/login') {
    const body = await readBody(req);
    const rawIdentifier = String(body.phone || body.identifier || '').trim();
    const inputPhone = normalizePhoneDigits(rawIdentifier);
    const inputCode = rawIdentifier.toUpperCase();
    const inputPin = String(body.pin || '').trim();
    if (!rawIdentifier || !inputPin) {
      sendJson(res, 400, { ok: false, error: 'Enter your phone number (or Agent Code) and 4-digit PIN.' });
      return;
    }
    const agent = agents.find(a =>
      a.active !== false &&
      (normalizePhoneDigits(a.phone) === inputPhone || String(a.code || '').toUpperCase() === inputCode) &&
      String(a.pin || '1234').trim() === inputPin
    );
    if (!agent) {
      sendJson(res, 401, { ok: false, error: 'Invalid phone/code or PIN. Contact Operations Admin for your Agent PIN.' });
      return;
    }
    const token = issueAgentToken(agent.id);
    sendJson(res, 200, {
      ok: true,
      token,
      agent: { id: agent.id, code: agent.code || '', name: agent.name, phone: agent.phone, market: agent.market, role: agent.role || 'Field & Pickup Agent' }
    });
    return;
  }

  if (method === 'POST' && pathname === '/api/agent/logout') {
    const header = req.headers['authorization'] || '';
    if (header.startsWith('Bearer ')) activeAgentTokens.delete(header.slice(7));
    sendJson(res, 200, { ok: true });
    return;
  }

  if (method === 'GET' && pathname === '/api/agent/me') {
    const agent = requireAgent(req, res);
    if (!agent) return;
    sendJson(res, 200, {
      ok: true,
      agent: { id: agent.id, code: agent.code || '', name: agent.name, phone: agent.phone, market: agent.market, role: agent.role || 'Field & Pickup Agent' }
    });
    return;
  }

  // ==========================================
  // BRANDING & PACKAGING STORE STAFF API
  // ==========================================
  if (method === 'POST' && pathname === '/api/packaging/login') {
    const body = await readBody(req);
    const rawIdentifier = String(body.phone || body.identifier || '').trim();
    const inputPhone = normalizePhoneDigits(rawIdentifier);
    const inputCode = rawIdentifier.toUpperCase();
    const inputPin = String(body.pin || '').trim();
    if (!rawIdentifier || !inputPin) {
      sendJson(res, 400, { ok: false, error: 'Enter your Packaging Store Staff Phone/Code and PIN.' });
      return;
    }
    const staff = agents.find(a =>
      a.active !== false &&
      String(a.role || '').toLowerCase().includes('packaging') &&
      (normalizePhoneDigits(a.phone) === inputPhone || String(a.code || '').toUpperCase() === inputCode) &&
      String(a.pin || '1234').trim() === inputPin
    );
    if (!staff) {
      sendJson(res, 401, { ok: false, error: 'Invalid Packaging Store credentials. Default desk: PKG-HUB01 / PIN 1234.' });
      return;
    }
    const token = issueAgentToken(staff.id);
    sendJson(res, 200, {
      ok: true,
      token,
      staff: { id: staff.id, code: staff.code || '', name: staff.name, phone: staff.phone, market: staff.market, role: staff.role }
    });
    return;
  }

  if (method === 'GET' && pathname === '/api/packaging/orders') {
    const staff = requireAgent(req, res);
    if (!staff) return;
    if (!String(staff.role || '').toLowerCase().includes('packaging')) {
      sendJson(res, 403, { ok: false, error: 'Packaging Store Staff role required.' });
      return;
    }
    const list = orders.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const stats = {
      incomingFromAgents: list.filter(o => ['runner-assigned', 'picked-at-stall'].includes(o.status)).length,
      readyForPacking: list.filter(o => o.status === 'picked-at-stall').length,
      packagedReadyForRider: list.filter(o => o.status === 'at-hub-packaged').length,
      outForDelivery: list.filter(o => o.status === 'out-for-delivery').length,
      delivered: list.filter(o => o.status === 'delivered').length
    };
    sendJson(res, 200, { ok: true, orders: list, stats, staff: { id: staff.id, name: staff.name, code: staff.code, market: staff.market } });
    return;
  }

  const pkgActionMatch = pathname.match(/^\/api\/packaging\/orders\/(ord_[a-f0-9]+)\/action$/);
  if (method === 'POST' && pkgActionMatch) {
    const staff = requireAgent(req, res);
    if (!staff) return;
    if (!String(staff.role || '').toLowerCase().includes('packaging')) {
      sendJson(res, 403, { ok: false, error: 'Packaging Store Staff role required.' });
      return;
    }
    const body = await readBody(req);
    const order = orders.find(o => o.id === pkgActionMatch[1]);
    if (!order) { sendJson(res, 404, { ok: false, error: 'Order not found' }); return; }

    const action = String(body.action || '').trim();
    const nowIso = new Date().toISOString();
    const toIntlWa = (ph) => {
      const d = String(ph || '').replace(/\D/g, '');
      if (!d) return '';
      if (d.startsWith('233')) return d;
      if (d.startsWith('0')) return '233' + d.slice(1);
      return '233' + d;
    };
    const custWa = toIntlWa(order.customer?.phone);
    let label = '';
    let detail = '';
    let whatsappUrl = '';
    let riderWhatsAppUrl = '';
    let riderDeliveryUrl = '';

    if (action === 'at-hub-packaged') {
      order.status = 'at-hub-packaged';
      label = 'Received, Inspected & Branded at Packaging Store';
      detail = `Verified & sealed by ${staff.name} (${staff.market || 'Packaging Store'})`;
      const msg = `Hello ${order.customer?.name || 'Customer'}! Your Ghana Local Markets order *${order.reference}* has arrived at our *Branding & Packaging Store*, been inspected, and is now sealed for dispatch!`;
      whatsappUrl = custWa ? `https://wa.me/${custWa}?text=${encodeURIComponent(msg)}` : '';
    } else if (action === 'out-for-delivery') {
      const riderName = String(body.riderName || order.rider?.name || 'Hub Dispatch Rider').trim();
      const riderPhone = String(body.riderPhone || order.rider?.phone || '0547652091').trim();
      if (!order.riderDeliveryToken) order.riderDeliveryToken = 'rdr_' + crypto.randomBytes(10).toString('hex');
      if (!order.deliveryPin) order.deliveryPin = String(crypto.randomInt(1000, 9999));
      const hostHeader = req.headers['x-forwarded-host'] || req.headers.host || 'ghanalocalmarkets.com';
      const protoHeader = req.headers['x-forwarded-proto'] || (String(hostHeader).includes('localhost') || String(hostHeader).includes('127.0.0.1') ? 'http' : 'https');
      riderDeliveryUrl = `${protoHeader}://${hostHeader}/deliver/${order.riderDeliveryToken}`;

      order.status = 'out-for-delivery';
      order.rider = { name: riderName, phone: riderPhone, dispatchedAt: nowIso, deliveredAt: null, deliveryLink: riderDeliveryUrl };
      label = 'Handed Over to Delivery Rider';
      detail = `Dispatched from Packaging Store by ${staff.name} to Rider ${riderName} (${riderPhone})`;
      const msg = `Hello ${order.customer?.name || 'Customer'}! Your order *${order.reference}* is now *OUT FOR DELIVERY* 🚚\n• Rider: ${riderName} (${riderPhone})\n• Drop-off: ${order.customer?.city || ''} — ${order.customer?.address || ''}\n• Total: GH₵ ${Number(order.totalAmount || 0).toFixed(2)}\n• *Your 4-Digit Delivery PIN:* ${order.deliveryPin} (share with rider upon handover)`;
      whatsappUrl = custWa ? `https://wa.me/${custWa}?text=${encodeURIComponent(msg)}` : '';

      const riderWa = toIntlWa(riderPhone);
      const riderMsg = `*DELIVERY JOB — GHANA LOCAL MARKETS*\n• Order Ref: ${order.reference}\n• Customer: ${order.customer?.name || ''} (${order.customer?.phone || ''})\n• Location: ${order.customer?.city || ''} — ${order.customer?.address || ''}${order.deliveryMapUrl ? `\n• Map Pin: ${order.deliveryMapUrl}` : ''}\n• Packaging: ${order.packagingLabel || 'Branded Box'}\n• Payment: ${order.paymentMethod || ''} (GH₵ ${Number(order.totalAmount || 0).toFixed(2)})\n\n*Tap to confirm delivery when handed over:*\n${riderDeliveryUrl}`;
      riderWhatsAppUrl = riderWa ? `https://wa.me/${riderWa}?text=${encodeURIComponent(riderMsg)}` : '';
    } else if (action === 'delivered') {
      order.status = 'delivered';
      if (order.rider) order.rider.deliveredAt = nowIso;
      if (order.payoutStatus === 'pending') order.payoutStatus = 'due';
      label = 'Confirmed Delivered to Customer';
      detail = `Closed by ${staff.name}`;
      const msg = `Thank you for shopping with *Ghana Local Markets*! 🎉 Your order *${order.reference}* is confirmed *DELIVERED*.`;
      whatsappUrl = custWa ? `https://wa.me/${custWa}?text=${encodeURIComponent(msg)}` : '';
    } else {
      sendJson(res, 400, { ok: false, error: 'Unsupported packaging store action' });
      return;
    }

    if (!Array.isArray(order.workflowLog)) order.workflowLog = [];
    order.workflowLog.push({ stage: order.status, label, detail, at: nowIso });
    order.updatedAt = nowIso;
    appendOrderJournalSync({ op: 'update', ts: nowIso, order });
    await persistOrders();
    forwardOrderWebhook(order);

    sendJson(res, 200, { ok: true, order, label, whatsappUrl, riderWhatsAppUrl, riderDeliveryUrl });
    return;
  }

  // ==========================================
  // ZERO-LOGIN 1-TAP RIDER DELIVERY CONFIRMATION API
  // ==========================================
  const deliverApiMatch = pathname.match(/^\/api\/deliver\/(rdr_[a-f0-9]+)$/);
  if (method === 'POST' && deliverApiMatch) {
    const tokenVal = deliverApiMatch[1];
    const order = orders.find(o => o.riderDeliveryToken === tokenVal);
    if (!order) { sendJson(res, 404, { ok: false, error: 'Delivery link not found or expired.' }); return; }
    if (order.status === 'delivered') {
      sendJson(res, 200, { ok: true, alreadyDelivered: true, reference: order.reference });
      return;
    }
    const body = await readBody(req);
    const enteredPin = String(body.pin || '').trim();
    const bypassNote = String(body.note || '').trim();
    if (order.deliveryPin && enteredPin && enteredPin !== String(order.deliveryPin)) {
      sendJson(res, 400, { ok: false, error: 'Incorrect 4-digit customer Delivery PIN. Please double-check with the buyer or enter a handover note.' });
      return;
    }
    if (order.deliveryPin && !enteredPin && !bypassNote) {
      sendJson(res, 400, { ok: false, error: 'Enter the customer\'s 4-digit Delivery PIN (or add a handover note if received by security/reception).' });
      return;
    }
    const nowIso = new Date().toISOString();
    order.status = 'delivered';
    if (!order.rider) order.rider = {};
    order.rider.deliveredAt = nowIso;
    order.rider.confirmedWithPin = Boolean(enteredPin && enteredPin === String(order.deliveryPin));
    if (order.payoutStatus === 'pending') order.payoutStatus = 'due';
    if (!Array.isArray(order.workflowLog)) order.workflowLog = [];
    order.workflowLog.push({
      stage: 'delivered',
      label: order.rider.confirmedWithPin ? 'Confirmed Delivered by Rider (Customer PIN Verified ✓)' : 'Confirmed Delivered by Rider',
      detail: bypassNote ? `Handover note: ${bypassNote}` : `Closed automatically by rider ${order.rider.name || ''}`,
      at: nowIso
    });
    order.updatedAt = nowIso;
    appendOrderJournalSync({ op: 'update', ts: nowIso, order });
    await persistOrders();
    forwardOrderWebhook(order);
    sendJson(res, 200, { ok: true, reference: order.reference, status: order.status, payoutStatus: order.payoutStatus });
    return;
  }

  if (method === 'GET' && pathname === '/api/agent/orders') {
    const agent = requireAgent(req, res);
    if (!agent) return;
    const hubWhatsapp = (siteContent && siteContent.contact && siteContent.contact.whatsapp) || '0204473577';
    const sorted = orders.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const myOrders = sorted.filter(o =>
      (o.assignedAgent && o.assignedAgent.id === agent.id) ||
      (Array.isArray(o.involvedAgents) && o.involvedAgents.some(a => a.id === agent.id))
    );
    const generalOrders = sorted.filter(o =>
      (o.routingQueue || 'general') === 'general' &&
      !['delivered', 'cancelled'].includes(o.status)
    );
    const myStallsCount = vendors.filter(v => v.registeredByAgent && v.registeredByAgent.id === agent.id).length;

    sendJson(res, 200, {
      ok: true,
      hubWhatsapp,
      myOrders,
      generalOrders,
      stats: {
        assignedCount: myOrders.length,
        activePickups: myOrders.filter(o => ['pending', 'stall-notified', 'runner-assigned', 'picked-at-stall'].includes(o.status)).length,
        deliveredToHub: myOrders.filter(o => ['at-hub-packaged', 'out-for-delivery', 'delivered'].includes(o.status)).length,
        generalAvailable: generalOrders.length,
        myStallsCount
      }
    });
    return;
  }

  const agentClaimMatch = pathname.match(/^\/api\/agent\/orders\/(ord_[a-f0-9]+)\/claim$/);
  if (method === 'POST' && agentClaimMatch) {
    const agent = requireAgent(req, res);
    if (!agent) return;
    const order = orders.find(o => o.id === agentClaimMatch[1]);
    if (!order) { sendJson(res, 404, { ok: false, error: 'Order not found' }); return; }
    if ((order.routingQueue || 'general') === 'agent' && order.assignedAgent && order.assignedAgent.id !== agent.id) {
      sendJson(res, 409, { ok: false, error: `Already claimed by ${order.assignedAgent.name}` });
      return;
    }

    const nowIso = new Date().toISOString();
    order.routingQueue = 'agent';
    order.assignedAgent = { id: agent.id, name: agent.name, phone: agent.phone };
    order.runner = {
      name: agent.name,
      phone: agent.phone,
      assignedAt: nowIso,
      collectedAt: order.runner?.collectedAt || null
    };
    if (!Array.isArray(order.workflowLog)) order.workflowLog = [];
    order.workflowLog.push({
      stage: order.status,
      label: `Claimed by Field Agent: ${agent.name}`,
      detail: `Claimed from General Queue via Agent Portal (${agent.phone})`,
      at: nowIso
    });
    order.updatedAt = nowIso;
    appendOrderJournalSync({ op: 'update', ts: nowIso, order });
    await persistOrders();
    sendJson(res, 200, { ok: true, order });
    return;
  }

  const agentProgressMatch = pathname.match(/^\/api\/agent\/orders\/(ord_[a-f0-9]+)\/progress$/);
  if (method === 'POST' && agentProgressMatch) {
    const agent = requireAgent(req, res);
    if (!agent) return;
    const body = await readBody(req);
    const order = orders.find(o => o.id === agentProgressMatch[1]);
    if (!order) { sendJson(res, 404, { ok: false, error: 'Order not found' }); return; }

    const allowedAgentStages = ['stall-notified', 'runner-assigned', 'picked-at-stall', 'at-hub-packaged'];
    const targetStage = String(body.stage || '').trim();
    if (!allowedAgentStages.includes(targetStage)) {
      sendJson(res, 400, { ok: false, error: 'Invalid agent pickup stage' });
      return;
    }

    const nowIso = new Date().toISOString();
    order.status = targetStage;
    order.routingQueue = 'agent';
    if (!order.assignedAgent || order.assignedAgent.id === 'general') {
      order.assignedAgent = { id: agent.id, name: agent.name, phone: agent.phone };
    }
    order.runner = {
      name: agent.name,
      phone: agent.phone,
      assignedAt: order.runner?.assignedAt || nowIso,
      collectedAt: targetStage === 'picked-at-stall' ? nowIso : (order.runner?.collectedAt || null)
    };

    const toIntlWa = (ph) => {
      const d = String(ph || '').replace(/\D/g, '');
      if (!d) return '';
      if (d.startsWith('233')) return d;
      if (d.startsWith('0')) return '233' + d.slice(1);
      return '233' + d;
    };
    const hubWhatsapp = (siteContent && siteContent.contact && siteContent.contact.whatsapp) || '0204473577';
    const itemsList = (order.items || []).map((it, i) => `${i + 1}. ${it.quantity}x ${it.product} (${it.market} — ${it.stall}, Seller: ${it.vendorName})`).join('\n');

    let label = targetStage;
    let detail = '';
    let whatsappUrl = '';
    let whatsappLabel = '';

    if (targetStage === 'stall-notified') {
      label = 'Stall notified by Field Agent to prepare items';
      const first = (order.items || [])[0] || {};
      detail = `${agent.name} alerted ${first.vendorName || 'Stall'} to prepare order`;
      const stallWa = toIntlWa(first.vendorPhone || hubWhatsapp);
      const msg = `*PREPARE ORDER [${order.reference}]*\nHello ${first.contactPerson || first.vendorName || 'Trader'}, this is *${agent.name}* (Ghana Local Markets Agent). Please prepare:\n\n${itemsList}\n\nI am coming to your stall shortly to collect for our Packaging Store.`;
      whatsappUrl = stallWa ? `https://wa.me/${stallWa}?text=${encodeURIComponent(msg)}` : '';
      whatsappLabel = `Notify Stall (${first.vendorName || 'Seller'}) on WhatsApp`;
    } else if (targetStage === 'runner-assigned') {
      label = 'Field Agent heading to stall for pickup';
      detail = `${agent.name} is on the way to collect items`;
    } else if (targetStage === 'picked-at-stall') {
      label = 'Items collected from stall — heading to Packaging Store';
      detail = `Picked up by ${agent.name} (${agent.phone})`;
    } else if (targetStage === 'at-hub-packaged') {
      label = 'Delivered to Packaging Store / Delivery Hub';
      detail = `Handed over to Packaging Hub by ${agent.name} for final packing & rider dispatch`;
      const hubWa = toIntlWa(hubWhatsapp);
      const msg = `*PACKAGING HUB HANDOVER [${order.reference}]*\nHello Operations Hub, Field Agent *${agent.name}* has delivered all picked items to the Packaging Store:\n\n${itemsList}\n\nCustomer: ${order.customer?.name || ''} (${order.customer?.phone || ''})\nDestination: ${order.customer?.city || ''} — ${order.customer?.address || ''}\nReady for packaging & rider dispatch!`;
      whatsappUrl = hubWa ? `https://wa.me/${hubWa}?text=${encodeURIComponent(msg)}` : '';
      whatsappLabel = 'Notify Packaging Hub on WhatsApp';
    }

    if (!Array.isArray(order.workflowLog)) order.workflowLog = [];
    order.workflowLog.push({ stage: targetStage, label, detail, at: nowIso });
    order.updatedAt = nowIso;
    appendOrderJournalSync({ op: 'update', ts: nowIso, order });
    await persistOrders();
    forwardOrderWebhook(order);

    sendJson(res, 200, { ok: true, order, label, whatsappUrl, whatsappLabel });
    return;
  }

  if (method === 'GET' && pathname === '/api/agent/stalls') {
    const agent = requireAgent(req, res);
    if (!agent) return;
    const myStalls = vendors.filter(v => v.registeredByAgent && v.registeredByAgent.id === agent.id);
    const agentCodeUpper = String(agent.code || '').trim().toUpperCase();
    const myReferrals = submissions
      .filter(s => {
        const reg = s.registeredByAgent || s.data?.registeredByAgent;
        const entered = String(s.data?.agentCode || s.data?.agent_code || s.data?.agentCodeEntered || '').trim().toUpperCase();
        return (reg && reg.id === agent.id) || (agentCodeUpper && entered === agentCodeUpper);
      })
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
      .map(s => ({ ...s, view: flattenForDisplay(s) }));
    sendJson(res, 200, { ok: true, stalls: myStalls, referrals: myReferrals });
    return;
  }

  if (method === 'POST' && pathname === '/api/agent/upload') {
    const agent = requireAgent(req, res);
    if (!agent) return;
    const body = await readBody(req, 10 * 1024 * 1024);
    const { filename, data } = body;
    if (!data || typeof data !== 'string') {
      sendJson(res, 400, { ok: false, error: 'Missing image data' });
      return;
    }
    const base64Match = data.match(/^data:image\/(png|jpe?g|webp|gif);base64,(.+)$/i);
    if (!base64Match) {
      sendJson(res, 400, { ok: false, error: 'Invalid image format' });
      return;
    }
    const ext = base64Match[1].toLowerCase().replace('jpeg', 'jpg');
    const safeName = (filename || 'stall').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'stall';
    const outName = `agent_${safeName}_${Date.now()}.${ext}`;
    const outPath = path.join(UPLOADS_DIR, outName);
    fs.writeFileSync(outPath, Buffer.from(base64Match[2], 'base64'));
    sendJson(res, 201, { ok: true, url: `assets/images/uploads/${outName}` });
    return;
  }

  if (method === 'POST' && pathname === '/api/agent/stalls') {
    const agent = requireAgent(req, res);
    if (!agent) return;
    const body = await readBody(req, 2 * 1024 * 1024);
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();
    const product = String(body.product || '').trim();
    if (!name || !phone || !product) {
      sendJson(res, 400, { ok: false, error: 'Stall name, trader phone, and main product are required.' });
      return;
    }

    const marketKey = String(body.market || 'makola').toLowerCase();
    const marketNameMap = {
      makola: 'Makola Market (Accra)',
      kejetia: 'Kejetia Market (Kumasi)',
      kaneshie: 'Kaneshie Market Complex (Accra)',
      takoradi: 'Takoradi Market Circle (Takoradi)',
      tamale: 'Tamale Central Market (Tamale)',
      agbogbloshie: 'Agbogbloshie Market (Accra)',
      techiman: 'Techiman Central Market (Techiman)',
      kotokuraba: 'Kotokuraba Market (Cape Coast)',
      'night-market': '24 Hour Market (Available Anytime)'
    };
    const catNameMap = {
      fabric: 'Fabrics & Prints',
      produce: 'Fresh Produce',
      grain: 'Grains & Flour',
      craft: 'Traditional Crafts',
      spice: 'Spices & Seasoning',
      cosmetic: 'Cosmetics & Beauty',
      fish: 'Fish & Seafood',
      food: 'Foodstuffs & Meals'
    };
    const rawPrice = parseFloat(String(body.rawPrice || body.price || '0').replace(/[^\d.]/g, '')) || 0;
    const stallLoc = String(body.location || 'Main Market Alley').trim();
    const cleanPhone = phone.replace(/\D/g, '');
    const intlPhone = cleanPhone.startsWith('0') ? '233' + cleanPhone.slice(1) : (cleanPhone.startsWith('233') ? cleanPhone : '233' + cleanPhone);
    const mName = marketNameMap[marketKey] || 'Makola Market (Accra)';
    const waUrl = `https://wa.me/${intlPhone}?text=${encodeURIComponent(`Hello ${name}, I found your stall ${stallLoc} at ${mName} on Ghana Local Markets. I would like to order: ${product}.`)}`;
    const photoUrl = body.image || 'assets/images/products/produce_fresh_tomatoes.jpg';

    const newVendor = {
      id: `${marketKey.replace(/[^a-z0-9]/g, '')}-${crypto.randomInt(100, 999)}`,
      name,
      market: marketKey,
      marketName: mName,
      location: stallLoc,
      category: body.category || 'produce',
      categoryName: catNameMap[body.category] || 'Market Goods',
      product,
      price: `GH₵ ${rawPrice}`,
      rawPrice,
      unit: String(body.unit || 'per unit').trim(),
      phone,
      whatsappUrl: waUrl,
      rating: 5.0,
      reviews: 1,
      verified: true,
      isVerifiedBadge: d.verified_badge === 'yes' || d.verified_badge === true || d.isVerifiedBadge === true,
      boostTier: ['featured', 'vip-gold', 'diamond'].includes(String(d.boost_tier || d.boostTier || '').toLowerCase()) ? String(d.boost_tier || d.boostTier).toLowerCase() : 'none',
      isFeatured: ['featured', 'vip-gold', 'diamond'].includes(String(d.boost_tier || d.boostTier || '').toLowerCase()),
      isNightMarket: marketKey === 'night-market',
      logo: 'assets/images/logo.png',
      description: String(body.description || `Verified stall onboarded by Field Agent ${agent.name}.`).trim(),
      tags: [marketKey, body.category || 'produce', product.toLowerCase(), name.toLowerCase()],
      image: photoUrl,
      hours: marketKey === 'night-market' ? 'Open 24 Hours Daily (Available Anytime)' : (String(body.hours || 'Mon – Sat: 6:30 AM – 6:30 PM').trim()),
      contactPerson: String(body.contactPerson || name).trim(),
      altPhone: String(body.altPhone || '').trim(),
      registeredByAgent: { id: agent.id, name: agent.name, phone: agent.phone },
      paymentMethods: ['MTN Mobile Money', 'Telecel Cash', 'Cash at Stall'],
      deliveryOptions: 'Same-day courier within municipality • Packaging Hub dispatch',
      established: `Est. ${new Date().getFullYear()}`,
      catalog: [
        {
          name: product,
          price: `GH₵ ${rawPrice}`,
          unit: String(body.unit || 'per unit').trim(),
          image: photoUrl,
          status: 'In Stock • Agent Verified',
          orderUrl: waUrl
        }
      ]
    };

    vendors.unshift(newVendor);
    await persistVendors();

    // Also record in submissions audit trail
    const subRecord = {
      id: 'sub_' + crypto.randomBytes(8).toString('hex'),
      reference: makeReference('vendor'),
      type: 'vendor',
      status: 'approved',
      publishedVendorId: newVendor.id,
      registeredByAgent: { id: agent.id, name: agent.name, phone: agent.phone },
      data: {
        name,
        trader_name: name,
        market: mName,
        stall_number: stallLoc,
        product_category: product,
        phone,
        registeredByAgent: { id: agent.id, name: agent.name, phone: agent.phone }
      },
      createdAt: new Date().toISOString()
    };
    submissions.push(subRecord);
    await persist();

    sendJson(res, 201, { ok: true, vendor: newVendor, reference: subRecord.reference });
    return;
  }

  // ==========================================
  // IMAGE UPLOAD & REMOVE API
  // ==========================================
  if (method === 'POST' && pathname === '/api/admin/upload') {
    if (!requireAdmin(req, res)) return;
    const body = await readBody(req, 15 * 1024 * 1024); // Up to 15MB
    let { filename, data } = body;
    if (!data || typeof data !== 'string') {
      sendJson(res, 400, { ok: false, error: 'Missing image payload' });
      return;
    }

    let base64Content = data;
    let ext = '';
    const match = data.match(/^data:image\/([a-zA-Z0-9\+\-]+);base64,(.+)$/);
    if (match) {
      let mimeSub = match[1].toLowerCase();
      if (mimeSub === 'jpeg') ext = '.jpg';
      else if (mimeSub === 'svg+xml') ext = '.svg';
      else ext = '.' + mimeSub;
      base64Content = match[2];
    }

    if (!ext && filename) {
      ext = path.extname(filename).toLowerCase();
    }
    if (!ext) ext = '.jpg';

    const allowedExts = ['.jpg', '.jpeg', '.png', '.webp', '.svg', '.gif', '.avif', '.ico'];
    if (!allowedExts.includes(ext)) {
      sendJson(res, 400, { ok: false, error: 'Unsupported image format. Allowed: ' + allowedExts.join(', ') });
      return;
    }

    const buffer = Buffer.from(base64Content, 'base64');
    if (buffer.length > 12 * 1024 * 1024) {
      sendJson(res, 400, { ok: false, error: 'Image file size exceeds 12MB limit' });
      return;
    }

    const cleanBase = (filename || 'img').replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 30);
    const finalFilename = `upload_${Date.now()}_${crypto.randomBytes(3).toString('hex')}_${cleanBase}${ext}`;
    const targetPath = path.join(UPLOADS_DIR, finalFilename);

    fs.writeFileSync(targetPath, buffer);
    const relativeUrl = `assets/images/uploads/${finalFilename}`;

    sendJson(res, 201, {
      ok: true,
      url: relativeUrl,
      filename: finalFilename,
      size: buffer.length
    });
    return;
  }

  if (method === 'DELETE' && pathname === '/api/admin/images') {
    if (!requireAdmin(req, res)) return;
    const url = new URL(req.url, 'http://localhost');
    let imgPath = url.searchParams.get('path');
    if (!imgPath) {
      const body = await readBody(req);
      imgPath = body.path;
    }
    if (!imgPath || typeof imgPath !== 'string') {
      sendJson(res, 400, { ok: false, error: 'Missing image path' });
      return;
    }

    const norm = imgPath.replace(/\\/g, '/').replace(/^\/+/, '');
    if (!norm.startsWith('assets/images/uploads/')) {
      sendJson(res, 403, { ok: false, error: 'Only uploaded images in assets/images/uploads/ can be deleted' });
      return;
    }

    const fullPath = path.join(PUBLIC_DIR, norm);
    if (fs.existsSync(fullPath)) {
      try {
        fs.unlinkSync(fullPath);
        sendJson(res, 200, { ok: true, message: 'Image deleted from server' });
        return;
      } catch (e) {
        sendJson(res, 500, { ok: false, error: 'Failed to delete file: ' + e.message });
        return;
      }
    } else {
      sendJson(res, 200, { ok: true, message: 'Image was already removed' });
      return;
    }
  }

  // ==========================================
  // PLATFORM PRICING, FEES & NOTIFICATIONS SETTINGS API
  // ==========================================
  if (method === 'GET' && pathname === '/api/settings') {
    sendJson(res, 200, { ok: true, settings: getPublicSettings() });
    return;
  }

  if (method === 'GET' && pathname === '/api/admin/settings') {
    if (!requireAdmin(req, res)) return;
    sendJson(res, 200, { ok: true, settings: platformSettings || DEFAULT_PLATFORM_SETTINGS });
    return;
  }

  if ((method === 'POST' || method === 'PUT') && pathname === '/api/admin/settings') {
    if (!requireAdmin(req, res)) return;
    const body = await readBody(req, 512 * 1024);
    const prev = platformSettings || DEFAULT_PLATFORM_SETTINGS;
    platformSettings = mergeSettings({
      ...prev,
      ...body,
      deliveryRates: { ...(prev.deliveryRates || {}), ...(body.deliveryRates || {}) },
      boostTiers: { ...(prev.boostTiers || {}), ...(body.boostTiers || {}) },
      notifications: { ...(prev.notifications || {}), ...(body.notifications || {}) },
      ai: { ...(prev.ai || {}), ...(body.ai || {}) },
      packagingTypes: Array.isArray(body.packagingTypes) && body.packagingTypes.length ? body.packagingTypes : prev.packagingTypes
    });
    platformSettings.updatedAt = new Date().toISOString();
    await persistSettings();
    sendJson(res, 200, { ok: true, settings: platformSettings, publicSettings: getPublicSettings() });
    return;
  }

    // Save new Market List Concierge Run ("Send Your Market List — We Shop For You")
    if (method === 'POST' && pathname === '/api/market-runs') {
      const body = await readBody(req, 128 * 1024);
      const customerName = String(body.customerName || '').trim();
      const customerPhone = String(body.customerPhone || '').trim();
      const marketListText = String(body.marketList || '').trim();
      if (!customerName || !customerPhone || !marketListText) {
        sendJson(res, 400, { ok: false, error: 'Name, phone, and market list are required.' });
        return;
      }
      const s = platformSettings || DEFAULT_PLATFORM_SETTINGS;
      const estimatedBudget = Math.max(20, Number(body.estimatedBudget) || 150);
      const marketName = String(body.market || 'Makola Market').trim();
      const marketRunFee = Number(s.marketRunFee != null ? s.marketRunFee : 20);
      const escrowProtectionPct = Number(s.escrowProtectionPct != null ? s.escrowProtectionPct : 1.5);
      const escrowProtectionFee = roundMoney(estimatedBudget * escrowProtectionPct / 100);
      const hasPerishable = /(fish|tilapia|meat|tomato|pepper|onion|plantain|yam|fresh|vegetable|fruit|kontomire|okro)/i.test(marketListText);
      const pkgTypeId = hasPerishable ? 'cold' : 'medium';
      const pkgDef = (s.packagingTypes || []).find(p => p.id === pkgTypeId) || { id: 'medium', name: 'Medium Branded Box', price: 10, transport: 'motorbike' };
      const deliveryFee = roundMoney(Number(body.deliveryFee) || 25);
      const totalAmount = roundMoney(estimatedBudget + marketRunFee + escrowProtectionFee + Number(pkgDef.price || 10) + deliveryFee);

      const reference = `RUN-${Date.now().toString().slice(-6)}${crypto.randomInt(10, 99)}`;
      const teamSyncCode = `GLM-${crypto.randomInt(1000, 9999)}`;
      const deliveryPin = String(crypto.randomInt(1000, 9999));
      const riderDeliveryToken = 'rdr_' + crypto.randomBytes(10).toString('hex');
      const nowIso = new Date().toISOString();

      const orderRecord = {
        id: 'ord_' + crypto.randomBytes(8).toString('hex'),
        reference,
        teamSyncCode,
        channel: 'market-list-run',
        status: 'runner-assigned',
        deliveryPin,
        riderDeliveryToken,
        routingQueue: 'general',
        assignedAgent: { id: 'general', name: 'Personal Market Runner Desk', phone: (siteContent && siteContent.contact && siteContent.contact.whatsapp) || '0204473577' },
        involvedAgents: [],
        customer: {
          name: customerName,
          phone: customerPhone,
          city: String(body.deliveryCity || 'Accra').trim(),
          address: String(body.deliveryAddress || '').trim(),
          notes: marketListText
        },
        items: [{
          vendorId: 'concierge-run',
          vendorName: `${marketName} Multi-Stall Concierge`,
          vendorPhone: (siteContent && siteContent.contact && siteContent.contact.whatsapp) || '0204473577',
          market: marketName,
          stall: 'Multi-Stall Personal Shopper',
          product: `Market List Run: ${marketListText.slice(0, 120)}`,
          unit: 'Concierge List',
          selectedUnit: 'Personal Market Run',
          isPerishable: hasPerishable,
          price: estimatedBudget,
          quantity: 1,
          lineTotal: estimatedBudget
        }],
        subtotal: estimatedBudget,
        buyerServiceChargePct: 0,
        buyerServiceCharge: marketRunFee,
        marketRunFee,
        escrowProtectionPct,
        escrowProtectionFee,
        packagingType: pkgDef.id,
        packagingLabel: pkgDef.name,
        packagingFee: Number(pkgDef.price || 10),
        deliveryOption: pkgDef.transport || 'motorbike',
        deliveryOptionLabel: 'Same-Day Market Runner',
        deliverySpeed: 'Same-Day Express',
        deliveryFee,
        totalAmount,
        sellerFeeMode: 'flat',
        sellerFlatFee: Number(s.sellerFlatFee || 5),
        sellerCommissionAmount: Number(s.sellerFlatFee || 5),
        sellerNetPayout: roundMoney(Math.max(0, estimatedBudget - Number(s.sellerFlatFee || 5))),
        payoutTiming: s.sellerPayoutTiming || 'at-pickup',
        payoutStatus: 'pending',
        paymentMethod: String(body.paymentMethod || 'Mobile Money (Escrow)').trim(),
        paymentStatus: 'awaiting-confirmation',
        notificationLog: [],
        history: [{ status: 'runner-assigned', note: `Market List Concierge Run (${teamSyncCode}) submitted — GH₵ ${marketRunFee} shopper fee.`, at: nowIso }],
        createdAt: nowIso,
        updatedAt: nowIso
      };

      orders.unshift(orderRecord);
      appendOrderJournalSync({ op: 'create', ts: nowIso, order: orderRecord });
      await persistOrders();
      dispatchOrderNotifications(orderRecord, 'market_run.created').catch(() => {});
      sendJson(res, 201, { ok: true, order: orderRecord });
      return;
    }

    // Save new B2B / Chop Bar / Restaurant & Diaspora Bulk Order
    if (method === 'POST' && pathname === '/api/b2b-orders') {
      const body = await readBody(req, 128 * 1024);
      const businessName = String(body.businessName || '').trim();
      const contactPhone = String(body.contactPhone || '').trim();
      const itemsText = String(body.itemsText || '').trim();
      if (!businessName || !contactPhone || !itemsText) {
        sendJson(res, 400, { ok: false, error: 'Business/buyer name, phone, and bulk items list are required.' });
        return;
      }
      const s = platformSettings || DEFAULT_PLATFORM_SETTINGS;
      const estimatedBudget = Math.max(200, Number(body.estimatedBudget) || 1500);
      const b2bMarkupPct = Number(s.b2bMarkupPct != null ? s.b2bMarkupPct : 6);
      const b2bMarkupAmount = roundMoney(estimatedBudget * b2bMarkupPct / 100);
      const buyerType = String(body.buyerType || 'chop-bar').trim();
      const frequency = String(body.frequency || 'weekly').trim();
      const pkgDef = (s.packagingTypes || []).find(p => p.id === 'large') || { id: 'large', name: 'Large / Bulk Box or Crate', price: 20, transport: 'car' };
      const deliveryFee = roundMoney(Number(body.deliveryFee) || (buyerType === 'diaspora-uk-us' ? 180 : 65));
      const totalAmount = roundMoney(estimatedBudget + b2bMarkupAmount + Number(pkgDef.price || 20) + deliveryFee);

      const reference = `B2B-${Date.now().toString().slice(-6)}${crypto.randomInt(10, 99)}`;
      const teamSyncCode = `GLM-${crypto.randomInt(1000, 9999)}`;
      const deliveryPin = String(crypto.randomInt(1000, 9999));
      const riderDeliveryToken = 'rdr_' + crypto.randomBytes(10).toString('hex');
      const nowIso = new Date().toISOString();

      const orderRecord = {
        id: 'ord_' + crypto.randomBytes(8).toString('hex'),
        reference,
        teamSyncCode,
        channel: 'b2b-bulk',
        b2bMeta: { buyerType, frequency, market: String(body.market || 'Makola / Techiman Wholesale').trim() },
        status: 'runner-assigned',
        deliveryPin,
        riderDeliveryToken,
        routingQueue: 'general',
        assignedAgent: { id: 'general', name: 'B2B Wholesale & Diaspora Desk', phone: (siteContent && siteContent.contact && siteContent.contact.whatsapp) || '0204473577' },
        involvedAgents: [],
        customer: {
          name: businessName,
          phone: contactPhone,
          city: String(body.deliveryCity || 'Accra').trim(),
          address: String(body.deliveryAddress || '').trim(),
          notes: `[${buyerType} | ${frequency}] ${itemsText}`
        },
        items: [{
          vendorId: 'b2b-wholesale',
          vendorName: `${String(body.market || 'Wholesale Hub').trim()} Aggregation`,
          vendorPhone: (siteContent && siteContent.contact && siteContent.contact.whatsapp) || '0204473577',
          market: String(body.market || 'Makola / Techiman Wholesale').trim(),
          stall: 'B2B Wholesale Desk',
          product: `B2B Bulk (${frequency}): ${itemsText.slice(0, 120)}`,
          unit: 'Bulk Sacks / Crates',
          selectedUnit: 'Bulk Wholesale',
          weightKg: 35,
          isPerishable: true,
          price: estimatedBudget,
          quantity: 1,
          lineTotal: estimatedBudget
        }],
        subtotal: estimatedBudget,
        buyerServiceChargePct: b2bMarkupPct,
        buyerServiceCharge: b2bMarkupAmount,
        packagingType: pkgDef.id,
        packagingLabel: pkgDef.name,
        packagingFee: Number(pkgDef.price || 20),
        deliveryOption: 'car',
        deliveryOptionLabel: buyerType === 'diaspora-uk-us' ? 'Diaspora Export / DHL Packaging' : 'Car / Van Bulk Delivery',
        deliverySpeed: frequency,
        deliveryFee,
        totalAmount,
        sellerFeeMode: 'percent',
        sellerCommissionPct: b2bMarkupPct,
        sellerCommissionAmount: b2bMarkupAmount,
        sellerNetPayout: estimatedBudget,
        payoutTiming: s.sellerPayoutTiming || 'at-pickup',
        payoutStatus: 'pending',
        paymentMethod: String(body.paymentMethod || 'Invoice / Bank / MoMo').trim(),
        paymentStatus: 'awaiting-confirmation',
        notificationLog: [],
        history: [{ status: 'runner-assigned', note: `B2B Bulk Order (${buyerType}, ${frequency}, ${teamSyncCode}) created — ${b2bMarkupPct}% aggregation margin.`, at: nowIso }],
        createdAt: nowIso,
        updatedAt: nowIso
      };

      orders.unshift(orderRecord);
      appendOrderJournalSync({ op: 'create', ts: nowIso, order: orderRecord });
      await persistOrders();
      dispatchOrderNotifications(orderRecord, 'b2b_order.created').catch(() => {});
      sendJson(res, 201, { ok: true, order: orderRecord });
      return;
    }

  // ==========================================
  // AI SHOPPING CHATBOT & EVOLUTION API WHATSAPP WEBHOOK
  // ==========================================
  if (method === 'POST' && pathname === '/api/chat') {
    const body = await readBody(req, 128 * 1024);
    const message = String(body.message || '').trim();
    if (!message) {
      sendJson(res, 400, { ok: false, error: 'Please type a message.' });
      return;
    }
    const result = await generateShoppingAssistantReply(message, body.history);
    const s = platformSettings || DEFAULT_PLATFORM_SETTINGS;
    const cfg = s.notifications || {};
    const hubWa = toGhanaIntlPhone((siteContent && siteContent.contact && siteContent.contact.whatsapp) || '0204473577');
    const waText = `Hello Ghana Local Markets! I was chatting with your AI assistant about: "${message}". Please help me complete my order.`;
    const whatsappContinueUrl = `https://wa.me/${hubWa}?text=${encodeURIComponent(waText)}`;

    // Optional: if buyer entered their WhatsApp number & Evolution API is active, push the reply straight to their WhatsApp!
    let pushedToWhatsapp = false;
    if (body.customerPhone && cfg.evolutionEnabled) {
      const evoPush = await sendViaEvolutionApi(body.customerPhone, `${result.reply}\n\nShop live: https://ghanalocalmarkets.com`, cfg);
      pushedToWhatsapp = Boolean(evoPush && evoPush.status === 'sent');
    }

    sendJson(res, 200, {
      ok: true,
      reply: result.reply,
      products: result.products || [],
      engine: result.engine,
      whatsappContinueUrl,
      pushedToWhatsapp
    });
    return;
  }

  // Inbound Evolution API Webhook (receives customer WhatsApp messages & auto-replies via Evolution API)
  if (method === 'POST' && pathname === '/api/webhooks/evolution') {
    const body = await readBody(req, 256 * 1024);
    const s = platformSettings || DEFAULT_PLATFORM_SETTINGS;
    const cfg = s.notifications || {};

    const eventName = String(body.event || '').toLowerCase();
    const data = body.data || {};
    const key = data.key || {};
    const remoteJid = String(key.remoteJid || body.sender || '');

    // Ignore our own outbound messages & group chats to prevent reply loops
    if (key.fromMe === true || !remoteJid || remoteJid.endsWith('@g.us') || remoteJid.includes('status@broadcast')) {
      sendJson(res, 200, { ok: true, ignored: true });
      return;
    }
    if (eventName && !eventName.includes('messages.upsert') && !eventName.includes('message')) {
      sendJson(res, 200, { ok: true, ignored: true, event: eventName });
      return;
    }

    const msgObj = data.message || {};
    const text = String(
      msgObj.conversation ||
      msgObj.extendedTextMessage?.text ||
      msgObj.imageMessage?.caption ||
      body.text ||
      ''
    ).trim();
    if (!text) {
      sendJson(res, 200, { ok: true, ignored: true, reason: 'no-text' });
      return;
    }

    const senderPhone = remoteJid.split('@')[0].replace(/\D/g, '');
    if (!cfg.evolutionAutoReply) {
      sendJson(res, 200, { ok: true, autoReplyDisabled: true });
      return;
    }

    const aiRes = await generateShoppingAssistantReply(text, []);
    let sendResult = { status: 'not-sent', channel: 'evolution-whatsapp' };
    if (cfg.evolutionEnabled && senderPhone) {
      const evoOut = await sendViaEvolutionApi(senderPhone, `${aiRes.reply}\n\nOrder directly: https://ghanalocalmarkets.com`, cfg);
      if (evoOut) sendResult = evoOut;
    }
    sendJson(res, 200, { ok: true, senderPhone, reply: aiRes.reply, productsCount: (aiRes.products || []).length, sendResult });
    return;
  }

  // Admin 1-Click Vendor Verified Badge & Boost Tier Update
  const vendorBoostMatch = pathname.match(/^\/api\/admin\/vendors\/([^/]+)\/boost$/);
  if (method === 'POST' && vendorBoostMatch) {
    if (!requireAdmin(req, res)) return;
    const vid = decodeURIComponent(vendorBoostMatch[1]);
    const v = vendors.find(item => item.id === vid);
    if (!v) { sendJson(res, 404, { ok: false, error: 'Vendor not found' }); return; }
    const body = await readBody(req);
    if (typeof body.isVerifiedBadge === 'boolean') v.isVerifiedBadge = body.isVerifiedBadge;
    if (body.boostTier !== undefined) {
      const tier = String(body.boostTier || 'none').toLowerCase();
      v.boostTier = ['none', 'featured', 'vip-gold', 'diamond'].includes(tier) ? tier : 'none';
      v.isFeatured = v.boostTier !== 'none';
    }
    await persistVendors();
    sendJson(res, 200, { ok: true, vendor: v });
    return;
  }

  // Admin 1-Click Evolution API Test Send
  if (method === 'POST' && pathname === '/api/admin/evolution/test') {
    if (!requireAdmin(req, res)) return;
    const body = await readBody(req);
    const phone = String(body.phone || '').trim();
    if (!phone) { sendJson(res, 400, { ok: false, error: 'Enter a WhatsApp phone number to test.' }); return; }
    const s = platformSettings || DEFAULT_PLATFORM_SETTINGS;
    const cfg = s.notifications || {};
    const testMsg = `✅ *Ghana Local Markets — Evolution API Connected!*\nYour WhatsApp AI Shopping Chatbot and 5-party [CODE: GLM-XXXX] order alerts are live and ready.`;
    const out = await sendViaEvolutionApi(phone, testMsg, { ...cfg, evolutionEnabled: true });
    if (!out) {
      sendJson(res, 400, { ok: false, error: 'Save your Evolution API Base URL and Instance Name first.' });
      return;
    }
    sendJson(res, out.status === 'sent' ? 200 : 502, { ok: out.status === 'sent', result: out });
    return;
  }

  // ==========================================
  // WEBSITE CONTENT CMS API
  // ==========================================
  if (method === 'GET' && (pathname === '/api/content' || pathname === '/api/admin/content')) {
    sendJson(res, 200, { ok: true, content: siteContent });
    return;
  }

  if ((method === 'POST' || method === 'PUT') && pathname === '/api/admin/content') {
    if (!requireAdmin(req, res)) return;
    const body = await readBody(req, 2 * 1024 * 1024);
    if (body.branding) siteContent.branding = { ...siteContent.branding, ...body.branding };
    if (body.hero) siteContent.hero = { ...siteContent.hero, ...body.hero };
    if (body.contact) siteContent.contact = { ...siteContent.contact, ...body.contact };
    if (body.stats) siteContent.stats = { ...siteContent.stats, ...body.stats };
    if (Array.isArray(body.heroSlides)) siteContent.heroSlides = body.heroSlides;
    siteContent.updatedAt = new Date().toISOString();
    await persistContent();
    sendJson(res, 200, { ok: true, content: siteContent });
    return;
  }

  // ==========================================
  // VENDORS MANAGEMENT API
  // ==========================================
  if (method === 'GET' && (pathname === '/api/vendors' || pathname === '/api/admin/vendors')) {
    const url = new URL(req.url, 'http://localhost');
    const market = url.searchParams.get('market');
    const category = url.searchParams.get('category');
    const search = (url.searchParams.get('search') || '').toLowerCase().trim();

    let list = vendors;
    if (market && market !== 'all') {
      list = list.filter(v => (v.market || '').toLowerCase() === market.toLowerCase());
    }
    if (category && category !== 'all') {
      list = list.filter(v => 
        (v.category || '').toLowerCase() === category.toLowerCase() || 
        (v.categoryName || '').toLowerCase() === category.toLowerCase()
      );
    }
    if (search) {
      list = list.filter(v =>
        (v.name && v.name.toLowerCase().includes(search)) ||
        (v.product && v.product.toLowerCase().includes(search)) ||
        (v.location && v.location.toLowerCase().includes(search)) ||
        (v.phone && v.phone.includes(search)) ||
        (v.altPhone && v.altPhone.includes(search)) ||
        (v.contactPerson && v.contactPerson.toLowerCase().includes(search))
      );
    }

    // Sort active Top Advertised / Featured stalls to the top
    const nowMs = Date.now();
    const isActiveFeatured = (v) => {
      if (!v || !v.isFeatured) return false;
      if (!v.featuredUntil) return true;
      const t = Date.parse(v.featuredUntil);
      return Number.isNaN(t) ? true : t >= nowMs;
    };
    list = list.slice().sort((a, b) => (isActiveFeatured(b) ? 1 : 0) - (isActiveFeatured(a) ? 1 : 0));

    sendJson(res, 200, {
      ok: true,
      total: vendors.length,
      filtered: list.length,
      vendors: list
    });
    return;
  }

  if (method === 'POST' && pathname === '/api/admin/vendors') {
    if (!requireAdmin(req, res)) return;
    const body = await readBody(req, 2 * 1024 * 1024);
    if (!body.name || !body.phone) {
      sendJson(res, 400, { ok: false, error: 'Vendor name and phone number are required' });
      return;
    }

    const marketKey = (body.market || 'makola').toLowerCase().replace(/[^a-z0-9]/g, '');
    const id = body.id || `${marketKey}-${crypto.randomInt(100, 999)}`;
    const rawPrice = typeof body.rawPrice === 'number' ? body.rawPrice : (parseFloat(String(body.price || '').replace(/[^\d.]/g, '')) || 0);

    const cleanPhone = String(body.phone).replace(/\D/g, '');
    const intlPhone = cleanPhone.startsWith('0') ? '233' + cleanPhone.slice(1) : (cleanPhone.startsWith('233') ? cleanPhone : '233' + cleanPhone);
    const defaultWaMsg = `Hello ${body.name}, I found your stall ${body.location || ''} at ${body.marketName || body.market || ''} on Ghana Local Markets. I would like to order: ${body.product || 'items'}.`;
    const waUrl = body.whatsappUrl || `https://wa.me/${intlPhone}?text=${encodeURIComponent(defaultWaMsg)}`;

    const newVendor = {
      id,
      name: String(body.name).trim(),
      market: body.market || 'makola',
      marketName: body.marketName || 'Makola Market (Accra)',
      location: body.location || 'Central Lane',
      category: body.category || 'produce',
      categoryName: body.categoryName || 'Fresh Produce',
      product: body.product || 'Standard Item',
      price: body.price || `GH₵ ${rawPrice}`,
      rawPrice,
      unit: body.unit || 'per piece',
      phone: body.phone,
      whatsappUrl: waUrl,
      rating: Number(body.rating) || 5,
      reviews: Number(body.reviews) || 1,
      verified: body.verified !== false,
      isFeatured: Boolean(body.isFeatured),
      featuredUntil: body.featuredUntil || '',
      featuredFeePaid: Number(body.featuredFeePaid) || 0,
      subscriptionPlan: body.subscriptionPlan || ((platformSettings && platformSettings.subscriptionPromoFree === false) ? 'paid' : 'free-promo'),
      subscriptionExpiresAt: body.subscriptionExpiresAt || '',
      logo: body.logo || 'assets/images/logo.png',
      description: body.description || '',
      tags: Array.isArray(body.tags) ? body.tags : (body.tags ? String(body.tags).split(',').map(s=>s.trim()) : [body.market, body.category]),
      image: body.image || 'assets/images/products/produce_fresh_tomatoes.jpg',
      hours: body.hours || 'Mon – Sat: 6:30 AM – 6:30 PM',
      contactPerson: body.contactPerson || body.name,
      altPhone: body.altPhone || '',
      registeredByAgent: body.registeredByAgent && (body.registeredByAgent.name || body.registeredByAgent.id)
        ? {
            id: body.registeredByAgent.id || 'agent-custom',
            name: String(body.registeredByAgent.name || '').trim(),
            phone: String(body.registeredByAgent.phone || '').trim()
          }
        : null,
      paymentMethods: Array.isArray(body.paymentMethods) && body.paymentMethods.length ? body.paymentMethods : ['MTN Mobile Money', 'Cash at Stall'],
      deliveryOptions: body.deliveryOptions || 'Same-day courier within municipality • Inter-city dispatch via Lorry Station',
      established: body.established || `Est. ${new Date().getFullYear()}`,
      catalog: Array.isArray(body.catalog) && body.catalog.length ? body.catalog : [
        {
          name: body.product || 'Featured Stall Product',
          price: body.price || `GH₵ ${rawPrice}`,
          unit: body.unit || 'per piece',
          image: body.image || 'assets/images/products/produce_fresh_tomatoes.jpg',
          status: 'In Stock • Stall Verified',
          orderUrl: waUrl
        }
      ]
    };

    vendors.unshift(newVendor);
    await persistVendors();
    sendJson(res, 201, { ok: true, vendor: newVendor });
    return;
  }

  const vendorMatch = pathname.match(/^\/api\/admin\/vendors\/([a-zA-Z0-9_\-]+)$/);
  if ((method === 'PUT' || method === 'PATCH') && vendorMatch) {
    if (!requireAdmin(req, res)) return;
    const vId = vendorMatch[1];
    const idx = vendors.findIndex(v => v.id === vId);
    if (idx === -1) { sendJson(res, 404, { ok: false, error: 'Vendor not found' }); return; }

    const body = await readBody(req, 2 * 1024 * 1024);
    const curr = vendors[idx];

    Object.keys(body).forEach(k => {
      if (k !== 'id') curr[k] = body[k];
    });

    if (body.price && typeof body.rawPrice !== 'number') {
      curr.rawPrice = parseFloat(String(body.price).replace(/[^\d.]/g, '')) || 0;
    }

    if (body.phone && (!body.whatsappUrl || body.whatsappUrl.includes('wa.me'))) {
      const cleanPhone = String(curr.phone).replace(/\D/g, '');
      const intlPhone = cleanPhone.startsWith('0') ? '233' + cleanPhone.slice(1) : (cleanPhone.startsWith('233') ? cleanPhone : '233' + cleanPhone);
      curr.whatsappUrl = `https://wa.me/${intlPhone}?text=${encodeURIComponent(`Hello ${curr.name}, I found your stall ${curr.location} on Ghana Local Markets. I would like to order: ${curr.product || 'items'}.`)}`;
    }

    await persistVendors();
    sendJson(res, 200, { ok: true, vendor: curr });
    return;
  }

  if (method === 'DELETE' && vendorMatch) {
    if (!requireAdmin(req, res)) return;
    const vId = vendorMatch[1];
    const idx = vendors.findIndex(v => v.id === vId);
    if (idx === -1) { sendJson(res, 404, { ok: false, error: 'Vendor not found' }); return; }
    vendors.splice(idx, 1);
    await persistVendors();
    sendJson(res, 200, { ok: true, message: 'Vendor removed successfully' });
    return;
  }

  // ==========================================
  // GALLERY MANAGEMENT API
  // ==========================================
  if (method === 'GET' && (pathname === '/api/gallery' || pathname === '/api/admin/gallery')) {
    sendJson(res, 200, { ok: true, total: gallery.length, gallery });
    return;
  }

  if (method === 'POST' && pathname === '/api/admin/gallery') {
    if (!requireAdmin(req, res)) return;
    const body = await readBody(req, 1024 * 1024);
    if (!body.src || !body.title) {
      sendJson(res, 400, { ok: false, error: 'Image source and title are required' });
      return;
    }

    const item = {
      id: 'gal_' + Date.now() + '_' + crypto.randomBytes(3).toString('hex'),
      src: body.src,
      title: body.title.trim(),
      year: String(body.year || new Date().getFullYear()),
      category: body.category || 'celebration',
      caption: body.caption || body.title.trim()
    };

    gallery.unshift(item);
    await persistGallery();
    sendJson(res, 201, { ok: true, item });
    return;
  }

  const galMatch = pathname.match(/^\/api\/admin\/gallery\/([a-zA-Z0-9_\-]+)$/);
  if (method === 'DELETE' && galMatch) {
    if (!requireAdmin(req, res)) return;
    const gId = galMatch[1];
    const idx = gallery.findIndex(g => String(g.id) === String(gId));
    if (idx === -1) { sendJson(res, 404, { ok: false, error: 'Gallery item not found' }); return; }

    const item = gallery[idx];
    if (item.src && item.src.startsWith('assets/images/uploads/')) {
      const p = path.join(PUBLIC_DIR, item.src);
      if (fs.existsSync(p)) {
        try { fs.unlinkSync(p); } catch (e) {}
      }
    }

    gallery.splice(idx, 1);
    await persistGallery();
    sendJson(res, 200, { ok: true, message: 'Gallery item deleted' });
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
  } else if (host.startsWith('agent.')) {
    if (reqPath === '/' || reqPath === '') reqPath = '/agent.html';
  } else if (host.startsWith('landing.') || host.startsWith('join.') || host.startsWith('lead.')) {
    if (reqPath === '/' || reqPath === '') reqPath = '/landing.html';
  }

  if (reqPath === '/' || reqPath === '') reqPath = '/index.html';
  if (reqPath === '/admin' || reqPath === '/admin/') reqPath = '/admin.html';
  if (reqPath === '/agent' || reqPath === '/agent/') reqPath = '/agent.html';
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
loadAgentsStore();
loadVendorsStore();
loadGalleryStore();
loadContentStore();
loadSettingsStore();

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
    const deliverPageMatch = pathname.match(/^\/deliver\/(rdr_[a-f0-9]+)$/);
    if (req.method === 'GET' && deliverPageMatch) {
      const order = orders.find(o => o.riderDeliveryToken === deliverPageMatch[1]);
      if (!order) {
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<h2>Delivery link not found or expired.</h2>');
        return;
      }
      const escH = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const itemsList = (order.items || []).map(it => `<li><strong>${it.quantity}x ${escH(it.product)}${it.selectedUnit ? ' (' + escH(it.selectedUnit) + ')' : ''}</strong> (${escH(it.vendorName)})</li>`).join('');
      const isDone = order.status === 'delivered';
      const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Rider Delivery — ${escH(order.teamSyncCode || order.reference)}</title>
      <style>body{font-family:-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;background:#f4f7f5;margin:0;padding:16px;color:#0f172a}.card{max-width:460px;margin:0 auto;background:#fff;border-radius:16px;padding:20px;box-shadow:0 10px 30px rgba(0,0,0,.08);border:1px solid #e2e8f0}h1{font-size:1.15rem;margin:0 0 6px;color:#156632}.ref{font-family:monospace;font-size:.85rem;font-weight:800;color:#b45309;background:#fffbeb;padding:4px 10px;border-radius:8px;display:inline-block;margin-bottom:12px}.box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:12px;margin-bottom:12px;font-size:.88rem;line-height:1.5}input,textarea{width:100%;box-sizing:border-box;padding:12px;border-radius:10px;border:1.5px solid #cbd5e1;font-size:1rem;margin-top:6px}.btn{width:100%;padding:14px;border:none;border-radius:12px;font-size:1rem;font-weight:800;cursor:pointer;margin-top:10px}.btn-green{background:#156632;color:#fff}.btn-map{display:block;text-align:center;text-decoration:none;background:#0b3a5b;color:#fff;padding:10px;border-radius:10px;font-weight:700;margin-top:8px}</style></head>
      <body><div class="card"><h1>🏍️ Ghana Local Markets — Rider Handover</h1><div class="ref">CODE: ${escH(order.teamSyncCode || order.reference)} • ${escH(order.reference)}</div>
      <div class="box"><div><strong>Customer:</strong> ${escH(order.customer?.name)} (<a href="tel:${escH(order.customer?.phone)}">${escH(order.customer?.phone)}</a>)</div>
      <div><strong>Location:</strong> ${escH(order.customer?.city)} — ${escH(order.customer?.address)}</div>
      <div><strong>Packaging:</strong> ${escH(order.packagingLabel || 'Branded Box')}</div>
      <div><strong>Payment:</strong> ${escH(order.paymentMethod)} • <strong>GH₵ ${Number(order.totalAmount || 0).toFixed(2)}</strong></div>
      ${order.deliveryMapUrl ? `<a class="btn-map" href="${escH(order.deliveryMapUrl)}" target="_blank">📍 Open Customer Pin in Google Maps</a>` : ''}</div>
      <div class="box"><strong>Items:</strong><ul style="margin:6px 0 0;padding-left:18px;">${itemsList}</ul></div>
      ${isDone ? '<div style="background:#dcfce7;color:#156632;padding:14px;border-radius:12px;font-weight:800;text-align:center;">✅ Delivery Confirmed &amp; Closed!</div>' : `
      <form id="df"><label style="font-size:.85rem;font-weight:700;">Customer 4-Digit Delivery PIN (Recommended)</label>
      <input type="tel" id="pin" maxlength="4" placeholder="Ask buyer for 4-digit PIN e.g. 4829" style="letter-spacing:6px;font-weight:800;text-align:center;">
      <label style="font-size:.8rem;color:#64748b;display:block;margin-top:10px;">Or Handover Note (if received by guard / receptionist)</label>
      <input type="text" id="note" placeholder="e.g. Received by front desk security">
      <div id="err" style="color:#b91c1c;font-size:.84rem;font-weight:700;margin-top:8px;"></div>
      <button type="submit" id="btn" class="btn btn-green">✓ Confirm Delivered to Customer</button></form>
      <script>document.getElementById('df').addEventListener('submit',async e=>{e.preventDefault();const b=document.getElementById('btn');b.disabled=true;b.textContent='Confirming...';document.getElementById('err').textContent='';try{const r=await fetch('/api/deliver/${deliverPageMatch[1]}',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pin:document.getElementById('pin').value.trim(),note:document.getElementById('note').value.trim()})});const j=await r.json();if(!r.ok||!j.ok)throw new Error(j.error||'Failed');location.reload();}catch(ex){document.getElementById('err').textContent=ex.message;b.disabled=false;b.textContent='✓ Confirm Delivered to Customer';}});</script>`}
      </div></body></html>`;
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
      res.end(html);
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
  console.log(`Field Agent portal: http://localhost:${PORT}/agent`);
});

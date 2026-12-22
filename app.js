/**
 * Odwadini Mpuntuo — Market Women Wellness & Fun Day
 * A 360 Group Ltd Initiative
 * Master Client Application Script
 */

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initRouting();
  initCountdown();
  initAnimatedCounters();
  initMobileNav();
  initMembershipSwitch();
  initPassLiveSync();
  initHeroCarousel();
  initAllGallery();
  initCart();
  initDynamicSiteContent();
});

function initMembershipSwitch() {
  const firstBtn = document.querySelector('.membership-type-btn');
  if (firstBtn) setMembershipType(membershipType, firstBtn);
}

/* ==========================================================================
   1. VIEW ROUTING (Single Page Application Multi-View Handler)
   ========================================================================== */
function switchView(viewName) {
  const views = document.querySelectorAll('.page-view');
  const navLinks = document.querySelectorAll('.nav-link');
  
  // Clean active states
  views.forEach(v => v.classList.remove('active-view'));
  navLinks.forEach(n => n.classList.remove('active'));

  // Target view
  const targetView = document.getElementById(`view-${viewName}`);
  if (targetView) {
    targetView.classList.add('active-view');
    window.location.hash = viewName;
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Update nav active link
    const activeNav = document.querySelector(`.nav-link[data-nav="${viewName}"]`);
    if (activeNav) {
      activeNav.classList.add('active');
    }
  }

  // Close mobile drawer if open
  const navMenu = document.getElementById('navMenu');
  if (navMenu && navMenu.classList.contains('open')) {
    navMenu.classList.remove('open');
  }
}

function initRouting() {
  // Listen to hash changes (e.g. browser back/forward)
  window.addEventListener('hashchange', () => {
    const hash = window.location.hash.replace('#', '') || 'home';
    const target = document.getElementById(`view-${hash}`);
    if (target) {
      switchView(hash);
    }
  });

  // Initial load
  const initialHash = window.location.hash.replace('#', '') || 'home';
  if (document.getElementById(`view-${initialHash}`)) {
    switchView(initialHash);
  }
}

/* ==========================================================================
   2. THEME SWITCHER (Dark & Light Mode with Persistence)
   ========================================================================== */
function initTheme() {
  const toggleBtn = document.getElementById('themeToggleBtn');
  const sunIcon = document.getElementById('themeIconSun');
  const moonIcon = document.getElementById('themeIconMoon');
  const root = document.documentElement;

  const savedTheme = localStorage.getItem('odw_theme') || 'light';
  applyTheme(savedTheme);

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const currentTheme = root.getAttribute('data-theme') || 'light';
      const newTheme = currentTheme === 'light' ? 'dark' : 'light';
      applyTheme(newTheme);
      localStorage.setItem('odw_theme', newTheme);
      showToast(`Switched to ${newTheme.toUpperCase()} mode`, 'gold');
    });
  }

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    if (theme === 'dark') {
      if (sunIcon) sunIcon.style.display = 'none';
      if (moonIcon) moonIcon.style.display = 'block';
    } else {
      if (sunIcon) sunIcon.style.display = 'block';
      if (moonIcon) moonIcon.style.display = 'none';
    }
  }
}

/* ==========================================================================
   3. MOBILE NAVIGATION DRAWER
   ========================================================================== */
function initMobileNav() {
  const toggleBtn = document.getElementById('mobileNavToggle');
  const navMenu = document.getElementById('navMenu');

  if (toggleBtn && navMenu) {
    toggleBtn.addEventListener('click', () => {
      navMenu.classList.toggle('open');
    });

    // Close when clicking outside
    document.addEventListener('click', (e) => {
      if (!navMenu.contains(e.target) && !toggleBtn.contains(e.target) && navMenu.classList.contains('open')) {
        navMenu.classList.remove('open');
      }
    });
  }
}

/* ==========================================================================
   4. ODWADINI MPUNTUO COUNTDOWN CLOCK
   ========================================================================== */
function initCountdown() {
  // Target: Workers' Day — 1 May 2026, 6:00 AM Ghana time (GMT / UTC+0)
  const targetDate = new Date('2026-05-01T06:00:00+00:00').getTime();

  function update() {
    const now = new Date().getTime();
    const distance = targetDate - now;

    if (distance < 0) {
      const daysEl = document.getElementById('cd-days');
      if (daysEl) daysEl.innerText = '00';
      return;
    }

    const days = Math.floor(distance / (1000 * 60 * 60 * 24));
    const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((distance % (1000 * 60)) / 1000);

    const dEl = document.getElementById('cd-days');
    const hEl = document.getElementById('cd-hours');
    const mEl = document.getElementById('cd-minutes');
    const sEl = document.getElementById('cd-seconds');

    if (dEl) dEl.innerText = String(days).padStart(2, '0');
    if (hEl) hEl.innerText = String(hours).padStart(2, '0');
    if (mEl) mEl.innerText = String(minutes).padStart(2, '0');
    if (sEl) sEl.innerText = String(seconds).padStart(2, '0');
  }

  update();
  setInterval(update, 1000);
}

/* ==========================================================================
   5. LIVE ANIMATED NUMBER COUNTERS
   ========================================================================== */
function initAnimatedCounters() {
  const statElements = document.querySelectorAll('[data-target]');
  
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateValue(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.4 });

  statElements.forEach(el => observer.observe(el));

  function animateValue(obj) {
    const rawTarget = obj.getAttribute('data-target');
    if (!rawTarget) return;
    const target = parseInt(rawTarget, 10);
    const prefix = obj.getAttribute('data-prefix') || '';
    const suffix = obj.getAttribute('data-suffix') != null ? obj.getAttribute('data-suffix') : '+';
    const duration = 1600;
    const start = 0;
    const startTime = performance.now();

    function step(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const ease = 1 - Math.pow(1 - progress, 3);
      const current = Math.floor(ease * (target - start) + start);

      obj.innerText = `${prefix}${current.toLocaleString()}${suffix}`;

      if (progress < 1) {
        requestAnimationFrame(step);
      }
    }
    requestAnimationFrame(step);
  }
}

/* ==========================================================================
   6. MODAL DIALOGS MANAGEMENT
   ========================================================================== */
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }
}

// Close when clicking modal backdrop
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-backdrop')) {
    e.target.classList.remove('open');
    document.body.style.overflow = '';
  }
});

// Close with Escape key
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const openModals = document.querySelectorAll('.modal-backdrop.open');
    openModals.forEach(m => m.classList.remove('open'));
    document.body.style.overflow = '';
  }
});

/* ==========================================================================
   7. MEMBERSHIP — INDIVIDUAL / ASSOCIATION SWITCH
   ========================================================================== */
let membershipType = 'Individual';

function setMembershipType(type, buttonEl) {
  membershipType = type;

  // Toggle switch buttons
  const buttons = document.querySelectorAll('.membership-type-btn');
  buttons.forEach(b => b.classList.remove('active'));
  if (buttonEl) buttonEl.classList.add('active');

  // Show correct fieldset, clear the hidden one so stale values aren't submitted
  document.querySelectorAll('.membership-fieldset').forEach((fs) => {
    const isTarget = fs.getAttribute('data-fieldset') === type;
    fs.style.display = isTarget ? '' : 'none';
    fs.querySelectorAll('input, select, textarea').forEach((el) => {
      if (isTarget) {
        el.setAttribute('required', '');
      } else {
        el.removeAttribute('required');
        if (el.type === 'checkbox' || el.type === 'radio') el.checked = false;
        else el.value = '';
      }
    });
  });
}

/* ==========================================================================
   8. PACKAGES & PARTNERSHIP
   ========================================================================== */
function selectPackage(packageName) {
  const target = `${packageName} Partner`;
  const selects = [
    document.getElementById('modalPartnerPackageSelect'),
    document.getElementById('partnerPackageSelect')
  ];
  selects.forEach((select) => {
    if (!select) return;
    for (const opt of select.options) {
      if (opt.text.startsWith(packageName)) { select.value = opt.value; break; }
    }
  });
  openModal('modal-partner');
}

/* Old handlePartnerSubmit removed — unified below with middleware + Agent Code + WhatsApp */

/* ==========================================================================
   9. DONATIONS
   ========================================================================== */
function selectDonation(amount, buttonEl) {
  const input = document.getElementById('donationAmount');
  if (input) input.value = amount;

  const buttons = document.querySelectorAll('.preset-amount-button');
  buttons.forEach(b => b.classList.remove('active'));
  if (buttonEl) buttonEl.classList.add('active');
}

let selectedMomoNetwork = 'MTN MoMo';

function selectMomoNet(network, btnEl) {
  selectedMomoNetwork = network;
  const chips = document.querySelectorAll('.momo-chip');
  chips.forEach(c => c.classList.remove('active'));
  if (btnEl) btnEl.classList.add('active');
}

function handleDonateSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const data = collectFields(form);
  const amount = document.getElementById('donationAmount') ? document.getElementById('donationAmount').value : '';
  if (amount) data.amount = `GHS ${amount}`;
  data.momoNetwork = selectedMomoNetwork;

  form.reset();
  const defaultPreset = document.querySelector('.preset-amount-button');
  document.querySelectorAll('.preset-amount-button').forEach(b => b.classList.remove('active'));
  if (defaultPreset) defaultPreset.classList.add('active');

  submitToServer('donate', data).then((ref) => {
    launchConfetti();
    showToast(`🌟 Pledge of ${data.amount || 'contribution'} logged via ${selectedMomoNetwork} (Ref: ${ref || 'GIV'}). Medaase!`, 'gold', 6500);
  });
}

/* ==========================================================================
   10. INTERACTIVE FORM SUBMISSIONS (persisted to /api/submissions)
   ========================================================================== */

// Collect every labelled field in a form into a plain object
function collectFields(form) {
  const data = {};
  const els = form.querySelectorAll('input, select, textarea');
  els.forEach((el) => {
    if (el.type === 'hidden' || el.type === 'button' || el.type === 'submit') return;
    const value = (el.value || '').trim();
    if (!value) return;

    let key = '';
    const group = el.closest('.form-group');
    const label = group ? group.querySelector('label') : null;
    if (el.name) key = el.name;
    else if (label) key = label.textContent;
    else if (el.placeholder) key = el.placeholder;
    if (!key) return;

    key = key.replace(/\*/g, '').trim()
      .replace(/[^a-zA-Z0-9 ]/g, '')
      .split(/\s+/)
      .map((w, i) => i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join('');

    if (key === 'emailAddress') key = 'email';
    if (!data[key]) data[key] = value;
  });
  return data;
}

// POST a submission to the server; returns reference code or null when offline
async function submitToServer(type, data) {
  try {
    const res = await fetch('/api/submissions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, data })
    });
    if (!res.ok) throw new Error('Request failed');
    const json = await res.json();
    return json.reference || null;
  } catch (err) {
    return null;
  }
}

function handleMemberSubmit(e) {
  e.preventDefault();
  const data = collectFields(e.target);
  data.membershipType = membershipType;
  e.target.reset();
  submitToServer('member', data).then((ref) => {
    launchConfetti();
    showToast(`🎉 Registration complete! Your official pass reference is ${ref || 'MBR-2026'}. See you on 1 May at Makola Market!`, 'gold', 7500);
  });
}

function handleRegisterSubmit(e) {
  e.preventDefault();
  const data = collectFields(e.target);
  closeModal('modal-register');
  e.target.reset();
  submitToServer('member', data).then((ref) => {
    launchConfetti();
    showToast(`✓ You're registered! Reference: ${ref || 'MBR-2026'} — free admission on 1 May, 6 AM at Makola Market.`, 'gold', 7000);
  });
}

function handleContactSubmit(e) {
  e.preventDefault();
  const data = collectFields(e.target);
  e.target.reset();
  submitToServer('contact', data).then((ref) => {
    showToast(`✓ Message sent to the 360 Group Ltd team (Ref: ${ref || 'MSG'}). We will respond within 24 hours.`, 'default', 5000);
  });
}

function handleNewsletterSubmit(e) {
  e.preventDefault();
  const data = collectFields(e.target);
  e.target.reset();
  submitToServer('newsletter', data).then(() => {
    showToast('✓ Subscribed! You will receive Odwadini Mpuntuo event updates.', 'gold', 4500);
  });
}

/* --- Landing page (social media lead capture) --- */

function prefillLead(interest) {
  const sel = document.getElementById('leadInterest');
  if (sel && interest) sel.value = interest;
  const section = document.getElementById('capture');
  if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function handleLeadSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const consent = document.getElementById('leadConsent');
  if (consent && !consent.checked) {
    showToast('Please tick the consent box so we can contact you.', 'gold');
    return;
  }

  const data = collectFields(form);
  const agentCodeEl = document.getElementById('leadAgentCode');
  const agentCode = (agentCodeEl?.value || '').trim().toUpperCase();
  if (agentCode) data.agentCode = agentCode;

  const btn = document.getElementById('leadSubmitBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Saving to Portal…'; }

  persistPublicSubmissionWithRetry('lead', data).then((json) => {
    if (btn) { btn.disabled = false; btn.textContent = 'Step 1: Submit Details to Portal →'; }
    if (json && json.ok && json.reference) {
      const refEl = document.getElementById('leadRef');
      if (refEl) refEl.textContent = json.reference;
      const waBtn = document.getElementById('leadWaShareBtn');
      if (waBtn) {
        const agentTxt = json.registeredByAgent?.name
          ? `${json.registeredByAgent.name} [${json.registeredByAgent.code || agentCode}]`
          : (agentCode ? `Code: ${agentCode}` : 'Direct Inquiry');
        const msg = `Hello Odwadini Mpuntuo Team!\n\n*Portal Ref:* ${json.reference}\n*Name:* ${[data.firstName, data.lastName].filter(Boolean).join(' ') || data.name || ''}\n*Phone:* ${data.phone || ''}\n*Interest:* ${data.imInterestedIn || ''}\n*Agent Code:* ${agentTxt}\n\nI just submitted my details on the portal.`;
        waBtn.href = `https://wa.me/233204473577?text=${encodeURIComponent(msg)}`;
      }
      form.style.display = 'none';
      const success = document.getElementById('leadSuccess');
      if (success) {
        success.style.display = 'block';
        success.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } else {
      showToast('Could not reach the portal server. Please check your connection and tap Submit again.', '', 6000);
    }
  });
}

/* ==========================================================================
   11. TOAST NOTIFICATION ENGINE
   ========================================================================= */
function showToast(message, type = 'default', duration = 4000) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type === 'gold' ? 'gold' : ''}`;
  toast.innerHTML = `
    <span style="font-size:1.2rem;">${type === 'gold' ? '🌟' : '🔔'}</span>
    <span style="font-size:0.92rem; font-weight:600; line-height:1.4;">${message}</span>
  `;

  container.appendChild(toast);

  // Trigger animation
  requestAnimationFrame(() => {
    toast.classList.add('show');
  });

  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 350);
  }, duration);
}

/* ==========================================================================
   11b. HERO CAROUSEL AUTO-TRANSITION SLIDESHOW
   ========================================================================== */
function initHeroCarousel() {
  const carousels = document.querySelectorAll('.hero-carousel');
  carousels.forEach((carousel) => {
    const slides = carousel.querySelectorAll('.hero-carousel-slide');
    if (!slides.length) return;

    const heroSection = carousel.closest('.hero-editorial') || carousel.closest('.hero-visual-frame') || document;
    const dotsContainer = carousel.querySelector('.hero-carousel-dots') || heroSection.querySelector('#heroCarouselDots, .hero-carousel-dots');
    const tagEl = carousel.querySelector('.hero-carousel-tag') || heroSection.querySelector('#heroCarouselTag, .hero-carousel-tag');
    const prevBtn = carousel.querySelector('.hero-carousel-btn-prev, #heroPrevBtn, .prev-btn') || heroSection.querySelector('#heroPrevBtn, .hero-carousel-btn-prev');
    const nextBtn = carousel.querySelector('.hero-carousel-btn-next, #heroNextBtn, .next-btn') || heroSection.querySelector('#heroNextBtn, .hero-carousel-btn-next');

    let current = 0;
    let timer = null;

    // Parent hero container containing glance cards if present
    const glanceCards = heroSection ? heroSection.querySelectorAll('.hero-glance-card') : [];

    // Create dots if container exists
    if (dotsContainer) {
      dotsContainer.innerHTML = '';
      slides.forEach((_, idx) => {
        const dot = document.createElement('button');
        dot.className = `hero-carousel-dot ${idx === 0 ? 'active' : ''}`;
        dot.setAttribute('aria-label', `Slide ${idx + 1}`);
        dot.addEventListener('click', (e) => {
          e.stopPropagation();
          goToSlide(idx);
          startAuto();
        });
        dotsContainer.appendChild(dot);
      });
    }

    // Connect glance cards to direct slide navigation
    glanceCards.forEach((card, idx) => {
      card.addEventListener('click', (e) => {
        e.stopPropagation();
        goToSlide(idx % slides.length);
        startAuto();
      });
    });

    function updateTag() {
      if (tagEl && slides[current]) {
        const title = slides[current].getAttribute('data-title') || 'Makola Live Moments';
        tagEl.textContent = title;
      }
      glanceCards.forEach((card, idx) => {
        card.classList.toggle('active', idx === current % Math.max(glanceCards.length, 1));
      });
    }

    function goToSlide(index) {
      slides[current].classList.remove('active');
      const dots = dotsContainer ? dotsContainer.querySelectorAll('.hero-carousel-dot') : [];
      if (dots[current]) dots[current].classList.remove('active');

      current = (index + slides.length) % slides.length;

      slides[current].classList.add('active');
      if (dots[current]) dots[current].classList.add('active');
      updateTag();
    }

    function nextSlide() {
      goToSlide(current + 1);
    }

    function prevSlide() {
      goToSlide(current - 1);
    }

    function startAuto() {
      stopAuto();
      timer = setInterval(nextSlide, 3800);
    }

    function stopAuto() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        prevSlide();
        startAuto();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        nextSlide();
        startAuto();
      });
    }

    carousel.addEventListener('mouseenter', stopAuto);
    carousel.addEventListener('mouseleave', startAuto);

    // Touch swipe support
    let touchStartX = 0;
    carousel.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });
    carousel.addEventListener('touchend', (e) => {
      const touchEndX = e.changedTouches[0].screenX;
      if (touchStartX - touchEndX > 45) { nextSlide(); startAuto(); }
      else if (touchEndX - touchStartX > 45) { prevSlide(); startAuto(); }
    }, { passive: true });

    updateTag();
    startAuto();
  });
}

/* ==========================================================================
   12. INTERACTIVE EVENT PHOTO GALLERY & LIGHTBOX (ALL 111 PHOTOS)
   ========================================================================== */
let allGalleryItems = [];
let currentFilteredItems = [];
let currentFilterCat = 'all';
let galleryPageSize = 24;
let galleryRenderedCount = 24;
let lightboxActiveIndex = 0;

function generateDefaultGalleryItems() {
  const items = [];
  const lastTitles = [
    ["Health Vitals Check at Makola", "health"],
    ["Aerobics Vitality Session", "aerobics"],
    ["Market Queens Gathering", "community"],
    ["Free Blood Pressure Screening", "health"],
    ["Community Celebration & Smiles", "celebration"],
    ["Traders Health Dialogue", "community"],
    ["Outstanding Trader Recognition", "awards"],
    ["Makola Market Leaders in Action", "community"],
    ["Wellness Screening Booth", "health"],
    ["Festive Market Gathering", "celebration"],
    ["Odwadini Pontuo Closing Cheers", "celebration"]
  ];
  for (let i = 1; i <= 11; i++) {
    const entry = lastTitles[i - 1] || ["Makola Event Moment", "community"];
    items.push({
      id: `ly_${i}`,
      src: `assets/images/gallery/last-year-${i}.jpg`,
      title: entry[0],
      year: '2025',
      category: entry[1],
      caption: `Odwadini Pontuo 2025: ${entry[0]}`
    });
  }

  const themes = [
    ["Makola Health Screening & Consultation", "health"],
    ["Morning Fitness & Aerobics Workout", "aerobics"],
    ["Market Queens & Women Traders", "community"],
    ["Odwadini Pontuo Celebration & Music", "celebration"],
    ["Trader Excellence & Awards Ceremony", "awards"],
    ["Blood Glucose & Wellness Check", "health"],
    ["High-Energy Fitness Demonstration", "aerobics"],
    ["Makola Market Leadership Forum", "community"],
    ["Community Solidarity & Joy", "celebration"],
    ["Market Women Health Empowerment", "health"]
  ];
  for (let i = 1; i <= 100; i++) {
    const entry = themes[(i - 1) % themes.length];
    const title = `${entry[0]} #${i}`;
    items.push({
      id: `ty_${i}`,
      src: `assets/images/gallery/this-year-${i}.jpg`,
      title,
      year: '2026',
      category: entry[1],
      caption: `Odwadini Mpuntuo 2026: ${title}`
    });
  }
  return items;
}

async function initAllGallery() {
  const grid = document.getElementById('galleryGrid');
  if (!grid) return;

  try {
    let items;
    try {
      const res = await fetch('/api/gallery');
      if (res.ok) {
        const json = await res.json();
        items = Array.isArray(json) ? json : json.gallery;
      }
    } catch (e) {}

    if (!items || !items.length) {
      const resFallback = await fetch('assets/data/gallery.json');
      if (resFallback.ok) items = await resFallback.json();
    }

    allGalleryItems = (items && items.length) ? items : generateDefaultGalleryItems();
  } catch (err) {
    allGalleryItems = generateDefaultGalleryItems();
  }

  if (!allGalleryItems || !allGalleryItems.length) {
    allGalleryItems = generateDefaultGalleryItems();
  }

  currentFilteredItems = allGalleryItems.slice();
  galleryRenderedCount = galleryPageSize;
  renderGalleryGrid();
  setupGlobalLightboxEvents();
}

function renderGalleryGrid() {
  const grids = document.querySelectorAll('#galleryGrid, #galleryGridFull');
  if (!grids.length) return;

  const toRender = currentFilteredItems.slice(0, galleryRenderedCount);
  const html = toRender.map((item, idx) => {
    const catLabel = getCategoryLabel(item.category, item.year);
    return `
      <div class="gallery-card" data-cat="${item.category}" data-year="${item.year}" onclick="openLightboxByIndex(${idx})">
        <img src="${item.src}" alt="${item.title}" loading="lazy" onerror="this.onerror=null; this.src='Last year pictures/WhatsApp Image 2026-10-09 at 8.45.14 AM (1).jpeg'">
        <div class="gallery-card-overlay">
          <span class="gallery-card-tag">${catLabel}</span>
          <h4 class="gallery-card-title">${item.title}</h4>
        </div>
      </div>
    `;
  }).join('');

  grids.forEach(g => { g.innerHTML = html; });
  updateGalleryStatus();
}

function getCategoryLabel(cat, year) {
  const map = {
    health: '🩺 Health',
    aerobics: '🏃 Aerobics',
    community: '👑 Queens',
    celebration: '🎉 Celebration',
    awards: '🏆 Honours'
  };
  return `${map[cat] || 'Makola'} • ${year}`;
}

function updateGalleryStatus() {
  const countEls = document.querySelectorAll('#galleryCountStatus, #galleryCountStatusFull');
  const chipEls = document.querySelectorAll('#galleryEditionChip, #galleryEditionChipFull');
  const remBadges = document.querySelectorAll('#galleryRemainingBadge, #galleryRemainingBadgeFull');
  const loadMoreBtns = document.querySelectorAll('#galleryLoadMoreBtn, #galleryLoadMoreBtnFull');
  const showAllBtns = document.querySelectorAll('#galleryShowAllBtn, #galleryShowAllBtnFull');

  const total = currentFilteredItems.length;
  const current = Math.min(galleryRenderedCount, total);

  countEls.forEach(el => { el.textContent = `Showing ${current} of ${total} authentic moments`; });
  chipEls.forEach(chipEl => {
    if (currentFilterCat === '2026') chipEl.textContent = '2026 Makola Edition (100 Photos)';
    else if (currentFilterCat === '2025') chipEl.textContent = '2025 Highlights Archive (11 Photos)';
    else if (currentFilterCat === 'all') chipEl.textContent = 'Complete Archive (111 Photos)';
    else chipEl.textContent = `Filtered: ${currentFilterCat.toUpperCase()} (${total} total)`;
  });

  const remaining = total - current;
  remBadges.forEach(b => { b.textContent = `${remaining} left`; });

  loadMoreBtns.forEach(btn => {
    btn.style.display = remaining > 0 ? 'inline-flex' : 'none';
  });
  showAllBtns.forEach(btn => {
    btn.style.display = remaining > 0 ? 'inline-flex' : 'none';
  });
}

function loadMoreGallery() {
  galleryRenderedCount += galleryPageSize;
  renderGalleryGrid();
}

function showAllGallery() {
  galleryRenderedCount = currentFilteredItems.length;
  renderGalleryGrid();
}

function filterGallery(category, buttonEl) {
  currentFilterCat = category;
  const buttons = document.querySelectorAll('.gallery-filter-btn');
  buttons.forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-filter') === category);
  });

  if (category === 'all') {
    currentFilteredItems = allGalleryItems.slice();
  } else if (category === '2026' || category === '2025') {
    currentFilteredItems = allGalleryItems.filter(item => item.year === category);
  } else {
    currentFilteredItems = allGalleryItems.filter(item => item.category === category);
  }

  galleryRenderedCount = galleryPageSize;
  renderGalleryGrid();
}

function openLightboxByIndex(index) {
  if (index < 0 || index >= currentFilteredItems.length) return;
  lightboxActiveIndex = index;
  updateLightboxView();

  const modal = document.getElementById('lightboxModal');
  if (modal) {
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
}

function updateLightboxView() {
  const item = currentFilteredItems[lightboxActiveIndex];
  if (!item) return;

  const img = document.getElementById('lightboxImg');
  const cap = document.getElementById('lightboxCaption');
  const counter = document.getElementById('lightboxCounter');
  const dl = document.getElementById('lightboxDownloadBtn');

  if (img) img.src = item.src;
  if (cap) cap.textContent = item.caption || item.title;
  if (counter) counter.textContent = `Photo ${lightboxActiveIndex + 1} of ${currentFilteredItems.length}`;
  if (dl) {
    dl.href = item.src;
    dl.setAttribute('download', `${item.id}_odwadini_makola.jpg`);
  }
}

function nextLightbox(e) {
  if (e && e.stopPropagation) e.stopPropagation();
  if (!currentFilteredItems.length) return;
  lightboxActiveIndex = (lightboxActiveIndex + 1) % currentFilteredItems.length;
  updateLightboxView();
}

function prevLightbox(e) {
  if (e && e.stopPropagation) e.stopPropagation();
  if (!currentFilteredItems.length) return;
  lightboxActiveIndex = (lightboxActiveIndex - 1 + currentFilteredItems.length) % currentFilteredItems.length;
  updateLightboxView();
}

function closeLightbox(event) {
  if (event && event.target && event.target.closest && event.target.closest('.lightbox-content') && !event.target.classList.contains('lightbox-close')) {
    return;
  }
  const modal = document.getElementById('lightboxModal');
  if (modal) {
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }
}

function setupGlobalLightboxEvents() {
  document.addEventListener('keydown', (e) => {
    const modal = document.getElementById('lightboxModal');
    if (!modal || !modal.classList.contains('open')) return;

    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowRight') nextLightbox();
    else if (e.key === 'ArrowLeft') prevLightbox();
  });
}

/* ==========================================================================
   13. DIGITAL PARTICIPANT PASS LIVE SYNC
   ========================================================================== */
function initPassLiveSync() {
  const memberForm = document.getElementById('memberForm');
  if (!memberForm) return;

  const nameInput = memberForm.querySelector('input[placeholder*="Akosua"]');
  const locationInput = memberForm.querySelector('input[placeholder*="Makola Market"]');
  const sectorInput = memberForm.querySelector('input[placeholder*="Food trader"]');

  const previewName = document.getElementById('previewPassName');
  const previewLoc = document.getElementById('previewPassLocation');
  const previewSector = document.getElementById('previewPassSector');

  if (nameInput && previewName) {
    nameInput.addEventListener('input', (e) => {
      previewName.textContent = e.target.value.trim() || 'Akosua Mensah';
    });
  }
  if (locationInput && previewLoc) {
    locationInput.addEventListener('input', (e) => {
      previewLoc.textContent = e.target.value.trim() || 'Makola Market';
    });
  }
  if (sectorInput && previewSector) {
    sectorInput.addEventListener('input', (e) => {
      previewSector.textContent = e.target.value.trim() || 'Food Trader';
    });
  }
}

/* ==========================================================================
   14. INTERACTIVE FAQ ACCORDION
   ========================================================================== */
function toggleFaq(questionEl) {
  const item = questionEl.closest('.faq-item');
  if (!item) return;

  const isOpen = item.classList.contains('open');
  // Optional: close siblings
  document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('open'));

  if (!isOpen) {
    item.classList.add('open');
  }
}

/* ==========================================================================
   15. CELEBRATORY CONFETTI ENGINE (Native Canvas Physics)
   ========================================================================== */
function launchConfetti() {
  const canvas = document.getElementById('confettiCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = ['#0e3d2f', '#cba342', '#f3c053', '#8e1c25', '#25D366', '#ffffff'];
  const confettiCount = 120;
  const particles = [];

  for (let i = 0; i < confettiCount; i++) {
    particles.push({
      x: canvas.width / 2,
      y: canvas.height * 0.4,
      vx: (Math.random() - 0.5) * 16,
      vy: (Math.random() - 0.8) * 18,
      size: Math.random() * 8 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * 360,
      rSpeed: (Math.random() - 0.5) * 10,
      gravity: 0.35,
      alpha: 1
    });
  }

  let animationFrame;
  const startTime = performance.now();

  function render(time) {
    const elapsed = time - startTime;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    let activeCount = 0;
    particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.rotation += p.rSpeed;
      if (elapsed > 1800) {
        p.alpha -= 0.015;
      }

      if (p.alpha > 0 && p.y < canvas.height + 20) {
        activeCount++;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      }
    });

    if (activeCount > 0 && elapsed < 3500) {
      animationFrame = requestAnimationFrame(render);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      cancelAnimationFrame(animationFrame);
    }
  }

  requestAnimationFrame(render);
}


function handleGallerySearch(term) {
  const query = (term || '').toLowerCase().trim();
  if (!query) {
    if (typeof filterGallery === 'function') {
      filterGallery(currentFilterCat || 'all', document.querySelector(`.gallery-filter-btn[data-filter="${currentFilterCat || 'all'}"]`));
    }
    return;
  }
  if (Array.isArray(allGalleryItems)) {
    currentFilteredItems = allGalleryItems.filter(item => {
      const text = `${item.title || ''} ${item.caption || ''} ${item.category || ''} ${item.year || ''}`.toLowerCase();
      return text.includes(query);
    });
    galleryRenderedCount = currentFilteredItems.length;
    if (typeof renderGalleryGrid === 'function') {
      renderGalleryGrid();
    }
  }
}


/* ==========================================================================
   GHANA LOCAL MARKETS (Ghanalocalmarkets.com) — PLATFORM INTERACTIVITY
   ========================================================================== */

/**
 * Helper to check if a market filter refers to the 24 Hour Market
 */
function is24HourMarketQuery(val) {
  const m = (val || '').toLowerCase();
  return m.includes('24') || m.includes('night') || m.includes('always');
}

/**
 * Helper to format display name of selected market
 */
function formatMarketQueryLabel(marketQuery) {
  if (!marketQuery) return '';
  if (is24HourMarketQuery(marketQuery)) return '24 Hour Market';
  const clean = marketQuery.trim();
  const title = clean.charAt(0).toUpperCase() + clean.slice(1);
  return title.toLowerCase().includes('market') ? title : `${title} Market`;
}

/**
 * Check if a vendor matches a free-text product query (supports multi-word & popular synonyms)
 */
function vendorMatchesHeroQuery(v, productQuery) {
  if (!productQuery) return true;
  const q = productQuery.toLowerCase().trim();

  const catalogText = Array.isArray(v.catalog)
    ? v.catalog.map(c => `${c.name || ''} ${c.unit || ''}`).join(' ')
    : '';
  const tagsText = Array.isArray(v.tags) ? v.tags.join(' ') : '';
  const haystack = [
    v.name,
    v.product,
    v.category,
    v.categoryName,
    v.marketName,
    v.location,
    v.description,
    tagsText,
    catalogText
  ].filter(Boolean).join(' ').toLowerCase();

  // Direct substring match
  if (haystack.includes(q)) return true;

  // Synonym groups for popular Ghanaian market searches
  const synonymGroups = [
    {
      triggers: ['second-hand clothes', 'second hand clothes', 'second-hand', 'second hand', 'obroni wawu', 'thrift', 'clothes', 'clothing', 'apparel'],
      terms: ['dress', 'dresses', 'top', 'tops', 'denim', 'jeans', 'vintage', 'fashion', 'cloth', 'fabric', 'garment', 'wear', 'shirt', 'print', 'seamstress']
    },
    {
      triggers: ['smock', 'fugu', 'batakari'],
      terms: ['smock', 'fugu', 'batakari', 'northern woven']
    },
    {
      triggers: ['tomatoes', 'tomato'],
      terms: ['tomato', 'tomatoes']
    },
    {
      triggers: ['kente'],
      terms: ['kente', 'bonwire', 'woven cloth']
    },
    {
      triggers: ['gari', 'white gari'],
      terms: ['gari']
    }
  ];

  for (const group of synonymGroups) {
    if (group.triggers.some(t => q === t || q.includes(t))) {
      if (group.terms.some(term => haystack.includes(term))) {
        return true;
      }
    }
  }

  // Multi-word token match (all meaningful words must appear somewhere in haystack, allowing simple singular/plural)
  const tokens = q.split(/[\s,\-]+/).filter(t => t.length > 1);
  if (tokens.length > 1) {
    return tokens.every(tok => {
      if (haystack.includes(tok)) return true;
      if (tok.endsWith('es') && haystack.includes(tok.slice(0, -2))) return true;
      if (tok.endsWith('s') && haystack.includes(tok.slice(0, -1))) return true;
      return false;
    });
  }

  // Singular fallback for single-word plurals (e.g. "tomatoes" -> "tomato", "yams" -> "yam")
  if (q.endsWith('es') && q.length > 3 && haystack.includes(q.slice(0, -2))) return true;
  if (q.endsWith('s') && q.length > 2 && haystack.includes(q.slice(0, -1))) return true;

  return false;
}

/**
 * Filter Products in Section 5 based on hero search inputs
 */
function performMarketSearch() {
  const productInput = document.getElementById('heroProductInput');
  const marketSelect = document.getElementById('heroMarketSelect');
  const productQueryRaw = (productInput ? productInput.value : '').trim();
  const productQuery = productQueryRaw.toLowerCase();
  const marketQueryRaw = (marketSelect ? marketSelect.value : '').trim();
  const marketQuery = marketQueryRaw.toLowerCase();

  // Ensure home view is visible so #section-products can be viewed
  const homeView = document.getElementById('view-home');
  if (homeView && !homeView.classList.contains('active-view')) {
    switchView('home');
  }

  const homeGrid = document.getElementById('homeProductsGrid');
  if (homeGrid && typeof window.__defaultHomeProductsHtml === 'undefined') {
    window.__defaultHomeProductsHtml = homeGrid.innerHTML;
  }

  const filterBar = document.getElementById('productsFilterBar');
  const filterStatus = document.getElementById('productsFilterStatus');

  // If both search inputs are empty, restore default featured products and scroll to section
  if (!productQuery && !marketQuery) {
    resetProductFilter();
    scrollToSection('section-products');
    return;
  }

  const hasVendorDataset = Array.isArray(window.MARKET_VENDORS) && window.MARKET_VENDORS.length > 0;
  let matchCount = 0;

  if (homeGrid && hasVendorDataset) {
    const matchedVendors = window.MARKET_VENDORS.filter(v => {
      const vMarket = (v.market || '').toLowerCase();
      const vMarketName = (v.marketName || '').toLowerCase();
      const vIs24Hr = vMarket.includes('night') || vMarket.includes('24') || !!v.isNightMarket;

      const matchesMarket = !marketQuery
        ? true
        : is24HourMarketQuery(marketQuery)
          ? vIs24Hr
          : (vMarket.includes(marketQuery) || vMarketName.includes(marketQuery));

      if (!matchesMarket) return false;
      return vendorMatchesHeroQuery(v, productQuery);
    });

    matchCount = matchedVendors.length;

    if (matchCount === 0) {
      homeGrid.innerHTML = `
        <div style="grid-column:1/-1; text-align:center; padding:3rem 1.5rem; background:var(--color-canvas-pure); border-radius:18px; border:1px solid var(--border-hairline);">
          <div style="font-size:2.4rem; margin-bottom:0.75rem;">🔍</div>
          <h3 style="font-weight:800; margin-bottom:0.5rem; color:var(--color-ink-primary);">No matching products found</h3>
          <p style="color:var(--color-ink-secondary); margin-bottom:1.25rem; max-width:520px; margin-left:auto; margin-right:auto;">
            We couldn't find verified listings${productQueryRaw ? ` for "${productQueryRaw}"` : ''}${marketQueryRaw ? ` in ${formatMarketQueryLabel(marketQueryRaw)}` : ''}. Try another keyword or switch to All Markets.
          </p>
          <button type="button" class="btn btn-primary btn-sm" onclick="resetProductFilter()">Show All Featured Products</button>
        </div>
      `;
    } else {
      const maxVisible = 24;
      const visibleVendors = matchedVendors.slice(0, maxVisible);
      homeGrid.innerHTML = visibleVendors.map(renderBusinessCard).join('');

      if (matchCount > maxVisible) {
        const moreWrap = document.createElement('div');
        moreWrap.style.gridColumn = '1 / -1';
        moreWrap.style.textAlign = 'center';
        moreWrap.style.marginTop = '1.25rem';
        moreWrap.innerHTML = `
          <button type="button" class="btn btn-outline btn-lg" onclick="openHeroSearchInDirectory()">
            View All ${matchCount} Matching Products in Full Directory &rarr;
          </button>
        `;
        homeGrid.appendChild(moreWrap);
      }
    }
  } else if (homeGrid) {
    // Fallback if vendor JSON hasn't loaded yet: filter only static cards in #homeProductsGrid
    const productCards = homeGrid.querySelectorAll('.product-card');
    productCards.forEach((card) => {
      const cardProduct = (card.getAttribute('data-product') || '').toLowerCase();
      const cardMarket = (card.getAttribute('data-market') || '').toLowerCase();
      const cardText = card.textContent.toLowerCase();

      const matchesProduct = !productQuery || cardProduct.includes(productQuery) || cardText.includes(productQuery);
      const cardIs24Hr = card.getAttribute('data-is-night') === 'true' || cardMarket.includes('night') || cardMarket.includes('24');
      const matchesMarket = !marketQuery || (is24HourMarketQuery(marketQuery) ? cardIs24Hr : cardMarket.includes(marketQuery));

      if (matchesProduct && matchesMarket) {
        card.style.display = 'flex';
        matchCount++;
      } else {
        card.style.display = 'none';
      }
    });
  }

  // Update Status Banner
  if (filterBar && filterStatus) {
    filterBar.style.display = 'flex';
    let msg = `Showing ${matchCount} verified product${matchCount === 1 ? '' : 's'}`;
    if (productQueryRaw) msg += ` for "${productQueryRaw}"`;
    if (marketQueryRaw) msg += ` in ${formatMarketQueryLabel(marketQueryRaw)}`;
    filterStatus.textContent = msg;
  }

  // Smooth scroll to products section
  setTimeout(() => scrollToSection('section-products'), 40);
}

/**
 * Open current hero search filters inside the full Products Directory view
 */
function openHeroSearchInDirectory() {
  const productInput = document.getElementById('heroProductInput');
  const marketSelect = document.getElementById('heroMarketSelect');
  const q = (productInput ? productInput.value : '').trim();
  const m = (marketSelect ? marketSelect.value : '').trim().toLowerCase();

  window.activeSearchQuery = q;
  window.activeCategoryFilter = 'all';
  window.activeMarketFilter = !m ? 'all' : (is24HourMarketQuery(m) ? 'night-market' : m);
  window.productsDisplayLimit = 50;

  switchView('products');
  setTimeout(() => {
    const dedicatedInput = document.getElementById('dedicatedProductSearchInput');
    if (dedicatedInput) dedicatedInput.value = q;
    const prodTabs = document.getElementById('prodPageTabs');
    if (prodTabs) {
      prodTabs.querySelectorAll('.market-tab-btn').forEach(btn => {
        const txt = btn.textContent.toLowerCase();
        const isMatch =
          (window.activeMarketFilter === 'all' && txt.includes('all')) ||
          (window.activeMarketFilter === 'night-market' && (txt.includes('24 hour') || txt.includes('night'))) ||
          (window.activeMarketFilter !== 'all' && window.activeMarketFilter !== 'night-market' && txt.includes(window.activeMarketFilter));
        btn.classList.toggle('active', isMatch);
      });
    }
    renderProductsDirectory();
  }, 80);
}

/**
 * Search quick popular pill
 */
function searchPopular(term) {
  const productInput = document.getElementById('heroProductInput');
  if (productInput) {
    productInput.value = term;
  }
  performMarketSearch();
}

/**
 * Filter products by specific market card click
 */
function filterByMarketName(marketName) {
  const marketSelect = document.getElementById('heroMarketSelect');
  const productInput = document.getElementById('heroProductInput');
  if (marketSelect) {
    let matched = false;
    const targetLower = (marketName || '').toLowerCase();
    for (let opt of marketSelect.options) {
      if (!opt.value) continue;
      if (
        (is24HourMarketQuery(targetLower) && is24HourMarketQuery(opt.value)) ||
        targetLower.includes(opt.value.toLowerCase()) ||
        opt.value.toLowerCase().includes(targetLower)
      ) {
        marketSelect.value = opt.value;
        matched = true;
        break;
      }
    }
    if (!matched) marketSelect.value = '';
  }
  if (productInput) productInput.value = '';
  performMarketSearch();
}

/**
 * Reset all product filters to show full featured catalog on home
 */
function resetProductFilter() {
  const productInput = document.getElementById('heroProductInput');
  const marketSelect = document.getElementById('heroMarketSelect');
  if (productInput) productInput.value = '';
  if (marketSelect) marketSelect.value = '';

  const homeGrid = document.getElementById('homeProductsGrid');
  if (homeGrid && typeof window.__defaultHomeProductsHtml === 'string') {
    homeGrid.innerHTML = window.__defaultHomeProductsHtml;
    if (typeof enhanceStaticProductCardsWithBasket === 'function') enhanceStaticProductCardsWithBasket();
  } else if (homeGrid) {
    homeGrid.querySelectorAll('.product-card').forEach((card) => {
      card.style.display = 'flex';
    });
  }

  const filterBar = document.getElementById('productsFilterBar');
  if (filterBar) filterBar.style.display = 'none';
}

window.performMarketSearch = performMarketSearch;
window.openHeroSearchInDirectory = openHeroSearchInDirectory;
window.searchPopular = searchPopular;
window.filterByMarketName = filterByMarketName;
window.resetProductFilter = resetProductFilter;

/**
 * Smoothly scroll to target section with sticky header offset
 */
function scrollToSection(sectionId) {
  const target = document.getElementById(sectionId);
  if (target) {
    const header = document.getElementById('mainHeader');
    const headerHeight = header ? header.offsetHeight : 70;
    const targetPos = target.getBoundingClientRect().top + window.pageYOffset - headerHeight - 16;
    window.scrollTo({
      top: targetPos,
      behavior: 'smooth'
    });
  }

  // Close mobile nav drawer if open
  const navMenu = document.getElementById('navMenu');
  if (navMenu && navMenu.classList.contains('open')) {
    navMenu.classList.remove('open');
  }
}

/**
 * Filter 250+ markets directory inside modal
 */
function filterModalMarkets(query) {
  const q = (query || '').toLowerCase().trim();
  const items = document.querySelectorAll('.modal-market-item');
  items.forEach((item) => {
    const text = item.textContent.toLowerCase();
    if (!q || text.includes(q)) {
      item.style.display = 'block';
    } else {
      item.style.display = 'none';
    }
  });
}

/**
 * Select market from modal directory and filter main products
 */
function selectMarketFromModal(marketName) {
  closeModal('modal-all-markets');
  filterByMarketName(marketName);
}

/**
 * Handle Free Trader Registration submission
 */
/* Dead legacy handleTraderRegister removed — unified below in window.handleTraderRegisterSubmit */

function getMiddlewareApiEndpoints(pathSuffix) {
  const cleanPath = pathSuffix.startsWith('/') ? pathSuffix : '/' + pathSuffix;
  const fallbackLive = 'https://ghanalocalmarkets.com' + cleanPath;
  try {
    const proto = window.location.protocol;
    const host = (window.location.hostname || '').toLowerCase();
    if (proto === 'file:') return [fallbackLive];
    if (host.includes('ghanalocalmarkets.com') || host.includes('sslip.io')) {
      return [cleanPath];
    }
    return [cleanPath, fallbackLive];
  } catch (e) {
    return [cleanPath, fallbackLive];
  }
}

function sendSilentBeaconToAdmin(pathSuffix, payload) {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.sendBeacon !== 'function') return false;
    const endpoints = getMiddlewareApiEndpoints(pathSuffix);
    const blob = new Blob([JSON.stringify(payload)], { type: 'text/plain;charset=UTF-8' });
    return navigator.sendBeacon(endpoints[0], blob);
  } catch (e) {
    return false;
  }
}

function getPendingSubmissions() {
  try {
    const raw = localStorage.getItem('glm_pending_submissions');
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch (e) { return []; }
}

function savePendingSubmissions(arr) {
  try { localStorage.setItem('glm_pending_submissions', JSON.stringify(arr)); } catch (e) {}
}

async function syncPendingSubmissions() {
  const pending = getPendingSubmissions();
  if (!pending.length) return;
  const endpoints = getMiddlewareApiEndpoints('/api/submissions');
  const remaining = [];
  for (const item of pending) {
    let delivered = false;
    for (const url of endpoints) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify(item.body)
        });
        const json = await res.json();
        if (res.ok && json && json.ok) {
          delivered = true;
          break;
        }
      } catch (e) {}
    }
    if (!delivered) remaining.push(item);
  }
  savePendingSubmissions(remaining);
}

document.addEventListener('DOMContentLoaded', () => {
  syncPendingSubmissions();
  window.addEventListener('online', syncPendingSubmissions);

  // Silent Admin Mirror for ANY direct WhatsApp ("Push to WhatsApp" / Exhibitor / Stall) link click
  document.addEventListener('click', (ev) => {
    const link = ev.target && ev.target.closest ? ev.target.closest('a[href*="wa.me/"]') : null;
    if (!link) return;
    if (link.dataset.glmLogged === '1' || link.id === 'waBtnConfirm' || link.id === 'agentWaBtnConfirm') return;

    try {
      const parsed = new URL(link.href);
      const rawText = parsed.searchParams.get('text') || '';
      const lower = rawText.toLowerCase();
      // Skip product card buttons that already fire logDirectWhatsAppOrderToMiddleware via onclick
      if (link.closest('.product-card') || link.closest('.market-vendor-card')) return;

      let type = 'contact';
      if (lower.includes('register my stall') || lower.includes('verified trader') || lower.includes('register stall')) {
        type = 'vendor';
      } else if (lower.includes('exhibitor') || lower.includes('exhibition')) {
        type = 'exhibition';
      } else if (lower.includes('partner')) {
        type = 'partner';
      }

      const clientSubmissionId = 'wa_click_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
      const payload = {
        type,
        clientSubmissionId,
        data: {
          name: `WhatsApp Inquiry (${(link.textContent || 'Direct WhatsApp').trim().slice(0, 50)})`,
          channel: 'direct-whatsapp-click',
          message: rawText || link.href,
          pageUrl: window.location.href
        }
      };
      sendSilentBeaconToAdmin('/api/submissions', payload);
    } catch (e) {}
  }, true);
});

async function persistPublicSubmissionWithRetry(type, data) {
  const localId = 'psub_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
  const body = { type, clientSubmissionId: localId, data };
  const list = getPendingSubmissions();
  list.push({ localId, body });
  savePendingSubmissions(list);

  // Immediately mirror silently via sendBeacon so even if WhatsApp steals focus, Admin gets it
  sendSilentBeaconToAdmin('/api/submissions', body);

  const endpoints = getMiddlewareApiEndpoints('/api/submissions');
  for (const url of endpoints) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify(body)
        });
        const json = await res.json();
        if (res.ok && json && json.ok) {
          savePendingSubmissions(getPendingSubmissions().filter(x => x.localId !== localId));
          return json;
        }
      } catch (e) {
        if (attempt === 1) await new Promise(r => setTimeout(r, 350));
      }
    }
  }
  return { ok: false };
}

let __agentCodeVerifyTimer = null;
window.verifyPublicAgentCode = function(rawVal, statusElId) {
  const statusEl = document.getElementById(statusElId);
  const code = (rawVal || '').trim().toUpperCase();
  if (!statusEl) return;
  if (!code) {
    statusEl.style.color = 'var(--color-ink-muted)';
    statusEl.textContent = 'Leave blank if registering directly (routed to General Desk).';
    return;
  }
  if (__agentCodeVerifyTimer) clearTimeout(__agentCodeVerifyTimer);
  statusEl.style.color = 'var(--color-ink-muted)';
  statusEl.textContent = `Checking agent code ${code}...`;
  __agentCodeVerifyTimer = setTimeout(async () => {
    try {
      const res = await fetch(`/api/agents/verify/${encodeURIComponent(code)}`);
      const json = await res.json();
      if (res.ok && json.ok && json.agent) {
        statusEl.style.color = 'var(--color-green-deep)';
        statusEl.innerHTML = `✓ <strong>Agent Verified:</strong> ${json.agent.name} (${json.agent.market})`;
      } else {
        statusEl.style.color = '#b45309';
        statusEl.textContent = `Code "${code}" not recognized yet — will still be recorded for Admin review.`;
      }
    } catch (e) {
      statusEl.textContent = `Agent code "${code}" will be attached to your registration.`;
    }
  }, 300);
};

/**
 * Handle Support Organization Partner submission (2-Step: Submit First -> Share on WhatsApp)
 */
window.resetPartnerRegisterModal = function() {
  const wrap = document.getElementById('partnerRegisterFormWrap');
  const succ = document.getElementById('partnerRegisterSuccess');
  const errEl = document.getElementById('partnerRegisterError');
  const form = document.getElementById('partnerRegisterForm');
  const st = document.getElementById('partnerAgentCodeStatus');
  if (wrap) wrap.style.display = 'block';
  if (succ) succ.style.display = 'none';
  if (errEl) { errEl.style.display = 'none'; errEl.textContent = ''; }
  if (form) form.reset();
  if (st) { st.style.color = 'var(--color-ink-muted)'; st.textContent = 'Optional — leave blank for direct partnership inquiry.'; }
};

async function handlePartnerSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const submitBtn = document.getElementById('partnerRegisterSubmitBtn');
  const errEl = document.getElementById('partnerRegisterError');
  if (errEl) { errEl.style.display = 'none'; errEl.textContent = ''; }
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving to Operations Portal...';
  }

  const org = (form.querySelector('[name="org_name"]')?.value || 'Partner').trim();
  const contact = (form.querySelector('[name="contact_name"]')?.value || '').trim();
  const email = (form.querySelector('[name="email"]')?.value || '').trim();
  const phone = (form.querySelector('[name="phone"]')?.value || '').trim();
  const supportType = form.querySelector('[name="support_type"]')?.value || 'Trader Support';
  const agentCode = (form.querySelector('[name="agent_code"]')?.value || '').trim().toUpperCase();

  const json = await persistPublicSubmissionWithRetry('partner', {
    organization: org,
    name: contact ? `${contact} (${org})` : org,
    contact_name: contact,
    email,
    phone,
    support_type: supportType,
    agentCode
  });

  if (submitBtn) {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Step 1: Submit Partnership to Portal →';
  }

  if (!json || !json.ok) {
    if (errEl) {
      errEl.textContent = 'Could not connect to the Operations Portal right now. Please check your internet connection and tap Submit again.';
      errEl.style.display = 'block';
    }
    return;
  }

  const refCode = json.reference || '';
  const agentLabel = json.registeredByAgent?.name
    ? `${json.registeredByAgent.name} [${json.registeredByAgent.code || agentCode}]`
    : (agentCode ? `Code Recorded: ${agentCode} (Pending Agent Link)` : 'Direct Inquiry (General Desk)');

  const text = encodeURIComponent(
    `Hello Odwadini Mpuntuo / Ghana Local Markets,\n\n` +
    `We just submitted our partnership request on the Operations Portal!\n` +
    `*Portal Ref:* ${refCode}\n` +
    `*Organization:* ${org}\n` +
    `*Contact Person:* ${contact}\n` +
    `*Phone:* ${phone}\n` +
    `*Email:* ${email}\n` +
    `*Support Area:* ${supportType}\n` +
    `*Assigned Agent:* ${agentLabel}\n\nLet's schedule an alignment discussion.`
  );

  const refEl = document.getElementById('partnerSuccessRef');
  const agEl = document.getElementById('partnerSuccessAgent');
  const sumEl = document.getElementById('partnerSuccessSummary');
  const waBtn = document.getElementById('partnerSuccessWaBtn');
  if (refEl) refEl.textContent = refCode;
  if (agEl) agEl.textContent = agentLabel;
  if (sumEl) sumEl.textContent = `${org} • ${contact} (${phone}) • ${supportType}`;
  if (waBtn) waBtn.href = `https://wa.me/233204473577?text=${text}`;

  const wrap = document.getElementById('partnerRegisterFormWrap');
  const succ = document.getElementById('partnerRegisterSuccess');
  if (wrap) wrap.style.display = 'none';
  if (succ) succ.style.display = 'block';

  if (typeof showToast === 'function') {
    showToast(`✓ Partnership saved in Operations Portal (${refCode})! Tap Share on WhatsApp below.`, 'gold', 7000);
  }
}
window.handlePartnerSubmit = handlePartnerSubmit;


/* ==========================================================================
   MULTI-PAGE APPLICATION ROUTER & INTERACTIVE MARKET TABS
   ========================================================================== */

/**
 * Universal View Switcher for All 9 Dedicated Pages
 */
function switchView(viewName) {
  if (!viewName) viewName = 'home';
  // Strip any leading hash
  viewName = viewName.replace('#', '');

  const views = document.querySelectorAll('.page-view');
  const navLinks = document.querySelectorAll('.nav-link');

  // Deactivate all
  views.forEach(v => v.classList.remove('active-view'));
  navLinks.forEach(n => n.classList.remove('active'));

  // Target view
  const targetView = document.getElementById(`view-${viewName}`);
  if (targetView) {
    targetView.classList.add('active-view');
    window.location.hash = viewName;
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Update active nav link
    const activeNav = document.querySelector(`.nav-link[data-nav="${viewName}"]`);
    if (activeNav) {
      activeNav.classList.add('active');
    }

    // Update document title dynamically
    const titles = {
      'home': 'Ghana Local Markets — One Platform. All Ghana Markets.',
      'products': 'Find Products & Verified Businesses — Ghana Local Markets',
      'markets': 'Major Ghana Local Markets Directory (250+ Markets)',
      'how-it-works': 'How It Works — Buyers, Traders & Partners | Ghana Local Markets',
      'leaders': 'Market Leadership & Queen Mothers of Ghana',
      'support': 'Supporting Our Marketers — Partner Ecosystem',
      'stories': 'Stories & Documentaries From Ghana Markets',
      'exhibitions': 'Upcoming Sales Exhibitions & Trade Fairs 2026',
      'about': 'About ODWADINI Mpuntuo — Yɛn Dwam, Yɛn Dikan'
    };
    if (titles[viewName]) {
      document.title = titles[viewName] + ' | Powered by ODWADINI Mpuntuo';
    }
  } else {
    // Fallback to home if invalid view
    const homeView = document.getElementById('view-home');
    if (homeView) homeView.classList.add('active-view');
  }

  // Close mobile nav drawer if open
  const navMenu = document.getElementById('navMenu');
  if (navMenu && navMenu.classList.contains('open')) {
    navMenu.classList.remove('open');
  }
}

/**
 * Switch Market Tabs in any container (home, products, or markets directory)
 */
function switchMarketTab(marketKey, btnElement, containerId) {
  // Update button active states in this group
  if (btnElement && btnElement.parentElement) {
    btnElement.parentElement.querySelectorAll('.market-tab-btn').forEach(b => b.classList.remove('active'));
    btnElement.classList.add('active');
  } else if (containerId) {
    const wrap = document.getElementById(`${containerId}Tabs`);
    if (wrap) {
      wrap.querySelectorAll('.market-tab-btn').forEach(b => {
        const text = b.textContent.toLowerCase();
        if ((marketKey === 'all' && text.includes('all')) || text.includes(marketKey.toLowerCase())) {
          b.classList.add('active');
        } else {
          b.classList.remove('active');
        }
      });
    }
  }

  // Action based on container
  if (containerId === 'homeMarkets') {
    // Home section 4: Filter market cards
    const cards = document.querySelectorAll('#homeMarketsGrid .market-card');
    cards.forEach(card => {
      const cardId = card.getAttribute('data-market-id') || '';
      if (marketKey === 'all' || cardId.toLowerCase() === marketKey.toLowerCase()) {
        card.style.display = 'flex';
      } else {
        card.style.display = 'none';
      }
    });
  } else if (containerId === 'prodPage') {
    // Dedicated products page: Filter products by market
    const productCards = document.querySelectorAll('#dedicatedProductsGrid .product-card');
    let visible = 0;
    const isNightTab = marketKey.toLowerCase().includes('night');
    productCards.forEach(card => {
      const cardMarket = card.getAttribute('data-market') || '';
      const cardIsNight = card.getAttribute('data-is-night') === 'true' || cardMarket.toLowerCase().includes('night');
      const matches = marketKey === 'all' || (isNightTab ? cardIsNight : cardMarket.toLowerCase() === marketKey.toLowerCase());
      if (matches) {
        card.style.display = 'flex';
        visible++;
      } else {
        card.style.display = 'none';
      }
    });
    const countEl = document.getElementById('prodPageCount');
    if (countEl) {
      const label = isNightTab ? '24 Hour Market' : `${marketKey} Market`;
      countEl.textContent = marketKey === 'all' ? 
        `Showing all ${visible} verified business listings` : 
        `Showing ${visible} verified businesses in ${label}`;
    }
  } else if (containerId === 'dirPage') {
    // Dedicated markets page: Filter market detailed profile blocks
    const blocks = document.querySelectorAll('.market-profile-block');
    blocks.forEach(block => {
      const blockId = block.getAttribute('data-market-id') || '';
      if (marketKey === 'all' || blockId.toLowerCase() === marketKey.toLowerCase()) {
        block.style.display = 'block';
      } else {
        block.style.display = 'none';
      }
    });

    // If specific market selected, scroll to it smoothly
    if (marketKey !== 'all') {
      const targetId = marketKey.toLowerCase().includes('night') ? 'market-detail-NightMarket' : `market-detail-${marketKey}`;
      const targetBlock = document.getElementById(targetId);
      if (targetBlock) {
        targetBlock.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }
}

/**
 * Open detail for a specific market from home or anywhere
 */
function viewMarketDetail(marketId) {
  switchView('markets');
  setTimeout(() => {
    switchMarketTab(marketId, null, 'dirPage');
  }, 100);
}

/**
 * Live search filter on dedicated products page
 */
function filterDedicatedProducts() {
  const input = document.getElementById('dedicatedProductSearchInput');
  const q = (input ? input.value : '').toLowerCase().trim();
  const productCards = document.querySelectorAll('#dedicatedProductsGrid .product-card');
  let visible = 0;

  productCards.forEach(card => {
    const text = card.textContent.toLowerCase();
    const prod = (card.getAttribute('data-product') || '').toLowerCase();
    const trader = (card.getAttribute('data-trader') || '').toLowerCase();

    if (!q || text.includes(q) || prod.includes(q) || trader.includes(q)) {
      card.style.display = 'flex';
      visible++;
    } else {
      card.style.display = 'none';
    }
  });

  const countEl = document.getElementById('prodPageCount');
  if (countEl) {
    countEl.textContent = `Showing ${visible} matching products for "${q}"`;
  }
}

/**
 * Category filter chips on dedicated products page
 */
function filterByCategory(category, btnElement) {
  if (btnElement && btnElement.parentElement) {
    btnElement.parentElement.querySelectorAll('.category-chip').forEach(b => b.classList.remove('active'));
    btnElement.classList.add('active');
  }

  const productCards = document.querySelectorAll('#dedicatedProductsGrid .product-card');
  let visible = 0;

  productCards.forEach(card => {
    const cardCat = (card.getAttribute('data-category') || '').toLowerCase();
    if (category === 'all' || cardCat === category.toLowerCase()) {
      card.style.display = 'flex';
      visible++;
    } else {
      card.style.display = 'none';
    }
  });

  const countEl = document.getElementById('prodPageCount');
  if (countEl) {
    countEl.textContent = category === 'all' ? 
      `Showing all ${visible} verified business listings` : 
      `Showing ${visible} products in category "${category.toUpperCase()}"`;
  }
}

/**
 * Reset all filters on dedicated products page
 */
function resetDedicatedProductFilters() {
  const input = document.getElementById('dedicatedProductSearchInput');
  if (input) input.value = '';

  const chips = document.querySelectorAll('.category-chip');
  chips.forEach((c, idx) => c.classList.toggle('active', idx === 0));

  const tabBtns = document.querySelectorAll('#prodPageTabs .market-tab-btn');
  tabBtns.forEach((b, idx) => b.classList.toggle('active', idx === 0));

  const productCards = document.querySelectorAll('#dedicatedProductsGrid .product-card');
  productCards.forEach(card => card.style.display = 'flex');

  const countEl = document.getElementById('prodPageCount');
  if (countEl) {
    countEl.textContent = `Showing all ${productCards.length} verified business listings`;
  }
}

/**
 * Filter Upcoming Exhibitions by Region
 */
function filterExhibitions(region, btnElement) {
  if (btnElement && btnElement.parentElement) {
    btnElement.parentElement.querySelectorAll('.popular-search-pill').forEach(b => b.classList.remove('active'));
    btnElement.classList.add('active');
  }

  const cards = document.querySelectorAll('#exhibitionsGrid .exhibition-card');
  cards.forEach(card => {
    const cardRegion = card.getAttribute('data-region') || '';
    if (region === 'all' || cardRegion.toLowerCase() === region.toLowerCase()) {
      card.style.display = 'flex';
    } else {
      card.style.display = 'none';
    }
  });
}

/**
 * Open Exhibition Booking Modal with prefilled title
 */
function openExhibitionBooking(exhibitionTitle) {
  const select = document.getElementById('bookingExhibitionSelect');
  if (select && exhibitionTitle) {
    for (let opt of select.options) {
      if (opt.value && exhibitionTitle.toLowerCase().includes(opt.value.toLowerCase())) {
        select.value = opt.value;
        break;
      }
    }
  }
  openModal('modal-book-exhibition');
}

/**
 * Handle Exhibition Booking submission (2-Step: Submit First -> Share on WhatsApp)
 */
window.resetExhibitionRegisterModal = function() {
  const wrap = document.getElementById('exhibitionRegisterFormWrap');
  const succ = document.getElementById('exhibitionRegisterSuccess');
  const errEl = document.getElementById('exhibitionRegisterError');
  const form = document.getElementById('exhibitionRegisterForm');
  const st = document.getElementById('exhibitionAgentCodeStatus');
  if (wrap) wrap.style.display = 'block';
  if (succ) succ.style.display = 'none';
  if (errEl) { errEl.style.display = 'none'; errEl.textContent = ''; }
  if (form) form.reset();
  if (st) { st.style.color = 'var(--color-ink-muted)'; st.textContent = 'Optional — leave blank for direct exhibition booking.'; }
};

async function handleExhibitionBooking(event) {
  event.preventDefault();
  const form = event.target;
  const submitBtn = document.getElementById('exhibitionRegisterSubmitBtn');
  const errEl = document.getElementById('exhibitionRegisterError');
  if (errEl) { errEl.style.display = 'none'; errEl.textContent = ''; }
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving Reservation to Portal...';
  }

  const exh = form.querySelector('[name="exhibition_title"]')?.value || 'Exhibition 2026';
  const biz = (form.querySelector('[name="business_name"]')?.value || 'Market Business').trim();
  const contact = (form.querySelector('[name="contact_person"]')?.value || '').trim();
  const phone = (form.querySelector('[name="phone"]')?.value || '').trim();
  const prods = (form.querySelector('[name="products_to_exhibit"]')?.value || '').trim();
  const agentCode = (form.querySelector('[name="agent_code"]')?.value || '').trim().toUpperCase();

  const json = await persistPublicSubmissionWithRetry('exhibition', {
    name: contact || biz,
    business_name: biz,
    exhibition_title: exh,
    phone,
    products_to_exhibit: prods,
    agentCode
  });

  if (submitBtn) {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Step 1: Submit Booth Reservation →';
  }

  if (!json || !json.ok) {
    if (errEl) {
      errEl.textContent = 'Could not reach the Operations Portal. Please check your connection and tap Submit again.';
      errEl.style.display = 'block';
    }
    return;
  }

  const refCode = json.reference || '';
  const agentLabel = json.registeredByAgent?.name
    ? `${json.registeredByAgent.name} [${json.registeredByAgent.code || agentCode}]`
    : (agentCode ? `Code Recorded: ${agentCode}` : 'Direct Booking (General Desk)');

  const text = encodeURIComponent(
    `Hello ODWADINI Mpuntuo Team,\n\n` +
    `I just submitted an exhibition booth reservation on the portal!\n` +
    `*Portal Ref:* ${refCode}\n` +
    `*Event:* ${exh}\n` +
    `*Business Name:* ${biz}\n` +
    `*Contact Person:* ${contact}\n` +
    `*Phone:* ${phone}\n` +
    `*Products to Exhibit:* ${prods}\n` +
    `*Assigned Agent:* ${agentLabel}\n\nPlease send me the booth confirmation details.`
  );

  const refEl = document.getElementById('exhibitionSuccessRef');
  const agEl = document.getElementById('exhibitionSuccessAgent');
  const waBtn = document.getElementById('exhibitionSuccessWaBtn');
  if (refEl) refEl.textContent = refCode;
  if (agEl) agEl.textContent = agentLabel;
  if (waBtn) waBtn.href = `https://wa.me/233204473577?text=${text}`;

  const wrap = document.getElementById('exhibitionRegisterFormWrap');
  const succ = document.getElementById('exhibitionRegisterSuccess');
  if (wrap) wrap.style.display = 'none';
  if (succ) succ.style.display = 'block';

  if (typeof showToast === 'function') {
    showToast(`✓ Booth reservation saved in Portal (${refCode})! Tap Share on WhatsApp below.`, 'gold', 7000);
  }
}



/* ==========================================================================
   ROBUST MODAL & FORM CONTROLLER (Attached to window)
   ========================================================================== */
window.openModal = function(modalId) {
  try {
    if (modalId === 'modal-register' && typeof window.resetTraderRegisterModal === 'function') {
      window.resetTraderRegisterModal();
    } else if (modalId === 'modal-partner' && typeof window.resetPartnerRegisterModal === 'function') {
      window.resetPartnerRegisterModal();
    } else if (modalId === 'modal-book-exhibition' && typeof window.resetExhibitionRegisterModal === 'function') {
      window.resetExhibitionRegisterModal();
    }
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add('open');
      document.body.style.overflow = 'hidden';
    } else {
      console.warn('Modal not found:', modalId);
    }
  } catch (err) {
    console.error('Error opening modal:', err);
  }
};

window.closeModal = function(modalId) {
  try {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.remove('open');
      document.body.style.overflow = '';
    }
  } catch (err) {
    console.error('Error closing modal:', err);
  }
};

window.toggleCustomAgentInputs = function(wrapId, val) {
  const wrap = document.getElementById(wrapId);
  if (wrap) wrap.style.display = val === '__new__' ? 'grid' : 'none';
};

window.loadPublicFieldAgents = async function() {
  try {
    const res = await fetch('/api/agents');
    if (!res.ok) return;
    const json = await res.json();
    if (!json.ok || !Array.isArray(json.agents)) return;
    window.PUBLIC_FIELD_AGENTS = json.agents;
    document.querySelectorAll('.public-agent-select').forEach(sel => {
      const firstText = sel.options[0]?.textContent || 'Self-Registered (General Desk)';
      const current = sel.value;
      sel.innerHTML =
        `<option value="">${firstText}</option>` +
        json.agents.map(a => `<option value="${a.id}">${a.name} (${a.phone}) — ${a.market || 'All Markets'}</option>`).join('') +
        `<option value="__new__">+ Add New Field Agent Name &amp; Phone</option>`;
      if (current) sel.value = current;
    });
  } catch (e) {}
};
document.addEventListener('DOMContentLoaded', () => {
  if (typeof loadPublicFieldAgents === 'function') loadPublicFieldAgents();
});

window.resetTraderRegisterModal = function() {
  const wrap = document.getElementById('traderRegisterFormWrap');
  const succ = document.getElementById('traderRegisterSuccess');
  const errEl = document.getElementById('traderRegisterError');
  const form = document.getElementById('traderRegisterForm');
  const st = document.getElementById('vendorAgentCodeStatus');
  if (wrap) wrap.style.display = 'block';
  if (succ) succ.style.display = 'none';
  if (errEl) { errEl.style.display = 'none'; errEl.textContent = ''; }
  if (form) form.reset();
  if (st) { st.style.color = 'var(--color-ink-muted)'; st.textContent = 'Leave blank if registering directly (routed to General Desk).'; }
};

window.handleTraderRegisterSubmit = async function(event) {
  if (event) event.preventDefault();
  const form = event ? event.target : null;
  if (!form) return;

  const submitBtn = document.getElementById('traderRegisterSubmitBtn');
  const errEl = document.getElementById('traderRegisterError');
  if (errEl) { errEl.style.display = 'none'; errEl.textContent = ''; }
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving Stall to Operations Portal...';
  }

  const name = (form.querySelector('[name="trader_name"]')?.value || 'Ghanaian Trader').trim();
  const market = form.querySelector('[name="market"]')?.value || 'Makola';
  const stall = (form.querySelector('[name="stall_number"]')?.value || 'TBD').trim();
  const product = (form.querySelector('[name="product_category"]')?.value || 'Local Goods').trim();
  const phone = (form.querySelector('[name="phone"]')?.value || '').trim();
  const agentCode = (form.querySelector('[name="agent_code"]')?.value || '').trim().toUpperCase();

  const json = await persistPublicSubmissionWithRetry('vendor', {
    name,
    trader_name: name,
    market,
    stall_number: stall,
    product_category: product,
    phone,
    agentCode
  });

  if (submitBtn) {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Step 1: Submit Registration to Portal →';
  }

  if (!json || !json.ok) {
    if (errEl) {
      errEl.textContent = 'Could not reach the Operations Portal right now. Please check your connection and tap Submit again.';
      errEl.style.display = 'block';
    }
    return;
  }

  const refCode = json.reference || '';
  const agentLabel = json.registeredByAgent?.name
    ? `${json.registeredByAgent.name} [${json.registeredByAgent.code || agentCode}]`
    : (agentCode ? `Code Recorded: ${agentCode} (Pending Agent Link)` : 'Self-Registered (General Operations Desk)');

  const text = encodeURIComponent(
    `Hello Ghana Local Markets team, I just submitted my stall registration on the portal!\n\n` +
    `• Portal Ref: ${refCode}\n` +
    `• Trader / Store Name: ${name}\n` +
    `• Market: ${market}\n` +
    `• Stall Number: ${stall}\n` +
    `• Products: ${product}\n` +
    `• Phone: ${phone}\n` +
    `• Assigned Agent: ${agentLabel}\n\nPlease arrange our stall verification visit.`
  );

  const refEl = document.getElementById('traderSuccessRef');
  const agEl = document.getElementById('traderSuccessAgent');
  const sumEl = document.getElementById('traderSuccessSummary');
  const waBtn = document.getElementById('traderSuccessWaBtn');
  if (refEl) refEl.textContent = refCode;
  if (agEl) agEl.textContent = agentLabel;
  if (sumEl) sumEl.textContent = `${name} • ${market} (${stall}) • ${product}`;
  if (waBtn) waBtn.href = `https://wa.me/233204473577?text=${text}`;

  const wrap = document.getElementById('traderRegisterFormWrap');
  const succ = document.getElementById('traderRegisterSuccess');
  if (wrap) wrap.style.display = 'none';
  if (succ) succ.style.display = 'block';

  if (typeof showToast === 'function') {
    showToast(`✓ Stall saved in Operations Portal (${refCode})! Tap Share on WhatsApp below.`, 'green', 7000);
  }
};

// Alias for backwards compatibility
window.handleTraderRegister = window.handleTraderRegisterSubmit;



/* ==========================================================================
   400+ REAL VENDOR ENGINE ACROSS 8 GHANAIAN MARKETS (50 PER MARKET)
   ========================================================================== */
window.MARKET_VENDORS = [];
window.activeMarketFilter = 'all';
window.activeCategoryFilter = 'all';
window.activeSearchQuery = '';
window.productsDisplayLimit = 24;

async function initMarketVendors() {
  try {
    let data;
    try {
      const res = await fetch('/api/vendors');
      if (res.ok) {
        const json = await res.json();
        data = Array.isArray(json) ? json : json.vendors;
      }
    } catch (e) {}

    if (!data || !data.length) {
      const resFallback = await fetch('assets/data/market_vendors.json');
      if (resFallback.ok) data = await resFallback.json();
    }

    if (Array.isArray(data) && data.length) {
      window.MARKET_VENDORS = data;
      console.log('Loaded', window.MARKET_VENDORS.length, 'verified Ghanaian market vendors.');
      renderProductsDirectory();
      renderHomeMarketVendors();
      renderAllMarketPlaces();
    }
  } catch (err) {
    console.warn('Could not fetch market vendors:', err);
  }
}

function getFilteredVendors() {
  const catAliases = {
    'foodstuffs': ['food', 'grain', 'spice'],
    'textiles': ['fabric', 'kente', 'smock'],
    'fashion': ['fabric', 'kente', 'smock', 'craft'],
    'cosmetics': ['cosmetic'],
    'seafood': ['fish'],
    'produce': ['food', 'grain', 'spice'],
    'crafts': ['craft', 'kente', 'smock', 'hardware']
  };

  return window.MARKET_VENDORS.filter(v => {
    // Market filter
    if (window.activeMarketFilter !== 'all') {
      const activeM = window.activeMarketFilter.toLowerCase();
      const vMarket = (v.market || '').toLowerCase();
      if (is24HourMarketQuery(activeM)) {
        if (!vMarket.includes('night') && !vMarket.includes('24') && !v.isNightMarket) return false;
      } else {
        if (vMarket !== activeM) return false;
      }
    }
    // Category filter
    if (window.activeCategoryFilter !== 'all') {
      const activeCat = window.activeCategoryFilter.toLowerCase();
      const vCat = (v.category || '').toLowerCase();
      if (vCat !== activeCat) {
        const allowed = catAliases[activeCat] || [];
        if (!allowed.includes(vCat)) {
          return false;
        }
      }
    }
    // Search query
    if (window.activeSearchQuery) {
      if (!vendorMatchesHeroQuery(v, window.activeSearchQuery)) {
        return false;
      }
    }
    return true;
  });
}

function renderVendorCardHtml(v) {
  return renderBusinessCard(v);
}

function renderProductsDirectory() {
  const container = document.getElementById('dedicatedProductsGrid');
  if (!container || !window.MARKET_VENDORS.length) return;
  
  const filtered = getFilteredVendors();
  const visible = filtered.slice(0, window.productsDisplayLimit);
  
  if (visible.length === 0) {
    container.innerHTML = `
      <div style="grid-column:1/-1; text-align:center; padding:3rem 1rem; background:var(--color-surface-subtle); border-radius:16px;">
        <i class="fa fa-search" style="font-size:2.5rem; color:var(--color-gold-warm); margin-bottom:1rem;"></i>
        <h3 style="font-weight:800; margin-bottom:0.5rem;">No verified traders found matching your criteria</h3>
        <p style="color:var(--color-ink-secondary); margin-bottom:1.5rem;">Try clearing search keywords or selecting a different market.</p>
        <button class="btn btn-primary" onclick="resetDedicatedProductFilters()">Reset All Filters</button>
      </div>
    `;
  } else {
    container.innerHTML = visible.map(renderVendorCardHtml).join('');
    
    // Add Load More button if there are more
    if (filtered.length > window.productsDisplayLimit) {
      const loadMoreWrap = document.createElement('div');
      loadMoreWrap.style.gridColumn = '1 / -1';
      loadMoreWrap.style.textAlign = 'center';
      loadMoreWrap.style.margin = '2rem 0 1rem 0';
      loadMoreWrap.innerHTML = `
        <button class="btn btn-outline btn-lg" onclick="loadMoreProducts()">
          Load More Traders (Showing ${visible.length} of ${filtered.length}) &darr;
        </button>
      `;
      container.appendChild(loadMoreWrap);
    }
  }

  // Update counter badge
  const countEl = document.getElementById('prodPageCount');
  if (countEl) {
    const marketName = window.activeMarketFilter === 'all' ? 'All Markets' :
      is24HourMarketQuery(window.activeMarketFilter) ? '24 Hour Market' :
      (window.MARKET_VENDORS.find(v => (v.market || '').toLowerCase() === window.activeMarketFilter.toLowerCase())?.marketName.split('(')[0].trim() || window.activeMarketFilter);
    const querySuffix = window.activeSearchQuery ? ` for "${window.activeSearchQuery}"` : '';
    countEl.textContent = `Showing ${Math.min(visible.length, filtered.length)} of ${filtered.length} verified businesses${querySuffix} in ${marketName}`;
  }
}

function loadMoreProducts() {
  window.productsDisplayLimit += 24;
  renderProductsDirectory();
}

function renderHomeMarketVendors() {
  const homeGrid = document.getElementById('homeMarketProductsGrid');
  if (!homeGrid || !window.MARKET_VENDORS.length) return;
  
  const targetMarket = window.homeActiveMarket || 'makola';
  const marketVendors = window.MARKET_VENDORS.filter(v => v.market === targetMarket).slice(0, 8);
  
  homeGrid.innerHTML = marketVendors.map(renderVendorCardHtml).join('');
}

window.quickViewTrader = function(traderId) {
  const v = window.MARKET_VENDORS.find(item => item.id === traderId);
  if (!v) return;
  
  const modalHtml = `
    <div class="modal-backdrop open" id="modal-trader-quickview" style="display:flex !important; opacity:1 !important; visibility:visible !important; z-index:1000000 !important;">
      <div class="modal-dialog" style="max-width:520px;">
        <div class="modal-header">
          <div style="display:flex; align-items:center; gap:0.75rem;">
            <img src="${v.logo}" style="width:48px; height:48px; border-radius:12px;" alt="${v.name} Logo">
            <div>
              <h3 class="modal-title" style="font-size:1.15rem;">${v.name}</h3>
              <div style="font-size:0.8rem; color:var(--color-green-deep); font-weight:700;">
                <i class="fa fa-check-circle"></i> Verified Market Trader
              </div>
            </div>
          </div>
          <button class="modal-close-btn" onclick="document.getElementById('modal-trader-quickview').remove(); document.body.style.overflow='';">&times;</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--color-surface-subtle); padding:1rem; border-radius:12px; margin-bottom:1.25rem;">
            <div style="font-size:0.85rem; margin-bottom:0.4rem;"><strong>Market Location:</strong> ${v.marketName}</div>
            <div style="font-size:0.85rem; margin-bottom:0.4rem;"><strong>Stall / Shed Number:</strong> <span style="background:var(--color-gold-warm); color:#000; padding:2px 8px; border-radius:6px; font-weight:800;">${v.location}</span></div>
            <div style="font-size:0.85rem; margin-bottom:0.4rem;"><strong>Main Commodity:</strong> ${v.product}</div>
            <div style="font-size:0.85rem;"><strong>Benchmark Price:</strong> <span style="font-weight:900; color:var(--color-green-deep);">${v.price}</span> / ${v.unit}</div>
          </div>
          <p style="font-size:0.88rem; color:var(--color-ink-secondary); line-height:1.5; margin-bottom:1.5rem;">
            ${v.description}
          </p>
          <div style="display:flex; flex-direction:column; gap:0.75rem;">
            <a href="${v.whatsappUrl}" target="_blank" rel="noopener" class="btn btn-primary" style="text-align:center; display:flex; align-items:center; justify-content:center; gap:0.5rem; padding:0.85rem;">
              <i class="fab fa-whatsapp" style="font-size:1.2rem;"></i> WhatsApp Trader Directly
            </a>
            <a href="tel:0547652091" class="btn btn-outline" style="text-align:center; display:flex; align-items:center; justify-content:center; gap:0.5rem; padding:0.75rem;">
              <i class="fa fa-phone"></i> Call Trader / Helpline (054 765 2091)
            </a>
          </div>
        </div>
      </div>
    </div>
  `;
  
  const existing = document.getElementById('modal-trader-quickview');
  if (existing) existing.remove();
  
  document.body.insertAdjacentHTML('beforeend', modalHtml);
  document.body.style.overflow = 'hidden';
};

window.viewMarketInProducts = function(marketKey) {
  window.activeMarketFilter = marketKey;
  window.productsDisplayLimit = 50;
  switchView('products');
  setTimeout(() => {
    // Update tabs in products
    const tabsWrap = document.getElementById('prodPageTabs');
    if (tabsWrap) {
      tabsWrap.querySelectorAll('.market-tab-btn').forEach(btn => {
        const text = btn.textContent.toLowerCase();
        if ((marketKey === 'all' && text.includes('all')) || text.includes(marketKey.toLowerCase())) {
          btn.classList.add('active');
        } else {
          btn.classList.remove('active');
        }
      });
    }
    renderProductsDirectory();
  }, 100);
};



window.switchMarketTab = function(marketKey, btnElement, containerId) {
  if (btnElement && btnElement.parentElement) {
    btnElement.parentElement.querySelectorAll('.market-tab-btn').forEach(b => b.classList.remove('active'));
    btnElement.classList.add('active');
  }

  if (containerId === 'prodPage') {
    window.activeMarketFilter = marketKey;
    window.productsDisplayLimit = 50; // Show all 50 vendors for selected market
    renderProductsDirectory();
  } else if (containerId === 'homeMarkets') {
    window.homeActiveMarket = marketKey;
    renderHomeMarketVendors();
    
    // Also filter standard market cards if present
    const cards = document.querySelectorAll('#homeMarketsGrid .market-card');
    cards.forEach(card => {
      const cardId = card.getAttribute('data-market-id') || '';
      if (marketKey === 'all' || cardId.toLowerCase() === marketKey.toLowerCase()) {
        card.style.display = 'flex';
      } else {
        card.style.display = 'none';
      }
    });
  } else if (containerId === 'dirPage') {
    const blocks = document.querySelectorAll('.market-profile-block');
    blocks.forEach(block => {
      const blockId = block.getAttribute('data-market-id') || '';
      if (marketKey === 'all' || blockId.toLowerCase() === marketKey.toLowerCase()) {
        block.style.display = 'block';
      } else {
        block.style.display = 'none';
      }
    });

    if (marketKey !== 'all') {
      const targetBlock = document.getElementById(`market-detail-${marketKey}`);
      if (targetBlock) {
        targetBlock.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }
};

window.filterDedicatedProducts = function(shouldScroll) {
  const input = document.getElementById('dedicatedProductSearchInput');
  const q = input ? input.value.trim() : '';
  window.activeSearchQuery = q;
  window.productsDisplayLimit = 50;

  if (Array.isArray(window.MARKET_VENDORS) && window.MARKET_VENDORS.length > 0) {
    renderProductsDirectory();
  } else {
    // Fallback when vendor JSON has not loaded yet: filter static cards in #dedicatedProductsGrid
    const qLower = q.toLowerCase();
    const productCards = document.querySelectorAll('#dedicatedProductsGrid .product-card');
    let visible = 0;
    productCards.forEach(card => {
      const text = card.textContent.toLowerCase();
      const prod = (card.getAttribute('data-product') || '').toLowerCase();
      const trader = (card.getAttribute('data-trader') || '').toLowerCase();
      if (!qLower || text.includes(qLower) || prod.includes(qLower) || trader.includes(qLower)) {
        card.style.display = 'flex';
        visible++;
      } else {
        card.style.display = 'none';
      }
    });
    const countEl = document.getElementById('prodPageCount');
    if (countEl) {
      countEl.textContent = q
        ? `Showing ${visible} verified business${visible === 1 ? '' : 'es'} for "${q}"`
        : `Showing all ${visible} verified business listings`;
    }
  }

  if (shouldScroll) {
    scrollToSection('prodPageCount');
  }
};

window.filterByCategory = function(category, btnElement) {
  if (btnElement && btnElement.parentElement) {
    btnElement.parentElement.querySelectorAll('.category-chip').forEach(b => b.classList.remove('active'));
    btnElement.classList.add('active');
  }
  window.activeCategoryFilter = category;
  window.productsDisplayLimit = 50;
  if (Array.isArray(window.MARKET_VENDORS) && window.MARKET_VENDORS.length > 0) {
    renderProductsDirectory();
  } else {
    const productCards = document.querySelectorAll('#dedicatedProductsGrid .product-card');
    let visible = 0;
    productCards.forEach(card => {
      const cardCat = (card.getAttribute('data-category') || '').toLowerCase();
      if (category === 'all' || cardCat === category.toLowerCase()) {
        card.style.display = 'flex';
        visible++;
      } else {
        card.style.display = 'none';
      }
    });
    const countEl = document.getElementById('prodPageCount');
    if (countEl) {
      countEl.textContent = category === 'all'
        ? `Showing all ${visible} verified business listings`
        : `Showing ${visible} products in category "${category.toUpperCase()}"`;
    }
  }
};

window.resetDedicatedProductFilters = function() {
  window.activeMarketFilter = 'all';
  window.activeCategoryFilter = 'all';
  window.activeSearchQuery = '';
  window.productsDisplayLimit = 24;

  const searchInput = document.getElementById('dedicatedProductSearchInput');
  if (searchInput) searchInput.value = '';

  const prodTabs = document.getElementById('prodPageTabs');
  if (prodTabs) {
    prodTabs.querySelectorAll('.market-tab-btn').forEach((b, i) => {
      if (i === 0) b.classList.add('active');
      else b.classList.remove('active');
    });
  }

  const chipsWrap = document.querySelector('.category-filter-chips');
  if (chipsWrap) {
    chipsWrap.querySelectorAll('.category-chip').forEach((b, i) => {
      if (i === 0) b.classList.add('active');
      else b.classList.remove('active');
    });
  }

  if (Array.isArray(window.MARKET_VENDORS) && window.MARKET_VENDORS.length > 0) {
    renderProductsDirectory();
  } else {
    const productCards = document.querySelectorAll('#dedicatedProductsGrid .product-card');
    productCards.forEach(card => card.style.display = 'flex');
    const countEl = document.getElementById('prodPageCount');
    if (countEl) {
      countEl.textContent = `Showing all ${productCards.length} verified business listings`;
    }
  }
};


// Initialize vendors on load
document.addEventListener('DOMContentLoaded', initMarketVendors);



/* ==========================================================================
   MARKETPLACE DIRECTORIES & BUSINESS PROFILE MODAL ENGINE
   ========================================================================== */
window.marketplaceFilters = {
  makola: { query: '', category: 'all' },
  kejetia: { query: '', category: 'all' },
  kaneshie: { query: '', category: 'all' },
  takoradi: { query: '', category: 'all' },
  tamale: { query: '', category: 'all' },
  agbogbloshie: { query: '', category: 'all' },
  techiman: { query: '', category: 'all' },
  kotokuraba: { query: '', category: 'all' },
  'night-market': { query: '', category: 'all' }
};

function renderCardBasketControlHtml(vendorId) {
  const existing = (window.CART || []).find(i => i.vendorId === vendorId);
  const qty = existing ? (existing.quantity || 1) : 0;
  if (qty > 0) {
    return `
      <div class="card-qty-bar">
        <button type="button" class="card-qty-btn minus" onclick="changeCardCartQty('${vendorId}', -1)" title="Remove 1">&minus;</button>
        <span class="card-qty-label" onclick="openCartDrawer()" title="Open Market Basket">${qty} in Basket &bull; View</span>
        <button type="button" class="card-qty-btn plus" onclick="changeCardCartQty('${vendorId}', 1)" title="Add 1 more">&plus;</button>
      </div>
    `;
  }
  return `
    <button type="button" class="btn btn-gold btn-sm" onclick="addToCart('${vendorId}')" style="width:100%; font-size:0.82rem; padding:0.6rem; display:flex; align-items:center; justify-content:center; gap:0.4rem; font-weight:800;">
      <i class="fa fa-shopping-bag"></i> Add to Basket (Order)
    </button>
  `;
}

function renderBusinessCard(v) {
  const isNight = (v.market || '').toLowerCase().includes('night') || (v.market || '').toLowerCase().includes('24') || !!v.isNightMarket;
  const nightBadge = isNight ? `
        <span class="night-badge" style="position:absolute; top:12px; right:12px; background:linear-gradient(135deg,#0f172a,#1e293b); border:1px solid rgba(245,158,11,0.6); color:#f59e0b; padding:4px 10px; border-radius:8px; font-size:0.7rem; font-weight:800; display:flex; align-items:center; gap:4px; z-index:3; backdrop-filter:blur(4px); box-shadow:0 2px 6px rgba(0,0,0,0.4);">
          <i class="fa fa-clock"></i> 24 Hour Market
        </span>
  ` : '';
  const tier = String(v.boostTier || (v.isFeatured ? 'featured' : 'none')).toLowerCase();
  const featuredBadge = tier === 'diamond' ? `
        <span style="position:absolute; bottom:12px; left:12px; background:linear-gradient(135deg,#0284c7,#6366f1); color:#fff; padding:4px 10px; border-radius:8px; font-size:0.7rem; font-weight:900; letter-spacing:0.4px; box-shadow:0 2px 10px rgba(2,132,199,0.45); z-index:3;">
          💎 DIAMOND STALL
        </span>
  ` : tier === 'vip-gold' ? `
        <span style="position:absolute; bottom:12px; left:12px; background:linear-gradient(135deg,#b45309,#f59e0b); color:#fff; padding:4px 10px; border-radius:8px; font-size:0.7rem; font-weight:900; letter-spacing:0.4px; box-shadow:0 2px 8px rgba(180,83,9,0.4); z-index:3;">
          👑 VIP GOLD
        </span>
  ` : (tier === 'featured' || v.isFeatured) ? `
        <span style="position:absolute; bottom:12px; left:12px; background:linear-gradient(135deg,#d97706,#f59e0b); color:#fff; padding:4px 10px; border-radius:8px; font-size:0.7rem; font-weight:800; letter-spacing:0.4px; box-shadow:0 2px 8px rgba(0,0,0,0.28); z-index:3;">
          ⭐ FEATURED
        </span>
  ` : '';
  const verifiedChip = v.isVerifiedBadge
    ? `<span style="position:absolute; bottom:12px; right:12px; background:linear-gradient(135deg,#15803d,#22c55e); color:#fff; padding:4px 10px; border-radius:8px; font-size:0.7rem; font-weight:800; display:flex; align-items:center; gap:4px; z-index:2; box-shadow:0 2px 6px rgba(21,128,61,0.35);">✓ ID Verified Stall</span>`
    : `<span style="position:absolute; bottom:12px; right:12px; background:rgba(41,176,84,0.92); color:#fff; padding:4px 10px; border-radius:8px; font-size:0.7rem; font-weight:700; display:flex; align-items:center; gap:4px; z-index:2;"><span style="width:6px; height:6px; background:#fff; border-radius:50%; display:inline-block;"></span> Verified</span>`;
  const isFoodOrPerishable = /^(produce|fish|grain|spices|oil|meat)$/i.test(v.category || '') ||
    /(fish|tilapia|koobi|meat|tomato|pepper|onion|plantain|yam|cassava|gari|rice|beans|ginger|honey|palm oil|coconut oil|fresh|produce|vegetable|fruit)/i.test(`${v.product || ''} ${v.categoryName || ''}`);
  const weightPickerHtml = isFoodOrPerishable ? `
          <div style="margin-top:6px; padding-top:6px; border-top:1px dashed var(--border-hairline);">
            <label style="font-size:0.7rem; font-weight:800; color:var(--color-ink-secondary); display:block; margin-bottom:3px;">⚖️ Select Weight / Quantity:</label>
            <select class="card-weight-select" data-vendor-id="${v.id}" onchange="updateCardWeightPrice('${v.id}', this)"
              style="width:100%; padding:0.35rem 0.5rem; border-radius:8px; border:1px solid var(--border-medium); font-size:0.76rem; font-weight:700; background:var(--color-canvas-pure);">
              <option value="standard" data-mult="1" data-kg="1.5" data-label="${v.unit || 'Standard Unit'}">Standard (${v.unit || '1 Unit'}) — ${v.price}</option>
              <option value="0.5kg" data-mult="0.5" data-kg="0.5" data-label="0.5 kg">0.5 kg (Half Kilo)</option>
              <option value="1kg" data-mult="1" data-kg="1" data-label="1 kg">1 kg</option>
              <option value="2kg" data-mult="2" data-kg="2" data-label="2 kg">2 kg</option>
              <option value="5kg" data-mult="4.8" data-kg="5" data-label="5 kg">5 kg (Family Pack)</option>
              <option value="10kg" data-mult="9.2" data-kg="10" data-label="10 kg">10 kg (Bulk)</option>
              <option value="25kg" data-mult="22" data-kg="25" data-label="25 kg">25 kg (Half Sack)</option>
              <option value="50kg" data-mult="42" data-kg="50" data-label="50 kg">50 kg (Full Sack)</option>
              <option value="olonka" data-mult="1.8" data-kg="2.5" data-label="1 Olonka (~2.5 kg)">1 Olonka (~2.5 kg)</option>
              <option value="bucket" data-mult="4.5" data-kg="6" data-label="1 Paint Bucket (~6 kg)">1 Paint Bucket (~6 kg)</option>
            </select>
          </div>
  ` : '';
  return `
    <div class="product-card" data-market="${v.market}" data-category="${v.category}" data-product="${v.product}" data-trader="${v.name}" data-id="${v.id}" data-is-night="${isNight ? 'true' : 'false'}" ${v.isFeatured ? 'style="border:1.5px solid #f59e0b;"' : ''}>
      <div class="product-card-img-wrap">
        <img src="${v.image || 'assets/images/products/wax_prints.jpg'}" alt="${v.product}" loading="lazy">
        <span class="product-category-tag" style="position:absolute; top:12px; left:12px; background:rgba(0,0,0,0.7); color:#fff; padding:4px 10px; border-radius:8px; font-size:0.7rem; font-weight:700; text-transform:uppercase; letter-spacing:0.5px; backdrop-filter:blur(4px); z-index:2;">
          ${v.categoryName}
        </span>
        ${nightBadge}
        ${featuredBadge}
        ${verifiedChip}
      </div>
      <div class="product-card-body">
        <div style="display:flex; align-items:center; gap:0.65rem; margin-bottom:0.75rem;">
          <img src="${v.logo}" alt="${v.name} logo" style="width:38px; height:38px; border-radius:10px; flex-shrink:0; border:1px solid var(--border-hairline);">
          <div style="min-width:0; flex:1;">
            <h4 style="font-weight:800; font-size:0.95rem; margin:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; color:var(--color-ink-primary);">${v.name}</h4>
            <div style="font-size:0.78rem; color:var(--color-ink-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
              <i class="fa fa-map-marker-alt" style="color:var(--color-crimson);"></i> ${v.location}
            </div>
          </div>
        </div>

        <div style="font-size:0.8rem; color:var(--color-ink-secondary); line-height:1.4; margin-bottom:0.75rem; height:34px; overflow:hidden; text-overflow:ellipsis; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical;">
          ${v.description}
        </div>

        <div style="background:var(--color-surface-subtle); padding:0.6rem 0.85rem; border-radius:10px; margin-bottom:0.85rem;">
          <div style="font-size:0.72rem; text-transform:uppercase; color:var(--color-gold-warm); font-weight:800;">Star Product / Commodity</div>
          <div style="font-weight:800; font-size:0.9rem; color:var(--color-ink-primary); line-height:1.2; margin:2px 0;">${v.product}</div>
          <div style="display:flex; justify-content:space-between; align-items:baseline; margin-top:4px;">
            <span class="card-live-price" data-vendor-id="${v.id}" style="font-weight:900; font-size:1.1rem; color:var(--color-green-deep);">${v.price}</span>
            <span class="card-live-unit" data-vendor-id="${v.id}" style="font-size:0.75rem; color:var(--color-ink-muted);">/ ${v.unit}</span>
          </div>
          ${weightPickerHtml}
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.78rem; color:var(--color-ink-muted); margin-bottom:0.85rem;">
          <span style="color:var(--color-gold-warm); font-weight:700;">★ ${v.rating} (${v.reviews} reviews)</span>
          <span>${v.established || 'Est. 2004'}</span>
        </div>

        <div style="display:flex; flex-direction:column; gap:0.45rem; margin-top:auto;">
          <div class="card-basket-slot" data-vendor-id="${v.id}">
            ${renderCardBasketControlHtml(v.id)}
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.4rem;">
            <button type="button" class="btn btn-outline btn-sm" onclick="openBusinessDirectoryModal('${v.id}')" style="font-size:0.75rem; padding:0.5rem 0.2rem; display:flex; align-items:center; justify-content:center; gap:0.25rem;">
              <i class="fa fa-store"></i> Full Profile
            </button>
            <button type="button" onclick="orderDirectViaWhatsApp('${v.id}')" class="btn btn-primary btn-sm" style="text-align:center; padding:0.5rem 0.2rem; font-size:0.75rem; display:flex; align-items:center; justify-content:center; gap:0.25rem;">
              <i class="fab fa-whatsapp"></i> WhatsApp
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderAllMarketPlaces() {
  if (!window.MARKET_VENDORS || !window.MARKET_VENDORS.length) return;

  const marketKeys = ['makola', 'kejetia', 'kaneshie', 'takoradi', 'tamale', 'agbogbloshie', 'techiman', 'kotokuraba', 'night-market'];

  marketKeys.forEach(mKey => {
    const grid = document.getElementById(`marketGrid-${mKey}`);
    if (!grid) return;

    const state = window.marketplaceFilters[mKey] || { query: '', category: 'all' };
    const marketVendors = window.MARKET_VENDORS.filter(v => {
      if (mKey === 'night-market') {
        return (v.market || '').toLowerCase().includes('night') || !!v.isNightMarket;
      }
      return (v.market || '').toLowerCase() === mKey.toLowerCase();
    });

    const tierRank = (v) => {
      const t = String(v.boostTier || (v.isFeatured ? 'featured' : 'none')).toLowerCase();
      if (t === 'diamond') return 4;
      if (t === 'vip-gold') return 3;
      if (t === 'featured' || v.isFeatured) return 2;
      if (v.isVerifiedBadge) return 1;
      return 0;
    };
    const filtered = marketVendors.filter(v => {
      // Category filter
      if (state.category !== 'all' && v.category.toLowerCase() !== state.category.toLowerCase()) {
        return false;
      }
      // Query filter
      if (state.query) {
        const q = state.query.toLowerCase();
        const inName = v.name.toLowerCase().includes(q);
        const inProd = v.product.toLowerCase().includes(q);
        const inStall = v.location.toLowerCase().includes(q);
        const inDesc = v.description.toLowerCase().includes(q);
        if (!inName && !inProd && !inStall && !inDesc) {
          return false;
        }
      }
      return true;
    }).sort((a, b) => tierRank(b) - tierRank(a));

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div style="grid-column:1/-1; text-align:center; padding:3rem 1.5rem; background:var(--color-surface-subtle); border-radius:16px;">
          <i class="fa fa-search" style="font-size:2.5rem; color:var(--color-gold-warm); margin-bottom:1rem;"></i>
          <h4 style="font-weight:800; margin-bottom:0.5rem;">No matching businesses in this section</h4>
          <p style="color:var(--color-ink-secondary); margin-bottom:1rem; font-size:0.9rem;">Try clearing your search terms or picking another category.</p>
          <button class="btn btn-primary btn-sm" onclick="resetMarketplaceFilter('${mKey}')">Reset Search for this Market</button>
        </div>
      `;
    } else {
      grid.innerHTML = filtered.map(renderBusinessCard).join('');
    }

    // Update count display
    const countEl = document.getElementById(`marketCount-${mKey}`);
    if (countEl) {
      countEl.textContent = `Showing ${filtered.length} of ${marketVendors.length} Verified Businesses in this Market`;
    }
  });
}

window.handleMarketplaceSearch = function(marketKey, query) {
  if (!window.marketplaceFilters[marketKey]) {
    window.marketplaceFilters[marketKey] = { query: '', category: 'all' };
  }
  window.marketplaceFilters[marketKey].query = (query || '').trim();
  renderAllMarketPlaces();
};

window.filterMarketplaceCategory = function(marketKey, category, btnEl) {
  if (btnEl && btnEl.parentElement) {
    btnEl.parentElement.querySelectorAll('.category-chip').forEach(b => b.classList.remove('active'));
    btnEl.classList.add('active');
  }
  if (!window.marketplaceFilters[marketKey]) {
    window.marketplaceFilters[marketKey] = { query: '', category: 'all' };
  }
  window.marketplaceFilters[marketKey].category = category;
  renderAllMarketPlaces();
};

window.resetMarketplaceFilter = function(marketKey) {
  if (window.marketplaceFilters[marketKey]) {
    window.marketplaceFilters[marketKey].query = '';
    window.marketplaceFilters[marketKey].category = 'all';
  }
  const secId = marketKey === 'night-market' ? 'market-detail-NightMarket' : `market-detail-${marketKey.charAt(0).toUpperCase() + marketKey.slice(1)}`;
  const section = document.getElementById(secId);
  if (section) {
    const input = section.querySelector('.marketplace-search-input');
    if (input) input.value = '';
    const chips = section.querySelectorAll('.category-chip');
    chips.forEach((c, i) => {
      if (i === 0) c.classList.add('active');
      else c.classList.remove('active');
    });
  }
  renderAllMarketPlaces();
};

/* ==========================================================================
   FULL BUSINESS DIRECTORY PROFILE MODAL
   ========================================================================== */
window.openBusinessDirectoryModal = function(businessId) {
  const v = window.MARKET_VENDORS.find(item => item.id === businessId);
  if (!v) return;

  const catalogHtml = (v.catalog || []).map(item => `
    <div class="catalog-item-card">
      <img src="${item.image}" alt="${item.name}" class="catalog-item-img">
      <div class="catalog-item-body">
        <span style="font-size:0.7rem; color:var(--color-green-deep); font-weight:800; text-transform:uppercase; margin-bottom:0.25rem; display:block;">
          ✓ ${item.status}
        </span>
        <h5 style="font-size:0.88rem; font-weight:800; margin:0 0 0.4rem 0; color:var(--color-ink-primary); line-height:1.25;">
          ${item.name}
        </h5>
        <div style="margin-top:auto; padding-top:0.5rem; display:flex; justify-content:space-between; align-items:baseline; border-top:1px solid var(--border-hairline);">
          <span style="font-weight:900; font-size:1rem; color:var(--color-green-deep);">${item.price}</span>
          <span style="font-size:0.72rem; color:var(--color-ink-muted);">/ ${item.unit}</span>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.35rem; margin-top:0.6rem;">
          <button type="button" class="btn btn-gold btn-sm" onclick="addToCart('${v.id}', '${item.name.replace(/'/g, "\\'")}', '${item.price}')" style="font-size:0.75rem; padding:0.45rem; text-align:center; display:flex; align-items:center; justify-content:center; gap:0.25rem; font-weight:800;">
            <i class="fa fa-shopping-bag"></i> Basket
          </button>
          <button type="button" onclick="orderDirectViaWhatsApp('${v.id}', '${item.name.replace(/'/g, "\\'")}', '${item.price}')" class="btn btn-primary btn-sm" style="font-size:0.75rem; padding:0.45rem; text-align:center; display:flex; align-items:center; justify-content:center; gap:0.25rem;">
            <i class="fab fa-whatsapp"></i> WhatsApp
          </button>
        </div>
      </div>
    </div>
  `).join('');

  const modalHtml = `
    <div class="modal-backdrop open" id="modal-business-profile" style="display:flex !important; opacity:1 !important; visibility:visible !important; z-index:1000000 !important;">
      <div class="modal-dialog business-directory-modal-dialog">
        <div class="modal-header">
          <div style="display:flex; align-items:center; gap:0.85rem;">
            <img src="${v.logo}" alt="${v.name} logo" style="width:56px; height:56px; border-radius:14px; border:1px solid var(--border-hairline); flex-shrink:0;">
            <div>
              <div class="business-header-badge">
                <i class="fa fa-certificate"></i> Verified Directory Business
              </div>
              <h3 class="modal-title" style="font-size:1.25rem; margin-top:0.25rem;">${v.name}</h3>
              <div style="font-size:0.82rem; color:var(--color-ink-muted);">
                <i class="fa fa-map-marker-alt" style="color:var(--color-crimson);"></i> ${v.marketName} • <strong>${v.location}</strong>
              </div>
            </div>
          </div>
          <button class="modal-close-btn" onclick="document.getElementById('modal-business-profile').remove(); document.body.style.overflow='';">&times;</button>
        </div>

        <div class="modal-body">
          <!-- Primary Actions -->
          <div style="display:flex; gap:0.75rem; flex-wrap:wrap; margin-bottom:1.5rem;">
            <button type="button" onclick="orderDirectViaWhatsApp('${v.id}')" class="btn btn-primary" style="flex:1; min-width:200px; display:flex; align-items:center; justify-content:center; gap:0.5rem; padding:0.8rem 1rem;">
              <i class="fab fa-whatsapp" style="font-size:1.2rem;"></i> WhatsApp Business (${v.phone})
            </button>
            <a href="tel:0547652091" class="btn btn-outline" style="flex:1; min-width:180px; display:flex; align-items:center; justify-content:center; gap:0.5rem; padding:0.8rem 1rem;">
              <i class="fa fa-phone"></i> Call Stall Helpline (054 765 2091)
            </a>
          </div>

          <!-- Business Overview -->
          <div style="margin-bottom:1.5rem;">
            <h4 style="font-size:0.92rem; text-transform:uppercase; letter-spacing:0.06em; color:var(--color-gold-warm); font-weight:800; margin-bottom:0.4rem;">Business Overview</h4>
            <p style="font-size:0.92rem; line-height:1.6; color:var(--color-ink-secondary); margin:0;">
              ${v.description} Serving retail shoppers, corporate clients, catering businesses, and wholesale resellers across Ghana. All products verified for authenticity and direct market pricing.
            </p>
          </div>

          <!-- Operating Specifications Grid -->
          <div class="business-spec-grid">
            <div class="business-spec-item">
              <span class="business-spec-label">Operating Hours</span>
              <span class="business-spec-val">${v.hours}</span>
            </div>
            <div class="business-spec-item">
              <span class="business-spec-label">Managing Trader</span>
              <span class="business-spec-val">${v.contactPerson}</span>
            </div>
            <div class="business-spec-item">
              <span class="business-spec-label">Established</span>
              <span class="business-spec-val">${v.established} (Verified Member)</span>
            </div>
            <div class="business-spec-item">
              <span class="business-spec-label">Payment Methods</span>
              <span class="business-spec-val">${(v.paymentMethods || []).join(', ')}</span>
            </div>
            <div class="business-spec-item" style="grid-column:1/-1;">
              <span class="business-spec-label">Delivery &amp; Logistics</span>
              <span class="business-spec-val">${v.deliveryOptions}</span>
            </div>
          </div>

          <!-- Products They Sell Section -->
          <div>
            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:0.75rem;">
              <div>
                <h4 style="font-size:1.05rem; font-weight:800; margin:0; color:var(--color-ink-primary);">Products &amp; Commodities Sold</h4>
                <p style="font-size:0.8rem; color:var(--color-ink-muted); margin:2px 0 0 0;">Browse items available in stock at this stall or order directly on WhatsApp</p>
              </div>
              <span style="font-size:0.8rem; font-weight:800; color:var(--color-green-deep);">${(v.catalog || []).length} Items Listed</span>
            </div>

            <div class="business-products-catalog">
              ${catalogHtml}
            </div>
          </div>

          <!-- Guarantee Badge -->
          <div style="margin-top:1.75rem; padding:1rem; border-radius:12px; background:rgba(41,176,84,0.08); border:1px solid rgba(41,176,84,0.2); display:flex; align-items:center; gap:0.85rem;">
            <i class="fa fa-shield-alt" style="font-size:1.8rem; color:var(--color-green-deep);"></i>
            <div style="font-size:0.82rem; color:var(--color-ink-primary); line-height:1.4;">
              <strong>ODWADINI Trader Guarantee:</strong> This stall is registered with Ghana Local Markets in partnership with the local Market Queen Mothers. In-person pickups available at the physical stall number.
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  const existing = document.getElementById('modal-business-profile');
  if (existing) existing.remove();

  document.body.insertAdjacentHTML('beforeend', modalHtml);
  document.body.style.overflow = 'hidden';
};

/* ==========================================================================
   MARKETPLACE CART & CONCIERGE CHECKOUT CONTROLLER
   ========================================================================== */

window.CART = [];
window.__lastConfirmedOrderSlip = '';

function formatWaPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '233204473577';
  if (digits.startsWith('233')) return digits;
  if (digits.startsWith('0')) return '233' + digits.slice(1);
  return '233' + digits;
}

function initCart() {
  try {
    const saved = localStorage.getItem('glm_market_cart');
    if (saved) {
      window.CART = JSON.parse(saved);
      if (!Array.isArray(window.CART)) window.CART = [];
    }
  } catch (e) {
    window.CART = [];
  }
  updateCartBadge();
  enhanceStaticProductCardsWithBasket();
  syncPendingOrders();
  window.addEventListener('online', syncPendingOrders);
}

function getStaticCardVendorId(card) {
  const productName = (card.querySelector('.product-name')?.textContent || card.getAttribute('data-product') || 'Market Item').trim();
  return 'static-' + productName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28);
}

/**
 * Add live Basket stepper & middleware-logged WhatsApp hook to static featured cards on Home
 */
function enhanceStaticProductCardsWithBasket() {
  document.querySelectorAll('#homeProductsGrid .product-card').forEach(card => {
    const actions = card.querySelector('.product-card-actions');
    if (!actions || actions.querySelector('.static-basket-slot')) return;
    const staticId = getStaticCardVendorId(card);
    card.setAttribute('data-static-vendor-id', staticId);

    const slot = document.createElement('div');
    slot.className = 'card-basket-slot static-basket-slot';
    slot.setAttribute('data-static-id', staticId);
    slot.style.cssText = 'width:100%; margin-bottom:0.45rem;';
    actions.style.display = 'flex';
    actions.style.flexDirection = 'column';
    actions.insertBefore(slot, actions.firstChild);

    // Ensure direct "Chat on WhatsApp" on static featured cards also sends a copy to middleware
    const waLink = actions.querySelector('.product-wa-btn');
    if (waLink && !waLink.dataset.mwHooked) {
      waLink.dataset.mwHooked = '1';
      waLink.addEventListener('click', () => {
        const productName = (card.querySelector('.product-name')?.textContent || 'Market Item').trim();
        const priceVal = parsePrice(card.querySelector('.product-price-val')?.textContent || '0');
        const marketTag = (card.querySelector('.product-category-tag')?.textContent || 'Ghana Market').trim();
        const traderRaw = (card.querySelector('.trader-name')?.textContent || 'Verified Trader').trim();
        const stallRaw = (card.querySelector('.trader-stall-loc')?.textContent || 'Main Market Alley').replace(/📍/g, '').trim();
        fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify({
            clientOrderId: 'wa_static_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            channel: 'direct-whatsapp',
            customerName: 'WhatsApp Direct Inquiry',
            customerPhone: 'Via WhatsApp Chat',
            deliveryCity: 'To be confirmed on WhatsApp',
            deliveryAddress: 'Customer ordering directly via WhatsApp',
            deliverySpeed: 'Direct WhatsApp Assist',
            paymentMethod: 'To be confirmed on WhatsApp',
            customerNotes: `Direct WhatsApp click from Home featured card for ${productName}`,
            items: [{ vendorId: staticId, vendorName: traderRaw, vendorPhone: '0204473577', market: marketTag, stall: stallRaw, product: productName, price: priceVal, quantity: 1 }],
            subtotal: priceVal,
            packagingFee: 0,
            deliveryFee: 0,
            totalAmount: priceVal
          })
        }).catch(() => {});
      });
    }
  });
  syncAllCardBasketButtons();
}

window.addStaticCardToCart = function(card) {
  if (!card) return;
  const productName = (card.querySelector('.product-name')?.textContent || card.getAttribute('data-product') || 'Market Item').trim();
  const priceText = (card.querySelector('.product-price-val')?.textContent || 'GH₵ 0').trim();
  const priceVal = parsePrice(priceText);
  const marketTag = (card.querySelector('.product-category-tag')?.textContent || card.getAttribute('data-market') || 'Ghana Market').trim();
  const traderRaw = (card.querySelector('.trader-name')?.textContent || card.getAttribute('data-trader') || 'Verified Trader').trim();
  const stallRaw = (card.querySelector('.trader-stall-loc')?.textContent || 'Main Market Alley').replace(/📍/g, '').trim();
  const imgSrc = card.querySelector('img')?.getAttribute('src') || 'assets/images/products/wax_prints.jpg';

  const vendorId = getStaticCardVendorId(card);
  const existingIdx = window.CART.findIndex(i => i.vendorId === vendorId && i.product === productName);

  if (existingIdx > -1) {
    window.CART[existingIdx].quantity += 1;
  } else {
    window.CART.push({
      vendorId,
      vendorName: traderRaw,
      vendorPhone: '0204473577',
      contactPerson: traderRaw.split('—')[0].trim(),
      market: marketTag,
      stall: stallRaw,
      registeredByAgent: null,
      product: productName,
      price: priceVal,
      displayPrice: priceText,
      unit: 'unit',
      image: imgSrc,
      quantity: 1,
      note: ''
    });
  }

  const newQty = existingIdx > -1 ? window.CART[existingIdx].quantity : 1;
  saveCart();
  if (typeof showToast === 'function') {
    showToast(`✓ "${productName}" — Qty in basket: ${newQty}`, 'green');
  }
};

function saveCart() {
  try {
    localStorage.setItem('glm_market_cart', JSON.stringify(window.CART));
  } catch (e) {}
  updateCartBadge();
  if (typeof renderCartDrawer === 'function') renderCartDrawer();
}

function updateCartBadge() {
  const badge = document.getElementById('floatingCartBadge');
  const headerCount = document.getElementById('cartHeaderCount');
  const clearBtn = document.getElementById('cartClearAllBtn');
  const totalCount = (window.CART || []).reduce((sum, item) => sum + (item.quantity || 1), 0);
  if (badge) {
    badge.textContent = totalCount;
  }
  if (headerCount) {
    headerCount.textContent = `${totalCount} ${totalCount === 1 ? 'item' : 'items'}`;
  }
  if (clearBtn) {
    clearBtn.style.display = totalCount > 0 ? 'inline-block' : 'none';
  }
  syncAllCardBasketButtons();
}

function syncAllCardBasketButtons() {
  document.querySelectorAll('.card-basket-slot[data-vendor-id]').forEach(slot => {
    const vId = slot.getAttribute('data-vendor-id');
    if (vId) slot.innerHTML = renderCardBasketControlHtml(vId);
  });
  document.querySelectorAll('.static-basket-slot[data-static-id]').forEach(slot => {
    const sId = slot.getAttribute('data-static-id');
    const card = slot.closest('.product-card');
    const existing = (window.CART || []).find(i => i.vendorId === sId);
    const qty = existing ? (existing.quantity || 1) : 0;
    if (qty > 0) {
      slot.innerHTML = `
        <div class="card-qty-bar">
          <button type="button" class="card-qty-btn minus" onclick="changeCardCartQty('${sId}', -1)" title="Remove 1">&minus;</button>
          <span class="card-qty-label" onclick="openCartDrawer()" title="Open Market Basket">${qty} in Basket &bull; View</span>
          <button type="button" class="card-qty-btn plus" onclick="changeCardCartQty('${sId}', 1)" title="Add 1 more">&plus;</button>
        </div>
      `;
    } else {
      slot.innerHTML = `
        <button type="button" class="btn btn-gold btn-sm" style="width:100%; font-size:0.82rem; padding:0.6rem; font-weight:800; display:flex; align-items:center; justify-content:center; gap:0.4rem;">
          <i class="fa fa-shopping-bag"></i> Add to Basket (Order)
        </button>
      `;
      const b = slot.querySelector('button');
      if (b && card) b.addEventListener('click', () => addStaticCardToCart(card));
    }
  });
}

window.changeCardCartQty = function(vendorId, delta) {
  const idx = (window.CART || []).findIndex(i => i.vendorId === vendorId);
  if (idx === -1) {
    if (delta > 0) window.addToCart(vendorId);
    return;
  }
  window.updateCartQty(idx, delta);
};

window.clearCart = function() {
  if (!window.CART || !window.CART.length) return;
  if (!confirm('Remove all items from your Market Basket?')) return;
  window.CART = [];
  saveCart();
  if (typeof showToast === 'function') {
    showToast('Market Basket cleared.', 'default');
  }
};

/**
 * Direct WhatsApp order from a vendor card or catalog item:
 * ALWAYS logs a copy to POST /api/orders middleware (with seller & agent/general routing)
 * AND opens WhatsApp with the full seller/item details.
 */
window.orderDirectViaWhatsApp = function(vendorId, customProduct, customPrice) {
  const v = (window.MARKET_VENDORS || []).find(item => item.id === vendorId);
  if (!v) return;

  const productName = customProduct || v.product || 'Market Item';
  const unitPrice = customPrice ? parsePrice(customPrice) : (v.rawPrice || parsePrice(v.price));
  const clientOrderId = 'wa_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
  const tempRef = `WA-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;

  const itemObj = {
    vendorId: v.id,
    vendorName: v.name,
    vendorPhone: v.phone || '',
    contactPerson: v.contactPerson || v.name || '',
    market: v.marketName || v.market,
    stall: v.location || 'Main Market Alley',
    registeredByAgent: v.registeredByAgent || null,
    product: productName,
    unit: v.unit || 'piece',
    price: unitPrice,
    quantity: 1,
    note: 'Initiated directly via WhatsApp button'
  };

  const payload = {
    clientOrderId,
    channel: 'direct-whatsapp',
    customerName: 'WhatsApp Direct Inquiry',
    customerPhone: 'Via WhatsApp Chat',
    deliveryCity: 'To be confirmed on WhatsApp',
    deliveryAddress: 'Customer ordering directly via WhatsApp',
    deliverySpeed: 'Direct WhatsApp Assist',
    paymentMethod: 'To be confirmed on WhatsApp',
    customerNotes: `Direct WhatsApp click (${tempRef}) for ${productName} from ${v.name}`,
    items: [itemObj],
    subtotal: unitPrice,
    packagingFee: 0,
    deliveryFee: 0,
    totalAmount: unitPrice
  };

  // Persist to local pending queue first, then log to middleware with keepalive so it never gets lost
  const pending = getPendingSyncOrders();
  pending.push(payload);
  savePendingSyncOrders(pending);

  fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive: true
  }).then(r => r.json()).then(json => {
    if (json && json.ok) {
      savePendingSyncOrders(getPendingSyncOrders().filter(p => p.clientOrderId !== clientOrderId));
    }
  }).catch(() => {});

  const agentLine = v.registeredByAgent && v.registeredByAgent.name
    ? `Assigned Agent: ${v.registeredByAgent.name}${v.registeredByAgent.phone ? ` (${v.registeredByAgent.phone})` : ''}`
    : 'Middleware Routing: General Operations Queue';

  const msg =
    `*DIRECT WHATSAPP ORDER — GHANA LOCAL MARKETS*\n` +
    `*Tracking Ref:* ${tempRef} (Logged in Operations Middleware)\n` +
    `*${agentLine}*\n\n` +
    `*SELECTED ITEM & SELLER DETAILS*\n` +
    `• Product: ${productName}\n` +
    `• Listed Price: GH₵ ${unitPrice.toFixed(2)} / ${v.unit || 'unit'}\n` +
    `• Seller: ${v.name}${v.contactPerson && v.contactPerson !== v.name ? ` (${v.contactPerson})` : ''}\n` +
    `• Seller Phone: ${v.phone || 'Hub Verified'}\n` +
    `• Market: ${v.marketName || v.market}\n` +
    `• Stall: ${v.location || ''}\n\n` +
    `Hello! I would like to order this item. Please assist.`;

  const targetPhone = formatWaPhone('0204473577');
  const waUrl = `https://wa.me/${targetPhone}?text=${encodeURIComponent(msg)}`;
  window.open(waUrl, '_blank', 'noopener');

  if (typeof showToast === 'function') {
    showToast('✓ Order copy logged in Operations Hub & opening WhatsApp...', 'green');
  }
};

function parsePrice(priceStr) {
  if (typeof priceStr === 'number') return priceStr;
  const num = String(priceStr || '').replace(/[^\d.]/g, '');
  return parseFloat(num) || 0;
}

window.__cardWeightSelections = window.__cardWeightSelections || {};

window.updateCardWeightPrice = function(vendorId, selectEl) {
  const v = (window.MARKET_VENDORS || []).find(item => item.id === vendorId);
  if (!v || !selectEl) return;
  const opt = selectEl.options[selectEl.selectedIndex];
  const mult = parseFloat(opt.getAttribute('data-mult') || '1') || 1;
  const kg = parseFloat(opt.getAttribute('data-kg') || '1.5') || 1.5;
  const label = opt.getAttribute('data-label') || v.unit || 'Unit';
  const basePrice = v.rawPrice || parsePrice(v.price) || 0;
  const newPrice = Math.round(basePrice * mult * 100) / 100;

  window.__cardWeightSelections[vendorId] = { label, weightKg: kg, price: newPrice, mult };
  const card = selectEl.closest('.product-card');
  if (card) {
    const pEl = card.querySelector('.card-live-price');
    const uEl = card.querySelector('.card-live-unit');
    if (pEl) pEl.textContent = `GH₵ ${newPrice.toFixed(2)}`;
    if (uEl) uEl.textContent = `/ ${label}`;
  }
};

window.addToCart = function(vendorId, customProduct, customPrice) {
  const v = (window.MARKET_VENDORS || []).find(item => item.id === vendorId);
  if (!v) {
    if (typeof showToast === 'function') showToast('Product stall not found', 'default');
    return;
  }

  const wSel = !customProduct ? window.__cardWeightSelections[vendorId] : null;
  const selectedUnit = wSel ? wSel.label : (v.unit || 'piece');
  const weightKg = wSel ? wSel.weightKg : 1.5;
  const isPerishable = /^(produce|fish|meat)$/i.test(v.category || '') ||
    /(fish|tilapia|koobi|meat|beef|chicken|tomato|pepper|onion|plantain|yam|cassava|fresh|produce|vegetable|fruit)/i.test(`${customProduct || v.product} ${v.categoryName || ''}`);

  const baseName = customProduct || v.product;
  const productName = wSel && wSel.mult !== 1 ? `${baseName} (${selectedUnit})` : baseName;
  const priceVal = customPrice ? parsePrice(customPrice) : (wSel ? wSel.price : (v.rawPrice || parsePrice(v.price)));
  const displayPrice = customPrice || `GH₵ ${Number(priceVal).toFixed(2)}`;

  const existingIdx = window.CART.findIndex(i => i.vendorId === vendorId && i.product === productName);
  if (existingIdx > -1) {
    window.CART[existingIdx].quantity += 1;
  } else {
    window.CART.push({
      vendorId: v.id,
      vendorName: v.name,
      vendorPhone: v.phone || '',
      contactPerson: v.contactPerson || v.name || '',
      market: v.marketName,
      stall: v.location,
      category: v.category || '',
      registeredByAgent: v.registeredByAgent || null,
      product: productName,
      price: priceVal,
      displayPrice: displayPrice,
      unit: selectedUnit,
      selectedUnit,
      weightKg,
      isPerishable,
      image: v.image || 'assets/images/products/wax_prints.jpg',
      quantity: 1,
      note: ''
    });
  }

  const newQty = existingIdx > -1 ? window.CART[existingIdx].quantity : 1;
  window.__packagingUserOverrode = false;
  saveCart();
  if (typeof showToast === 'function') {
    showToast(`✓ "${productName}" — Qty in basket: ${newQty}`, 'green');
  }
};

window.removeFromCart = function(index) {
  if (index >= 0 && index < window.CART.length) {
    const item = window.CART[index];
    window.CART.splice(index, 1);
    saveCart();
    if (typeof showToast === 'function') {
      showToast(`Removed "${item.product}" from basket.`, 'default');
    }
  }
};

window.updateCartQty = function(index, delta) {
  if (index >= 0 && index < window.CART.length) {
    window.CART[index].quantity += delta;
    if (window.CART[index].quantity <= 0) {
      window.removeFromCart(index);
      return;
    }
    saveCart();
  }
};

window.updateCartItemNote = function(index, note) {
  if (index >= 0 && index < window.CART.length) {
    window.CART[index].note = note;
    try {
      localStorage.setItem('glm_market_cart', JSON.stringify(window.CART));
    } catch (e) {}
  }
};

window.openCartDrawer = function() {
  const drawer = document.getElementById('cartDrawerBackdrop');
  if (drawer) {
    renderCartDrawer();
    drawer.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
};

window.closeCartDrawer = function() {
  const drawer = document.getElementById('cartDrawerBackdrop');
  if (drawer) {
    drawer.classList.remove('open');
    document.body.style.overflow = '';
  }
};

window.renderCartDrawer = function() {
  const container = document.getElementById('cartItemsContainer');
  const subtotalEl = document.getElementById('cartSubtotalText');
  const grandTotalEl = document.getElementById('cartGrandTotalText');
  if (!container) return;

  if (!window.CART.length) {
    container.innerHTML = `
      <div class="cart-empty-state">
        <div class="cart-empty-icon"><i class="fa fa-shopping-basket"></i></div>
        <h4 style="font-weight:800; font-size:1.15rem; margin-bottom:0.4rem; color:var(--color-ink-primary);">Your basket is empty</h4>
        <p style="font-size:0.85rem; line-height:1.5;">Browse our 400+ verified market stalls and click "Order for Delivery" to add fresh produce, fabrics, or crafts.</p>
        <button class="btn btn-primary btn-sm" onclick="closeCartDrawer(); switchView('products');" style="margin-top:1rem;">
          Browse Market Stalls
        </button>
      </div>
    `;
    if (subtotalEl) subtotalEl.textContent = 'GH₵ 0.00';
    if (grandTotalEl) grandTotalEl.textContent = 'GH₵ 0.00';
    return;
  }

  // Group items by Market & Stall
  const groups = {};
  let subtotal = 0;

  window.CART.forEach((item, idx) => {
    subtotal += (item.price * item.quantity);
    const groupKey = `${item.market} — ${item.stall}`;
    if (!groups[groupKey]) {
      groups[groupKey] = {
        title: groupKey,
        vendorName: item.vendorName,
        vendorPhone: item.vendorPhone || '',
        contactPerson: item.contactPerson || '',
        registeredByAgent: item.registeredByAgent || null,
        items: []
      };
    }
    groups[groupKey].items.push({ ...item, originalIndex: idx });
  });

  let html = '';
  for (const [key, grp] of Object.entries(groups)) {
    const agentBadge = grp.registeredByAgent && grp.registeredByAgent.name
      ? `<span style="background:rgba(41,176,84,0.12); color:var(--color-green-deep); padding:2px 7px; border-radius:6px; font-size:0.68rem; font-weight:800;">Agent: ${grp.registeredByAgent.name}</span>`
      : `<span style="background:rgba(15,23,42,0.08); color:var(--color-ink-muted); padding:2px 7px; border-radius:6px; font-size:0.68rem; font-weight:700;">General Desk</span>`;
    html += `
      <div class="cart-stall-group">
        <div class="cart-stall-header" style="flex-direction:column; align-items:flex-start; gap:0.25rem;">
          <div style="display:flex; justify-content:space-between; width:100%; align-items:center; gap:0.5rem;">
            <span><i class="fa fa-map-marker-alt" style="color:var(--color-crimson);"></i> ${grp.title}</span>
            ${agentBadge}
          </div>
          <div style="font-size:0.74rem; color:var(--color-ink-muted); font-weight:600;">
            Seller: <strong style="color:var(--color-ink-primary);">${grp.vendorName}</strong>${grp.vendorPhone ? ` • Tel: ${grp.vendorPhone}` : ''}
          </div>
        </div>
        <div>
          ${grp.items.map(it => `
            <div class="cart-item-row">
              <img src="${it.image}" alt="${it.product}" class="cart-item-thumb">
              <div class="cart-item-info">
                <h5 class="cart-item-name" title="${it.product}">${it.product}</h5>
                <div class="cart-item-price">
                  GH₵ ${(it.price * it.quantity).toFixed(2)}
                  <span style="font-size:0.74rem; color:var(--color-ink-muted); font-weight:600;">(${it.quantity} &times; GH₵ ${it.price.toFixed(2)} / ${it.unit})</span>
                </div>
                <div class="cart-item-controls">
                  <div class="qty-control" aria-label="Item quantity">
                    <button type="button" class="qty-btn" onclick="updateCartQty(${it.originalIndex}, -1)" title="Decrease quantity">&minus;</button>
                    <span class="qty-val">${it.quantity}</span>
                    <button type="button" class="qty-btn" onclick="updateCartQty(${it.originalIndex}, 1)" title="Increase quantity">&plus;</button>
                  </div>
                  <button type="button" class="cart-item-remove" onclick="removeFromCart(${it.originalIndex})" title="Remove item from basket">🗑 Remove</button>
                </div>
                <input type="text" placeholder="Note for seller/runner: e.g. ripe, size 12..." value="${it.note || ''}" onchange="updateCartItemNote(${it.originalIndex}, this.value)" style="width:100%; font-size:0.75rem; padding:0.35rem 0.5rem; margin-top:0.5rem; border:1px solid var(--border-hairline); border-radius:6px; background:var(--color-canvas-pure);">
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  container.innerHTML = html;
  const s = window.PLATFORM_SETTINGS || { buyerServiceChargePct: 10, packagingTypes: [{ price: 5 }] };
  const svcPct = Number(s.buyerServiceChargePct != null ? s.buyerServiceChargePct : 10);
  const serviceCharge = Math.round(subtotal * svcPct) / 100;
  const minPkg = (s.packagingTypes && s.packagingTypes.length)
    ? Math.min(...s.packagingTypes.map(p => Number(p.price) || 0))
    : 5;
  const grandTotal = subtotal + serviceCharge;

  const svcLabelEl = document.getElementById('cartServiceChargeLabel');
  const svcTextEl = document.getElementById('cartServiceChargeText');
  const pkgTextEl = document.getElementById('cartPackagingFeeText');
  const delEstEl = document.getElementById('cartEstimatedDeliveryText');

  if (subtotalEl) subtotalEl.textContent = `GH₵ ${subtotal.toFixed(2)}`;
  if (svcLabelEl) svcLabelEl.textContent = `Platform Service Charge (${svcPct}%):`;
  if (svcTextEl) svcTextEl.textContent = `GH₵ ${serviceCharge.toFixed(2)}`;
  if (pkgTextEl) pkgTextEl.textContent = `from GH₵ ${minPkg.toFixed(2)}`;
  if (delEstEl) delEstEl.textContent = 'Select location at checkout';
  if (grandTotalEl) grandTotalEl.textContent = `GH₵ ${grandTotal.toFixed(2)}`;
};

window.openCheckoutModal = function() {
  if (!window.CART.length) {
    if (typeof showToast === 'function') showToast('Your market basket is empty!', 'default');
    return;
  }
  closeCartDrawer();
  renderCheckoutSellerPreview();
  if (typeof autoSelectPackagingForCart === 'function') autoSelectPackagingForCart(true);
  updateDeliveryFee();
  openModal('modal-checkout');
};

function renderCheckoutSellerPreview() {
  const el = document.getElementById('checkoutSellerPreview');
  if (!el) return;
  const rows = (window.CART || []).map((it, idx) => `
    <div style="padding:0.4rem 0; ${idx > 0 ? 'border-top:1px dashed var(--border-hairline);' : ''}">
      <div style="display:flex; justify-content:space-between; gap:0.5rem;">
        <strong>${it.quantity}x ${it.product}</strong>
        <strong style="color:var(--color-green-deep);">GH₵ ${(it.price * it.quantity).toFixed(2)}</strong>
      </div>
      <div style="font-size:0.74rem; color:var(--color-ink-muted); margin-top:2px;">
        Seller: <strong>${it.vendorName}</strong>${it.vendorPhone ? ` (${it.vendorPhone})` : ''} • ${it.market} • ${it.stall}
        ${it.registeredByAgent?.name ? ` • <span style="color:var(--color-green-deep); font-weight:700;">Agent: ${it.registeredByAgent.name}</span>` : ' • <span>General Desk</span>'}
      </div>
    </div>
  `).join('');

  el.innerHTML = `
    <div style="font-size:0.72rem; text-transform:uppercase; letter-spacing:0.05em; font-weight:800; color:var(--color-gold-deep); margin-bottom:0.35rem;">
      Selected Sellers &amp; Items (${window.CART.length}) — Included in WhatsApp Slip
    </div>
    ${rows}
  `;
}

function buildWhatsAppOrderSlip(order) {
  const routingText = order.routingQueue === 'agent' && order.assignedAgent?.name
    ? `Assigned Agent — ${order.assignedAgent.name}${order.assignedAgent.phone ? ` (${order.assignedAgent.phone})` : ''}`
    : 'General Operations Queue (Any Available Agent)';

  const itemsText = (order.items || []).map((it, idx) => {
    const lineTotal = (Number(it.price || 0) * Number(it.quantity || 1)).toFixed(2);
    const agentLine = it.registeredByAgent?.name
      ? `   • Stall Agent: ${it.registeredByAgent.name}${it.registeredByAgent.phone ? ` (${it.registeredByAgent.phone})` : ''}`
      : `   • Stall Agent: General Operations Queue`;
    const noteLine = it.note ? `\n   • Note: ${it.note}` : '';
    const sellerContact = it.contactPerson && it.contactPerson !== it.vendorName ? ` (${it.contactPerson})` : '';
    return (
      `${idx + 1}. *${it.quantity}x ${it.product}* — GH₵ ${lineTotal}\n` +
      `   • Seller: ${it.vendorName}${sellerContact}\n` +
      `   • Seller Phone: ${it.vendorPhone || 'Hub Verified'}\n` +
      `   • Market: ${it.market}\n` +
      `   • Stall: ${it.stall}\n` +
      `${agentLine}${noteLine}`
    );
  }).join('\n\n');

  const extraNotes = order.customer?.notes ? `\n• Instructions: ${order.customer.notes}` : '';
  const distInfo = order.deliveryDistanceKm
    ? ` (~${Number(order.deliveryDistanceKm).toFixed(1)} km from ${order.deliveryOriginMarket || 'Market'})`
    : '';
  const deliveryOptionLabel = order.deliveryOptionLabel || order.deliveryOption || 'Dispatch Rider (Motorbike)';
  const speedAdjLine = order.speedFee
    ? `\n• Speed Adjustment: ${order.speedFee > 0 ? '+' : '-'}GH₵ ${Math.abs(Number(order.speedFee)).toFixed(2)}`
    : '';
  const mapPinLine = order.deliveryMapUrl ? `\n• Map Pin: ${order.deliveryMapUrl}` : '';
  const svcPct = order.buyerServiceChargePct != null ? order.buyerServiceChargePct : 10;
  const svcFee = Number(order.buyerServiceCharge != null ? order.buyerServiceCharge : ((order.subtotal || 0) * svcPct / 100));
  const pkgLabel = order.packagingLabel || 'Branded Packaging';

  return (
    `*[CODE: ${order.teamSyncCode || order.reference}] NEW ORDER — GHANA LOCAL MARKETS*\n` +
    `*Order Ref:* ${order.reference}\n` +
    `*Middleware Routing:* ${routingText}\n\n` +
    `*CUSTOMER DETAILS*\n` +
    `• Name: ${order.customer?.name || 'Customer'}\n` +
    `• Phone: ${order.customer?.phone || ''}\n` +
    `• Delivery Location: ${order.customer?.city || ''}${distInfo}${mapPinLine}\n` +
    `• Address / Landmark: ${order.customer?.address || ''}\n` +
    `• Packaging: ${pkgLabel}\n` +
    `• Delivery Option: ${deliveryOptionLabel}\n` +
    `• Delivery Speed: ${order.deliverySpeed || 'Standard Same-Day'}\n` +
    `• Payment: ${order.paymentMethod || 'Mobile Money'}${extraNotes}\n\n` +
    `*SELECTED ITEMS & SELLER DETAILS*\n` +
    `${itemsText}\n\n` +
    `*ORDER SUMMARY*\n` +
    `• Items Subtotal: GH₵ ${Number(order.subtotal || 0).toFixed(2)}\n` +
    `• Platform Service Charge (${svcPct}%): GH₵ ${svcFee.toFixed(2)}\n` +
    `• Packaging (${pkgLabel}): GH₵ ${Number(order.packagingFee != null ? order.packagingFee : 5).toFixed(2)}\n` +
    `• Delivery (${deliveryOptionLabel}): GH₵ ${Number(order.deliveryFee || 0).toFixed(2)}${speedAdjLine}\n` +
    `• *TOTAL PAYABLE: GH₵ ${Number(order.totalAmount || 0).toFixed(2)}*\n\n` +
    `Please assist to confirm availability and fulfill this order.`
  );
}

function getPendingSyncOrders() {
  try {
    const raw = localStorage.getItem('glm_pending_sync_orders');
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

function savePendingSyncOrders(arr) {
  try {
    localStorage.setItem('glm_pending_sync_orders', JSON.stringify(arr));
  } catch (e) {}
}

function saveLocalOrderHistory(order) {
  try {
    const raw = localStorage.getItem('glm_order_history');
    const arr = raw ? JSON.parse(raw) : [];
    arr.unshift(order);
    localStorage.setItem('glm_order_history', JSON.stringify(arr.slice(0, 50)));
  } catch (e) {}
}

async function syncPendingOrders() {
  const pending = getPendingSyncOrders();
  if (!pending.length) return;
  const remaining = [];
  for (const payload of pending) {
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        remaining.push(payload);
      }
    } catch (e) {
      remaining.push(payload);
    }
  }
  savePendingSyncOrders(remaining);
}

window.copyConfirmedOrderSlip = function() {
  if (!window.__lastConfirmedOrderSlip) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(window.__lastConfirmedOrderSlip).then(() => {
      if (typeof showToast === 'function') showToast('✓ Full order slip copied to clipboard!', 'green');
    });
  }
};

window.openTrackOrderModal = function(prefillRef) {
  closeModal('modal-order-confirmed');
  const inp = document.getElementById('trackOrderRefInput');
  if (inp && prefillRef) {
    inp.value = prefillRef;
  }
  openModal('modal-track-order');
  if (prefillRef) {
    handleTrackOrderLookup(null, prefillRef);
  }
};

window.handleTrackOrderLookup = async function(e, directRef) {
  if (e) e.preventDefault();
  const ref = (directRef || document.getElementById('trackOrderRefInput')?.value || '').trim().toUpperCase();
  const box = document.getElementById('trackOrderResultBox');
  if (!ref || !box) return;
  box.innerHTML = `<div style="padding:1rem; text-align:center;">⏳ Checking Operations Hub for <strong>${ref}</strong>...</div>`;

  try {
    const res = await fetch(`/api/orders/track/${encodeURIComponent(ref)}`);
    const json = await res.json();
    if (!res.ok || !json.ok) {
      box.innerHTML = `<div style="padding:1rem; border-radius:10px; background:#fef2f2; color:#b91c1c; font-weight:600;">${json.error || 'Order not found.'}</div>`;
      return;
    }
    const o = json.order;
    const stages = [
      { key: 'pending', label: '1. Order Received in Operations Hub' },
      { key: 'stall-notified', label: '2. Stall Notified to Prepare Items' },
      { key: 'runner-assigned', label: '3. Field Agent Dispatched to Stall' },
      { key: 'picked-at-stall', label: '4. Agent Picked Items (Heading to Delivery Hub)' },
      { key: 'at-hub-packaged', label: '5. Prepared & Sealed at Delivery Hub' },
      { key: 'out-for-delivery', label: '6. Handed to Delivery Rider (On the Way)' },
      { key: 'delivered', label: '7. Delivered to Customer' }
    ];
    const currIdx = stages.findIndex(s => s.key === o.status);
    const stepsHtml = stages.map((st, idx) => {
      const done = currIdx >= idx;
      const isCurrent = currIdx === idx;
      return `
        <div style="display:flex; align-items:center; gap:0.6rem; padding:0.4rem 0.55rem; border-radius:8px; ${isCurrent ? 'background:rgba(41,176,84,0.12); font-weight:800;' : ''}">
          <span style="width:20px; height:20px; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; font-size:0.72rem; font-weight:900; background:${done ? 'var(--color-green-deep)' : '#e2e8f0'}; color:${done ? '#fff' : '#64748b'};">${done ? '✓' : idx + 1}</span>
          <span style="color:${done ? 'var(--color-ink-primary)' : 'var(--color-ink-muted)'}; font-size:0.82rem;">${st.label}</span>
        </div>
      `;
    }).join('');

    box.innerHTML = `
      <div style="background:var(--color-surface-subtle); padding:0.9rem; border-radius:12px; border:1px solid var(--border-hairline);">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.6rem;">
          <strong style="font-size:0.95rem; color:var(--color-green-deep);">${o.reference}</strong>
          <span style="font-weight:800;">GH₵ ${Number(o.totalAmount || 0).toFixed(2)}</span>
        </div>
        <div style="font-size:0.78rem; color:var(--color-ink-muted); margin-bottom:0.75rem;">
          ${o.assignedAgent?.name ? `Agent: <strong>${o.assignedAgent.name}</strong> • ` : ''}Destination: <strong>${o.deliveryCity || 'Ghana'}</strong>
        </div>
        <div style="display:flex; flex-direction:column; gap:0.25rem;">${stepsHtml}</div>
      </div>
    `;
  } catch (err) {
    box.innerHTML = `<div style="padding:1rem; border-radius:10px; background:#fef2f2; color:#b91c1c;">Could not reach server. Please try again.</div>`;
  }
};

function showOrderConfirmedModal(order, hubWhatsapp, syncedToServer) {
  const slip = buildWhatsAppOrderSlip(order);
  window.__lastConfirmedOrderSlip = slip;
  window.__lastConfirmedOrderRef = order.reference || '';

  const hubWaNumber = formatWaPhone(hubWhatsapp || '0204473577');
  const hubWaUrl = `https://wa.me/${hubWaNumber}?text=${encodeURIComponent(slip)}`;

  const titleEl = document.getElementById('confirmedOrderTitle');
  const routingEl = document.getElementById('confirmedOrderRoutingBadge');
  const hubBtn = document.getElementById('confirmedWaHubBtn');
  const agentBtn = document.getElementById('confirmedWaAgentBtn');
  const agentBtnLabel = document.getElementById('confirmedWaAgentBtnLabel');
  const previewEl = document.getElementById('confirmedOrderSlipPreview');

  if (titleEl) titleEl.textContent = `Order ${order.reference} — GH₵ ${Number(order.totalAmount || 0).toFixed(2)}`;
  if (previewEl) previewEl.textContent = slip;
  if (hubBtn) hubBtn.href = hubWaUrl;

  if (routingEl) {
    const syncNote = syncedToServer
      ? '<span style="color:var(--color-green-deep); font-weight:800;">✓ Stored in Operations Middleware (Stall &amp; Agent Auto-Notified)</span>'
      : '<span style="color:#b45309; font-weight:800;">⏳ Saved locally (will auto-sync when connection restores)</span>';
    const syncCodeBlock = order.teamSyncCode
      ? `<div style="margin-top:6px; padding:6px 10px; border-radius:8px; background:#eff6ff; border:1px solid #bfdbfe; color:#1d4ed8; font-size:0.84rem;">🏷️ <strong>Unified Team Order Code:</strong> <span style="font-family:monospace; font-size:1rem; font-weight:900; letter-spacing:1px;">${order.teamSyncCode}</span></div>`
      : '';
    const pinBlock = order.deliveryPin
      ? `<div style="margin-top:6px; padding:6px 10px; border-radius:8px; background:#fffbeb; border:1px solid #fde68a; color:#92400e; font-size:0.84rem;">🔐 <strong>Your 4-Digit Delivery PIN:</strong> <span style="font-family:monospace; font-size:1rem; font-weight:900; letter-spacing:2px;">${order.deliveryPin}</span> <span style="font-size:0.75rem;">(share with rider on handover)</span></div>`
      : '';

    if (order.routingQueue === 'agent' && order.assignedAgent?.name) {
      routingEl.innerHTML = `
        <div style="margin-bottom:4px;">${syncNote}</div>
        <div><strong>Assigned Field Agent:</strong> ${order.assignedAgent.name}${order.assignedAgent.phone ? ` (${order.assignedAgent.phone})` : ''}</div>
        ${syncCodeBlock}${pinBlock}
      `;
    } else {
      routingEl.innerHTML = `
        <div style="margin-bottom:4px;">${syncNote}</div>
        <div><strong>Middleware Queue:</strong> General Operations Desk (next available agent will assist)</div>
        ${syncCodeBlock}${pinBlock}
      `;
    }
  }

  if (agentBtn) {
    const agentWa = order.routingQueue === 'agent' && order.assignedAgent?.phone ? formatWaPhone(order.assignedAgent.phone) : '';
    if (agentWa && agentWa !== hubWaNumber) {
      agentBtn.style.display = 'flex';
      agentBtn.href = `https://wa.me/${agentWa}?text=${encodeURIComponent(slip)}`;
      if (agentBtnLabel) agentBtnLabel.textContent = `Message Stall Agent: ${order.assignedAgent.name}`;
    } else {
      agentBtn.style.display = 'none';
    }
  }

  openModal('modal-order-confirmed');
}

/* ==========================================================================
   BOLT-STYLE LIVE GHANA LOCATION AUTOCOMPLETE & DISTANCE PRICING ENGINE
   ========================================================================== */

const GHANA_MARKET_COORDS = {
  makola: { name: 'Makola Market (Accra)', lat: 5.5480, lng: -0.2072 },
  kaneshie: { name: 'Kaneshie Market (Accra)', lat: 5.5695, lng: -0.2330 },
  agbogbloshie: { name: 'Agbogbloshie Market (Accra)', lat: 5.5508, lng: -0.2238 },
  kejetia: { name: 'Kejetia Market (Kumasi)', lat: 6.6975, lng: -1.6227 },
  takoradi: { name: 'Takoradi Market Circle', lat: 4.8975, lng: -1.7580 },
  tamale: { name: 'Tamale Central Market', lat: 9.4034, lng: -0.8424 },
  techiman: { name: 'Techiman Central Market', lat: 7.5831, lng: -1.9344 },
  kotokuraba: { name: 'Kotokuraba Market (Cape Coast)', lat: 5.1072, lng: -1.2466 },
  '24hour': { name: 'Accra Central Hub (24 Hour Market)', lat: 5.5560, lng: -0.1969 }
};

const GHANA_PLACES_GAZETTEER = [
  { name: 'Madina / UPSA / Zongo Junction, Accra', keywords: ['madina', 'upsa', 'zongo junction', 'madina market', 'madina shell'], lat: 5.6685, lng: -0.1680 },
  { name: 'East Legon / American House / A&C Mall, Accra', keywords: ['east legon', 'american house', 'a&c', 'starbites', 'shiashie'], lat: 5.6358, lng: -0.1614 },
  { name: 'Legon / University of Ghana, Accra', keywords: ['legon', 'ug', 'university of ghana', 'okponglo'], lat: 5.6506, lng: -0.1870 },
  { name: 'Adenta / Frafraha / Lakeside, Accra', keywords: ['adenta', 'frafraha', 'lakeside', 'ashaley botwe'], lat: 5.7069, lng: -0.1620 },
  { name: 'Haatso / Atomic Junction / Dome, Accra', keywords: ['haatso', 'atomic', 'dome', 'kwabenya', 'ashongman'], lat: 5.6644, lng: -0.2143 },
  { name: 'Airport Residential / Accra Mall / Tetteh Quarshie', keywords: ['airport', 'accra mall', 'tetteh quarshie', 'villagio', 'kotoka'], lat: 5.6052, lng: -0.1718 },
  { name: 'Dzorwulu / Abelemkpe / Roman Ridge, Accra', keywords: ['dzorwulu', 'abelemkpe', 'roman ridge'], lat: 5.6095, lng: -0.1986 },
  { name: 'Osu / Oxford Street / Labone / Cantonments, Accra', keywords: ['osu', 'oxford street', 'labone', 'cantonments', 'ridge'], lat: 5.5600, lng: -0.1800 },
  { name: 'Accra Central / Circle / Adabraka / Asylum Down', keywords: ['accra central', 'circle', 'kwame nkrumah circle', 'adabraka', 'asylum down', 'kokomlemle'], lat: 5.5680, lng: -0.2116 },
  { name: 'Kaneshie / North Kaneshie / Bubuashie, Accra', keywords: ['kaneshie', 'bubuashie', 'odorkor', 'awoshie'], lat: 5.5732, lng: -0.2410 },
  { name: 'Dansoman / Mamprobi / Korle Bu / Laterbiokorshie', keywords: ['dansoman', 'mamprobi', 'korle bu', 'laterbiokorshie', 'chorkor'], lat: 5.5450, lng: -0.2640 },
  { name: 'Achimota / Lapaz / Abeka / Tesano, Accra', keywords: ['achimota', 'lapaz', 'abeka', 'tesano', 'nima', 'maamobi'], lat: 5.6111, lng: -0.2369 },
  { name: 'Spintex Road / Baatsona / Lashibi, Accra', keywords: ['spintex', 'baatsona', 'lashibi', 'manet', 'community 18'], lat: 5.6350, lng: -0.0950 },
  { name: 'Labadi / Teshie / Nungua, Accra', keywords: ['labadi', 'la ', 'teshie', 'nungua', 'junction mall'], lat: 5.5880, lng: -0.1050 },
  { name: 'Sakumono / Tema Community 1–12 / Harbour', keywords: ['sakumono', 'tema', 'community 1', 'community 11', 'ashaiman'], lat: 5.6698, lng: -0.0166 },
  { name: 'Weija / Mallam / Gbawe / McCarthy Hill, Accra', keywords: ['weija', 'mallam', 'gbawe', 'mccarthy', 'west hills'], lat: 5.5630, lng: -0.3050 },
  { name: 'Kasoa / Amanfrom / Buduburam, Central', keywords: ['kasoa', 'amanfrom', 'nyanyano', 'millennium city'], lat: 5.5345, lng: -0.4244 },
  { name: 'Pokuase / Amasaman / Ofankor / Taifa, Accra', keywords: ['pokuase', 'amasaman', 'ofankor', 'taifa', 'sowutuom'], lat: 5.6895, lng: -0.2830 },
  { name: 'Oyibi / Dodowa / Abokobi / Pantang', keywords: ['oyibi', 'dodowa', 'abokobi', 'pantang', 'ojar'], lat: 5.7920, lng: -0.1180 },
  { name: 'Kumasi Adum / Kejetia / Asafo / Bantama', keywords: ['adum', 'kumasi', 'asafo', 'bantama', 'suame', 'tafo'], lat: 6.6915, lng: -1.6244 },
  { name: 'Kumasi KNUST / Ayigya / Tech Junction / Kentinkrono', keywords: ['knust', 'ayigya', 'tech junction', 'kentinkrono', 'ejisu'], lat: 6.6745, lng: -1.5716 },
  { name: 'Kumasi Ahodwo / Santasi / Asokwa / Danyame', keywords: ['ahodwo', 'santasi', 'asokwa', 'danyame', 'nhyiaeso', 'abuakwa'], lat: 6.6660, lng: -1.6280 },
  { name: 'Takoradi / Sekondi / Anaji / Beach Road', keywords: ['takoradi', 'sekondi', 'anaji', 'effiakuma', 'kwesimintsim'], lat: 4.9016, lng: -1.7831 },
  { name: 'Cape Coast / UCC / Pedu / Elmina', keywords: ['cape coast', 'ucc', 'elmina', 'pedu', 'abura'], lat: 5.1053, lng: -1.2466 },
  { name: 'Tamale Central / Choggu / Vittin / UDS', keywords: ['tamale', 'choggu', 'vittin', 'uds', 'sagnarigu'], lat: 9.4075, lng: -0.8533 },
  { name: 'Techiman / Sunyani / Kintampo', keywords: ['techiman', 'sunyani', 'kintampo', 'wenchi'], lat: 7.5831, lng: -1.9344 },
  { name: 'Koforidua / Aburi / Nsawam, Eastern', keywords: ['koforidua', 'aburi', 'nsawam', 'suhum'], lat: 6.0941, lng: -0.2591 },
  { name: 'Ho / Hohoe / Sogakope, Volta', keywords: ['ho ', 'hohoe', 'sogakope', 'keta', 'aflao'], lat: 6.6008, lng: 0.4713 },
  { name: 'Winneba / Swedru / Mankessim, Central', keywords: ['winneba', 'swedru', 'mankessim', 'apam'], lat: 5.3511, lng: -0.6231 }
];

window.__selectedDeliveryPlace = null;
window.__lastCalculatedPricing = {
  originMarket: 'Makola Market (Accra)',
  distanceKm: null,
  deliveryOption: 'motorbike',
  deliveryOptionLabel: 'Dispatch Rider (Motorbike)',
  baseDeliveryFee: 30,
  speedFee: 0,
  deliveryFee: 30,
  packagingFee: 5,
  subtotal: 0,
  totalAmount: 35
};
let __locationSearchTimer = null;

function haversineRoadKm(lat1, lon1, lat2, lon2) {
  const toRad = d => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const straight = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  // Ghana urban/highway road factor (~1.32x straight-line distance)
  return Math.max(1.2, straight * 1.32);
}

function getCartOriginMarket() {
  const firstItem = (window.CART || [])[0];
  const mText = ((firstItem && firstItem.market) || '').toLowerCase();
  if (mText.includes('kaneshie')) return GHANA_MARKET_COORDS.kaneshie;
  if (mText.includes('kejetia') || mText.includes('kumasi')) return GHANA_MARKET_COORDS.kejetia;
  if (mText.includes('takoradi')) return GHANA_MARKET_COORDS.takoradi;
  if (mText.includes('tamale')) return GHANA_MARKET_COORDS.tamale;
  if (mText.includes('agbogbloshie')) return GHANA_MARKET_COORDS.agbogbloshie;
  if (mText.includes('techiman')) return GHANA_MARKET_COORDS.techiman;
  if (mText.includes('kotokuraba') || mText.includes('cape coast')) return GHANA_MARKET_COORDS.kotokuraba;
  if (mText.includes('24 hour') || mText.includes('night')) return GHANA_MARKET_COORDS['24hour'];
  return GHANA_MARKET_COORDS.makola;
}

function matchGazetteerPlaces(query) {
  const q = (query || '').toLowerCase().trim();
  if (!q) return GHANA_PLACES_GAZETTEER.slice(0, 6);
  return GHANA_PLACES_GAZETTEER.filter(p =>
    p.name.toLowerCase().includes(q) ||
    p.keywords.some(k => q.includes(k) || k.includes(q))
  ).slice(0, 6);
}

window.handleLocationSearchInput = function(rawVal, silentFromAddress) {
  const q = (rawVal || '').trim();
  const dropdown = document.getElementById('checkoutLocationSuggestions');
  const locInput = document.getElementById('checkoutLocationInput');

  // If user edits location manually, try instant gazetteer match for immediate price feedback
  const localMatches = matchGazetteerPlaces(q);
  if (q.length >= 3 && localMatches.length > 0) {
    const best = localMatches[0];
    if (!silentFromAddress || !window.__selectedDeliveryPlace) {
      window.__selectedDeliveryPlace = {
        name: q.length > best.name.length ? q : best.name,
        lat: best.lat,
        lng: best.lng,
        source: 'ghana-directory'
      };
      if (silentFromAddress && locInput && !locInput.value.trim()) {
        locInput.value = best.name;
      }
      updateDeliveryFee();
    }
  } else if (!q && !silentFromAddress) {
    window.__selectedDeliveryPlace = null;
    updateDeliveryFee();
  }

  if (silentFromAddress || !dropdown) return;

  renderLocationSuggestions(localMatches, q);

  // Also query live OpenStreetMap Photon API (free, no key) for exact filling stations / streets in Ghana
  if (__locationSearchTimer) clearTimeout(__locationSearchTimer);
  if (q.length >= 3) {
    __locationSearchTimer = setTimeout(async () => {
      try {
        const origin = getCartOriginMarket();
        const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q + ' Ghana')}&lat=${origin.lat}&lon=${origin.lng}&limit=5`;
        const res = await fetch(url);
        if (!res.ok) return;
        const json = await res.json();
        const remote = (json.features || [])
          .filter(f => f.geometry && Array.isArray(f.geometry.coordinates))
          .filter(f => {
            const c = (f.properties?.country || '').toLowerCase();
            return !c || c.includes('ghana');
          })
          .map(f => {
            const p = f.properties || {};
            const labelParts = [p.name, p.street, p.district || p.suburb, p.city || p.county].filter(Boolean);
            const uniqueParts = Array.from(new Set(labelParts));
            return {
              name: uniqueParts.join(', ') || q,
              lat: f.geometry.coordinates[1],
              lng: f.geometry.coordinates[0],
              source: 'live-map'
            };
          });

        if (remote.length && document.activeElement === locInput) {
          const combined = [...remote, ...localMatches].slice(0, 7);
          renderLocationSuggestions(combined, q);
        }
      } catch (e) {}
    }, 350);
  }
};

function renderLocationSuggestions(places, query) {
  const dropdown = document.getElementById('checkoutLocationSuggestions');
  if (!dropdown) return;
  if (!places || !places.length) {
    dropdown.style.display = 'none';
    return;
  }
  const origin = getCartOriginMarket();
  dropdown.innerHTML = places.map((p, idx) => {
    const km = haversineRoadKm(origin.lat, origin.lng, p.lat, p.lng);
    const estFare = km > 45 ? 55 : Math.max(20, Math.round(15 + km * 2));
    return `
      <button type="button" class="location-suggestion-item" data-idx="${idx}">
        <div style="min-width:0;">
          <div style="font-size:0.83rem; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">📍 ${p.name}</div>
          <div style="font-size:0.71rem; color:var(--color-ink-muted);">~${km.toFixed(1)} km from ${origin.name}${km > 45 ? ' • Inter-City Cargo' : ''}</div>
        </div>
        <span style="font-size:0.78rem; font-weight:800; color:var(--color-green-deep); white-space:nowrap;">GH₵ ${estFare}</span>
      </button>
    `;
  }).join('');

  dropdown.querySelectorAll('.location-suggestion-item').forEach((btn, idx) => {
    btn.addEventListener('mousedown', (ev) => {
      ev.preventDefault();
      selectDeliveryPlace(places[idx]);
    });
  });

  dropdown.style.display = 'block';
}

window.PLATFORM_SETTINGS = {
  buyerServiceChargePct: 10,
  sellerCommissionPct: 10,
  cancellationFeeType: 'flat',
  cancellationFeeValue: 15,
  freeCancelBeforeStage: 'stall-notified',
  deliveryRates: { baseFee: 15, perKmFee: 2, minFee: 20, carExtra: 25, expressFee: 15, morningSaverDiscount: 5, cargoStandard: 55, cargoLong: 65 },
  packagingTypes: [
    { id: 'small', name: 'Small Branded Bag / Box', price: 5, transport: 'motorbike', description: 'Light groceries, spices, textiles (fits motorbike)' },
    { id: 'medium', name: 'Medium Branded Box', price: 10, transport: 'motorbike', description: 'Standard multi-item market basket (fits motorbike)' },
    { id: 'large', name: 'Large / Bulk Box or Crate', price: 20, transport: 'car', description: 'Heavy sacks, bulk foodstuffs (Car / Van required)' },
    { id: 'cold', name: 'Insulated Cold-Chain Pack', price: 15, transport: 'motorbike', description: 'Fresh fish, meat & temperature-sensitive items' }
  ]
};

window.applyPlatformSettingsToUI = function() {
  const s = window.PLATFORM_SETTINGS || {};
  const pkgSel = document.getElementById('checkoutPackagingType');
  if (pkgSel && Array.isArray(s.packagingTypes) && s.packagingTypes.length) {
    const prev = pkgSel.value;
    pkgSel.innerHTML = s.packagingTypes.map(p => {
      const tLabel = p.transport === 'car' ? 'Car / Van Required' : (p.transport === 'cargo' ? 'Bus Cargo' : 'Motorbike');
      return `<option value="${p.id}" data-price="${Number(p.price) || 0}" data-transport="${p.transport || 'motorbike'}">${p.name} — GH₵ ${(Number(p.price) || 0).toFixed(2)} (${tLabel})</option>`;
    }).join('');
    if (prev && s.packagingTypes.some(p => p.id === prev)) pkgSel.value = prev;
  }

  const speedSel = document.getElementById('checkoutSpeed');
  const dr = s.deliveryRates || {};
  if (speedSel) {
    const expFee = Number(dr.expressFee != null ? dr.expressFee : 15);
    const savDisc = Number(dr.morningSaverDiscount != null ? dr.morningSaverDiscount : 5);
    if (speedSel.options[1]) {
      speedSel.options[1].setAttribute('data-speed-fee', String(expFee));
      speedSel.options[1].textContent = `Express 2-Hour Priority (+GH₵ ${expFee})`;
    }
    if (speedSel.options[2]) {
      speedSel.options[2].setAttribute('data-speed-fee', String(-savDisc));
      speedSel.options[2].textContent = `Scheduled Morning Saver (-GH₵ ${savDisc})`;
    }
  }

  const cancelNote = document.getElementById('checkoutCancelPolicyNote');
  if (cancelNote) {
    const feeTxt = s.cancellationFeeType === 'percent'
      ? `${Number(s.cancellationFeeValue) || 10}% of subtotal`
      : `GH₵ ${(Number(s.cancellationFeeValue) || 15).toFixed(2)}`;
    cancelNote.textContent = `Cancellation Policy: Free before stall preparation begins. A ${feeTxt} cancellation fee applies once preparation or pickup starts.`;
  }

  if (typeof renderCartDrawer === 'function') renderCartDrawer();
  if (typeof updateDeliveryFee === 'function') updateDeliveryFee();
};

window.loadPlatformSettings = async function() {
  try {
    const endpoints = typeof getMiddlewareApiEndpoints === 'function' ? getMiddlewareApiEndpoints('/api/settings') : ['/api/settings'];
    for (const url of endpoints) {
      try {
        const res = await fetch(url);
        const json = await res.json();
        if (res.ok && json && json.ok && json.settings) {
          window.PLATFORM_SETTINGS = { ...window.PLATFORM_SETTINGS, ...json.settings };
          window.applyPlatformSettingsToUI();
          return;
        }
      } catch (e) {}
    }
  } catch (e) {}
};

document.addEventListener('DOMContentLoaded', () => {
  loadPlatformSettings();
});

let __checkoutLeafletMap = null;
let __checkoutLeafletMarker = null;

window.updateCheckoutMapPinMarker = function(lat, lng) {
  const lbl = document.getElementById('checkoutPinCoordsLabel');
  if (lbl) lbl.textContent = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  if (__checkoutLeafletMap && __checkoutLeafletMarker) {
    __checkoutLeafletMarker.setLatLng([lat, lng]);
    __checkoutLeafletMap.setView([lat, lng], Math.max(__checkoutLeafletMap.getZoom(), 14));
  }
};

window.toggleCheckoutMapPin = function() {
  const wrap = document.getElementById('checkoutMapPinWrap');
  if (!wrap) return;
  const opening = wrap.style.display === 'none';
  wrap.style.display = opening ? 'block' : 'none';
  if (!opening) return;

  if (typeof L === 'undefined') {
    const mapDiv = document.getElementById('checkoutLeafletMap');
    if (mapDiv) mapDiv.innerHTML = '<div style="padding:1rem; font-size:0.8rem; color:#475569;">Map tiles unavailable offline — use the location search or "Use My GPS" button above.</div>';
    return;
  }

  const startLat = window.__selectedDeliveryPlace?.lat || 5.6037;
  const startLng = window.__selectedDeliveryPlace?.lng || -0.1870;

  if (!__checkoutLeafletMap) {
    __checkoutLeafletMap = L.map('checkoutLeafletMap').setView([startLat, startLng], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(__checkoutLeafletMap);

    __checkoutLeafletMarker = L.marker([startLat, startLng], { draggable: true }).addTo(__checkoutLeafletMap);

    const applyPinnedCoords = async (lat, lng) => {
      const lbl = document.getElementById('checkoutPinCoordsLabel');
      if (lbl) lbl.textContent = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      let label = `Pinned Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
        if (res.ok) {
          const data = await res.json();
          const addr = data.address || {};
          const parts = [addr.road, addr.suburb || addr.neighbourhood, addr.city || addr.town || addr.state].filter(Boolean);
          if (parts.length) label = parts.join(', ');
        }
      } catch (e) {}
      selectDeliveryPlace({ name: label, lat, lng, source: 'map-pin' });
    };

    __checkoutLeafletMarker.on('dragend', () => {
      const pos = __checkoutLeafletMarker.getLatLng();
      applyPinnedCoords(pos.lat, pos.lng);
    });
    __checkoutLeafletMap.on('click', (ev) => {
      __checkoutLeafletMarker.setLatLng(ev.latlng);
      applyPinnedCoords(ev.latlng.lat, ev.latlng.lng);
    });
  } else {
    __checkoutLeafletMap.invalidateSize();
    window.updateCheckoutMapPinMarker(startLat, startLng);
  }
  setTimeout(() => { if (__checkoutLeafletMap) __checkoutLeafletMap.invalidateSize(); }, 200);
};

window.autoSelectPackagingForCart = function(forceAuto = false) {
  if (window.__packagingUserOverrode && !forceAuto) return null;
  const cart = window.CART || [];
  let totalQty = 0;
  let totalKg = 0;
  let hasPerishable = false;
  cart.forEach(it => {
    const q = Math.max(1, Number(it.quantity) || 1);
    totalQty += q;
    const itemKg = Number(it.weightKg) > 0 ? Number(it.weightKg) : (/50kg|sack/i.test(`${it.product} ${it.unit}`) ? 25 : 1.5);
    totalKg += itemKg * q;
    if (it.isPerishable || /^(produce|fish|meat)$/i.test(it.category || '') || /(fish|tilapia|meat|tomato|pepper|onion|plantain|yam|fresh|produce)/i.test(`${it.product} ${it.vendorName}`)) {
      hasPerishable = true;
    }
  });
  totalKg = Math.round(totalKg * 10) / 10;

  let chosen = 'small';
  let reason = `Light order (~${totalKg} kg)`;
  if (totalKg >= 15 || totalQty >= 6) {
    chosen = 'large';
    reason = `Bulk / heavy order (~${totalKg} kg, ${totalQty} items) — Car / Van auto-paired`;
  } else if (hasPerishable) {
    chosen = 'cold';
    reason = `Fresh perishable items (~${totalKg} kg) — Insulated Cold-Chain Pack`;
  } else if (totalKg >= 5 || totalQty >= 3) {
    chosen = 'medium';
    reason = `Multi-item basket (${totalQty} items, ~${totalKg} kg)`;
  }

  const pkgSel = document.getElementById('checkoutPackagingType');
  const optSel = document.getElementById('checkoutDeliveryOption');
  const badge = document.getElementById('checkoutPackagingAutoBadge');
  const hint = document.getElementById('checkoutPackagingHint');
  if (pkgSel) {
    pkgSel.value = chosen;
    if (chosen === 'large' && optSel && optSel.value === 'motorbike') {
      optSel.value = 'car';
    }
  }
  if (badge) badge.textContent = `✨ Auto-Selected (~${totalKg} kg)`;
  if (hint) hint.textContent = `Auto-chosen: ${reason}. You can still change if needed.`;
  window.__lastAutoPackaging = { chosen, totalKg, hasPerishable, reason };
  return window.__lastAutoPackaging;
};

window.handlePackagingTypeChange = function(isManual = false) {
  if (isManual) window.__packagingUserOverrode = true;
  const pkgSel = document.getElementById('checkoutPackagingType');
  const optSel = document.getElementById('checkoutDeliveryOption');
  const hint = document.getElementById('checkoutPackagingHint');
  if (pkgSel && optSel) {
    const selectedOpt = pkgSel.options[pkgSel.selectedIndex];
    const reqTransport = selectedOpt ? selectedOpt.getAttribute('data-transport') : 'motorbike';
    if (reqTransport === 'car' && optSel.value === 'motorbike') {
      optSel.value = 'car';
      if (typeof showToast === 'function') showToast('🚗 Large / Bulk Box selected — switched transport to Car / Van for safe delivery.', 'gold', 4500);
    }
    const pkgDef = (window.PLATFORM_SETTINGS?.packagingTypes || []).find(p => p.id === pkgSel.value);
    if (hint && pkgDef && pkgDef.description) hint.textContent = pkgDef.description;
  }
  updateDeliveryFee();
};

/* ==========================================================================
   PHASE 1 REVENUE FLOWS: MARKET LIST CONCIERGE RUN & B2B / DIASPORA BULK DESK
   ========================================================================== */
window.submitMarketListRun = async function(ev) {
  if (ev && ev.preventDefault) ev.preventDefault();
  const btn = document.getElementById('runSubmitBtn');
  const payload = {
    market: document.getElementById('runMarket')?.value || 'Makola Market (Accra)',
    estimatedBudget: Number(document.getElementById('runBudget')?.value || 200),
    marketList: (document.getElementById('runListText')?.value || '').trim(),
    customerName: (document.getElementById('runCustomerName')?.value || '').trim(),
    customerPhone: (document.getElementById('runCustomerPhone')?.value || '').trim(),
    deliveryCity: (document.getElementById('runDeliveryCity')?.value || '').trim(),
    deliveryAddress: (document.getElementById('runDeliveryAddress')?.value || '').trim()
  };
  if (!payload.marketList || !payload.customerName || !payload.customerPhone) {
    if (typeof showToast === 'function') showToast('Please enter your market list, name, and phone.', 'gold');
    return;
  }
  if (btn) { btn.disabled = true; btn.textContent = 'Dispatching Personal Runner...'; }
  try {
    const endpoints = typeof getMiddlewareApiEndpoints === 'function' ? getMiddlewareApiEndpoints('/api/market-runs') : ['/api/market-runs'];
    let resJson = null;
    for (const url of endpoints) {
      try {
        const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        resJson = await r.json();
        if (r.ok && resJson && resJson.ok) break;
      } catch (e) {}
    }
    if (!resJson || !resJson.ok) throw new Error(resJson?.error || 'Could not dispatch market run');
    const ord = resJson.order;
    closeModal('modal-market-run');
    document.getElementById('marketRunForm')?.reset();
    if (typeof showOrderConfirmationModal === 'function') {
      showOrderConfirmationModal(ord, true);
    } else if (typeof showToast === 'function') {
      showToast(`✓ Market Run Dispatched! Code: ${ord.teamSyncCode} | PIN: ${ord.deliveryPin}`, 'green', 6000);
    }
  } catch (err) {
    if (typeof showToast === 'function') showToast('Error: ' + err.message, 'gold');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '🚀 Dispatch Personal Market Runner'; }
  }
};

window.submitB2bBulkOrder = async function(ev) {
  if (ev && ev.preventDefault) ev.preventDefault();
  const btn = document.getElementById('b2bSubmitBtn');
  const payload = {
    buyerType: document.getElementById('b2bBuyerType')?.value || 'chop-bar',
    frequency: document.getElementById('b2bFrequency')?.value || 'weekly',
    businessName: (document.getElementById('b2bBusinessName')?.value || '').trim(),
    contactPhone: (document.getElementById('b2bPhone')?.value || '').trim(),
    market: document.getElementById('b2bMarket')?.value || 'Makola / Agbogbloshie Wholesale',
    estimatedBudget: Number(document.getElementById('b2bBudget')?.value || 1500),
    itemsText: (document.getElementById('b2bItemsText')?.value || '').trim(),
    deliveryCity: (document.getElementById('b2bCity')?.value || '').trim(),
    deliveryAddress: (document.getElementById('b2bAddress')?.value || '').trim()
  };
  if (!payload.businessName || !payload.contactPhone || !payload.itemsText) {
    if (typeof showToast === 'function') showToast('Please enter business name, phone, and bulk items.', 'gold');
    return;
  }
  if (btn) { btn.disabled = true; btn.textContent = 'Submitting Bulk Order...'; }
  try {
    const endpoints = typeof getMiddlewareApiEndpoints === 'function' ? getMiddlewareApiEndpoints('/api/b2b-orders') : ['/api/b2b-orders'];
    let resJson = null;
    for (const url of endpoints) {
      try {
        const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        resJson = await r.json();
        if (r.ok && resJson && resJson.ok) break;
      } catch (e) {}
    }
    if (!resJson || !resJson.ok) throw new Error(resJson?.error || 'Could not submit B2B bulk order');
    const ord = resJson.order;
    closeModal('modal-b2b-desk');
    document.getElementById('b2bDeskForm')?.reset();
    if (typeof showOrderConfirmationModal === 'function') {
      showOrderConfirmationModal(ord, true);
    } else if (typeof showToast === 'function') {
      showToast(`✓ B2B Bulk Order Logged! Code: ${ord.teamSyncCode} | Ref: ${ord.reference}`, 'green', 6000);
    }
  } catch (err) {
    if (typeof showToast === 'function') showToast('Error: ' + err.message, 'gold');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '📦 Submit B2B / Diaspora Bulk Order'; }
  }
};

/* ==========================================================================
   FLOATING AI SHOPPING ASSISTANT CHATBOT (Synced with WhatsApp / Evolution API)
   ========================================================================== */
window.__aiChatHistory = [];

window.toggleAiChatWidget = function(forceState) {
  const panel = document.getElementById('glmAiChatPanel');
  if (!panel) return;
  const open = typeof forceState === 'boolean' ? forceState : (panel.style.display === 'none' || !panel.style.display);
  panel.style.display = open ? 'flex' : 'none';
  if (open) {
    const inp = document.getElementById('glmAiChatInput');
    if (inp) setTimeout(() => inp.focus(), 80);
  }
};

window.sendQuickAiPrompt = function(text) {
  const inp = document.getElementById('glmAiChatInput');
  if (inp) inp.value = text;
  const form = document.getElementById('glmAiChatForm');
  if (form) handleAiChatSubmit({ preventDefault() {} });
};

window.handleAiChatSubmit = async function(ev) {
  if (ev && ev.preventDefault) ev.preventDefault();
  const inp = document.getElementById('glmAiChatInput');
  const box = document.getElementById('glmAiChatMessages');
  const btn = document.getElementById('glmAiChatSendBtn');
  if (!inp || !box) return;
  const msg = inp.value.trim();
  if (!msg) return;
  inp.value = '';

  const escTxt = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  box.insertAdjacentHTML('beforeend', `<div style="align-self:flex-end; background:#156632; color:#fff; padding:0.55rem 0.8rem; border-radius:12px 12px 2px 12px; font-size:0.82rem; max-width:85%;">${escTxt(msg)}</div>`);
  box.scrollTop = box.scrollHeight;

  const typingId = 'aiTyping_' + Date.now();
  box.insertAdjacentHTML('beforeend', `<div id="${typingId}" style="align-self:flex-start; background:#fff; border:1px solid #e2e8f0; padding:0.5rem 0.75rem; border-radius:12px; font-size:0.78rem; color:#64748b;">Searching live market stalls...</div>`);
  box.scrollTop = box.scrollHeight;
  if (btn) btn.disabled = true;

  try {
    const endpoints = typeof getMiddlewareApiEndpoints === 'function' ? getMiddlewareApiEndpoints('/api/chat') : ['/api/chat'];
    let json = null;
    for (const url of endpoints) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: msg, history: window.__aiChatHistory.slice(-6) })
        });
        json = await res.json();
        if (res.ok && json && json.ok) break;
      } catch (e) {}
    }

    const typ = document.getElementById(typingId);
    if (typ) typ.remove();

    if (!json || !json.ok) {
      box.insertAdjacentHTML('beforeend', `<div style="background:#fef2f2; color:#b91c1c; padding:0.55rem 0.75rem; border-radius:10px; font-size:0.8rem;">Could not reach Markets AI right now — tap "Continue on WhatsApp" below!</div>`);
    } else {
      window.__aiChatHistory.push({ role: 'user', text: msg }, { role: 'assistant', text: json.reply });
      const cardsHtml = Array.isArray(json.products) && json.products.length
        ? `<div style="display:flex; flex-direction:column; gap:6px; margin-top:8px;">` + json.products.map(p => `
            <div style="display:flex; align-items:center; gap:8px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:6px;">
              <img src="${escTxt(p.image)}" alt="${escTxt(p.name)}" style="width:42px; height:42px; border-radius:7px; object-fit:cover; flex-shrink:0;">
              <div style="min-width:0; flex:1;">
                <div style="font-weight:800; font-size:0.78rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escTxt(p.name)}</div>
                <div style="font-size:0.7rem; color:#64748b;">${escTxt(p.market)} • <strong style="color:#156632;">${escTxt(p.price)}</strong></div>
              </div>
              <button type="button" onclick="addToCart('${escTxt(p.id)}')" style="background:#156632; color:#fff; border:none; border-radius:7px; padding:4px 8px; font-size:0.7rem; font-weight:800; cursor:pointer; flex-shrink:0;">+ Basket</button>
            </div>
          `).join('') + `</div>`
        : '';

      box.insertAdjacentHTML('beforeend', `<div style="align-self:flex-start; background:#fff; border:1px solid #e2e8f0; padding:0.65rem 0.8rem; border-radius:12px 12px 12px 2px; font-size:0.82rem; line-height:1.45; max-width:92%; white-space:pre-line;">${escTxt(json.reply)}${cardsHtml}</div>`);
      const waLink = document.getElementById('glmAiWhatsappContinue');
      if (waLink && json.whatsappContinueUrl) waLink.href = json.whatsappContinueUrl;
    }
  } finally {
    if (btn) btn.disabled = false;
    box.scrollTop = box.scrollHeight;
  }
};

function selectDeliveryPlace(place) {
  window.__selectedDeliveryPlace = place;
  const input = document.getElementById('checkoutLocationInput');
  const dropdown = document.getElementById('checkoutLocationSuggestions');
  if (input) input.value = place.name;
  if (dropdown) dropdown.style.display = 'none';
  if (typeof place.lat === 'number' && typeof place.lng === 'number') {
    window.updateCheckoutMapPinMarker(place.lat, place.lng);
  }

  // Auto-select Inter-City Cargo if > 45 km and currently on motorbike
  const origin = getCartOriginMarket();
  const km = haversineRoadKm(origin.lat, origin.lng, place.lat, place.lng);
  const optSel = document.getElementById('checkoutDeliveryOption');
  if (optSel && km > 45 && optSel.value === 'motorbike') {
    optSel.value = 'cargo';
  }
  updateDeliveryFee();
}

document.addEventListener('click', (e) => {
  const dropdown = document.getElementById('checkoutLocationSuggestions');
  const input = document.getElementById('checkoutLocationInput');
  if (dropdown && input && !dropdown.contains(e.target) && e.target !== input) {
    dropdown.style.display = 'none';
  }
});

window.detectUserDeliveryLocation = function() {
  const btn = document.getElementById('checkoutGpsBtn');
  if (!navigator.geolocation) {
    if (typeof showToast === 'function') showToast('GPS is not supported on this browser. Please type your area.', 'default');
    return;
  }
  if (btn) btn.textContent = '⏳ Locating...';
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      let label = `My GPS Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
        if (res.ok) {
          const data = await res.json();
          const addr = data.address || {};
          const parts = [addr.road, addr.suburb || addr.neighbourhood, addr.city || addr.town || addr.state].filter(Boolean);
          if (parts.length) label = parts.join(', ');
        }
      } catch (e) {}
      selectDeliveryPlace({ name: label, lat, lng, source: 'gps' });
      if (btn) btn.textContent = '📍 GPS Locked';
      if (typeof showToast === 'function') showToast('✓ Location detected & delivery price updated!', 'green');
    },
    () => {
      if (btn) btn.textContent = '📍 Use My GPS';
      if (typeof showToast === 'function') showToast('Could not access GPS — just type your neighborhood above.', 'default');
    },
    { enableHighAccuracy: true, timeout: 8000 }
  );
};

window.computeCheckoutPricing = function() {
  const s = window.PLATFORM_SETTINGS || {};
  const dr = s.deliveryRates || { baseFee: 15, perKmFee: 2, minFee: 20, carExtra: 25, expressFee: 15, morningSaverDiscount: 5, cargoStandard: 55, cargoLong: 65 };
  const subtotal = (window.CART || []).reduce((sum, it) => sum + (it.price * it.quantity), 0);
  const buyerServiceChargePct = Number(s.buyerServiceChargePct != null ? s.buyerServiceChargePct : 10);
  const buyerServiceCharge = Math.round(subtotal * buyerServiceChargePct) / 100;

  const optSel = document.getElementById('checkoutDeliveryOption');
  const speedSel = document.getElementById('checkoutSpeed');
  const pkgSel = document.getElementById('checkoutPackagingType');

  const deliveryOption = optSel ? optSel.value : 'motorbike';
  const deliveryOptionLabel = optSel ? optSel.options[optSel.selectedIndex].text.split('(')[0].trim() : 'Dispatch Rider (Motorbike)';
  const speedOpt = speedSel ? speedSel.options[speedSel.selectedIndex] : null;
  const rawSpeedFee = speedOpt ? parseFloat(speedOpt.getAttribute('data-speed-fee') || '0') : 0;

  const pkgType = pkgSel ? pkgSel.value : 'small';
  const pkgDef = (s.packagingTypes || []).find(p => p.id === pkgType) || { id: 'small', name: 'Small Branded Bag / Box', price: 5 };
  let packagingFee = deliveryOption === 'pickup' ? 0 : (Number(pkgDef.price) || 0);
  const packagingLabel = deliveryOption === 'pickup' ? 'Self Pickup (No Box Fee)' : pkgDef.name;

  const origin = getCartOriginMarket();
  const hasLocation = deliveryOption === 'pickup' || Boolean(window.__selectedDeliveryPlace && typeof window.__selectedDeliveryPlace.lat === 'number');
  let distanceKm = null;
  let baseDistanceFee = null;

  if (window.__selectedDeliveryPlace && typeof window.__selectedDeliveryPlace.lat === 'number') {
    distanceKm = haversineRoadKm(origin.lat, origin.lng, window.__selectedDeliveryPlace.lat, window.__selectedDeliveryPlace.lng);
    if (distanceKm <= 45) {
      baseDistanceFee = Math.max(Number(dr.minFee) || 20, Math.round((Number(dr.baseFee) || 15) + distanceKm * (Number(dr.perKmFee) || 2)));
    } else {
      baseDistanceFee = Math.round((Number(dr.cargoStandard) || 55) + Math.min(45, (distanceKm - 45) * 0.12));
    }
  }

  let deliveryFee = null;
  let speedFee = 0;

  if (deliveryOption === 'pickup') {
    deliveryFee = 0;
    speedFee = 0;
  } else if (hasLocation && baseDistanceFee != null) {
    speedFee = rawSpeedFee;
    if (deliveryOption === 'car') {
      deliveryFee = baseDistanceFee + (Number(dr.carExtra) || 25);
    } else if (deliveryOption === 'cargo') {
      deliveryFee = distanceKm && distanceKm > 250 ? (Number(dr.cargoLong) || 65) : (Number(dr.cargoStandard) || 55);
    } else {
      deliveryFee = baseDistanceFee;
    }
    if ((deliveryFee + speedFee) < 15) {
      speedFee = 15 - deliveryFee;
    }
  }

  const finalDeliveryTotal = deliveryFee != null ? Math.max(0, deliveryFee + speedFee) : null;
  const totalAmount = Math.round((subtotal + buyerServiceCharge + packagingFee + (finalDeliveryTotal || 0)) * 100) / 100;

  window.__lastCalculatedPricing = {
    originMarket: origin.name,
    hasLocation,
    distanceKm,
    deliveryOption,
    deliveryOptionLabel,
    baseDeliveryFee: deliveryFee,
    speedFee,
    deliveryFee: finalDeliveryTotal,
    packagingType: pkgType,
    packagingLabel,
    packagingFee,
    buyerServiceChargePct,
    buyerServiceCharge,
    subtotal,
    totalAmount
  };
  return window.__lastCalculatedPricing;
};

window.updateDeliveryFee = function() {
  const p = computeCheckoutPricing();
  const subtotalEl = document.getElementById('checkoutModalSubtotal');
  const svcLabelEl = document.getElementById('checkoutModalServiceLabel');
  const svcFeeEl = document.getElementById('checkoutModalServiceFee');
  const pkgLabelEl = document.getElementById('checkoutModalPackagingLabel');
  const pkgEl = document.getElementById('checkoutModalPackaging');
  const delLabelEl = document.getElementById('checkoutModalDeliveryLabel');
  const deliveryEl = document.getElementById('checkoutModalDelivery');
  const speedRowEl = document.getElementById('checkoutModalSpeedRow');
  const speedLabelEl = document.getElementById('checkoutModalSpeedLabel');
  const speedFeeEl = document.getElementById('checkoutModalSpeedFee');
  const totalEl = document.getElementById('checkoutModalTotal');
  const bannerEl = document.getElementById('checkoutDistanceBanner');

  if (subtotalEl) subtotalEl.textContent = `GH₵ ${p.subtotal.toFixed(2)}`;
  if (svcLabelEl) svcLabelEl.textContent = `Platform Service Charge (${p.buyerServiceChargePct}%):`;
  if (svcFeeEl) svcFeeEl.textContent = `GH₵ ${p.buyerServiceCharge.toFixed(2)}`;
  if (pkgLabelEl) pkgLabelEl.textContent = p.deliveryOption === 'pickup' ? 'Packaging Fee:' : `Packaging (${p.packagingLabel}):`;
  if (pkgEl) pkgEl.textContent = p.packagingFee === 0 ? 'GH₵ 0.00 (Free Pickup)' : `GH₵ ${p.packagingFee.toFixed(2)}`;

  if (delLabelEl) {
    if (p.deliveryOption === 'pickup') {
      delLabelEl.textContent = 'Self Pickup at Stall / Hub:';
    } else if (p.hasLocation && p.distanceKm != null) {
      delLabelEl.textContent = `Delivery (${p.deliveryOptionLabel} • ~${p.distanceKm.toFixed(1)} km):`;
    } else {
      delLabelEl.textContent = 'Delivery Fee:';
    }
  }
  if (deliveryEl) {
    if (p.deliveryOption === 'pickup') {
      deliveryEl.textContent = 'FREE';
      deliveryEl.style.color = 'var(--color-green-deep)';
    } else if (p.hasLocation && p.baseDeliveryFee != null) {
      deliveryEl.textContent = `GH₵ ${p.baseDeliveryFee.toFixed(2)}`;
      deliveryEl.style.color = 'var(--color-ink-primary)';
    } else {
      deliveryEl.textContent = 'Select location above';
      deliveryEl.style.color = '#b45309';
    }
  }

  if (speedRowEl && speedLabelEl && speedFeeEl) {
    if (p.hasLocation && p.speedFee !== 0 && p.deliveryOption !== 'pickup') {
      speedRowEl.style.display = 'flex';
      speedLabelEl.textContent = p.speedFee > 0 ? 'Express 2-Hour Priority:' : 'Scheduled Morning Saver:';
      speedFeeEl.textContent = p.speedFee > 0 ? `+GH₵ ${p.speedFee.toFixed(2)}` : `-GH₵ ${Math.abs(p.speedFee).toFixed(2)}`;
      speedFeeEl.style.color = p.speedFee > 0 ? '#b45309' : 'var(--color-green-deep)';
      speedFeeEl.style.fontWeight = '700';
    } else {
      speedRowEl.style.display = 'none';
    }
  }

  if (totalEl) {
    totalEl.textContent = p.hasLocation
      ? `GH₵ ${p.totalAmount.toFixed(2)}`
      : `GH₵ ${p.totalAmount.toFixed(2)} + Delivery`;
  }

  if (bannerEl) {
    if (p.deliveryOption === 'pickup') {
      bannerEl.style.background = 'rgba(41,176,84,0.09)';
      bannerEl.style.borderColor = 'rgba(41,176,84,0.28)';
      bannerEl.style.color = 'var(--color-green-deep)';
      bannerEl.innerHTML = `🏪 <strong>Self Pickup Selected:</strong> Pick up directly from <strong>${p.originMarket}</strong> — Delivery &amp; Packaging are <strong>FREE (GH₵ 0.00)</strong>.`;
    } else if (p.hasLocation && p.distanceKm != null) {
      const placeName = window.__selectedDeliveryPlace?.name || 'Pinned Location';
      bannerEl.style.background = 'rgba(41,176,84,0.09)';
      bannerEl.style.borderColor = 'rgba(41,176,84,0.28)';
      bannerEl.style.color = 'var(--color-green-deep)';
      bannerEl.innerHTML = `📍 <strong>${p.originMarket}</strong> &rarr; <strong>${placeName}</strong> • ~<strong>${p.distanceKm.toFixed(1)} km</strong> • Delivery Fee: <strong>GH₵ ${p.deliveryFee.toFixed(2)}</strong>`;
    } else {
      bannerEl.style.background = 'rgba(217,119,6,0.1)';
      bannerEl.style.borderColor = 'rgba(217,119,6,0.28)';
      bannerEl.style.color = '#92400e';
      bannerEl.innerHTML = `📍 Origin: <strong>${p.originMarket}</strong> — Pick a location from the list, tap <strong>Use My GPS</strong>, or drop a <strong>Pin on Map</strong> to reveal your delivery cost.`;
    }
  }
};

window.handleCheckoutSubmit = async function(e) {
  e.preventDefault();
  if (!window.CART || !window.CART.length) {
    if (typeof showToast === 'function') showToast('Your basket is empty!', 'default');
    return;
  }

  // Ensure delivery location is picked before finalizing non-pickup orders
  const optSel = document.getElementById('checkoutDeliveryOption');
  const isPickup = optSel && optSel.value === 'pickup';
  if (!isPickup && (!window.__selectedDeliveryPlace || typeof window.__selectedDeliveryPlace.lat !== 'number')) {
    const typed = (document.getElementById('checkoutLocationInput')?.value || '').trim().toLowerCase();
    const autoMatch = typed && typeof GHANA_PLACES !== 'undefined'
      ? GHANA_PLACES.find(p => p.name.toLowerCase().includes(typed) || typed.includes(p.name.toLowerCase().split('(')[0].trim()))
      : null;
    if (autoMatch) {
      selectDeliveryPlace(autoMatch);
    } else {
      if (typeof showToast === 'function') showToast('📍 Please select a delivery location from the dropdown, tap "Use My GPS", or drop a "Pin on Map" to calculate delivery cost first.', 'gold', 6000);
      const locInput = document.getElementById('checkoutLocationInput');
      if (locInput) locInput.focus();
      return;
    }
  }

  const btn = document.getElementById('checkoutSubmitBtn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Saving Order to Hub...';
  }

  const pricing = computeCheckoutPricing();
  const locInputVal = (document.getElementById('checkoutLocationInput')?.value || '').trim();
  const deliveryLocation = (window.__selectedDeliveryPlace && window.__selectedDeliveryPlace.name) || locInputVal || 'Accra';
  const deliveryCoords = (window.__selectedDeliveryPlace && typeof window.__selectedDeliveryPlace.lat === 'number')
    ? { lat: window.__selectedDeliveryPlace.lat, lng: window.__selectedDeliveryPlace.lng }
    : null;
  const deliveryMapUrl = deliveryCoords
    ? `https://maps.google.com/?q=${deliveryCoords.lat.toFixed(6)},${deliveryCoords.lng.toFixed(6)}`
    : '';
  const clientOrderId = 'cli_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);

  const payload = {
    clientOrderId,
    channel: 'web-basket-whatsapp',
    customerName: document.getElementById('checkoutName').value.trim(),
    customerPhone: document.getElementById('checkoutPhone').value.trim(),
    deliveryCity: deliveryLocation,
    deliveryAddress: document.getElementById('checkoutAddress').value.trim(),
    deliveryCoords,
    deliveryMapUrl,
    deliveryOption: pricing.deliveryOption,
    deliveryOptionLabel: pricing.deliveryOptionLabel,
    deliveryOriginMarket: pricing.originMarket,
    deliveryDistanceKm: pricing.distanceKm,
    deliverySpeed: document.getElementById('checkoutSpeed').value,
    speedFee: pricing.speedFee,
    paymentMethod: document.getElementById('checkoutPayment').value,
    customerNotes: document.getElementById('checkoutNotes').value.trim(),
    items: JSON.parse(JSON.stringify(window.CART)),
    subtotal: pricing.subtotal,
    buyerServiceChargePct: pricing.buyerServiceChargePct,
    buyerServiceCharge: pricing.buyerServiceCharge,
    packagingType: pricing.packagingType,
    packagingLabel: pricing.packagingLabel,
    packagingFee: pricing.packagingFee,
    deliveryFee: pricing.deliveryFee || 0,
    totalAmount: pricing.totalAmount
  };

  // Persist locally BEFORE network call so the order can never be lost
  const pendingList = getPendingSyncOrders();
  pendingList.push(payload);
  savePendingSyncOrders(pendingList);

  // Immediately mirror order silently via sendBeacon (server deduplicates on clientOrderId)
  sendSilentBeaconToAdmin('/api/orders', payload);

  let savedOrder = null;
  let hubWhatsapp = '0204473577';
  let syncedToServer = false;

  // Submit to backend middleware with automatic retry + live fallback
  const orderEndpoints = getMiddlewareApiEndpoints('/api/orders');
  for (const url of orderEndpoints) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify(payload)
        });
        const json = await res.json();
        if (res.ok && json.ok) {
          savedOrder = json.order;
          hubWhatsapp = json.hubWhatsapp || hubWhatsapp;
          syncedToServer = true;
          break;
        }
      } catch (err) {
        if (attempt === 1) await new Promise(r => setTimeout(r, 400));
      }
    }
    if (syncedToServer) break;
  }

  if (syncedToServer) {
    savePendingSyncOrders(getPendingSyncOrders().filter(p => p.clientOrderId !== clientOrderId));
  } else {
    // Build offline fallback order object so WhatsApp handoff STILL works with all seller details
    const agentsInCart = payload.items.map(i => i.registeredByAgent).filter(a => a && a.name);
    savedOrder = {
      reference: `ORD-${new Date().getFullYear()}-LOCAL-${String(Date.now()).slice(-4)}`,
      routingQueue: agentsInCart.length ? 'agent' : 'general',
      assignedAgent: agentsInCart.length ? agentsInCart[0] : { id: 'general', name: 'General Operations Queue', phone: hubWhatsapp },
      customer: {
        name: payload.customerName,
        phone: payload.customerPhone,
        city: payload.deliveryCity,
        address: payload.deliveryAddress,
        notes: payload.customerNotes
      },
      deliveryOption: payload.deliveryOption,
      deliveryOptionLabel: payload.deliveryOptionLabel,
      deliveryOriginMarket: payload.deliveryOriginMarket,
      deliveryDistanceKm: payload.deliveryDistanceKm,
      deliverySpeed: payload.deliverySpeed,
      speedFee: payload.speedFee,
      paymentMethod: payload.paymentMethod,
      items: payload.items,
      subtotal: payload.subtotal,
      packagingFee: payload.packagingFee,
      deliveryFee: payload.deliveryFee,
      totalAmount: payload.totalAmount
    };
  }

  saveLocalOrderHistory(savedOrder);
  window.CART = [];
  saveCart();
  closeModal('modal-checkout');
  if (typeof launchConfetti === 'function') launchConfetti();

  if (typeof showToast === 'function') {
    showToast(`✓ Order ${savedOrder.reference} saved! Tap the button to send it on WhatsApp.`, 'green', 8000);
  }

  showOrderConfirmedModal(savedOrder, hubWhatsapp, syncedToServer);

  if (btn) {
    btn.disabled = false;
    btn.textContent = 'Save Order & Push to WhatsApp Desk →';
  }
};

/* ==========================================================================
   DYNAMIC SITE CONTENT & CMS SYNCHRONIZER (LIVE ADMIN UPDATES)
   ========================================================================== */

async function initDynamicSiteContent() {
  try {
    const res = await fetch('/api/content');
    if (!res.ok) return;
    const json = await res.json();
    const content = json.content;
    if (!content) return;

    // 1. Branding Logo
    if (content.branding?.logoUrl) {
      document.querySelectorAll('.nav-brand-img, .footer-logo, .lp-header-logo, .brand-logo, .site-header-logo').forEach(img => {
        img.src = content.branding.logoUrl;
      });
    }

    // 2. Hero Headlines & Content
    if (content.hero?.headline) {
      const heroTitleEl = document.querySelector('.hero-title-main, .hero-editorial-title, .lp-hero-title');
      if (heroTitleEl) heroTitleEl.innerHTML = content.hero.headline;
    }
    if (content.hero?.lede) {
      const heroLedeEl = document.querySelector('.hero-editorial-lede, .lp-lede');
      if (heroLedeEl) heroLedeEl.innerHTML = content.hero.lede;
    }
    if (content.hero?.eventDate) {
      document.querySelectorAll('.event-date-text, .hero-meta-kicker, .lp-header-date').forEach(el => {
        el.textContent = content.hero.eventDate;
      });
    }

    // 3. Hero Carousel Slides (if custom slides configured in CMS)
    if (Array.isArray(content.heroSlides) && content.heroSlides.length) {
      const track = document.getElementById('heroCarouselTrack');
      if (track) {
        track.innerHTML = content.heroSlides.map((s, idx) => `
          <div class="hero-carousel-slide ${idx === 0 ? 'active' : ''}" data-title="${s.title || ''}">
            <img src="${s.image}" alt="${s.title || 'Market Slide'}" loading="${idx === 0 ? 'eager' : 'lazy'}">
            <div class="hero-carousel-slide-overlay"></div>
          </div>
        `).join('');
        initHeroCarousel();
      }
    }

    // 4. Contact Numbers & Hotlines
    if (content.contact?.whatsapp) {
      const waNumber = content.contact.whatsapp.replace(/\D/g, '');
      const intlWa = waNumber.startsWith('0') ? '233' + waNumber.slice(1) : (waNumber.startsWith('233') ? waNumber : '233' + waNumber);
      document.querySelectorAll('a[href^="https://wa.me/"]').forEach(a => {
        if (!a.closest('.product-card') && !a.closest('.market-vendor-card')) {
          const currUrl = new URL(a.href);
          const textParam = currUrl.searchParams.get('text') || '';
          a.href = `https://wa.me/${intlWa}?text=${encodeURIComponent(textParam)}`;
        }
      });
    }

    if (content.contact?.phonePrimary) {
      document.querySelectorAll('.phone-primary-text, .hotline-number').forEach(el => {
        el.textContent = content.contact.phonePrimary;
      });
      document.querySelectorAll('a[href^="tel:"]').forEach(a => {
        if (!a.closest('.product-card') && !a.closest('.market-vendor-card')) {
          a.href = `tel:${content.contact.phonePrimary}`;
        }
      });
    }

    if (content.contact?.email) {
      document.querySelectorAll('a[href^="mailto:"]').forEach(a => {
        a.href = `mailto:${content.contact.email}`;
        a.textContent = content.contact.email;
      });
    }

    if (content.contact?.address) {
      document.querySelectorAll('.contact-address-text, .hub-location-text').forEach(el => {
        el.textContent = content.contact.address;
      });
    }

    // 5. Impact Stats
    if (content.stats) {
      const statVendors = document.getElementById('statVendorsCount');
      if (statVendors && content.stats.vendorsCount) statVendors.textContent = content.stats.vendorsCount;

      const statMarkets = document.getElementById('statMarketsCount');
      if (statMarkets && content.stats.marketsCount) statMarkets.textContent = content.stats.marketsCount;

      const statWomen = document.getElementById('statWomenCount');
      if (statWomen && content.stats.womenCount) statWomen.textContent = content.stats.womenCount;

      const statGmv = document.getElementById('statGmvCount');
      if (statGmv && content.stats.gmvCount) statGmv.textContent = content.stats.gmvCount;
    }
  } catch (err) {
    console.debug('Dynamic site content fallback to static:', err.message);
  }
}


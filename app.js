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

function handlePartnerSubmit(e) {
  e.preventDefault();
  const data = collectFields(e.target);
  const inModal = !!e.target.closest('.modal-backdrop');
  if (inModal) closeModal('modal-partner');
  e.target.reset();
  submitToServer('partner', data).then((ref) => {
    showToast(`✓ Partnership inquiry received (Ref: ${ref || 'PRN'}). Our team will confirm your package within 24 hours.`, 'gold', 6000);
  });
}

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
  const btn = document.getElementById('leadSubmitBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }

  submitToServer('lead', data).then((ref) => {
    if (btn) { btn.disabled = false; btn.textContent = 'Send My Details'; }
    if (ref) {
      const refEl = document.getElementById('leadRef');
      if (refEl) refEl.textContent = ref;
      form.style.display = 'none';
      const success = document.getElementById('leadSuccess');
      if (success) {
        success.style.display = 'block';
        success.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } else {
      showToast('Could not reach the server. Please check your connection and try again.', '', 5500);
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
    const res = await fetch('assets/data/gallery.json');
    if (res.ok) {
      allGalleryItems = await res.json();
    } else {
      allGalleryItems = generateDefaultGalleryItems();
    }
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
 * Filter Products in Section 5 based on search inputs
 */
function performMarketSearch() {
  const productInput = document.getElementById('heroProductInput');
  const marketSelect = document.getElementById('heroMarketSelect');
  const productQuery = (productInput ? productInput.value : '').trim().toLowerCase();
  const marketQuery = (marketSelect ? marketSelect.value : '').trim().toLowerCase();

  const productCards = document.querySelectorAll('.product-card');
  let matchCount = 0;

  productCards.forEach((card) => {
    const cardProduct = (card.getAttribute('data-product') || '').toLowerCase();
    const cardMarket = (card.getAttribute('data-market') || '').toLowerCase();
    const cardTrader = (card.getAttribute('data-trader') || '').toLowerCase();
    const cardText = card.textContent.toLowerCase();

    const matchesProduct = !productQuery || cardProduct.includes(productQuery) || cardText.includes(productQuery);
    const matchesMarket = !marketQuery || cardMarket.includes(marketQuery);

    if (matchesProduct && matchesMarket) {
      card.style.display = 'flex';
      matchCount++;
    } else {
      card.style.display = 'none';
    }
  });

  // Update Status Banner
  const filterBar = document.getElementById('productsFilterBar');
  const filterStatus = document.getElementById('productsFilterStatus');
  if (filterBar && filterStatus) {
    if (productQuery || marketQuery) {
      filterBar.style.display = 'flex';
      let msg = `Showing ${matchCount} verified product${matchCount === 1 ? '' : 's'}`;
      if (productQuery) msg += ` for "${productQuery}"`;
      if (marketQuery) msg += ` in ${marketQuery.toUpperCase()} Market`;
      filterStatus.textContent = msg;
    } else {
      filterBar.style.display = 'none';
    }
  }

  // Smooth scroll to products section
  scrollToSection('section-products');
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
    // Check if option exists, or match substring
    let matched = false;
    for (let opt of marketSelect.options) {
      if (opt.value && marketName.toLowerCase().includes(opt.value.toLowerCase())) {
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
 * Reset all product filters to show full catalog
 */
function resetProductFilter() {
  const productInput = document.getElementById('heroProductInput');
  const marketSelect = document.getElementById('heroMarketSelect');
  if (productInput) productInput.value = '';
  if (marketSelect) marketSelect.value = '';

  const productCards = document.querySelectorAll('.product-card');
  productCards.forEach((card) => {
    card.style.display = 'flex';
  });

  const filterBar = document.getElementById('productsFilterBar');
  if (filterBar) filterBar.style.display = 'none';
}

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
function handleTraderRegister(event) {
  event.preventDefault();
  const form = event.target;
  const name = form.querySelector('[name="trader_name"]')?.value || 'Ghana Trader';
  const market = form.querySelector('[name="market"]')?.value || 'Makola';
  const stall = form.querySelector('[name="stall_number"]')?.value || 'TBD';
  const product = form.querySelector('[name="product_category"]')?.value || 'Local Goods';
  const phone = form.querySelector('[name="phone"]')?.value || '';

  closeModal('modal-register');
  showToast('Welcome to Ghana Local Markets! Your free stall registration has been received.', 'green');

  // Pre-fill WhatsApp message to 0247076269
  const text = encodeURIComponent(
    `Hello Ghana Local Markets team, I want to register as a verified trader!\n\n` +
    `*Trader Name:* ${name}\n` +
    `*Market:* ${market}\n` +
    `*Stall Number:* ${stall}\n` +
    `*Goods:* ${product}\n` +
    `*Phone:* ${phone}\n\nPlease arrange our stall verification visit.`
  );
  window.open(`https://wa.me/233247076269?text=${text}`, '_blank');
}

/**
 * Handle Support Organization Partner submission
 */
function handlePartnerSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const org = form.querySelector('[name="org_name"]')?.value || 'Partner';
  const contact = form.querySelector('[name="contact_name"]')?.value || '';
  const email = form.querySelector('[name="email"]')?.value || '';
  const supportType = form.querySelector('[name="support_type"]')?.value || 'Trader Support';

  closeModal('modal-partner');
  showToast('Thank you for partnering! Our leadership will reach out within 24 hours.', 'gold');

  const text = encodeURIComponent(
    `Hello Odwadini Mpuntuo / Ghana Local Markets,\n\n` +
    `We represent *${org}* and would like to partner to support Ghana's local traders.\n` +
    `*Contact Person:* ${contact}\n` +
    `*Email:* ${email}\n` +
    `*Support Area:* ${supportType}\n\nLet's schedule an alignment discussion.`
  );
  window.open(`https://wa.me/233247076269?text=${text}`, '_blank');
}

var handleTraderRegisterSubmit = handleTraderRegister;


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
    productCards.forEach(card => {
      const cardMarket = card.getAttribute('data-market') || '';
      if (marketKey === 'all' || cardMarket.toLowerCase() === marketKey.toLowerCase()) {
        card.style.display = 'flex';
        visible++;
      } else {
        card.style.display = 'none';
      }
    });
    const countEl = document.getElementById('prodPageCount');
    if (countEl) {
      countEl.textContent = marketKey === 'all' ? 
        `Showing all ${visible} verified business listings` : 
        `Showing ${visible} verified businesses in ${marketKey} Market`;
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
      const targetBlock = document.getElementById(`market-detail-${marketKey}`);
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
 * Handle Exhibition Booking submission
 */
function handleExhibitionBooking(event) {
  event.preventDefault();
  const form = event.target;
  const exh = form.querySelector('[name="exhibition_title"]')?.value || 'Exhibition 2026';
  const biz = form.querySelector('[name="business_name"]')?.value || 'Market Business';
  const contact = form.querySelector('[name="contact_person"]')?.value || '';
  const phone = form.querySelector('[name="phone"]')?.value || '';
  const prods = form.querySelector('[name="products_to_exhibit"]')?.value || '';

  closeModal('modal-book-exhibition');
  showToast('Exhibition booth reservation received! Our coordinator will contact you shortly.', 'gold');

  const text = encodeURIComponent(
    `Hello ODWADINI Mpuntuo Team,\n\n` +
    `I would like to reserve an exhibition booth for:\n` +
    `*Event:* ${exh}\n` +
    `*Business Name:* ${biz}\n` +
    `*Contact Person:* ${contact}\n` +
    `*Phone:* ${phone}\n` +
    `*Products to Exhibit:* ${prods}\n\nPlease send me the booth confirmation details.`
  );
  window.open(`https://wa.me/233247076269?text=${text}`, '_blank');
}

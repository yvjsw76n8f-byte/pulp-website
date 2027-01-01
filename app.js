/* ============================================================================
   PULP — Interactive Motion Runtime, SPA Wave Transitions & Commerce UI
   ============================================================================ */

(() => {
  'use strict';

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, ctx = document) => ctx.querySelector(s);
  const $$ = (s, ctx = document) => Array.from(ctx.querySelectorAll(s));
  const fmtMoney = (n) => `$${Number(n).toFixed(2)}`;

  // State
  let currentRoute = 'home';
  let activeStageIdx = 0;
  let activeMenuFilter = 'all';
  let activeMenuView = 'index';
  let activeMenuDrinkId = PULP_DRINKS[0].id;
  let detailDrink = null;
  let detailQty = 1;
  let transitioning = false;

  const bag = (() => {
    try {
      const saved = JSON.parse(localStorage.getItem('pulp_bag_v1') || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch { return []; }
  })();

  const saveBag = () => {
    try { localStorage.setItem('pulp_bag_v1', JSON.stringify(bag)); } catch {}
  };

  // DOM Cache
  const header = $('#siteHeader');
  const navIndicator = $('#navIndicator');
  const scrollProgress = $('#scrollProgress');
  const pageCurtain = $('#pageCurtain');
  const toastEl = $('#toast');
  const mobileDrawer = $('#mobileDrawer');
  const mobileMenuBtn = $('#mobileMenuBtn');

  // Toast helper
  let toastTimer = null;
  const showToast = (msg) => {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  };

  /* ---------------- Sliding Nav Indicator ---------------- */
  const moveNavIndicator = () => {
    const activeLink = $('.main-nav .nav-link.active');
    if (!activeLink || !navIndicator) return;
    const navRect = activeLink.parentElement.getBoundingClientRect();
    const linkRect = activeLink.getBoundingClientRect();
    navIndicator.style.width = `${linkRect.width}px`;
    navIndicator.style.transform = `translateX(${linkRect.left - navRect.left}px)`;
  };

  /* ---------------- Seamless Liquid Wave Page Router ---------------- */
  const applyRoute = (route, updateHash = true) => {
    const valid = ['home', 'menu', 'story', 'visit'];
    const target = valid.includes(route) ? route : 'home';
    currentRoute = target;

    $$('.page-view').forEach((v) => v.classList.toggle('active', v.dataset.page === target));
    $$('.nav-link').forEach((l) => l.classList.toggle('active', l.dataset.route === target));
    moveNavIndicator();

    // Update page title subtly for SEO/UX
    const titles = {
      home: 'PULP — Real Fruit Shakes & Cold-Pressed Clear Cans',
      menu: 'Menu — PULP Clear Can Juices & Cream Shakes',
      story: 'Our Story — PULP Brand & Craft',
      visit: 'Visit & Contact — PULP Sample Flagship Bars'
    };
    document.title = titles[target];

    if (updateHash && location.hash !== `#${target}`) {
      history.pushState(null, '', `#${target}`);
    }

    // Trigger reveal observers for newly visible sections
    window.scrollTo({ top: 0, behavior: 'instant' });
    setTimeout(triggerRevealsInView, 80);
    if (target === 'menu') {
      setStickyDrink(activeMenuDrinkId, false);
    }
  };

  const navigateTo = (route) => {
    const valid = ['home', 'menu', 'story', 'visit'];
    const target = valid.includes(route) ? route : 'home';
    closeMobileMenu();
    closeAllDrawers();

    if (target === currentRoute || transitioning) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (prefersReduced) {
      applyRoute(target);
      return;
    }

    transitioning = true;
    pageCurtain.classList.remove('leaving');
    void pageCurtain.offsetWidth;
    pageCurtain.classList.add('entering');

    setTimeout(() => {
      applyRoute(target);
      pageCurtain.classList.remove('entering');
      pageCurtain.classList.add('leaving');
      setTimeout(() => {
        pageCurtain.classList.remove('leaving');
        transitioning = false;
      }, 680);
    }, 520);
  };

  document.addEventListener('click', (e) => {
    const link = e.target.closest('[data-route]');
    if (!link) return;
    e.preventDefault();
    navigateTo(link.dataset.route);
  });

  window.addEventListener('popstate', () => {
    const h = (location.hash || '#home').replace('#', '');
    applyRoute(h, false);
  });

  /* ---------------- Mobile Menu ---------------- */
  const closeMobileMenu = () => {
    mobileDrawer.classList.remove('open');
    mobileMenuBtn.classList.remove('open');
    mobileMenuBtn.setAttribute('aria-expanded', 'false');
    mobileDrawer.setAttribute('aria-hidden', 'true');
  };

  mobileMenuBtn.addEventListener('click', () => {
    const open = mobileDrawer.classList.toggle('open');
    mobileMenuBtn.classList.toggle('open', open);
    mobileMenuBtn.setAttribute('aria-expanded', String(open));
    mobileDrawer.setAttribute('aria-hidden', String(!open));
  });

  /* ---------------- Reactive Custom Cursor & Magnetic Buttons ---------------- */
  const cursorAura = $('#cursorAura');
  const cursorDot = $('#cursorDot');
  const cursorLabel = $('#cursorLabel');
  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let targetMX = 0, targetMY = 0;
  let smoothMX = 0, smoothMY = 0;
  let dotX = mouseX, dotY = mouseY, auraX = mouseX, auraY = mouseY;

  if (!prefersReduced && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      targetMX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetMY = (e.clientY / window.innerHeight - 0.5) * 2;
      document.body.classList.add('cursor-active');
    }, { passive: true });

    document.addEventListener('mouseover', (e) => {
      const hoverTarget = e.target.closest('[data-cursor]');
      if (hoverTarget) {
        cursorLabel.textContent = hoverTarget.dataset.cursor;
        document.body.classList.add('cursor-hover');
      } else {
        document.body.classList.remove('cursor-hover');
      }
    });

    document.addEventListener('mouseleave', () => {
      document.body.classList.remove('cursor-active', 'cursor-hover');
    });

    // Magnetic button pull
    $$('.btn-magnetic').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.18;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.22;
        btn.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = '';
      });
    });
  }

  /* ---------------- Smooth RAF Physics Loop (Real Floating Fruits!) ---------------- */
  const heroFruits = $$('.float-fruit');
  const heroLogoWrap = $('#heroLogoWrap');
  const logoLetters = $$('.logo-letter');
  const parallaxAccents = $$('.parallax-accent');
  const scrollQuartets = $$('.floating-quartet');
  const subpageFruits = $$('.sp-fruit');
  let scrollY = window.scrollY;
  let smoothScrollY = scrollY;

  /* ---------------- Playful Bouncy Tap Animation on Hero PULP Logo ---------------- */
  const letterTilts = ['-4deg', '3.5deg', '-3deg', '4deg'];
  const bounceLetter = (el, delay = 0, tilt = '-3deg') => {
    if (!el || prefersReduced) return;
    setTimeout(() => {
      el.style.setProperty('--b-tilt', tilt);
      el.classList.remove('is-bouncing');
      void el.offsetWidth;
      el.classList.add('is-bouncing');
    }, delay);
  };
  const bounceAllLetters = () => {
    logoLetters.forEach((el, i) => bounceLetter(el, i * 75, letterTilts[i % letterTilts.length]));
  };
  if (heroLogoWrap) {
    heroLogoWrap.addEventListener('click', (e) => {
      const r = heroLogoWrap.getBoundingClientRect();
      const relX = (e.clientX - r.left) / Math.max(1, r.width);
      // Playful wave starting from tapped letter!
      if (e.clientX > 0) {
        const hitIdx = Math.max(0, Math.min(3, Math.floor(relX * 4)));
        logoLetters.forEach((el, i) => {
          const dist = Math.abs(i - hitIdx);
          bounceLetter(el, dist * 70, letterTilts[i % letterTilts.length]);
        });
      } else {
        bounceAllLetters();
      }
    });
    heroLogoWrap.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        bounceAllLetters();
      }
    });
    // One joyful welcome bounce after entrance
    setTimeout(bounceAllLetters, 950);
  }

  window.addEventListener('scroll', () => {
    scrollY = window.scrollY;
    header.classList.toggle('scrolled', scrollY > 28);
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollProgress.style.width = `${Math.min(100, (scrollY / maxScroll) * 100)}%`;
  }, { passive: true });

  const animate = (t) => {
    const time = t * 0.001;
    smoothMX += (targetMX - smoothMX) * 0.07;
    smoothMY += (targetMY - smoothMY) * 0.07;
    smoothScrollY += (scrollY - smoothScrollY) * 0.09;

    // Cursor spring
    dotX += (mouseX - dotX) * 0.24;
    dotY += (mouseY - dotY) * 0.24;
    auraX += (mouseX - auraX) * 0.08;
    auraY += (mouseY - auraY) * 0.08;
    if (cursorDot && cursorAura) {
      cursorDot.style.transform = `translate3d(${dotX}px, ${dotY}px, 0) translate(-50%, -50%)`;
      cursorAura.style.transform = `translate3d(${auraX}px, ${auraY}px, 0) translate(-50%, -50%)`;
    }

    if (currentRoute === 'home' && !prefersReduced) {
      // Minimal floating fruits with calm optical depth + smooth mouse/scroll drift
      heroFruits.forEach((el, idx) => {
        const depth = parseFloat(el.dataset.depth || '0.35');
        const speed = parseFloat(el.dataset.speed || '0.1');
        const baseRot = parseFloat(el.dataset.rot || '0');
        const px = smoothMX * depth * 36;
        const py = smoothMY * depth * 26;
        const sy = smoothScrollY * speed * 1.1;
        const bobY = Math.sin(time * (0.85 + (idx % 3) * 0.16) + idx * 1.4) * (7 + depth * 8);
        const bobX = Math.cos(time * 0.6 + idx * 0.9) * (3 + depth * 4);
        const rot = baseRot + Math.sin(time * 0.5 + idx) * 5 + smoothMX * depth * 5;
        el.style.transform = `translate3d(${px + bobX}px, ${py + sy + bobY}px, 0) rotate(${rot}deg)`;
      });

      if (heroLogoWrap) {
        heroLogoWrap.style.transform = `translate3d(${smoothMX * -8}px, ${smoothMY * -6 + smoothScrollY * 0.16}px, 0)`;
      }

      parallaxAccents.forEach((el) => {
        const sp = parseFloat(el.dataset.scrollSpeed || '0.1');
        const rect = el.getBoundingClientRect();
        const offset = (rect.top - window.innerHeight * 0.5) * sp;
        el.style.transform = `translate3d(0, ${offset}px, 0) rotate(${offset * 0.08}deg)`;
      });

      // Playful staggered scroll drift across Cold-Pressed & Cream Shake quartets
      scrollQuartets.forEach((row) => {
        const rect = row.getBoundingClientRect();
        const progress = Math.max(-1, Math.min(1, (rect.top + rect.height * 0.5 - window.innerHeight * 0.5) / window.innerHeight));
        row.querySelectorAll('.float-can-item').forEach((can, idx) => {
          const dir = idx % 2 === 0 ? 1 : -1;
          const y = progress * dir * (18 + idx * 4);
          const r = progress * dir * 1.8;
          can.style.transform = `translate3d(0, ${y}px, 0) rotate(${r}deg)`;
        });
      });
    } else if (!prefersReduced) {
      // Gentle playful drift on subpage floating fruits
      subpageFruits.forEach((el, idx) => {
        const sy = smoothScrollY * (idx % 2 === 0 ? -0.1 : 0.08);
        const bob = Math.sin(time * 0.9 + idx * 1.2) * 6;
        el.style.transform = `translate3d(0, ${sy + bob}px, 0) rotate(${(idx % 2 === 0 ? -12 : 14) + Math.sin(time * 0.5 + idx) * 4}deg)`;
      });
    }

    requestAnimationFrame(animate);
  };
  if (!prefersReduced) requestAnimationFrame(animate);

  // Scroll cue & back to top
  $('#scrollCue')?.addEventListener('click', () => {
    $('#flavorStage')?.scrollIntoView({ behavior: 'smooth' });
  });
  $('#backTop')?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  /* ---------------- Reveal Observer ---------------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        en.target.classList.add('in-view');
        io.unobserve(en.target);
      }
    });
  }, { threshold: 0.14 });

  const triggerRevealsInView = () => {
    $$('.page-view.active .reveal-up:not(.in-view)').forEach((el) => io.observe(el));
  };

  /* ---------------- HOME: Interactive Floating Flavor Stage ---------------- */
  const flavorStage = $('#flavorStage');
  const stageInfo = $('#stageInfo');
  const stageCat = $('#stageCat');
  const stageTitle = $('#stageTitle');
  const stageDesc = $('#stageDesc');
  const stagePrice = $('#stagePrice');
  const stageFruitPct = $('#stageFruitPct');
  const stageCal = $('#stageCal');
  const stageCounter = $('#stageCounter');
  const stageActiveCan = $('#stageActiveCan');
  const stageOrbitFruits = $('#stageOrbitFruits');
  const stageSelector = $('#stageSelector');
  const stageRail = $('#stageRail');

  const renderOrbitFruits = (container, fruits) => {
    container.innerHTML = fruits.map((src) => `<img src="${src}" alt="" class="orbit-fruit" />`).join('');
  };

  const buildStageControls = () => {
    stageSelector.innerHTML = PULP_DRINKS.map((d, i) => `
      <button type="button" class="sel-btn ${i === 0 ? 'active' : ''}" data-stage-idx="${i}" role="tab" aria-selected="${i === 0}">
        <span class="sel-btn-left">
          <span class="sel-dot" style="background:${d.accent}"></span>
          <span>${d.name}</span>
        </span>
        <span class="sel-price">${fmtMoney(d.price)}</span>
      </button>
    `).join('');

    stageRail.innerHTML = PULP_DRINKS.map((d, i) => `
      <button type="button" class="rail-can ${i === 0 ? 'active' : ''}" data-stage-idx="${i}" aria-label="${d.name}">
        <img src="${d.can}" alt="${d.name}" />
        <span>${d.shortWord}</span>
      </button>
    `).join('');

    $$('[data-stage-idx]').forEach((btn) => {
      btn.addEventListener('click', () => setStageIndex(Number(btn.dataset.stageIdx)));
    });
  };

  const setStageIndex = (idx) => {
    const wrapped = (idx + PULP_DRINKS.length) % PULP_DRINKS.length;
    if (wrapped === activeStageIdx && stageOrbitFruits.children.length > 0) return;
    activeStageIdx = wrapped;
    const d = PULP_DRINKS[wrapped];

    flavorStage.style.setProperty('--stage-bg', d.bgTint);
    flavorStage.style.setProperty('--stage-accent', d.accent);
    flavorStage.style.setProperty('--stage-ink', d.textOnTint);

    stageInfo.classList.add('switching');
    stageActiveCan.classList.add('switching');

    setTimeout(() => {
      stageCat.textContent = d.categoryLabel;
      stageTitle.textContent = d.name;
      stageDesc.textContent = d.description;
      stagePrice.textContent = fmtMoney(d.price);
      stageFruitPct.textContent = d.fruitPct;
      stageCal.textContent = d.calories;
      stageCounter.textContent = `${String(wrapped + 1).padStart(2, '0')} / ${String(PULP_DRINKS.length).padStart(2, '0')}`;
      stageActiveCan.src = d.can;
      stageActiveCan.alt = `${d.name} transparent PULP can`;
      renderOrbitFruits(stageOrbitFruits, d.fruits);

      stageInfo.classList.remove('switching');
      stageActiveCan.classList.remove('switching');
    }, 210);

    $$('.sel-btn').forEach((b) => {
      const on = Number(b.dataset.stageIdx) === wrapped;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });
    $$('.rail-can').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.stageIdx) === wrapped);
    });
  };

  $('#stagePrev')?.addEventListener('click', () => setStageIndex(activeStageIdx - 1));
  $('#stageNext')?.addEventListener('click', () => setStageIndex(activeStageIdx + 1));
  $('#stageAddBtn')?.addEventListener('click', () => addToBag(PULP_DRINKS[activeStageIdx], 1, []));
  $('#stageDetailBtn')?.addEventListener('click', () => openDetailDrawer(PULP_DRINKS[activeStageIdx].id));
  $('#stageCenter')?.addEventListener('click', () => openDetailDrawer(PULP_DRINKS[activeStageIdx].id));

  // Quartet floating cans open detail drawer
  $$('.float-can-item').forEach((item) => {
    item.addEventListener('click', () => openDetailDrawer(item.dataset.drinkId));
  });

  /* ---------------- MENU PAGE: Editorial Index + Floating Gallery ---------------- */
  const menuList = $('#menuList');
  const menuGallery = $('#menuGalleryLayout');
  const menuIndexLayout = $('#menuIndexLayout');
  const stickyBackdrop = $('#stickyBackdrop');
  const stickyOrbit = $('#stickyOrbit');
  const stickyCan = $('#stickyCan');
  const stickyCat = $('#stickyCat');
  const stickyTitle = $('#stickyTitle');
  const stickyNotes = $('#stickyNotes');
  const stickyAddBtn = $('#stickyAddBtn');

  const getFilteredDrinks = () =>
    activeMenuFilter === 'all' ? PULP_DRINKS : PULP_DRINKS.filter((d) => d.category === activeMenuFilter);

  const setStickyDrink = (drinkId, animateSwap = true) => {
    const d = PULP_DRINKS.find((x) => x.id === drinkId) || PULP_DRINKS[0];
    activeMenuDrinkId = d.id;
    stickyBackdrop.style.background = d.bgTint;
    const apply = () => {
      stickyCan.src = d.can;
      stickyCan.alt = `${d.name} can`;
      stickyCat.textContent = d.categoryLabel;
      stickyTitle.textContent = d.name;
      stickyNotes.textContent = d.notes;
      stickyAddBtn.textContent = `Add — ${fmtMoney(d.price)}`;
      stickyOrbit.innerHTML = d.fruits.map((f) => `<img src="${f}" alt="" />`).join('');
      stickyCan.classList.remove('swap');
    };
    if (animateSwap && !prefersReduced) {
      stickyCan.classList.add('swap');
      setTimeout(apply, 140);
    } else {
      apply();
    }
    $$('.menu-row').forEach((r) => r.classList.toggle('active', r.dataset.drinkId === d.id));
  };

  const renderMenu = () => {
    const list = getFilteredDrinks();
    menuList.innerHTML = list.map((d, i) => `
      <button type="button" class="menu-row ${d.id === activeMenuDrinkId ? 'active' : ''}" data-drink-id="${d.id}">
        <span class="menu-row-num">${String(i + 1).padStart(2, '0')}</span>
        <div class="menu-row-main">
          <h3>${d.name}</h3>
          <p>${d.notes}</p>
        </div>
        <div class="menu-row-right">
          <span class="menu-row-price">${fmtMoney(d.price)}</span>
          <span class="menu-row-tag">${d.categoryLabel}</span>
        </div>
      </button>
    `).join('');

    menuGallery.innerHTML = list.map((d) => `
      <article class="gal-item" style="--gal-bg:${d.bgTint}" data-drink-id="${d.id}" data-cursor="Open">
        <img src="${d.can}" alt="${d.name} transparent can" loading="lazy" />
        <span class="sticky-cat">${d.categoryLabel}</span>
        <h3>${d.name}</h3>
        <p>${d.notes}</p>
        <div class="gal-bottom">
          <span class="gal-price">${fmtMoney(d.price)}</span>
          <button type="button" class="btn-magnetic btn-ink btn-sm gal-add-btn" data-add-id="${d.id}">Add +</button>
        </div>
      </article>
    `).join('');

    $$('.menu-row').forEach((row) => {
      row.addEventListener('mouseenter', () => setStickyDrink(row.dataset.drinkId, true));
      row.addEventListener('focus', () => setStickyDrink(row.dataset.drinkId, true));
      row.addEventListener('click', () => openDetailDrawer(row.dataset.drinkId));
    });

    $$('.gal-item').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.gal-add-btn')) return;
        openDetailDrawer(card.dataset.drinkId);
      });
    });

    $$('.gal-add-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const d = PULP_DRINKS.find((x) => x.id === btn.dataset.addId);
        if (d) addToBag(d, 1, []);
      });
    });

    if (!list.some((d) => d.id === activeMenuDrinkId) && list[0]) {
      setStickyDrink(list[0].id, false);
    }
  };

  $$('#menuFilters .filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeMenuFilter = btn.dataset.filter;
      $$('#menuFilters .filter-btn').forEach((b) => b.classList.toggle('active', b === btn));
      renderMenu();
    });
  });

  $('#viewIndexBtn')?.addEventListener('click', () => {
    activeMenuView = 'index';
    $('#viewIndexBtn').classList.add('active');
    $('#viewGalleryBtn').classList.remove('active');
    menuIndexLayout.classList.remove('hidden');
    menuGallery.classList.add('hidden');
  });

  $('#viewGalleryBtn')?.addEventListener('click', () => {
    activeMenuView = 'gallery';
    $('#viewGalleryBtn').classList.add('active');
    $('#viewIndexBtn').classList.remove('active');
    menuGallery.classList.remove('hidden');
    menuIndexLayout.classList.add('hidden');
  });

  stickyAddBtn?.addEventListener('click', () => {
    const d = PULP_DRINKS.find((x) => x.id === activeMenuDrinkId);
    if (d) addToBag(d, 1, []);
  });
  $('#stickyInspectBtn')?.addEventListener('click', () => openDetailDrawer(activeMenuDrinkId));

  $('#quickPartyPackBtn')?.addEventListener('click', () => {
    const picks = ['berry-cream', 'mango-tango', 'crisp-limeade', 'strawberry-ribbon'];
    picks.forEach((id) => {
      const d = PULP_DRINKS.find((x) => x.id === id);
      if (d) addToBag(d, 1, [], true);
    });
    showToast('Added 4-Pack Cooler Sampler to your bag!');
    openBagDrawer();
  });

  /* ---------------- STORY PAGE: Live Full-Site Mood Switcher ---------------- */
  const MOOD_THEMES = {
    'Watermelon Coral': { bg: '#FFF0F1', heroTop: '#FFD2D6', aura: 'rgba(255,110,119,0.28)' },
    'Deep Berry':       { bg: '#F7EBF0', heroTop: '#EBC8D6', aura: 'rgba(164,28,85,0.24)' },
    'Sprout Lime':      { bg: '#F5FAE5', heroTop: '#E2F3A8', aura: 'rgba(200,236,66,0.34)' },
    'Stem Olive':       { bg: '#F1F4EA', heroTop: '#DCE4C7', aura: 'rgba(132,155,68,0.28)' },
    'Chilled Sky':      { bg: '#EEF8FF', heroTop: '#CBEBFF', aura: 'rgba(130,204,242,0.34)' }
  };

  $$('.swatch-orb').forEach((orb) => {
    orb.addEventListener('click', () => {
      const wasActive = orb.classList.contains('active');
      $$('.swatch-orb').forEach((o) => o.classList.remove('active', 'pop'));

      if (wasActive) {
        // Re-tapping active swatch resets cleanly back to default palette
        document.documentElement.style.setProperty('--mood-bg', '#FFF9F4');
        document.documentElement.style.setProperty('--mood-hero-top', '#DDF3FF');
        document.documentElement.style.setProperty('--aura-override', 'rgba(255,110,119,0.2)');
        showToast('Mood reset to classic PULP');
        return;
      }

      const name = orb.dataset.name;
      const theme = MOOD_THEMES[name] || MOOD_THEMES['Chilled Sky'];
      orb.classList.add('active', 'pop');
      document.documentElement.style.setProperty('--mood-bg', theme.bg);
      document.documentElement.style.setProperty('--mood-hero-top', theme.heroTop);
      document.documentElement.style.setProperty('--aura-override', theme.aura);
      showToast(`Mood tinted to ${name}`);
    });
  });

  /* ---------------- VISIT PAGE: Store Switcher & Sample Form ---------------- */
  $$('.loc-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const loc = PULP_LOCATIONS[tab.dataset.loc];
      if (!loc) return;
      $$('.loc-tab').forEach((t) => t.classList.toggle('active', t === tab));
      $('.loc-badge').textContent = loc.badge;
      $('#locName').textContent = loc.name;
      $('#locAddress').innerHTML = loc.address;
      $('#locHours').textContent = loc.hours;
      $('#locPhone').textContent = loc.phone;
      $('#locEmail').textContent = loc.email;
      $('#locSocial').textContent = loc.social;
      const pin = $('#mapPin');
      const pinLabel = $('#mapPinLabel');
      if (pin && pinLabel) {
        pin.setAttribute('transform', `translate(${loc.pinX}, ${loc.pinY})`);
        pinLabel.textContent = loc.pinLabel;
      }
    });
  });

  $('#contactForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    const name = form.name.value.trim();
    const email = form.email.value.trim();
    const msg = form.message.value.trim();
    const fb = $('#formFeedback');
    if (!name || !email.includes('@') || !msg) {
      fb.textContent = 'Please fill in your name, a valid email, and a quick note.';
      return;
    }
    fb.textContent = `Thanks, ${name}! Your sample note was received — we’d reply to ${email} within one chilled morning.`;
    form.reset();
    showToast('Sample message sent!');
  });

  /* ---------------- DRINK DETAIL DRAWER ---------------- */
  const detailDrawer = $('#detailDrawer');
  const detailScrim = $('#detailScrim');
  const ddAddBtn = $('#ddAddBtn');
  const ddQtyVal = $('#ddQtyVal');

  const getSelectedAddons = () =>
    $$('#ddAddons input:checked').map((inp) => ({
      label: inp.value,
      price: parseFloat(inp.dataset.price || '0')
    }));

  const updateDetailPrice = () => {
    if (!detailDrink) return;
    const extra = getSelectedAddons().reduce((s, a) => s + a.price, 0);
    ddAddBtn.textContent = `Add to Bag — ${fmtMoney((detailDrink.price + extra) * detailQty)}`;
  };

  const openDetailDrawer = (drinkId) => {
    const d = PULP_DRINKS.find((x) => x.id === drinkId);
    if (!d) return;
    detailDrink = d;
    detailQty = 1;
    ddQtyVal.textContent = '1';
    $$('#ddAddons input').forEach((inp) => (inp.checked = false));

    $('#ddVisual').style.background = d.bgTint;
    $('#ddCan').src = d.can;
    $('#ddCan').alt = d.name;
    $('#ddOrbit').innerHTML = d.fruits.map((f) => `<img src="${f}" alt="" />`).join('');
    $('#ddCat').textContent = d.categoryLabel;
    $('#ddTitle').textContent = d.name;
    $('#ddDesc').textContent = d.description;
    $('#ddIngredients').innerHTML = d.ingredients.map((i) => `<li>${i}</li>`).join('');
    $('#ddNutrition').innerHTML = `
      <div><strong>${d.calories}</strong><span>Calories</span></div>
      <div><strong>${d.fruitPct}</strong><span>Real Fruit</span></div>
      <div><strong>${d.sugar}</strong><span>Sugar</span></div>
      <div><strong>${d.volume}</strong><span>Volume</span></div>
    `;
    updateDetailPrice();

    detailScrim.classList.add('open');
    detailDrawer.classList.add('open');
    detailDrawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  };

  const closeDetailDrawer = () => {
    detailScrim.classList.remove('open');
    detailDrawer.classList.remove('open');
    detailDrawer.setAttribute('aria-hidden', 'true');
    if (!bagDrawer.classList.contains('open')) document.body.style.overflow = '';
  };

  $('#detailClose')?.addEventListener('click', closeDetailDrawer);
  detailScrim?.addEventListener('click', closeDetailDrawer);
  $('#ddQtyMinus')?.addEventListener('click', () => {
    detailQty = Math.max(1, detailQty - 1);
    ddQtyVal.textContent = String(detailQty);
    updateDetailPrice();
  });
  $('#ddQtyPlus')?.addEventListener('click', () => {
    detailQty = Math.min(24, detailQty + 1);
    ddQtyVal.textContent = String(detailQty);
    updateDetailPrice();
  });
  $$('#ddAddons input').forEach((inp) => inp.addEventListener('change', updateDetailPrice));
  ddAddBtn?.addEventListener('click', () => {
    if (!detailDrink) return;
    addToBag(detailDrink, detailQty, getSelectedAddons());
    closeDetailDrawer();
    openBagDrawer();
  });

  /* ---------------- SHOPPING BAG DRAWER ---------------- */
  const bagDrawer = $('#bagDrawer');
  const bagScrim = $('#bagScrim');
  const bagItemsEl = $('#bagItems');
  const bagCountEl = $('#bagCount');
  const bagHeadCount = $('#bagHeadCount');
  const bagSubtotalEl = $('#bagSubtotal');
  const bagPerkText = $('#bagPerkText');
  const bagPerkFill = $('#bagPerkFill');

  const renderBag = () => {
    const totalQty = bag.reduce((s, it) => s + it.qty, 0);
    const subtotal = bag.reduce((s, it) => s + it.unitPrice * it.qty, 0);

    bagCountEl.textContent = String(totalQty);
    bagHeadCount.textContent = `(${totalQty})`;
    bagSubtotalEl.textContent = fmtMoney(subtotal);

    const pct = Math.min(100, (totalQty / 4) * 100);
    bagPerkFill.style.width = `${pct}%`;
    bagPerkText.innerHTML = totalQty >= 4
      ? `Unlocked! Your cooler includes a <strong>free insulated sleeve &amp; coral straw.</strong>`
      : `Add <strong>${4 - totalQty} more can${4 - totalQty === 1 ? '' : 's'}</strong> for a free insulated ice sleeve.`;

    if (bag.length === 0) {
      bagItemsEl.innerHTML = `
        <div class="bag-empty">
          <img src="assets/logo-u.png" alt="" />
          <p>Your cooler is empty. Pick a cold-pressed juice or swirled shake to fill it up.</p>
        </div>
      `;
      return;
    }

    bagItemsEl.innerHTML = bag.map((it, i) => `
      <div class="bag-row">
        <img src="${it.can}" alt="${it.name}" />
        <div>
          <h4>${it.name}</h4>
          <p class="bag-row-meta">${it.addons.length ? it.addons.join(' · ') : 'Classic 330ml Clear Can'}</p>
          <div class="bag-row-qty">
            <button type="button" data-bag-dec="${i}" aria-label="Decrease">−</button>
            <span>${it.qty}</span>
            <button type="button" data-bag-inc="${i}" aria-label="Increase">+</button>
          </div>
        </div>
        <span class="bag-row-price">${fmtMoney(it.unitPrice * it.qty)}</span>
      </div>
    `).join('');

    $$('[data-bag-dec]').forEach((b) => b.addEventListener('click', () => {
      const i = Number(b.dataset.bagDec);
      bag[i].qty -= 1;
      if (bag[i].qty <= 0) bag.splice(i, 1);
      saveBag(); renderBag();
    }));
    $$('[data-bag-inc]').forEach((b) => b.addEventListener('click', () => {
      const i = Number(b.dataset.bagInc);
      bag[i].qty += 1;
      saveBag(); renderBag();
    }));
  };

  const addToBag = (drink, qty = 1, addons = [], silent = false) => {
    const addonLabels = addons.map((a) => a.label);
    const unitPrice = drink.price + addons.reduce((s, a) => s + a.price, 0);
    const key = `${drink.id}::${addonLabels.sort().join('|')}`;
    const existing = bag.find((it) => it.key === key);
    if (existing) {
      existing.qty += qty;
    } else {
      bag.push({ key, id: drink.id, name: drink.name, can: drink.can, unitPrice, qty, addons: addonLabels });
    }
    saveBag();
    renderBag();
    bagCountEl.classList.remove('pop');
    void bagCountEl.offsetWidth;
    bagCountEl.classList.add('pop');
    if (!silent) showToast(`Added ${drink.name} to cooler`);
  };

  const openBagDrawer = () => {
    bagScrim.classList.add('open');
    bagDrawer.classList.add('open');
    bagDrawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  };

  const closeBagDrawer = () => {
    bagScrim.classList.remove('open');
    bagDrawer.classList.remove('open');
    bagDrawer.setAttribute('aria-hidden', 'true');
    if (!detailDrawer.classList.contains('open')) document.body.style.overflow = '';
  };

  const closeAllDrawers = () => { closeDetailDrawer(); closeBagDrawer(); };

  $('#bagTrigger')?.addEventListener('click', openBagDrawer);
  $('#bagClose')?.addEventListener('click', closeBagDrawer);
  bagScrim?.addEventListener('click', closeBagDrawer);

  $('#bagCheckoutBtn')?.addEventListener('click', () => {
    if (bag.length === 0) {
      showToast('Add a can first to test checkout!');
      return;
    }
    bag.length = 0;
    saveBag();
    renderBag();
    closeBagDrawer();
    showToast('Sample order placed! No payment was charged.');
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeAllDrawers(); closeMobileMenu(); }
  });

  /* ---------------- Boot ---------------- */
  buildStageControls();
  renderOrbitFruits(stageOrbitFruits, PULP_DRINKS[0].fruits);
  renderMenu();
  renderBag();

  const initialHash = (location.hash || '#home').replace('#', '');
  applyRoute(initialHash, false);

  window.addEventListener('resize', moveNavIndicator);
  window.addEventListener('load', () => { moveNavIndicator(); triggerRevealsInView(); });
})();

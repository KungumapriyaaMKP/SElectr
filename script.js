/**
 * Sampath Electronic Digital Scale
 * Hero Unchanged + Interactive Scale Selector, 3D Bento Tilt, Expanding Triptych & GSAP Parallax
 */

(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

  if (hasGSAP) {
    gsap.registerPlugin(ScrollTrigger);
  }

  /* --------------------------------------------------------------------------
     1. Weighted Smooth Scroll (Lenis) synced with GSAP ScrollTrigger
     -------------------------------------------------------------------------- */
  let lenis = null;
  if (!prefersReducedMotion && typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({
      duration: 1.28,
      easing: (t) => 1 - Math.pow(1 - t, 4),
      smoothWheel: true,
    });

    if (hasGSAP) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
      });
      gsap.ticker.lagSmoothing(0);
    } else {
      function raf(time) {
        lenis.raf(time);
        requestAnimationFrame(raf);
      }
      requestAnimationFrame(raf);
    }
  }

  /* --------------------------------------------------------------------------
     2. Preloader Curtain Wipe & Hero Unveil (Hero Unchanged)
     -------------------------------------------------------------------------- */
  const preloader = document.getElementById('preloader');
  const heroFrame = document.getElementById('heroFrame');
  const heroImg = document.getElementById('heroImg');

  function runHeroEntrance() {
    if (preloader) {
      preloader.classList.add('is-done');
    }

    if (prefersReducedMotion || !hasGSAP) {
      if (heroFrame) heroFrame.style.clipPath = 'inset(0% 0% 0% 0%)';
      return;
    }

    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });

    tl.to(
      heroFrame,
      {
        clipPath: 'inset(0% 0% 0% 0%)',
        duration: 1.45,
        ease: 'expo.inOut',
      },
      0.05
    )
      .fromTo(
        heroImg,
        { scale: 1.08, opacity: 0.85 },
        {
          scale: 1,
          opacity: 1,
          duration: 1.55,
          ease: 'expo.out',
        },
        0.05
      )
      .from(
        '.hero .ln > span',
        {
          yPercent: 110,
          duration: 1.25,
          stagger: 0.1,
        },
        0.35
      )
      .from(
        ['.hero__lede', '.hero__caption', '.hero__scroll'],
        {
          opacity: 0,
          y: 22,
          duration: 1.1,
          stagger: 0.1,
        },
        0.55
      );
  }

  let heroEntered = false;
  function triggerHeroOnce() {
    if (heroEntered) return;
    heroEntered = true;
    runHeroEntrance();
  }

  if (document.readyState === 'complete') {
    setTimeout(triggerHeroOnce, prefersReducedMotion ? 0 : 450);
  } else {
    window.addEventListener('load', () => {
      setTimeout(triggerHeroOnce, prefersReducedMotion ? 0 : 600);
    });
    // Failsafe so slow mobile networks never hang on preloader
    setTimeout(triggerHeroOnce, 1800);
  }

  /* --------------------------------------------------------------------------
     3. Interactive Live Precision Balance Simulator (Hero Center Instrument)
     -------------------------------------------------------------------------- */
  const liveReadout = document.getElementById('liveReadout');
  const liveUnit = document.getElementById('liveUnit');
  const tareReadout = document.getElementById('tareReadout');
  const scaleStatusText = document.getElementById('scaleStatusText');
  const weightBtns = document.querySelectorAll('.js-weight');
  const btnUnit = document.getElementById('btnUnit');
  const btnTare = document.getElementById('btnTare');

  if (liveReadout) {
    const units = [
      { code: 'g', factor: 1, decimals: 3 },
      { code: 'ct', factor: 5, decimals: 2 },
      { code: 'oz', factor: 0.03527396, decimals: 3 },
    ];
    let unitIdx = 0;
    let currentGrams = 0;
    let targetGrams = 250;
    let tareGrams = 0;
    let userInteracted = false;
    let animFrame = null;

    function formatDisplay(grams) {
      const u = units[unitIdx];
      const net = Math.max(0, grams - tareGrams) * u.factor;
      return net.toFixed(u.decimals);
    }

    function animateToGrams(nextGrams, duration = 780) {
      if (animFrame) cancelAnimationFrame(animFrame);
      const startVal = currentGrams;
      const startTime = performance.now();

      if (scaleStatusText) scaleStatusText.textContent = 'WEIGHING';

      function step(now) {
        const t = Math.min(1, (now - startTime) / duration);
        // Subtle damped precision-balance settling curve
        const eased = t < 1 ? 1 - Math.pow(2, -9 * t) * Math.cos(t * Math.PI * 1.4) : 1;
        currentGrams = startVal + (nextGrams - startVal) * eased;
        liveReadout.textContent = formatDisplay(currentGrams);

        if (t < 1) {
          animFrame = requestAnimationFrame(step);
        } else {
          currentGrams = nextGrams;
          liveReadout.textContent = formatDisplay(currentGrams);
          if (scaleStatusText) scaleStatusText.textContent = 'CALIBRATED';
        }
      }
      animFrame = requestAnimationFrame(step);
    }

    weightBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        userInteracted = true;
        const add = parseFloat(btn.dataset.add || '0');
        targetGrams = Math.min(9999, targetGrams + add);
        animateToGrams(targetGrams, 720);
      });
    });

    if (btnUnit) {
      btnUnit.addEventListener('click', () => {
        userInteracted = true;
        unitIdx = (unitIdx + 1) % units.length;
        if (liveUnit) liveUnit.textContent = units[unitIdx].code;
        liveReadout.textContent = formatDisplay(currentGrams);
      });
    }

    if (btnTare) {
      btnTare.addEventListener('click', () => {
        userInteracted = true;
        if (currentGrams - tareGrams > 0.001) {
          tareGrams = currentGrams;
          if (tareReadout) tareReadout.textContent = `TARE ${tareGrams.toFixed(3)}`;
          liveReadout.textContent = formatDisplay(currentGrams);
        } else {
          tareGrams = 0;
          targetGrams = 0;
          if (tareReadout) tareReadout.textContent = 'TARE 0.000';
          animateToGrams(0, 520);
        }
      });
    }

    if (!prefersReducedMotion) {
      const demoWeights = [250, 100, 500, 50];
      let demoIdx = 0;
      setTimeout(() => {
        animateToGrams(demoWeights[0], 1350);
        setInterval(() => {
          if (userInteracted) return;
          demoIdx = (demoIdx + 1) % demoWeights.length;
          targetGrams = demoWeights[demoIdx];
          animateToGrams(targetGrams, 1050);
        }, 5400);
      }, 900);
    }
  }

  /* --------------------------------------------------------------------------
     4. GSAP ScrollTrigger Parallax, Unveil & Metrics Counter
     -------------------------------------------------------------------------- */
  if (!prefersReducedMotion && hasGSAP) {
    // Hero split scrub
    gsap.to('#heroImg', {
      yPercent: 8,
      ease: 'none',
      scrollTrigger: {
        trigger: '.hero',
        start: 'top top',
        end: 'bottom top',
        scrub: true,
      },
    });

    if (window.innerWidth > 1020) {
      gsap.to('#heroT1', {
        yPercent: -32,
        ease: 'none',
        scrollTrigger: {
          trigger: '.hero',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });

      gsap.to('#heroT2', {
        yPercent: 24,
        ease: 'none',
        scrollTrigger: {
          trigger: '.hero',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
    }

    // Editorial reveals
    gsap.utils.toArray('.reveal').forEach((el) => {
      gsap.from(el, {
        opacity: 0,
        y: 34,
        duration: 1.1,
        ease: 'expo.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 87%',
          once: true,
        },
      });
    });

    // Bento gallery curtain unveils + inner image parallax
    gsap.utils.toArray('.reveal-frame').forEach((frame) => {
      gsap.fromTo(
        frame,
        { clipPath: 'inset(0 0 14% 0)', opacity: 0.4 },
        {
          clipPath: 'inset(0 0 0% 0)',
          opacity: 1,
          duration: 1.25,
          ease: 'expo.out',
          scrollTrigger: {
            trigger: frame,
            start: 'top 86%',
            once: true,
          },
        }
      );

      const img = frame.querySelector('.parallax-img');
      if (img) {
        gsap.fromTo(
          img,
          { yPercent: -6 },
          {
            yPercent: 6,
            ease: 'none',
            scrollTrigger: {
              trigger: frame,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }
    });

    // Calibration Atelier full-bleed parallax
    gsap.fromTo(
      '#atelierImg',
      { yPercent: -9 },
      {
        yPercent: 9,
        ease: 'none',
        scrollTrigger: {
          trigger: '.atelier',
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      }
    );

    // Metrics count-up on enter
    document.querySelectorAll('.js-count').forEach((el) => {
      const target = parseFloat(el.dataset.target || '0');
      const decimals = parseInt(el.dataset.decimals || '0', 10);
      const obj = { val: 0 };

      ScrollTrigger.create({
        trigger: el,
        start: 'top 88%',
        once: true,
        onEnter: () => {
          gsap.to(obj, {
            val: target,
            duration: 1.4,
            ease: 'expo.out',
            onUpdate: () => {
              el.textContent = obj.val.toFixed(decimals);
            },
          });
        },
      });
    });
  }

  /* --------------------------------------------------------------------------
     5. Interactive Scale Selector (01 · The Sampath Standard)
     -------------------------------------------------------------------------- */
  const scaleCatalog = {
    micro: {
      code: 'JEWELLERY & LAB',
      title: 'Jewellery & GSM Lab Scales',
      desc: 'High-accuracy digital balances with glass wind shield, ideal for gold jewellery shops, carat weighing, and textile GSM testing in Tirupur.',
      read: '0.001 g / 0.01 g',
      pan: 'Stainless Steel Pan + Glass Wind Shield',
      use: 'Jewellery Shops, Labs & Textile GSM Testing',
      product: 'Jewelry & Analytical Balance',
    },
    retail: {
      code: 'RETAIL & SHOP',
      title: 'Tabletop & Counting Scales',
      desc: 'Bright front and back LED display, easy piece counting, and long 48-hour battery backup made for grocery stores, supermarkets, and packing units.',
      read: '1 g / 2 g / 5 g',
      pan: 'Water-Resistant Stainless Steel Pan',
      use: 'Grocery, Supermarkets & Packaging Shops',
      product: 'Commercial Tabletop / Counting Scale',
    },
    industrial: {
      code: 'FACTORY & GODOWN',
      title: 'Platform Weighing Scales',
      desc: 'Strong checkered mild-steel and stainless-steel floor platforms with sealed load cells and pole display for Tirupur garment units and yarn godowns.',
      read: '10 g / 50 g / 100 g',
      pan: 'Heavy Mild Steel / SS-304 Platform',
      use: 'Garment Units, Yarn Godowns & Factories',
      product: 'Industrial Platform Scale',
    },
    heavy: {
      code: 'HEAVY LOAD',
      title: 'Crane & Heavy-Duty Scales',
      desc: 'Strong alloy hanging crane scales, wireless remote displays, and industrial weighbridge systems built for steel yards, scrap dealers, and transport.',
      read: '500 g / 1 kg / 5 kg',
      pan: 'Heavy Swivel Hook / Pitless Bridge',
      use: 'Steel Yards, Scrap Dealers & Transport',
      product: 'Crane / Heavy-Duty Scale',
    },
  };

  const selTabs = document.querySelectorAll('.sel-tab');
  const selCode = document.getElementById('selCode');
  const selTitle = document.getElementById('selTitle');
  const selDesc = document.getElementById('selDesc');
  const selRead = document.getElementById('selRead');
  const selPan = document.getElementById('selPan');
  const selUse = document.getElementById('selUse');
  const selCta = document.getElementById('selCta');
  const selPanel = document.getElementById('selectorPanel');

  selTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const data = scaleCatalog[tab.dataset.key];
      if (!data) return;

      selTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });

      if (selPanel) selPanel.style.opacity = '0.35';
      setTimeout(() => {
        if (selCode) selCode.textContent = data.code;
        if (selTitle) selTitle.textContent = data.title;
        if (selDesc) selDesc.textContent = data.desc;
        if (selRead) selRead.textContent = data.read;
        if (selPan) selPan.textContent = data.pan;
        if (selUse) selUse.textContent = data.use;
        if (selCta) selCta.dataset.product = data.product;
        if (selPanel) selPanel.style.opacity = '1';
      }, 140);
    });
  });

  /* --------------------------------------------------------------------------
     6. Subtle 3D Perspective Tilt on Bento Plates (Desktop Fine Pointer)
     -------------------------------------------------------------------------- */
  if (!prefersReducedMotion && window.matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('.tilt-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -4.5;
        const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 4.5;
        card.style.transform = `perspective(1100px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  }

  /* --------------------------------------------------------------------------
     6b. Grand Panoramic Showcase Carousel (Autoplay, Pause on Hover, Swipe & Keys)
     -------------------------------------------------------------------------- */
  const carStage = document.getElementById('carStage');
  const carSlides = Array.from(document.querySelectorAll('.car-slide'));
  const carTabs = Array.from(document.querySelectorAll('.car-tab'));
  const carCounter = document.getElementById('carCounter');
  const carPrev = document.getElementById('carPrev');
  const carNext = document.getElementById('carNext');

  if (carStage && carSlides.length > 0) {
    let activeSlide = 0;
    let carTimer = null;
    const DURATION = 5600;

    function goToSlide(index) {
      activeSlide = (index + carSlides.length) % carSlides.length;

      carSlides.forEach((s, i) => s.classList.toggle('is-active', i === activeSlide));

      // Reset progress bar animation cleanly
      carTabs.forEach((t, i) => {
        t.classList.remove('is-active');
        if (i === activeSlide) {
          void t.offsetWidth;
          t.classList.add('is-active');
        }
      });

      if (carCounter) {
        carCounter.textContent = `${String(activeSlide + 1).padStart(2, '0')} / ${String(carSlides.length).padStart(2, '0')}`;
      }
    }

    function startAuto() {
      stopAuto();
      if (!prefersReducedMotion) {
        carTimer = setInterval(() => goToSlide(activeSlide + 1), DURATION);
      }
    }

    function stopAuto() {
      if (carTimer) {
        clearInterval(carTimer);
        carTimer = null;
      }
    }

    if (carPrev) {
      carPrev.addEventListener('click', () => {
        goToSlide(activeSlide - 1);
        startAuto();
      });
    }

    if (carNext) {
      carNext.addEventListener('click', () => {
        goToSlide(activeSlide + 1);
        startAuto();
      });
    }

    carTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        goToSlide(Number(tab.dataset.goto));
        startAuto();
      });
    });

    carStage.addEventListener('mouseenter', () => {
      carStage.classList.add('is-paused');
      stopAuto();
    });

    carStage.addEventListener('mouseleave', () => {
      carStage.classList.remove('is-paused');
      startAuto();
    });

    // Touch swipe support
    let touchStartX = 0;
    carStage.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].clientX;
    }, { passive: true });

    carStage.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 45) {
        goToSlide(dx < 0 ? activeSlide + 1 : activeSlide - 1);
        startAuto();
      }
    }, { passive: true });

    startAuto();
  }

  /* --------------------------------------------------------------------------
     7. Interactive Expanding Architectural Triptych (04 · Sectors)
     -------------------------------------------------------------------------- */
  const triPanels = Array.from(document.querySelectorAll('.tri-panel'));
  triPanels.forEach((panel) => {
    const activate = () => {
      triPanels.forEach((p) => p.classList.toggle('is-expanded', p === panel));
    };
    panel.addEventListener('mouseenter', activate);
    panel.addEventListener('focus', activate);
    panel.addEventListener('click', activate);
  });

  /* --------------------------------------------------------------------------
     8. Header Frosted State, WhatsApp Pill, Mobile Drawer & Smooth Anchors
     -------------------------------------------------------------------------- */
  const header = document.getElementById('header');
  const waFloat = document.getElementById('waFloat');
  const visitSection = document.getElementById('visit');
  const vernierNeedle = document.getElementById('vernierNeedle');
  const vernierVal = document.getElementById('vernierVal');

  function handleScrollUI() {
    const y = window.scrollY;
    if (header) {
      header.classList.toggle('is-scrolled', y > 40);
    }

    if (waFloat && visitSection) {
      const visitTop = visitSection.getBoundingClientRect().top;
      const pastHero = y > window.innerHeight * 0.65;
      const beforeVisit = visitTop > window.innerHeight * 0.75;
      waFloat.classList.toggle('is-visible', pastHero && beforeVisit);
    }

    if (vernierNeedle && vernierVal) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, (y / maxScroll) * 100));
      vernierNeedle.style.top = `${pct.toFixed(2)}%`;
      vernierVal.textContent = pct.toFixed(1).padStart(4, '0');
    }
  }

  window.addEventListener('scroll', handleScrollUI, { passive: true });
  handleScrollUI();

  /* Precision Reticle Cursor on Gallery & Grand Carousel */
  const reticle = document.getElementById('reticle');
  if (reticle && !prefersReducedMotion && window.matchMedia('(pointer: fine)').matches) {
    let rx = -100;
    let ry = -100;
    let tx = -100;
    let ty = -100;

    function tickReticle() {
      rx += (tx - rx) * 0.22;
      ry += (ty - ry) * 0.22;
      reticle.style.transform = `translate3d(${(rx - 17).toFixed(1)}px, ${(ry - 17).toFixed(1)}px, 0)`;
      requestAnimationFrame(tickReticle);
    }
    requestAnimationFrame(tickReticle);

    window.addEventListener('pointermove', (e) => {
      tx = e.clientX;
      ty = e.clientY;
    }, { passive: true });

    document.querySelectorAll('.bento-card, .grand-carousel__stage, .tri-panel').forEach((zone) => {
      zone.addEventListener('mouseenter', () => reticle.classList.add('is-active'));
      zone.addEventListener('mouseleave', () => reticle.classList.remove('is-active'));
    });
  }

  const burger = document.getElementById('burger');
  const drawer = document.getElementById('drawer');
  const drawerLinks = document.querySelectorAll('.drawer__link');

  function setDrawer(open) {
    if (!burger || !drawer) return;
    burger.setAttribute('aria-expanded', String(open));
    drawer.setAttribute('aria-hidden', String(!open));
    drawer.classList.toggle('is-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  }

  if (burger) {
    burger.addEventListener('click', () => {
      const isOpen = burger.getAttribute('aria-expanded') === 'true';
      setDrawer(!isOpen);
    });
  }

  drawerLinks.forEach((link) => {
    link.addEventListener('click', () => setDrawer(false));
  });

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const targetId = anchor.getAttribute('href');
      if (!targetId || targetId === '#') return;
      const targetEl = document.querySelector(targetId);
      if (targetEl && lenis) {
        e.preventDefault();
        lenis.scrollTo(targetEl, { offset: -20 });
      }
    });
  });

  /* --------------------------------------------------------------------------
     9. Product Pre-Selection & Direct WhatsApp Submission
     -------------------------------------------------------------------------- */
  const requirementSelect = document.getElementById('requirement');
  document.querySelectorAll('.js-select-product').forEach((el) => {
    el.addEventListener('click', () => {
      if (requirementSelect && el.dataset.product) {
        requirementSelect.value = el.dataset.product;
      }
    });
  });

  const inquiryForm = document.getElementById('inquiryForm');
  const formFeedback = document.getElementById('formFeedback');

  if (inquiryForm) {
    inquiryForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const name = document.getElementById('clientName')?.value.trim() || '';
      const phone = document.getElementById('clientPhone')?.value.trim() || '';
      const requirement = requirementSelect?.value || 'Weighing Machine Enquiry';
      const message = document.getElementById('clientMessage')?.value.trim() || '';

      if (!name || !phone) {
        if (formFeedback) {
          formFeedback.textContent = 'Please enter your name and phone number.';
        }
        return;
      }

      const lines = [
        'Hello Sampath Electronic Digital Scale,',
        `Name: ${name}`,
        `Phone: ${phone}`,
        `Requirement: ${requirement}`,
      ];
      if (message) lines.push(`Details: ${message}`);

      const waUrl = `https://wa.me/918973525892?text=${encodeURIComponent(lines.join('\n'))}`;
      if (formFeedback) {
        formFeedback.textContent = 'Opening WhatsApp with your enquiry details...';
      }
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    });
  }

  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
})();

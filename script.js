/* Ajis portfolio — vanilla core + GSAP/Lenis/SplitType (CDN) for motion */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var libsOK = typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined";
  var motionOK = !reduceMotion && libsOK;

  // If motion is off or a CDN failed, unhide everything immediately.
  if (!motionOK) root.classList.remove("anim");

  /* ==================================================================
     Core features (work with or without the animation libraries)
     ================================================================== */

  /* ---------- Theme toggle (persists, respects OS default) ---------- */
  var themeBtn = document.getElementById("theme-toggle");

  var saved = null;
  try { saved = localStorage.getItem("ajis-theme"); } catch (e) { /* private mode */ }
  if (saved === "light" || saved === "dark") root.setAttribute("data-theme", saved);

  function currentTheme() {
    var set = root.getAttribute("data-theme");
    if (set) return set;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  themeBtn.addEventListener("click", function () {
    var next = currentTheme() === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("ajis-theme", next); } catch (e) { /* ignore */ }
    if (motionOK) buildBackgroundJourney(); // re-tween backdrop with new palette
  });

  /* ---------- debugPaintSizeEnabled — the Flutter dev's easter egg ---------- */
  var debugBtn = document.getElementById("debug-toggle");
  debugBtn.addEventListener("click", function () {
    var on = document.body.classList.toggle("debug-bounds");
    debugBtn.setAttribute("aria-pressed", String(on));
  });

  /* ---------- Phone demo: tab navigation ---------- */
  var tabs = document.querySelectorAll(".phone__tab");
  var pages = {
    now: document.getElementById("phone-page-now"),
    stack: document.getElementById("phone-page-stack"),
    reach: document.getElementById("phone-page-reach")
  };

  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      tabs.forEach(function (t) {
        t.classList.remove("is-active");
        t.setAttribute("aria-selected", "false");
      });
      tab.classList.add("is-active");
      tab.setAttribute("aria-selected", "true");

      Object.keys(pages).forEach(function (key) {
        var page = pages[key];
        var active = key === tab.dataset.page;
        page.hidden = !active;
        page.classList.toggle("is-active", active);
      });
    });
  });

  /* ---------- Live WIB clock in the phone status bar ---------- */
  var clock = document.getElementById("phone-clock");
  function tick() {
    var now = new Date();
    // WIB = UTC+7, independent of the visitor's timezone
    var wib = new Date(now.getTime() + (7 * 60 + now.getTimezoneOffset()) * 60000);
    var h = String(wib.getHours()).padStart(2, "0");
    var m = String(wib.getMinutes()).padStart(2, "0");
    clock.textContent = h + ":" + m;
  }
  tick();
  setInterval(tick, 30000);

  /* ---------- Footer year ---------- */
  document.getElementById("year").textContent = new Date().getFullYear();

  /* ==================================================================
     Motion layer — everything below is skipped for reduced motion
     ================================================================== */
  if (!motionOK) return;

  gsap.registerPlugin(ScrollTrigger);

  // Reveals play when entering from below and reverse when you scroll back up
  // past them — so motion runs in both directions, but content that is already
  // on screen can never be left stranded in a hidden state.
  var REPLAY = "play none none reverse";

  /* ---------- Lenis smooth scroll, synced with ScrollTrigger ---------- */
  var lenis = null;
  if (typeof Lenis !== "undefined") {
    lenis = new Lenis({ lerp: 0.1 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  // Anchor links scroll through Lenis so the backdrop tween rides along.
  document.querySelectorAll('a[href^="#"]:not(.skip-link)').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var target = document.querySelector(a.getAttribute("href"));
      if (!target) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { offset: -56, duration: 1.1 });
      else target.scrollIntoView({ behavior: "smooth" });
    });
  });

  /* ---------- Background journey: backdrop color scrubbed per section ---------- */
  var bgLayer = document.getElementById("bg-layer");
  var bgSections = gsap.utils.toArray("[data-bg-light]");
  var bgTriggers = [];

  function sectionColor(sec) {
    return currentTheme() === "dark" ? sec.dataset.bgDark : sec.dataset.bgLight;
  }

  function buildBackgroundJourney() {
    bgTriggers.forEach(function (st) { st.kill(); });
    bgTriggers = [];
    gsap.killTweensOf(bgLayer);
    gsap.set(bgLayer, { backgroundColor: sectionColor(bgSections[0]) });

    bgSections.forEach(function (sec, i) {
      if (i === 0) return;
      var tween = gsap.fromTo(bgLayer,
        { backgroundColor: sectionColor(bgSections[i - 1]) },
        {
          backgroundColor: sectionColor(sec),
          ease: "none",
          immediateRender: false,
          scrollTrigger: {
            trigger: sec,
            start: "top 85%",
            end: "top 30%",
            scrub: true
          }
        });
      bgTriggers.push(tween.scrollTrigger);
    });
    ScrollTrigger.refresh();
  }

  /* ---------- Hero: choreographed load (once) ---------- */
  var heroRows = document.querySelectorAll(".hero__row");
  if (typeof SplitType !== "undefined") {
    heroRows.forEach(function (row) { new SplitType(row, { types: "words,chars" }); });
  }

  var intro = gsap.timeline({ defaults: { ease: "power3.out" } });
  intro
    .set(".anim-hide", { visibility: "visible" })
    .from(".topbar", { yPercent: -100, autoAlpha: 0, duration: 0.6 })
    .from(".eyebrow", { y: 18, autoAlpha: 0, duration: 0.5 }, "-=0.2");

  if (typeof SplitType !== "undefined" && document.querySelector(".hero__row .char")) {
    intro.from(".hero__row .char", {
      yPercent: 120,
      duration: 0.7,
      stagger: { each: 0.014 }
    }, "-=0.25");
  } else {
    intro.from(".hero__title", { y: 40, autoAlpha: 0, duration: 0.7 }, "-=0.25");
  }

  intro
    .from(".hero__lede", { y: 24, autoAlpha: 0, duration: 0.6 }, "-=0.35")
    .from(".hero__cta .btn", { y: 20, autoAlpha: 0, duration: 0.5, stagger: 0.08 }, "-=0.35")
    .from(".hero__device", { y: 60, autoAlpha: 0, rotate: 3, duration: 0.9, ease: "power2.out" }, "-=0.55")
    .from([".hero__device-hint", ".hero__scroll"], { autoAlpha: 0, duration: 0.4 }, "-=0.2");

  /* ---------- Marquee: infinite loop that reacts to scroll velocity ---------- */
  var marqueeTween = gsap.to(".marquee__inner", {
    xPercent: -100,
    repeat: -1,
    duration: 24,
    ease: "none"
  });
  ScrollTrigger.create({
    trigger: document.body,
    start: 0,
    end: "max",
    onUpdate: function (self) {
      var boost = Math.min(Math.abs(self.getVelocity()) / 800, 4);
      gsap.to(marqueeTween, { timeScale: 1 + boost, duration: 0.4, overwrite: true });
    }
  });

  /* ---------- Section titles: char reveal, both directions ---------- */
  gsap.utils.toArray(".section__head").forEach(function (head) {
    var title = head.querySelector(".section__title");
    var kicker = head.querySelector(".section__kicker");
    var tl = gsap.timeline({
      scrollTrigger: { trigger: head, start: "top 82%", toggleActions: REPLAY },
      defaults: { ease: "power3.out" }
    });

    if (typeof SplitType !== "undefined") {
      var split = new SplitType(title, { types: "words,chars" });
      title.style.overflow = "clip";
      tl.from(split.chars, { yPercent: 120, duration: 0.55, stagger: 0.02 });
    } else {
      tl.from(title, { y: 30, autoAlpha: 0, duration: 0.55 });
    }
    if (kicker) tl.from(kicker, { autoAlpha: 0, x: -12, duration: 0.4 }, "-=0.25");
  });

  /* ---------- Scroll reveals: staggered groups, both directions ---------- */
  function revealUp(targets, trigger, stagger) {
    gsap.from(targets, {
      y: 32,
      autoAlpha: 0,
      duration: 0.7,
      ease: "power3.out",
      stagger: stagger || 0,
      scrollTrigger: { trigger: trigger, start: "top 85%", toggleActions: REPLAY }
    });
  }

  revealUp(".about__portrait", ".about");
  revealUp(".about__body p", ".about__body", 0.12);
  revealUp(".about__facts > div", ".about__facts", 0.08);
  gsap.utils.toArray(".skillrow").forEach(function (row) {
    var tl = gsap.timeline({
      scrollTrigger: { trigger: row, start: "top 87%", toggleActions: REPLAY },
      defaults: { ease: "power3.out" }
    });
    tl.from(row, { y: 36, autoAlpha: 0, duration: 0.6 })
      .from(row.querySelectorAll(".chip"), { y: 14, autoAlpha: 0, duration: 0.4, stagger: 0.03 }, "-=0.3");
  });
  gsap.utils.toArray(".timeline__item").forEach(function (item) {
    gsap.from(item, {
      x: -28,
      autoAlpha: 0,
      duration: 0.6,
      ease: "power3.out",
      scrollTrigger: { trigger: item, start: "top 88%", toggleActions: REPLAY }
    });
  });
  revealUp(".certs", ".certs");

  /* ---------- Contact finale: line reveal, both directions ---------- */
  (function () {
    var tl = gsap.timeline({
      scrollTrigger: { trigger: ".contact-final", start: "top 80%", toggleActions: REPLAY },
      defaults: { ease: "power3.out" }
    });
    tl.from(".contact-final__kicker", { autoAlpha: 0, y: 14, duration: 0.4 })
      .from(".contact__row", { yPercent: 115, duration: 0.7, stagger: 0.12 }, "-=0.15")
      .from(".contact__mega", { y: 26, autoAlpha: 0, duration: 0.55 }, "-=0.3")
      .from(".contact__links .btn", { y: 18, autoAlpha: 0, duration: 0.45, stagger: 0.08 }, "-=0.3");
  })();

  /* ---------- Projects: pinned horizontal swipe on wide screens ---------- */
  var projectsSection = document.getElementById("projects");
  var projectsViewport = projectsSection.querySelector(".projects-viewport");
  var projectsTrack = projectsSection.querySelector(".projects-track");
  var dots = projectsSection.querySelectorAll(".projects-dot");

  var mm = gsap.matchMedia();

  mm.add("(min-width: 900px)", function () {
    projectsSection.classList.add("is-horizontal");

    var getDist = function () {
      return Math.max(projectsTrack.scrollWidth - window.innerWidth, 0);
    };

    gsap.to(projectsTrack, {
      x: function () { return -getDist(); },
      ease: "none",
      scrollTrigger: {
        trigger: projectsSection,
        start: "top top",
        end: function () { return "+=" + getDist(); },
        scrub: 1,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: function (self) {
          var idx = Math.round(self.progress * (dots.length - 1));
          dots.forEach(function (d, i) { d.classList.toggle("is-active", i === idx); });
        }
      }
    });

    // Panels drift in slightly as they enter the viewport horizontally.
    gsap.utils.toArray(".project-panel").forEach(function (panel) {
      var phone = panel.querySelector(".mini-phone");
      if (phone) {
        gsap.fromTo(phone, { y: 26 }, {
          y: -26,
          ease: "none",
          scrollTrigger: {
            trigger: projectsSection,
            start: "top top",
            end: function () { return "+=" + getDist(); },
            scrub: true
          }
        });
      }
    });

    return function () {
      projectsSection.classList.remove("is-horizontal");
    };
  });

  mm.add("(max-width: 899px)", function () {
    // Vertical stack: simple rise reveals + phone parallax per card.
    gsap.utils.toArray(".project-panel").forEach(function (panel) {
      gsap.from(panel, {
        y: 48,
        autoAlpha: 0,
        duration: 0.8,
        ease: "power3.out",
        scrollTrigger: { trigger: panel, start: "top 85%", toggleActions: REPLAY }
      });

      var phone = panel.querySelector(".mini-phone");
      if (phone) {
        gsap.fromTo(phone, { y: 30 }, {
          y: -30,
          ease: "none",
          scrollTrigger: {
            trigger: panel,
            start: "top bottom",
            end: "bottom top",
            scrub: true
          }
        });
      }
    });
  });

  /* ---------- Magnetic buttons (pointer devices only) ---------- */
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.querySelectorAll("[data-magnetic]").forEach(function (el) {
      var strength = 0.35;
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        gsap.to(el, {
          x: (e.clientX - r.left - r.width / 2) * strength,
          y: (e.clientY - r.top - r.height / 2) * strength,
          duration: 0.3,
          ease: "power2.out"
        });
      });
      el.addEventListener("mouseleave", function () {
        gsap.to(el, { x: 0, y: 0, duration: 0.5, ease: "elastic.out(1, 0.4)" });
      });
    });
  }

  /* ---------- Backdrop colors last, so pins are already measured ---------- */
  buildBackgroundJourney();
})();

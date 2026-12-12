/* Ajis portfolio — vanilla core + GSAP/Lenis/SplitType (CDN) for motion */
(function () {
  "use strict";

  var root = document.documentElement;
  // "calm" = the visitor asked for reduced motion. We still fade things in
  // (opacity only, nothing that moves), so the page reads as alive rather
  // than dead, but we drop smooth-scroll, parallax, marquee, and pinning.
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var libsOK = typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined";
  var motionOK = libsOK;

  // If a CDN failed, unhide everything immediately.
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

  /* ---------- Scale embedded live apps to fit their phone frame ---------- */
  (function () {
    var frames = document.querySelectorAll(".mini-phone__frame");
    if (!frames.length) return;
    function fit() {
      frames.forEach(function (f) {
        var box = f.parentElement.clientWidth;
        if (box) f.style.transform = "scale(" + box / 412 + ")";
      });
    }
    fit();
    window.addEventListener("resize", fit);
    window.addEventListener("load", fit);
  })();

  /* ==================================================================
     Sign Master — interactive UI prototype (works with or without motion)
     Real app screenshots + tappable hotspots that navigate between screens.
     ================================================================== */
  (function () {
    var modal = document.getElementById("sm-modal");
    if (!modal) return;
    var screenImg = document.getElementById("sm-screen");
    var hotLayer = document.getElementById("sm-hotspots");
    var backBtn = document.getElementById("sm-back");
    var homeBtn = document.getElementById("sm-home");
    var base = "assets/signmaster/";

    // Bottom navigation bar (5 tabs), reused on the main screens
    function nav() {
      return ["home", "study", "translate", "quizlist", "profile"].map(function (to, i) {
        return { x: i * 20, y: 88, w: 20, h: 12, to: to };
      });
    }

    // Each screen: its image + hotspots as [x, y, w, h] in % of the 412x713 screen
    var S = {
      login: { img: "login.png", spots: [
        { x: 4, y: 61, w: 92, h: 9, to: "home" },
        { x: 58, y: 72, w: 34, h: 5, to: "signup" },
        { x: 1, y: 1, w: 14, h: 7, to: "__close" }
      ] },
      signup: { img: "signup.png", spots: [
        { x: 1, y: 1, w: 14, h: 7, to: "login" },
        { x: 4, y: 61, w: 92, h: 9, to: "home" },
        { x: 56, y: 72, w: 36, h: 5, to: "login" }
      ] },
      home: { img: "home.png", spots: [
        { x: 14, y: 12, w: 23, h: 16, to: "translate" },
        { x: 38, y: 12, w: 23, h: 16, to: "scan" },
        { x: 62, y: 12, w: 23, h: 16, to: "study" },
        { x: 4, y: 34, w: 82, h: 32, to: "news" }
      ].concat(nav()) },
      study: { img: "study.png", spots: [
        { x: 3, y: 30, w: 94, h: 13, to: "materiallist" },
        { x: 3, y: 44, w: 94, h: 13, to: "materiallist" },
        { x: 3, y: 58, w: 94, h: 13, to: "materiallist" },
        { x: 3, y: 72, w: 94, h: 12, to: "materiallist" }
      ].concat(nav()) },
      materiallist: { img: "material-list.png", spots: [
        { x: 1, y: 1, w: 14, h: 7, to: "study" },
        { x: 18, y: 10, w: 64, h: 20, to: "materialdetail" },
        { x: 2, y: 32, w: 96, h: 9, to: "materialdetail" },
        { x: 2, y: 41, w: 96, h: 9, to: "materialdetail" },
        { x: 2, y: 50, w: 96, h: 9, to: "materialdetail" },
        { x: 2, y: 59, w: 96, h: 9, to: "materialdetail" },
        { x: 2, y: 68, w: 96, h: 9, to: "materialdetail" }
      ] },
      materialdetail: { img: "material-detail.png", spots: [
        { x: 3, y: 2, w: 18, h: 10, to: "materiallist" }
      ] },
      translate: { img: "translate.png", spots: [
        { x: 78, y: 63, w: 17, h: 9, to: "scan" }
      ].concat(nav()) },
      scan: { img: "scan.png", spots: [
        { x: 3, y: 2, w: 18, h: 10, to: "home" }
      ] },
      quizlist: { img: "quiz-list.png", spots: [
        { x: 3, y: 28, w: 29, h: 20, to: "quizmenu" },
        { x: 35, y: 28, w: 29, h: 20, to: "quizmenu" },
        { x: 67, y: 28, w: 29, h: 20, to: "quizmenu" },
        { x: 3, y: 50, w: 29, h: 20, to: "quizmenu" },
        { x: 35, y: 50, w: 29, h: 20, to: "quizmenu" },
        { x: 67, y: 50, w: 29, h: 20, to: "quizmenu" }
      ].concat(nav()) },
      quizmenu: { img: "quiz-menu.png", spots: [
        { x: 3, y: 2, w: 18, h: 10, to: "quizlist" },
        { x: 5, y: 44, w: 90, h: 11, to: "quizquestion" },
        { x: 5, y: 57, w: 90, h: 11, to: "study" }
      ] },
      quizquestion: { img: "quiz-question.png", spots: [
        { x: 1, y: 1, w: 14, h: 7, to: "quizmenu" },
        { x: 7, y: 74, w: 42, h: 9, to: "quizresult" },
        { x: 51, y: 74, w: 42, h: 9, to: "quizresult" },
        { x: 7, y: 84, w: 42, h: 9, to: "quizresult" },
        { x: 51, y: 84, w: 42, h: 9, to: "quizresult" }
      ] },
      quizresult: { img: "quiz-result.png", spots: [
        { x: 28, y: 61, w: 44, h: 11, to: "quizlist" },
        { x: 28, y: 73, w: 44, h: 11, to: "home" }
      ] },
      profile: { img: "profile.png", spots: [
        { x: 3, y: 36, w: 94, h: 9, to: "editprofile" },
        { x: 3, y: 69, w: 55, h: 8, to: "login" }
      ].concat(nav()) },
      editprofile: { img: "edit-profile.png", spots: [
        { x: 1, y: 1, w: 14, h: 7, to: "profile" },
        { x: 4, y: 78, w: 92, h: 10, to: "profile" }
      ] },
      news: { img: "news.png", spots: [
        { x: 1, y: 1, w: 14, h: 7, to: "home" }
      ] }
    };

    var stack = [];
    var current = null;
    var lastFocus = null;
    var screenLabels = {
      login: ["sign in", "masuk"],
      signup: ["registration", "pendaftaran"],
      home: ["home", "beranda"],
      study: ["lessons", "materi belajar"],
      materiallist: ["lesson list", "daftar materi"],
      materialdetail: ["lesson", "rincian materi"],
      translate: ["translation", "terjemahan"],
      scan: ["scanner", "pemindai"],
      quizlist: ["quiz list", "daftar kuis"],
      quizmenu: ["quiz menu", "menu kuis"],
      quizquestion: ["quiz question", "soal kuis"],
      quizresult: ["quiz result", "hasil kuis"],
      profile: ["profile", "profil"],
      editprofile: ["profile editor", "edit profil"],
      news: ["news", "berita"]
    };

    function labelHotspot(button) {
      var inIndonesian = root.lang === "id";
      var target = button.dataset.destination;
      if (target === "__close") {
        button.setAttribute("aria-label", inIndonesian ? "Tutup prototipe" : "Close prototype");
      } else {
        var label = inIndonesian ? "Buka " + screenLabels[target][1] : "Open " + screenLabels[target][0];
        button.setAttribute("aria-label", label);
      }
    }

    function render(key) {
      var scr = S[key];
      if (!scr) return;
      current = key;
      screenImg.src = base + scr.img;
      hotLayer.innerHTML = "";
      scr.spots.forEach(function (s) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "sm-hotspot";
        b.style.left = s.x + "%";
        b.style.top = s.y + "%";
        b.style.width = s.w + "%";
        b.style.height = s.h + "%";
        b.dataset.destination = s.to;
        labelHotspot(b);
        b.addEventListener("click", function () { go(s.to); });
        hotLayer.appendChild(b);
      });
      hotLayer.classList.remove("reveal");
      void hotLayer.offsetWidth; // restart the tap-hint animation
      hotLayer.classList.add("reveal");
      backBtn.disabled = stack.length === 0;
    }

    function go(to) {
      if (to === "__close") { close(); return; }
      if (!S[to]) return;
      stack.push(current);
      render(to);
    }
    function back() {
      if (!stack.length) return;
      render(stack.pop());
    }
    function goHome() {
      stack = [];
      render("home");
    }

    function open() {
      lastFocus = document.activeElement;
      stack = [];
      render("login");
      modal.hidden = false;
      document.documentElement.style.overflow = "hidden";
      if (window.__lenis) { try { window.__lenis.stop(); } catch (e) {} }
      homeBtn.focus();
    }
    function close() {
      modal.hidden = true;
      document.documentElement.style.overflow = "";
      if (window.__lenis) { try { window.__lenis.start(); } catch (e) {} }
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    document.querySelectorAll("[data-sm-open]").forEach(function (el) {
      el.addEventListener("click", open);
    });
    modal.querySelectorAll("[data-sm-close]").forEach(function (el) {
      el.addEventListener("click", close);
    });
    backBtn.addEventListener("click", back);
    homeBtn.addEventListener("click", goHome);
    document.addEventListener("portfolio:languagechange", function () {
      hotLayer.querySelectorAll(".sm-hotspot").forEach(labelHotspot);
    });
    document.addEventListener("keydown", function (e) {
      if (modal.hidden) return;
      if (e.key === "Escape") close();
      else if (e.key === "Backspace") { e.preventDefault(); back(); }
    });

    // Warm up the most-visited screens
    ["home.png", "study.png", "quiz-list.png", "quiz-question.png", "profile.png"].forEach(function (f) {
      var i = new Image(); i.src = base + f;
    });
  })();

  /* ==================================================================
     Motion layer. In "calm" mode every tween below fades opacity only:
     RISE is flattened, and travel-heavy effects are skipped outright.
     ================================================================== */
  if (!motionOK) return;

  gsap.registerPlugin(ScrollTrigger);

  // Reveals play when entering from below and reverse when you scroll back up
  // past them — so motion runs in both directions, but content that is already
  // on screen can never be left stranded in a hidden state. In calm mode we
  // never reverse: replaying is motion nobody asked for, and a one-way fade
  // guarantees content can't be left sitting at opacity 0.
  var REPLAY = calm ? "play none none none" : "play none none reverse";
  // Vertical/horizontal travel for reveals: zero when the visitor asked for calm.
  var RISE = calm ? 0 : 32;

  /* ---------- Watchdog: never let a stalled clock leave a blank page ----------
     Reveals start at opacity 0, so if the animation frame loop never runs (some
     embedded webviews, throttled background tabs, extensions), the page would
     read as empty. If no frame has ticked shortly after load, snap everything
     to its finished state and show the content. */
  (function () {
    var ticked = false;
    function mark() { ticked = true; gsap.ticker.remove(mark); }
    gsap.ticker.add(mark);

    setTimeout(function () {
      if (ticked) return;
      root.classList.remove("anim");
      gsap.globalTimeline.getChildren(true, true, true).forEach(function (t) {
        try { t.progress(1); } catch (e) { /* ignore a tween that can't finish */ }
      });
      gsap.set(".anim-hide", { clearProps: "opacity,visibility" });
    }, 1800);
  })();

  /* ---------- Lenis smooth scroll, synced with ScrollTrigger ---------- */
  var lenis = null;
  if (!calm && typeof Lenis !== "undefined") {
    lenis = new Lenis({ lerp: 0.1 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
    window.__lenis = lenis; // let the prototype modal pause/resume scrolling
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
  var heroSplits = [];
  var heroTitle = document.querySelector(".hero__title");
  if (calm) {
    // Same sequence, opacity only: nothing slides, nothing splits into letters.
    gsap.timeline({ defaults: { ease: "power1.out" } })
      .set(".anim-hide", { visibility: "visible" })
      .from(".topbar", { autoAlpha: 0, duration: 0.4 })
      .from([".eyebrow", ".hero__title"], { autoAlpha: 0, duration: 0.5, stagger: 0.08 }, "-=0.2")
      .from([".hero__lede", ".hero__cta .btn"], { autoAlpha: 0, duration: 0.5, stagger: 0.06 }, "-=0.25")
      .from(".hero__device", { autoAlpha: 0, duration: 0.6 }, "-=0.3")
      .from([".hero__device-hint", ".hero__scroll"], { autoAlpha: 0, duration: 0.4 }, "-=0.2");
  } else {
    var heroRows = document.querySelectorAll(".hero__row");
    if (typeof SplitType !== "undefined") {
      var heroLabel = Array.from(heroRows, function (row) { return row.textContent; }).join(" ");
      heroTitle.setAttribute("aria-label", heroLabel);
      heroRows.forEach(function (row) {
        row.setAttribute("aria-hidden", "true");
        heroSplits.push(new SplitType(row, { types: "words,chars" }));
      });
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
  }

  /* ---------- Marquee: infinite loop that reacts to scroll velocity ---------- */
  if (!calm) {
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
  }

  /* ---------- Section titles: char reveal, both directions ---------- */
  function animateSectionHeadings() {
    if (calm) return;
    var splits = [];
    var context = gsap.context(function () {
      gsap.utils.toArray(".section__head").forEach(function (head) {
        var title = head.querySelector(".section__title");
        var kicker = head.querySelector(".section__kicker");
        var tl = gsap.timeline({
          scrollTrigger: { trigger: head, start: "top 82%", toggleActions: REPLAY },
          defaults: { ease: "power3.out" }
        });

        if (typeof SplitType !== "undefined") {
          title.setAttribute("aria-label", title.textContent.trim());
          var split = new SplitType(title, { types: "words,chars" });
          splits.push(split);
          split.words.forEach(function (word) { word.setAttribute("aria-hidden", "true"); });
          title.style.overflow = "clip";
          tl.from(split.chars, { yPercent: 120, duration: 0.55, stagger: 0.02 });
        } else {
          tl.from(title, { y: RISE, autoAlpha: 0, duration: 0.55 });
        }
        if (kicker) tl.from(kicker, { autoAlpha: 0, x: -12, duration: 0.4 }, "-=0.25");
      });
    });
    return function () {
      context.revert();
      splits.forEach(function (split) { split.revert(); });
    };
  }
  var resetSectionHeadings = animateSectionHeadings();

  /* ---------- Scroll reveals: staggered groups, both directions ---------- */
  function revealUp(targets, trigger, stagger) {
    gsap.from(targets, {
      y: RISE,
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
    tl.from(row, { y: RISE, autoAlpha: 0, duration: 0.6 })
      .from(row.querySelectorAll(".chip"), { y: calm ? 0 : 14, autoAlpha: 0, duration: 0.4, stagger: 0.03 }, "-=0.3");
  });
  gsap.utils.toArray(".timeline__item").forEach(function (item) {
    gsap.from(item, {
      x: calm ? 0 : -28,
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
    tl.from(".contact-final__kicker", { autoAlpha: 0, y: calm ? 0 : 14, duration: 0.4 })
      .from(".contact__row", calm
        ? { autoAlpha: 0, duration: 0.5, stagger: 0.1 }
        : { yPercent: 115, duration: 0.7, stagger: 0.12 }, "-=0.15")
      .from(".contact__mega", { y: calm ? 0 : 26, autoAlpha: 0, duration: 0.55 }, "-=0.3")
      .from(".contact__links .btn", { y: calm ? 0 : 18, autoAlpha: 0, duration: 0.45, stagger: 0.08 }, "-=0.3");
  })();

  /* ---------- Projects: pinned horizontal swipe on wide screens ---------- */
  var projectsSection = document.getElementById("projects");
  var projectsTrack = projectsSection.querySelector(".projects-track");
  var dots = projectsSection.querySelectorAll(".projects-dot");
  var projectPin;
  var projectProgress;

  var mm = gsap.matchMedia();

  // Scroll-hijacking (pin + horizontal travel) is exactly what reduced motion
  // asks us to avoid, so calm mode always gets the plain vertical stack.
  mm.add("(min-width: 1280px) and (min-height: 900px)", function () {
    if (calm) return;
    projectsSection.classList.add("is-horizontal");

    var getDist = function () {
      return Math.max(projectsTrack.scrollWidth - window.innerWidth, 0);
    };

    projectPin = gsap.to(projectsTrack, {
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
    }).scrollTrigger;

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
      projectPin = null;
    };
  });

  mm.add(calm ? "all" : "(width < 1280px), (height < 900px)", function () {
    // Vertical stack: simple rise reveals + phone parallax per card.
    gsap.utils.toArray(".project-panel").forEach(function (panel) {
      gsap.from(panel, {
        y: calm ? 0 : 48,
        autoAlpha: 0,
        duration: 0.8,
        ease: "power3.out",
        scrollTrigger: { trigger: panel, start: "top 85%", toggleActions: REPLAY }
      });

      var phone = panel.querySelector(".mini-phone");
      if (phone && !calm) {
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
  if (!calm && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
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

  document.addEventListener("portfolio:beforelanguagechange", function () {
    projectProgress = projectPin && projectPin.isActive ? projectPin.progress : null;
    if (heroSplits.length) {
      intro.progress(1);
      heroSplits.forEach(function (split) { split.revert(); });
      heroRows.forEach(function (row) { row.removeAttribute("aria-hidden"); });
      heroTitle.removeAttribute("aria-label");
      heroSplits = [];
    }
    if (resetSectionHeadings) resetSectionHeadings();
  });

  document.addEventListener("portfolio:languagechange", function () {
    resetSectionHeadings = animateSectionHeadings();
    ScrollTrigger.refresh();
    if (projectPin && projectProgress !== null) {
      var position = projectPin.start + (projectPin.end - projectPin.start) * projectProgress;
      if (lenis) lenis.scrollTo(position, { immediate: true });
      else window.scrollTo(0, position);
    }
  });
})();

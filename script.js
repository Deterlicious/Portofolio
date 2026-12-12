/* Portfolio controls, independent of the animation libraries. */
(function () {
  "use strict";

  var root = document.documentElement;

  /* ---------- Theme toggle (persists, respects OS default) ---------- */
  var themeBtn = document.getElementById("theme-toggle");
  var darkMode = window.matchMedia("(prefers-color-scheme: dark)");

  var saved = null;
  try { saved = localStorage.getItem("ajis-theme"); } catch (e) { /* private mode */ }
  if (saved === "light" || saved === "dark") root.setAttribute("data-theme", saved);

  function currentTheme() {
    return root.dataset.theme || (darkMode.matches ? "dark" : "light");
  }

  function updateTheme() {
    themeBtn.setAttribute("aria-pressed", String(currentTheme() === "dark"));
    document.dispatchEvent(new Event("portfolio:themechange"));
  }
  updateTheme();
  darkMode.addEventListener("change", updateTheme);

  themeBtn.addEventListener("click", function () {
    var next = currentTheme() === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("ajis-theme", next); } catch (e) { /* ignore */ }
    updateTheme();
  });

  /* ---------- Phone demo: tab navigation ---------- */
  var tabList = document.querySelector(".phone__tabbar");
  var tabs = Array.from(tabList.querySelectorAll(".phone__tab"));

  function selectTab(activeTab) {
    tabs.forEach(function (tab) {
      var active = tab === activeTab;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      document.getElementById(tab.getAttribute("aria-controls")).hidden = !active;
    });
  }

  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () { selectTab(tab); });
  });

  tabList.addEventListener("keydown", function (event) {
    var index = tabs.indexOf(event.target);
    if (index < 0) return;
    var next;
    switch (event.key) {
      case "ArrowLeft": next = (index + tabs.length - 1) % tabs.length; break;
      case "ArrowRight": next = (index + 1) % tabs.length; break;
      case "Home": next = 0; break;
      case "End": next = tabs.length - 1; break;
      default: return;
    }
    event.preventDefault();
    selectTab(tabs[next]);
    tabs[next].focus();
  });

  /* ---------- Live WIB clock in the phone status bar ---------- */
  var clock = document.getElementById("phone-clock");
  var wibTime = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  });
  function tick() {
    clock.textContent = wibTime.format(new Date());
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
    var observer = new ResizeObserver(fit);
    frames.forEach(function (frame) { observer.observe(frame.parentElement); });
  })();

  /* ---------- Project gallery: native scroll with direct card controls ---------- */
  (function () {
    var gallery = document.getElementById("project-gallery");
    var controls = document.querySelector(".projects-dots");
    var panels = Array.from(gallery.querySelectorAll(".project-panel"));
    var wide = window.matchMedia("(min-width: 1280px) and (min-height: 900px) and (prefers-reduced-motion: no-preference)");
    var buttons = panels.map(function (panel) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "projects-dot";
      button.setAttribute("aria-controls", gallery.id);
      button.addEventListener("click", function () {
        var rect = panel.getBoundingClientRect();
        gallery.scrollLeft += rect.left + rect.width / 2 - galleryCenter();
        syncCurrent();
      });
      controls.appendChild(button);
      return button;
    });

    function galleryCenter() {
      return gallery.getBoundingClientRect().left + gallery.clientWidth / 2;
    }

    function syncCurrent() {
      if (!wide.matches) return;
      var center = galleryCenter();
      var nearestDistance = Infinity;
      var nearestIndex = 0;
      panels.forEach(function (panel, index) {
        var rect = panel.getBoundingClientRect();
        var distance = Math.abs(rect.left + rect.width / 2 - center);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearestIndex = index;
        }
      });
      buttons.forEach(function (button, index) {
        if (index === nearestIndex) button.setAttribute("aria-current", "true");
        else button.removeAttribute("aria-current");
      });
    }

    function labelControls() {
      panels.forEach(function (panel, index) {
        var title = panel.querySelector(".project__title, .project-panel__more-link");
        buttons[index].setAttribute("aria-label", title.textContent.trim());
      });
    }

    function syncLayout() {
      controls.hidden = !wide.matches;
      if (wide.matches) gallery.tabIndex = 0;
      else gallery.removeAttribute("tabindex");
      syncCurrent();
    }

    gallery.addEventListener("scroll", syncCurrent, { passive: true });
    wide.addEventListener("change", syncLayout);
    document.addEventListener("portfolio:languagechange", labelControls);
    labelControls();
    syncLayout();
  })();

  /* ==================================================================
     Sign Master — interactive UI prototype (works with or without motion)
     Real app screenshots + tappable hotspots that navigate between screens.
     ================================================================== */
  (function () {
    var modal = document.getElementById("sm-modal");
    if (!modal) return;
    var screen = document.getElementById("sm-screen");
    var loading = document.getElementById("sm-loading");
    var loadError = document.getElementById("sm-load-error");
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
    var renderVersion = 0;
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

    async function render(key) {
      var scr = S[key];
      if (!scr) return;
      current = key;
      var version = ++renderVersion;
      var hadHotspotFocus = hotLayer.contains(document.activeElement);
      if (hadHotspotFocus) homeBtn.focus();
      hotLayer.replaceChildren();
      screen.hidden = true;
      loading.hidden = false;
      loadError.hidden = true;
      backBtn.disabled = stack.length === 0;
      var image = new Image(412, 713);
      image.alt = "";
      image.draggable = false;

      try {
        await new Promise(function (resolve, reject) {
          image.addEventListener("load", resolve, { once: true });
          image.addEventListener("error", reject, { once: true });
          image.src = base + scr.img;
        });
      } catch (error) {
        if (version === renderVersion && modal.open) {
          loading.hidden = true;
          loadError.hidden = false;
        }
        return;
      }
      if (version !== renderVersion || !modal.open) return;

      loading.hidden = true;
      screen.replaceChildren(image);
      screen.hidden = false;
      var buttons = document.createDocumentFragment();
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
        buttons.appendChild(b);
      });
      hotLayer.appendChild(buttons);
      hotLayer.classList.remove("reveal");
      void hotLayer.offsetWidth; // restart the tap-hint animation
      hotLayer.classList.add("reveal");
      if (hadHotspotFocus && document.activeElement === homeBtn) hotLayer.firstElementChild.focus();
    }

    function go(to) {
      if (to === "__close") { close(); return; }
      if (!S[to] || to === current) return;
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

    function open(event) {
      if (modal.open) return;
      event.currentTarget.focus({ preventScroll: true });
      stack = [];
      modal.showModal();
      render("login");
    }
    function close() {
      modal.close();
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
    modal.addEventListener("keydown", function (e) {
      if (e.key === "Backspace") { e.preventDefault(); back(); }
    });
  })();
})();

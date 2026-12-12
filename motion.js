/* Motion decorates content that is already visible and interactive. */
(function () {
  "use strict";

  var root = document.documentElement;
  var bg = document.getElementById("bg-layer");
  var sections = Array.from(document.querySelectorAll("[data-bg-light]"));
  var darkMode = window.matchMedia("(prefers-color-scheme: dark)");
  var visibleSection = sections[0];

  function paintBackground() {
    var dark = root.dataset.theme ? root.dataset.theme === "dark" : darkMode.matches;
    bg.style.backgroundColor = dark ? visibleSection.dataset.bgDark : visibleSection.dataset.bgLight;
  }

  var sectionObserver = new IntersectionObserver(function () {
    visibleSection = sections.find(function (section) {
      return section.getBoundingClientRect().bottom > 64;
    }) || sections[sections.length - 1];
    paintBackground();
  }, { rootMargin: "-64px 0px 0px 0px" });
  sections.forEach(function (section) { sectionObserver.observe(section); });
  document.addEventListener("portfolio:themechange", paintBackground);
  paintBackground();

  if (!window.gsap) return;

  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", function () {
    if (window.scrollY < window.innerHeight / 2) {
      gsap.from(".hero__row, .hero__lede, .hero__device", {
        y: 16,
        duration: 0.55,
        stagger: 0.08,
        ease: "power2.out"
      });
    }
    gsap.to(".marquee__inner", { xPercent: -100, repeat: -1, duration: 24, ease: "none" });
  });
})();

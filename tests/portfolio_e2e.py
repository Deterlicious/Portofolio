import os
import re
import unittest
from datetime import datetime, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]


class StaticHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


class PortfolioTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(StaticHandler, directory=str(ROOT)))
        cls.addClassCleanup(server.server_close)
        Thread(target=server.serve_forever, daemon=True).start()
        cls.addClassCleanup(server.shutdown)
        cls.url = f"http://127.0.0.1:{server.server_port}/"
        playwright = sync_playwright().start()
        cls.addClassCleanup(playwright.stop)
        engine = getattr(playwright, os.getenv("PORTFOLIO_BROWSER", "chromium"))
        cls.browser = engine.launch(executable_path=os.getenv("PORTFOLIO_BROWSER_EXECUTABLE"))
        cls.addClassCleanup(cls.browser.close)

    def open_page(self, width=1440, height=900, *, hold_gsap=None, **options):
        context = self.browser.new_context(viewport={"width": width, "height": height}, **options)
        self.addCleanup(context.close)
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        self.addCleanup(lambda: self.assertEqual(errors, []))
        page.route(re.compile(r"^https://"), lambda route: route.abort())
        page.route("https://*.workers.dev/**", lambda route: route.fulfill(
            content_type="text/html", body="<title>Demo fixture</title><p>Embedded demo</p>"
        ))
        if hold_gsap is None:
            page.goto(self.url, wait_until="domcontentloaded")
        else:
            page.route("**/gsap.min.js", lambda route: hold_gsap.append(route))
            page.goto(self.url, wait_until="commit")
        return page

    def open_prototype(self, page):
        trigger = page.locator(".sm-launch")
        trigger.click()
        dialog = page.get_by_role("dialog")
        expect(dialog).to_be_visible()
        return trigger, dialog

    def check_screen(self, page, image):
        screen = page.locator("#sm-screen img")
        expect(screen).to_have_attribute("src", f"assets/signmaster/{image}.png")
        expect(screen).to_be_visible()
        self.assertGreater(screen.evaluate("(image) => image.naturalWidth"), 0)
        self.assertGreater(page.locator(".sm-hotspot").count(), 0)

    def go_to_screen(self, page, destination, image):
        page.locator(f'.sm-hotspot[data-destination="{destination}"]').first.click()
        self.check_screen(page, image)

    def check_no_overlap(self, page):
        self.assertTrue(page.evaluate("""() => {
            const projects = document.querySelector('#projects').getBoundingClientRect();
            const experience = document.querySelector('#experience').getBoundingClientRect();
            return projects.bottom <= experience.top + 1;
        }"""))

    def test_navigation_history_and_gallery_fallback(self):
        page = self.open_page(1280, 720)
        expect(page.locator(".projects-dots")).to_be_hidden()
        page.locator('.topbar a[href="#projects"]').click()
        expect(page).to_have_url(re.compile(r"#projects$"))
        page.locator('.topbar a[href="#experience"]').click()
        expect(page).to_have_url(re.compile(r"#experience$"))
        page.go_back(wait_until="commit")
        expect(page).to_have_url(re.compile(r"#projects$"))
        self.check_no_overlap(page)
        page.reload()
        expect(page).to_have_url(re.compile(r"#projects$"))
        page.locator(".skip-link").focus()
        page.keyboard.press("Enter")
        expect(page.locator("main")).to_be_focused()
        for frame in page.locator("iframe").all():
            expect(frame).to_have_attribute("tabindex", "-1")
            frame.scroll_into_view_if_needed()
        for demo in ("MakroKu", "BagiYuk"):
            embed = page.frame_locator(f'iframe[title^="{demo}"]')
            expect(embed.get_by_text("Embedded demo")).to_be_attached()

    def test_rapid_scroll_language_theme_and_project_selection(self):
        page = self.open_page(1905, 992, color_scheme="dark")
        gallery = page.locator("#project-gallery")
        dots = page.locator(".projects-dot")
        expect(dots).to_have_count(7)
        page.get_by_role("button", name="SIGMA", exact=True).click()
        expect(dots.nth(1)).to_have_attribute("aria-current", "true")
        expect(page.locator(".project--workflow").first).to_be_in_viewport()
        result = page.evaluate("""async () => {
            const projects = document.querySelector('#projects');
            const experience = document.querySelector('#experience');
            const controls = document.querySelectorAll('.projects-dot');
            const toggleLanguage = document.querySelector('#language-toggle');
            const toggleTheme = document.querySelector('#theme-toggle');
            const overlaps = [];
            for (let i = 0; i < 31; i++) {
                const target = i % 2 === 0 ? projects : experience;
                window.scrollTo({top: target.getBoundingClientRect().top + scrollY, behavior: 'instant'});
                toggleLanguage.click();
                toggleTheme.click();
                controls[i % controls.length].click();
                await new Promise(requestAnimationFrame);
                const gap = experience.getBoundingClientRect().top - projects.getBoundingClientRect().bottom;
                if (gap < -1) overlaps.push(gap);
            }
            return {overlaps, lang: document.documentElement.lang, theme: document.documentElement.dataset.theme};
        }""")
        self.assertEqual(result, {"overlaps": [], "lang": "id", "theme": "light"})
        expect(dots.nth(2)).to_have_attribute("aria-current", "true")
        expect(page.locator(".projects-dot[aria-current]")).to_have_count(1)
        expect(gallery).to_have_css("scroll-snap-type", "x mandatory")
        expect(page.locator("#projects")).to_have_css("position", "static")
        expect(page.get_by_role("heading", name="Pengalaman & pendidikan")).to_be_visible()

        page.set_viewport_size({"width": 1280, "height": 720})
        expect(page.locator(".projects-dots")).to_be_hidden()
        self.check_no_overlap(page)
        page.set_viewport_size({"width": 1440, "height": 900})
        expect(page.locator(".projects-dots")).to_be_visible()
        page.emulate_media(reduced_motion="reduce")
        expect(page.locator(".projects-dots")).to_be_hidden()
        expect(gallery).to_have_css("scroll-snap-type", "none")
        self.check_no_overlap(page)

    def test_responsive_content_in_both_languages(self):
        page = self.open_page(320, 740, reduced_motion="reduce")
        for width, height in ((320, 740), (390, 844), (844, 390), (1024, 768), (1280, 720), (1440, 900)):
            page.set_viewport_size({"width": width, "height": height})
            for language in ("en", "id"):
                with self.subTest(width=width, height=height, language=language):
                    if page.locator("html").get_attribute("lang") != language:
                        page.locator("#language-toggle").click()
                    expect(page.locator("html")).to_have_attribute("lang", language)
                    dimensions = page.evaluate("""() => ({
                        page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                        cards: Array.from(document.querySelectorAll('.project--workflow .project__body'),
                            el => el.scrollWidth - el.clientWidth)
                    })""")
                    self.assertLessEqual(dimensions["page"], 0)
                    self.assertEqual(dimensions["cards"], [0, 0])
                    self.check_no_overlap(page)

    def test_preferences_keyboard_tabs_and_jakarta_clock(self):
        page = self.open_page(390, 844, color_scheme="light", timezone_id="America/New_York")
        page.clock.set_fixed_time(datetime(2026, 3, 8, 4, 5, tzinfo=timezone.utc))
        page.reload()
        expect(page.locator("#phone-clock")).to_have_text("11:05")
        language = page.locator("#language-toggle")
        theme = page.locator("#theme-toggle")
        language.click()
        theme.click()
        expect(language).to_have_attribute("aria-pressed", "true")
        expect(theme).to_have_attribute("aria-pressed", "true")
        now = page.get_by_role("tab", name="Kini")
        now.focus()
        now.press("ArrowRight")
        tech = page.get_by_role("tab", name="Teknologi")
        expect(tech).to_be_focused()
        expect(tech).to_have_attribute("aria-selected", "true")
        expect(page.locator(".phone__tab[tabindex='0']")).to_have_count(1)
        expect(page.get_by_role("tabpanel", name="Teknologi")).to_be_visible()
        tech.press("End")
        contact = page.get_by_role("tab", name="Kontak")
        expect(contact).to_be_focused()
        contact.press("Tab")
        panel = page.get_by_role("tabpanel", name="Kontak")
        expect(panel).to_be_focused()
        expect(panel.get_by_role("link", name=re.compile(r"^Surel\b"))).to_be_visible()
        contact.focus()
        contact.press("Home")
        expect(now).to_be_focused()
        page.reload()
        expect(page.locator("html")).to_have_attribute("lang", "id")
        expect(page.locator("html")).to_have_attribute("data-theme", "dark")
        expect(page.get_by_role("heading", name="Keahlian")).to_be_visible()

    def test_sign_master_screens_and_modal_focus(self):
        page = self.open_page(390, 844)
        trigger, dialog = self.open_prototype(page)
        expect(page.locator("#sm-home")).to_be_focused()
        self.check_screen(page, "login")
        self.go_to_screen(page, "signup", "signup")
        page.locator("#sm-back").click()
        self.check_screen(page, "login")
        self.go_to_screen(page, "home", "home")
        for steps in (
            (("news", "news"),),
            (("translate", "translate"), ("scan", "scan")),
            (("study", "study"), ("materiallist", "material-list"), ("materialdetail", "material-detail")),
            (("study", "study"), ("quizlist", "quiz-list"), ("quizmenu", "quiz-menu"),
             ("quizquestion", "quiz-question"), ("quizresult", "quiz-result")),
            (("study", "study"), ("profile", "profile"), ("editprofile", "edit-profile")),
        ):
            for destination, image in steps:
                self.go_to_screen(page, destination, image)
            page.locator("#sm-home").click()
            self.check_screen(page, "home")
            expect(page.locator("#sm-back")).to_be_disabled()
        for _ in range(12):
            page.keyboard.press("Tab")
            self.assertTrue(dialog.evaluate("""el => el.contains(document.activeElement)
                || document.activeElement === document.body"""))
        page.keyboard.press("Escape")
        expect(dialog).to_be_hidden()
        expect(trigger).to_be_focused()
        trigger.click()
        expect(dialog).to_be_visible()
        page.mouse.click(3, 3)
        expect(dialog).to_be_hidden()

    def test_sign_master_out_of_order_load_and_image_failure(self):
        page = self.open_page(844, 390)
        login_requests = []
        login_url = f"{self.url}assets/signmaster/login.png"
        page.route(login_url, lambda route: login_requests.append(route))
        with page.expect_request(login_url):
            _, dialog = self.open_prototype(page)
        expect(page.locator("#sm-loading")).to_be_visible()
        expect(page.locator(".sm-hotspot")).to_have_count(0)
        page.locator("#sm-home").click()
        self.check_screen(page, "home")
        with page.expect_request_finished(lambda request: request.url == login_url):
            login_requests[0].fulfill(path=ROOT / "assets" / "signmaster" / "login.png")
        page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
        self.check_screen(page, "home")
        expect(page.locator('.sm-hotspot[data-destination="study"]').first).to_be_visible()
        expect(page.locator('.sm-hotspot[data-destination="signup"]')).to_have_count(0)
        page.route("**/signmaster/news.png", lambda route: route.abort())
        page.locator('.sm-hotspot[data-destination="news"]').click()
        expect(page.locator("#sm-load-error")).to_be_visible()
        expect(page.locator(".sm-hotspot")).to_have_count(0)
        page.locator("#sm-back").click()
        self.check_screen(page, "home")
        expect(page.locator("#sm-load-error")).to_be_hidden()
        page.keyboard.press("Escape")
        expect(dialog).to_be_hidden()

    def test_controls_remain_available_while_cdn_is_pending(self):
        pending = []
        page = self.open_page(390, 844, hold_gsap=pending)
        expect(page.locator("#language-toggle")).to_be_visible()
        page.locator("#language-toggle").click()
        page.locator("#theme-toggle").click()
        expect(page.get_by_role("heading", name="Keahlian")).to_be_visible()
        expect(page.locator("html")).to_have_attribute("data-theme", "dark")
        self.assertEqual(len(pending), 1)
        pending[0].abort()
        page.wait_for_load_state("domcontentloaded")

    def test_static_content_and_links_without_javascript(self):
        page = self.open_page(390, 844, java_script_enabled=False)
        expect(page.get_by_role("heading", name="SIGMA", exact=True)).to_be_visible()
        expect(page.get_by_role("heading", name="SILAPONTI-KAMTIB", exact=True)).to_be_visible()
        expect(page.locator("#language-toggle")).to_be_hidden()
        self.assertEqual(page.locator("a[href^='#']").evaluate_all("""links => links
            .filter(link => !document.getElementById(link.hash.slice(1))).map(link => link.hash)"""), [])
        for path in ("style.css", "language.js", "script.js", "motion.js", "assets/ajis.jpg"):
            self.assertTrue(page.request.get(self.url + path).ok, path)


if __name__ == "__main__":
    unittest.main(verbosity=2)

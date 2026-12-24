"""اختبار شامل: يفتح كل صفحة على أحجام شاشات ومظاهر مختلفة، ويلتقط الصور، ويرصد أخطاء الكونسول.
التشغيل: python3 tests/smoke.py http://localhost:8765  (بعد تشغيل خادم ثابت في جذر المشروع)
"""
import sys, os, json
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8765"
OUT = sys.argv[2] if len(sys.argv) > 2 else "/tmp/shots"
os.makedirs(OUT, exist_ok=True)

ROUTES = {
    "home": "#/",
    "project": "#/project/khair-alnas",
    "person-ten": "#/project/khair-alnas/person/3830",
    "person": "#/project/khair-alnas/person/2",
    "tribes": "#/project/khair-alnas/tribes",
    "compare": "#/project/khair-alnas/compare?a=3830&b=3789",
    "tree": "#/project/khair-alnas/tree",
    "book": "#/book/project-guide",
    "reader": "#/read/project-guide/s3",
    "mine": "#/project/khair-alnas/mine",
    "editions": "#/project/tabaat",
    "edition-book": "#/project/tabaat/b/usd-al-ghaba",
    "mustalah": "#/project/mustalah",
    "mustalah-term": "#/project/mustalah/t/mursal",
    "nasab": "#/project/nasab",
    "nasab-person": "#/project/nasab/p/abbas",
    "settings": "#/settings",
    "about": "#/about",
    "missing": "#/nope",
}
VIEWPORTS = {"desktop": (1366, 900), "mobile": (390, 844)}

problems = []
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    for scheme in ["light", "dark"]:
        for vp_name, (w, h) in VIEWPORTS.items():
            ctx = browser.new_context(viewport={"width": w, "height": h}, color_scheme=scheme, locale="ar-SA",
                                      device_scale_factor=1 if vp_name == "desktop" else 2)
            page = ctx.new_page()
            errs = []
            page.on("console", lambda m: errs.append(m.text) if m.type in ("error", "warning") else None)
            page.on("pageerror", lambda e: errs.append(f"pageerror: {e}"))
            page.on("requestfailed", lambda r: errs.append(f"requestfailed: {r.url}"))
            page.on("response", lambda r: errs.append(f"HTTP {r.status}: {r.url}") if r.status >= 400 else None)
            for name, h_ in ROUTES.items():
                errs.clear()
                page.goto(f"{BASE}/{h_}")
                page.wait_for_selector(".view", timeout=5000)
                page.wait_for_timeout(500)
                # فحص تجاوز العرض أفقيًا
                overflow = page.evaluate("document.documentElement.scrollWidth - innerWidth")
                if overflow > 1:
                    problems.append(f"[{scheme}/{vp_name}/{name}] horizontal overflow {overflow}px")
                if scheme == "light" or name in ("home", "reader", "book", "settings", "project", "person", "person-ten", "tribes"):
                    page.screenshot(path=f"{OUT}/{scheme}-{vp_name}-{name}.png", full_page=(name in ("home", "reader", "settings", "person", "person-ten", "tribes")))
                for e in errs:
                    problems.append(f"[{scheme}/{vp_name}/{name}] {e}")
            ctx.close()
    browser.close()

print(json.dumps(problems, ensure_ascii=False, indent=1) if problems else "NO PROBLEMS")

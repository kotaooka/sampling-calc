import os, pathlib, sys
from playwright.sync_api import sync_playwright

REPO = pathlib.Path(__file__).resolve().parent.parent
FONTS = pathlib.Path(sys.argv[1])
OUT = REPO / "docs/screenshots"
BIZ = next(FONTS.glob("fontsource-biz-udpgothic-*/package/files"))
PLEX = next(FONTS.glob("fontsource-ibm-plex-mono-*/package/files"))

def _css(pkg, name, tag):
    return (pkg.parent / name).read_text(encoding="utf-8").replace("./files/", f"https://fonts.gstatic.com/local/{tag}/")
CSS = _css(BIZ, "400.css", "biz") + _css(BIZ, "700.css", "biz") + _css(PLEX, "500.css", "plex")
DIRS = {"biz": BIZ, "plex": PLEX}

def route_fonts(route):
    url = route.request.url
    if "fonts.googleapis.com" in url:
        route.fulfill(status=200, content_type="text/css", body=CSS)
    elif "fonts.gstatic.com/local/" in url:
        tag, name = url.split("/local/", 1)[1].split("/", 1)
        ctype = "font/woff2" if name.endswith("woff2") else "font/woff"
        route.fulfill(status=200, content_type=ctype, body=(DIRS[tag] / name).read_bytes(),
                      headers={"Access-Control-Allow-Origin": "*"})
    else:
        route.continue_()

def open_page(browser, url, **ctx):
    c = browser.new_context(service_workers="block", **ctx)
    p = c.new_page()
    p.route("**/*", route_fonts)
    p.goto(url)
    p.wait_for_load_state("networkidle")
    ok = p.evaluate("""async () => { await document.fonts.ready;
        return [document.fonts.check("15px 'BIZ UDPGothic'", "合格率"),
                document.fonts.check("15px 'IBM Plex Mono'", "96.1")]; }""")
    assert all(ok), f"フォント未読込: {ok}"
    return c, p

def show_tab(p, tab):
    p.click(f'nav.tabs button[data-tab="{tab}"]')
    p.wait_for_timeout(500)
    p.evaluate("document.fonts.ready")

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get("CHROME_PATH") or None)
    url = (REPO / "index.html").as_uri()

    c, p = open_page(b, url, viewport={"width": 1008, "height": 800}, color_scheme="light")
    for tab in ["lot", "aql", "oc", "design", "est"]:
        show_tab(p, tab)
        p.evaluate("window.scrollTo(0,0)")
        p.screenshot(path=str(OUT / f"{tab}.png"), full_page=True)
    c.close()

    c, p = open_page(b, url, viewport={"width": 390, "height": 844}, device_scale_factor=2,
                     is_mobile=True, has_touch=True, color_scheme="dark")
    show_tab(p, "lot")
    p.evaluate("""() => { const h = document.querySelector('header.top').getBoundingClientRect().height;
        const el = [...document.querySelectorAll('#p-lot *')].filter(e => e.offsetParent && e.children.length === 0 && e.textContent.trim() === 'このロットが合格する確率')[0];
        const card = el.closest('.card') || el.parentElement;
        window.scrollTo(0, card.getBoundingClientRect().top + window.scrollY - h - 12); }""")
    p.wait_for_timeout(300)
    p.screenshot(path=str(OUT / "mobile.png"))
    c.close()
    b.close()
print("done")

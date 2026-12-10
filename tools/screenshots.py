import functools, http.server, re, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

# ---- ここから QC Workbench の撮影で共通（qc-workbench-new-tool の references/images.md） ----
ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT
OUT = ROOT / 'docs' / 'screenshots'
FONT_DIR = Path(sys.argv[1] if len(sys.argv) > 1 else 'fonts')


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(SITE)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{srv.server_port}/index.html'


URL = serve()


def font_css():
    css = ''
    for pkg, files in [('biz-udpgothic', ['400.css', '700.css']), ('ibm-plex-mono', ['500.css'])]:
        base = next(FONT_DIR.glob(f'fontsource-{pkg}-*/package'))
        for f in files:
            css += re.sub(r'url\(\./files/([^)]+)\)', lambda m: f'url(https://fonts.local/{pkg}/{m.group(1)})', (base / f).read_text(encoding='utf-8'))
    return css


def route_fonts(page):
    css = font_css()
    page.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='text/css', body=css))
    def serve_font(r):
        pkg, name = r.request.url.split('https://fonts.local/')[1].split('/', 1)
        path = next(FONT_DIR.glob(f'fontsource-{pkg}-*/package/files')) / name
        r.fulfill(status=200, content_type='font/woff2' if name.endswith('woff2') else 'font/woff', body=path.read_bytes())
    page.route('https://fonts.local/**', serve_font)
# ---- ここまで共通 ----


def open_page(browser, path="index.html", **ctx):
    c = browser.new_context(service_workers="block", **ctx)
    p = c.new_page()
    route_fonts(p)
    p.goto(URL.replace("index.html", path))
    p.wait_for_load_state("networkidle")
    ok = p.evaluate("""async (s) => { await document.fonts.ready;
        await document.fonts.load("15px 'BIZ UDPGothic'", s);
        await document.fonts.load("500 15px 'IBM Plex Mono'", "96.1");
        return [document.fonts.check("15px 'BIZ UDPGothic'", s),
                document.fonts.check("500 15px 'IBM Plex Mono'", "96.1")]; }""", "Acceptance" if path.startswith("en/") else "合格率")
    assert all(ok), f"フォント未読込: {ok}"
    return c, p


def show_tab(p, tab):
    p.click(f'nav.tabs button[data-tab="{tab}"]')
    p.wait_for_timeout(500)
    p.evaluate("document.fonts.ready")


with sync_playwright() as pw:
    b = pw.chromium.launch()
    OUT.mkdir(parents=True, exist_ok=True)

    # 日本語版（index.html）と英語版（en/index.html、ファイル名の頭に en-）
    for path, pre in [("index.html", ""), ("en/index.html", "en-")]:
        c, p = open_page(b, path, viewport={"width": 1008, "height": 800}, color_scheme="light")
        for tab in ["lot", "aql", "oc", "design", "est"]:
            show_tab(p, tab)
            p.evaluate("window.scrollTo(0,0)")
            p.screenshot(path=str(OUT / f"{pre}{tab}.png"), full_page=True)
        c.close()

        c, p = open_page(b, path, viewport={"width": 390, "height": 844}, device_scale_factor=2,
                         is_mobile=True, has_touch=True, color_scheme="dark")
        show_tab(p, "lot")
        p.evaluate("""() => { const h = document.querySelector('header.top').getBoundingClientRect().height;
            const card = document.getElementById('l-verdict');
            window.scrollTo(0, card.getBoundingClientRect().top + window.scrollY - h - 12); }""")
        p.wait_for_timeout(300)
        p.screenshot(path=str(OUT / f"{pre}mobile.png"))
        c.close()
    b.close()
print("docs/screenshots/*.png を書き出した")

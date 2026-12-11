from playwright.sync_api import sync_playwright
from qcw_shot import OUT, open_page, serve

URL = serve()


def open_at(b, path="index.html", **ctx):
    return open_page(b, URL + path, "Acceptance" if path.startswith("en/") else "合格率", "96.1", **ctx)


def show_tab(p, tab):
    p.click(f'nav.tabs button[data-tab="{tab}"]')
    p.wait_for_timeout(500)
    p.evaluate("document.fonts.ready")


with sync_playwright() as pw:
    b = pw.chromium.launch()
    OUT.mkdir(parents=True, exist_ok=True)

    for path, pre in [("index.html", ""), ("en/index.html", "en-")]:
        p = open_at(b, path, viewport={"width": 1008, "height": 800}, color_scheme="light")
        for tab in ["lot", "aql", "oc", "design", "est"]:
            show_tab(p, tab)
            p.evaluate("window.scrollTo(0,0)")
            p.screenshot(path=str(OUT / f"{pre}{tab}.png"), full_page=True)
        p.context.close()

        p = open_at(b, path, viewport={"width": 390, "height": 844}, device_scale_factor=2,
                    is_mobile=True, has_touch=True, color_scheme="dark")
        show_tab(p, "lot")
        p.evaluate("""() => { const h = document.querySelector('header.top').getBoundingClientRect().height;
            const card = document.getElementById('l-verdict');
            window.scrollTo(0, card.getBoundingClientRect().top + window.scrollY - h - 12); }""")
        p.wait_for_timeout(300)
        p.screenshot(path=str(OUT / f"{pre}mobile.png"))
        p.context.close()
    b.close()
print("docs/screenshots/*.png を書き出した")

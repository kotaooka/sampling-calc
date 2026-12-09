const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const DELAY = 400;
const LIMIT = 0.02;

function serve() {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
    const send = () => { res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); };
    if (/\.js$/.test(f) && !/sw\.js$/.test(f)) setTimeout(send, DELAY); else send();
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

const text = page => page.evaluate(() => { const c = document.getElementById('p-lot').cloneNode(true); c.querySelectorAll('svg, .tip').forEach(e => e.remove()); return c.textContent; }).then(s => s.replace(/[\s ]+/g, ' ').replace(/(\d),(\d)/g, '$1$2').trim());

(async () => {
  const srv = await serve();
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch();
  let bad = 0;
  for (const lang of ['', 'en/']) {
    for (const width of [390, 1280]) {
      const ctx = await browser.newContext({ viewport: { width, height: 800 }, serviceWorkers: 'block' });
      const page = await ctx.newPage();
      await page.addInitScript(() => {
        window.__cls = 0;
        new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
      });
      const plain = await browser.newContext({ viewport: { width, height: 800 }, javaScriptEnabled: false });
      const pp = await plain.newPage();
      await pp.goto(base + lang);
      const before = await text(pp);
      await plain.close();
      await page.goto(base + lang, { waitUntil: 'networkidle' });
      await page.waitForTimeout(800);
      const cls = await page.evaluate(() => window.__cls);
      const after = await text(page);
      const name = `${lang || 'ja/'} ${width}px`;
      const okCls = cls <= LIMIT, okText = before === after;
      console.log(`${okCls && okText ? 'OK ' : 'NG '} ${name} CLS=${cls.toFixed(3)}${okText ? '' : '  最初の HTML の中身がスクリプトの結果と違う'}`);
      if (!okText) { const i = [...before].findIndex((ch, k) => ch !== after[k]); console.log('  HTML:   …' + before.slice(Math.max(0, i - 20), i + 60)); console.log('  script: …' + after.slice(Math.max(0, i - 20), i + 60)); }
      bad += !okCls + !okText;
      await ctx.close();
    }
  }
  await browser.close();
  srv.close();
  if (bad) { console.log(`CLS の確認：${bad} 件の不合格（CLS は ${LIMIT} 以下）`); process.exit(1); }
  console.log('CLS の確認：合格');
})();

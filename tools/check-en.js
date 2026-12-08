// 英語版の画面の確認（Playwright）。日本語版と英語版に同じ条件（URL）を入れて数値が一致すること、
// 全部のタブ・選択肢・不正な入力・ボタン・グラフのツールチップのあとで英語版に日本語が残らないことを確かめる
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { JA } = require('./make-en');

const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

function serve() {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    res.end(fs.readFileSync(f));
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

const TABS = ['lot', 'aql', 'oc', 'design', 'est'];
// 条件は URL に保存している（js/app.js の saveUrl）。l=N~p~n~c~mode~D, a=N~水準~AQL~厳しさ, o=方式~分布~種類~横軸, d=p1~α~p2~β~N, e=n~x~信頼度~N~モード~pu~xa
const CASES = [
  '',
  '?l=1000~1~80~2~pct~10&a=1000~II~1.0~normal&o=1000.80.2_1000.125.1_1000.50.0~auto~oc~&d=1~5~5~10~&e=300~0~0.95~~est~1~0',
  '?l=500~3.3~50~1~cnt~17&a=5000~S-3~2.5~tightened&o=.200.5_2000.80.2~binomial~aoq~&d=0.5~5~3~10~2000&e=1000~4~0.99~20000~est~1~0',
  '?l=20~10~5~0~pct~2&a=3000~I~1.5~reduced&o=300.50.1_300.32.0~hypergeometric~ati~15&d=2~10~8~5~&e=100~1~0.9~~req~0.5~2',
  '?l=1000~1~80~2~pct~10&a=150~III~65~normal&o=.13.2~poisson~oc~400&d=1~5~5~10~&e=300~0~0.95~1000~req~1~0',
  '?l=50~1~50~0~pct~0&a=10~II~0.065~normal&o=10.5.1~auto~aoq~&d=4~5~5~10~&e=5~5~0.95~~est~1~0',
  '?l=1000~150~2000~-1~pct~10&a=1~II~1.0~normal&o=.0.3~auto~oc~&d=5~5~1~10~&e=1~3~0.95~~req~150~-1',
  '?l=100000~0.1~1250~3~pct~10&a=500000~II~0.4~tightened&o=100000.1250.3~auto~oc~&d=0.1~5~0.12~10~50&e=30000~12~0.95~100000~est~1~0',
];

async function numbers(page, tab) {
  return page.evaluate(tab => {
    const p = document.getElementById('p-' + tab);
    const clean = s => s.replace(/,/g, '').replace(/\s+/g, ' ').trim();
    const nums = [...p.querySelectorAll('.num, .tile .v, .viz-title b, .badge b')].map(e => (clean(e.textContent).match(/[<>—−-]|\d[\d.e+-]*/g) || []).join(' '));
    const ticks = [...p.querySelectorAll('svg text')].map(e => clean(e.textContent)).filter(s => /^[\d. %−-]+$/.test(s));
    const bars = [...p.querySelectorAll('.lotbar > div, .jline span')].map(e => (clean(e.textContent).match(/[\d.]+/g) || []).join(' '));
    const paths = [...p.querySelectorAll('svg path')].map(e => e.getAttribute('d')).join('|').length;
    return { nums, ticks, bars, paths };
  }, tab);
}

async function leftovers(page) {
  return page.evaluate(re => {
    const ja = new RegExp(re);
    const out = [];
    const text = document.body.innerText.replace('日本語', '');
    text.split('\n').forEach(l => { if (ja.test(l)) out.push(l); });
    document.querySelectorAll('.tip, svg text, #toast').forEach(el => { if (ja.test(el.textContent)) out.push(el.textContent); });
    document.querySelectorAll('[aria-label],[title],[placeholder],[alt],optgroup[label]').forEach(el => {
      for (const a of ['aria-label', 'title', 'placeholder', 'alt', 'label']) { const v = el.getAttribute(a); if (v && ja.test(v)) out.push(`${a}=${v}`); }
    });
    document.querySelectorAll('option').forEach(o => { if (ja.test(o.textContent)) out.push(o.textContent); });
    if (ja.test(document.title)) out.push(document.title);
    return out;
  }, JA.source);
}

async function hoverCharts(page, tab) {
  const hits = await page.$$(`#p-${tab} svg .hit, #p-${tab} svg .bh`);
  for (const h of hits.slice(0, 12)) {
    const box = await h.boundingBox();
    if (box && box.width > 0) await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  }
}

(async () => {
  const srv = await serve();
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1100, height: 900 } });
  const errors = [];
  const problems = [];
  const open = async url => {
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(`${url}: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error') errors.push(`${url}: ${m.text()}`); });
    await page.goto(base + url);
    return page;
  };
  const check = async (page, where) => {
    const left = await leftovers(page);
    if (left.length) problems.push(`英語版に日本語が残る（${where}）: ${[...new Set(left)].join(' | ')}`);
  };
  let compared = 0;
  const seen = {};
  for (const q of CASES) {
    for (const tab of TABS) {
      const ja = await open(q + '#' + tab), en = await open('en/' + q + '#' + tab);
      const a = await numbers(ja, tab), b = await numbers(en, tab);
      if (JSON.stringify(a) !== JSON.stringify(b)) problems.push(`数値が違う ${q}#${tab}\n  ja ${JSON.stringify(a)}\n  en ${JSON.stringify(b)}`);
      seen[tab] = (seen[tab] || 0) + a.nums.length + a.ticks.length;
      compared++;
      await hoverCharts(en, tab);
      await check(en, `${q}#${tab}`);
      await ja.close(); await en.close();
    }
  }

  TABS.forEach(tab => { if (!seen[tab]) problems.push(`数値を読めていない（${tab}）`); });

  // 全部の選択肢とボタン
  const en = await open('en/#aql');
  const levels = await en.evaluate(() => [...document.querySelectorAll('#aql-level option')].map(o => o.value));
  const aqls = await en.evaluate(() => [...document.querySelectorAll('#aql-aql option')].map(o => o.value));
  for (const N of ['2', '8', '1000', '600000']) {
    await en.fill('#aql-N', N);
    for (const sev of ['normal', 'tightened', 'reduced']) {
      await en.click(`#aql-sev button[data-v="${sev}"]`);
      for (const lv of levels) {
        await en.selectOption('#aql-level', lv);
        for (const a of aqls) {
          await en.selectOption('#aql-aql', a);
          await check(en, `AQL N=${N} ${sev} ${lv} ${a}`);
        }
      }
    }
  }
  await en.fill('#aql-N', '1000'); await en.selectOption('#aql-level', 'II'); await en.selectOption('#aql-aql', '1.0');
  await en.click('#aql-sev button[data-v="normal"]');
  await en.fill('#aql-N', '1'); await check(en, 'AQL の不正な入力');
  await en.fill('#aql-N', '1000');
  await en.click('#aql-to-oc'); await check(en, 'OC比較に追加の後');
  for (const d of ['auto', 'binomial', 'hypergeometric', 'poisson']) {
    await en.selectOption('#oc-dist', d);
    for (const k of ['oc', 'aoq', 'ati']) { await en.click(`#oc-kind button[data-v="${k}"]`); await hoverCharts(en, 'oc'); await check(en, `OC ${d} ${k}`); }
  }
  await en.click('#oc-add'); await en.click('#oc-add'); await check(en, '方式を追加の後');
  await en.fill('#oc-n0', '0'); await en.fill('#oc-N1', ''); await check(en, 'OC の不正な入力');
  await en.click('[data-del="0"]'); await en.click('[data-del="0"]'); await en.click('[data-del="0"]'); await check(en, '方式を全部削除の後');
  await en.click('#tab-lot');
  for (const m of ['cnt', 'pct']) { await en.click(`#l-mode button[data-v="${m}"]`); await check(en, `合格率 ${m}`); }
  for (const [id, v] of [['#l-N', '0'], ['#l-N', '1000'], ['#l-p', '120'], ['#l-p', '2.37'], ['#l-n', '5000'], ['#l-n', '80'], ['#l-c', '-1'], ['#l-c', '2']]) { await en.fill(id, v); await check(en, `合格率 ${id}=${v}`); }
  await en.click('#l-mode button[data-v="cnt"]'); await en.fill('#l-D', '2000'); await check(en, '合格率 不良数の誤り');
  await en.fill('#l-D', '10'); await en.click('#l-from-aql'); await check(en, 'AQL方式のn・cを使うの後');
  await en.click('#tab-design');
  for (const [id, v] of [['#d-p1', '6'], ['#d-p1', '1'], ['#d-a', '0'], ['#d-a', '5'], ['#d-N', '1'], ['#d-N', '60'], ['#d-p2', '1.2'], ['#d-N', ''], ['#d-p2', '5']]) { await en.fill(id, v); await hoverCharts(en, 'design'); await check(en, `逆設計 ${id}=${v}`); }
  await en.click('#d-to-oc'); await check(en, '逆設計からOC比較に追加の後');
  await en.click('#tab-est');
  for (const c of ['0.9', '0.95', '0.99']) { await en.click(`#e-conf button[data-v="${c}"]`); await check(en, `推定 信頼度${c}`); }
  for (const [id, v] of [['#e-x', '400'], ['#e-x', '2'], ['#e-N', '100'], ['#e-N', '5000']]) { await en.fill(id, v); await check(en, `推定 ${id}=${v}`); }
  await en.click('#e-mode button[data-v="req"]'); await hoverCharts(en, 'est'); await check(en, '必要な検査数');
  for (const [id, v] of [['#e-pu', '0'], ['#e-pu', '0.01'], ['#e-pu', '1'], ['#e-xa', '1.5'], ['#e-xa', '3'], ['#e-N', '30'], ['#e-N', '']]) { await en.fill(id, v); await check(en, `必要な検査数 ${id}=${v}`); }
  await en.click('#e-req-to-est'); await check(en, 'この検査数で不良率の範囲を見るの後');
  await en.click('#tab-oc'); await en.click('#oc-copy'); await check(en, 'CSVをコピーの後');
  await en.click('#tab-explain'); await check(en, '解説');
  for (let i = 0; i < 3; i++) { await en.click('#themeBtn'); await check(en, '表示切替の後'); }

  const link = await en.evaluate(() => { const a = document.querySelector('a.lang'); return [a.getAttribute('href'), a.textContent, document.querySelector('a.home').getAttribute('href')]; });
  if (!link[0].startsWith('../?') || !link[0].endsWith('#explain') || link[1] !== '日本語' || link[2] !== 'https://kotaooka.github.io/qc-workbench/en/') problems.push('言語のリンクが違う: ' + link);
  const ja = await open('?l=700~2~60~1~pct~10#lot');
  const jaLink = await ja.evaluate(() => decodeURIComponent(document.querySelector('a.lang').getAttribute('href')));
  if (!jaLink.startsWith('en/?l=700~2~60~1~pct~10') || !jaLink.endsWith('#lot')) problems.push('日本語版の言語のリンクが違う: ' + jaLink);

  await browser.close();
  srv.close();
  errors.forEach(e => problems.push('コンソールのエラー ' + e));
  console.log(`日英の数値の比較 ${compared} 組（${CASES.length} 条件 × ${TABS.length} タブ）、AQL ${levels.length} 水準 × ${aqls.length} AQL × 3 段階 × 4 ロットサイズの表示を確認`);
  if (problems.length) { problems.forEach(p => console.log('✕ ' + p)); process.exit(1); }
  console.log('問題なし');
})();

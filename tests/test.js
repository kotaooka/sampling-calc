const S = require('../js/stats.js');
const T = require('../js/aql-table.js');
const REFERENCE = require('./reference.js');
const ORIG = require('./mil105e-legible.js');
const runChecks = require('./check.js');

const rows = runChecks(S, T, REFERENCE, ORIG);
const fails = rows.filter(r => !r[4]);
for (const [kind, cond, got, exp] of fails) {
  console.log(`NG  ${kind}  ${cond}\n    計算値 ${got}\n    参照値 ${exp}`);
}
const count = {};
for (const r of rows) count[r[0]] = (count[r[0]] || 0) + 1;
console.log(Object.entries(count).map(([k, v]) => `${k}:${v}`).join('  '));
console.log(fails.length ? `${fails.length} 件不一致 / ${rows.length} 件` : `全 ${rows.length} 件一致`);

// ---- 英語版（en/index.html・js/i18n-en.js・i18n/en.json）----
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const enFails = [];
let enPassed = 0;
function test(name, fn) {
  try { fn(); enPassed++; } catch (e) { enFails.push(`${name}: ${e.message}`); }
}
let EN, scan, DICT, built, lits;
test('英語版：生成の道具が読める', () => {
  EN = require('../tools/make-en.js');
  ({ scan } = require('../tools/i18n-scan.js'));
  DICT = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'i18n', 'en.json'), 'utf8'));
  built = EN.build();
  lits = scan();
});
const onDisk = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n');
const visible = html => html.replace(/<!--[\s\S]*?-->|<style[\s\S]*?<\/style>|<script(?! type="application\/ld\+json")[\s\S]*?<\/script>/g, '');
test('英語版：index.html の文に全部訳がある', () => assert.deepStrictEqual(built.missing, []));
test('英語版：en/index.html が作り直されている', () => assert.strictEqual(onDisk('en/index.html'), built.html));
test('英語版：js/i18n-en.js が作り直されている', () => assert.strictEqual(onDisk('js/i18n-en.js'), built.js));
test('英語版：en/manifest.webmanifest が作り直されていて、英語で英語版を開く', () => {
  assert.strictEqual(onDisk('en/manifest.webmanifest'), built.manifest);
  const m = JSON.parse(built.manifest);
  assert.strictEqual(m.lang, 'en');
  assert.ok(!EN.JA.test(m.name + m.short_name + m.description));
  assert.ok(built.html.includes('<link rel="manifest" href="manifest.webmanifest">'));
});
test('英語版：解説が英語の原稿（docs/explanation.en.md）から埋め込まれている', () => {
  assert.ok(built.html.includes('<!--EXPLAIN-START-->\n<h1>How the calculations work</h1>'));
});
test('英語版：en/index.html に日本語が残っていない（言語のリンクを除く）', () => {
  const left = visible(built.html).replace('>日本語</a>', '></a>').split('\n').filter(l => EN.JA.test(l));
  assert.deepStrictEqual(left, []);
});
test('英語版：JS のテンプレート文字列に日本語を直接書かない', () => assert.deepStrictEqual(lits.templates.map(t => t.file + ': ' + t.text.slice(0, 60)), []));
test('英語版：JS の日本語の文に全部訳がある', () => {
  const miss = [...new Set(lits.strings.filter(s => EN.JA.test(s.text) && !(s.text in DICT)).map(s => s.text))];
  assert.deepStrictEqual(miss, []);
});
test('英語版：使っていない訳が無い', () => {
  const used = new Set([...built.used, ...lits.strings.map(s => s.text)]);
  assert.deepStrictEqual(Object.keys(DICT).filter(k => !used.has(k)), []);
});
test('英語版：訳に日本語が混ざらず、{0} などの差し込みが原文と同じ', () => {
  for (const [k, v] of Object.entries(DICT)) {
    assert.ok(!EN.JA.test(v), `日本語が残る：${v}`);
    const ph = s => (s.match(/\{\d+\}/g) || []).sort().join();
    assert.strictEqual(ph(v), ph(k), `差し込みが違う：${k}`);
  }
});
test('英語版：t() が訳と差し込みを返す', () => {
  global.I18N_EN = DICT;
  global.document = { documentElement: { lang: 'en' } };
  delete require.cache[require.resolve('../js/i18n.js')];
  require('../js/i18n.js');
  assert.strictEqual(global.I18N.t('不良{0}個', '3'), '3 nonconforming');
  assert.strictEqual(global.I18N.t('AQL'), 'AQL');
  global.document.documentElement.lang = 'ja';
  delete require.cache[require.resolve('../js/i18n.js')];
  require('../js/i18n.js');
  assert.strictEqual(global.I18N.t('不良{0}個', '3'), '不良3個');
  delete global.document; delete global.I18N; delete global.I18N_EN;
});

console.log(`英語版：${enPassed}/${enPassed + enFails.length} 合格`);
enFails.forEach(f => console.log('✕ ' + f));
process.exitCode = fails.length || enFails.length ? 1 : 0;

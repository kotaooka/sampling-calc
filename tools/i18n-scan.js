const fs = require('fs');
const path = require('path');
const { JA } = require('./make-en');

const ROOT = path.resolve(__dirname, '..');
// 画面に文を出すスクリプト。index.html は中に書いたスクリプト（<script> … </script>）だけを調べる
const FILES = ['js/app.js', 'js/stats.js', 'js/aql-table.js', 'index.html'];

function source(f) {
  const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
  if (!f.endsWith('.html')) return src;
  return [...src.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
}

// JS を字句に分け、文字列（'…' "…"）の中身と、テンプレート文字列の ${…} の外の部分を取り出す。
// テンプレートの中の ${…} は入れ子（テンプレートの中のテンプレート）も追う。コメントと正規表現は飛ばす
function lex(src) {
  const strings = [], quasis = [];
  const stack = []; // テンプレートの ${ の深さ。{ の数を数える
  let i = 0, prev = '';
  const regexOk = () => prev === '' || /[(,=:[!&|?{};+\-*%<>~^]$/.test(prev) || /\b(return|typeof|case|in|of|void)$/.test(prev);
  function readTemplate() { // i は ` の次
    let part = '';
    while (i < src.length) {
      const c = src[i];
      if (c === '\\') { part += src.slice(i, i + 2); i += 2; continue; }
      if (c === '`') { i++; quasis.push(part); return false; }
      if (c === '$' && src[i + 1] === '{') { i += 2; quasis.push(part); stack.push(0); return true; }
      part += c; i++;
    }
    return false;
  }
  while (i < src.length) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? src.length : e + 2; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (c === '\'' || c === '"') {
      let j = i + 1;
      while (j < src.length && src[j] !== c) { if (src[j] === '\\') j++; j++; }
      strings.push(Function('return ' + src.slice(i, j + 1))());
      i = j + 1; prev = 'str'; continue;
    }
    if (c === '`') { i++; readTemplate(); prev = 'str'; continue; }
    if (c === '/' && regexOk()) {
      let j = i + 1, cls = false;
      while (j < src.length) {
        if (src[j] === '\\') { j += 2; continue; }
        if (src[j] === '[') cls = true; else if (src[j] === ']') cls = false;
        else if (src[j] === '/' && !cls) break;
        j++;
      }
      j++; while (/[a-z]/i.test(src[j] || '')) j++;
      i = j; prev = 're'; continue;
    }
    if (stack.length) {
      if (c === '{') stack[stack.length - 1]++;
      if (c === '}') {
        if (stack[stack.length - 1] === 0) { stack.pop(); i++; readTemplate(); prev = 'str'; continue; }
        stack[stack.length - 1]--;
      }
    }
    if (/[\w$]/.test(c)) { let j = i; while (/[\w$]/.test(src[j] || '')) j++; prev = src.slice(i, j); i = j; continue; }
    prev = c; i++;
  }
  return { strings, quasis };
}

function scan(files = FILES) {
  const strings = [];
  const templates = [];
  for (const f of files) {
    const r = lex(source(f));
    r.strings.forEach(text => strings.push({ file: f, text }));
    r.quasis.filter(q => JA.test(q)).forEach(text => templates.push({ file: f, text }));
  }
  return { strings, templates };
}

if (require.main === module) {
  const { strings, templates } = scan();
  const ja = [...new Set(strings.filter(s => JA.test(s.text)).map(s => s.text))];
  console.log(JSON.stringify(ja, null, 1));
  if (templates.length) console.log('TEMPLATES WITH JA:', templates.map(t => t.file + ': ' + t.text.slice(0, 80)));
}

module.exports = { scan, lex, FILES };

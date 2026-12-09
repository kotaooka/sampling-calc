# 開発者向け情報（sampling-calc）

利用者向けの説明は [README.md](../README.md) にあります。

## ファイル構成

```
README.md             利用者向けの説明
README.en.md          利用者向けの説明（英語）
docs/development.md   この文書
index.html            画面（日本語版）
en/index.html         英語版の画面。tools/make-en.js が index.html・i18n/en.json・i18n/explanation.en.html から作る（手で直さない）
i18n/en.json          英語の訳（日本語の文 → 英語の文の辞書）
i18n/explanation.en.html  英語の解説の HTML。tools/build.py が docs/explanation.en.md から作る（手で直さない）
js/i18n.js            画面の文を <html lang> に合わせて訳す I18N.t()。{0} などに値を差し込む
js/i18n-en.js         英語の辞書（window.I18N_EN）。tools/make-en.js が作る（手で直さない）
manifest.webmanifest  アプリとして入れるための設定
en/manifest.webmanifest 英語版をアプリとして入れるための設定。tools/make-en.js が manifest.webmanifest と i18n/en.json から作る（手で直さない）
sw.js                 オフライン用のキャッシュ処理（Service Worker）
icons/                アプリアイコン
js/app.js             画面処理・グラフ描画
js/stats.js           統計計算（外部ライブラリなし。Node でも読み込み可）
js/aql-table.js       MIL-STD-105E の表データ
tests/                計算の照合テスト（test.js / test.html / check.js / reference.js）と原本の抽出値（mil105e-legible.js / extract_mil105e.py）
.github/workflows/     push 時の自動テスト
docs/screenshots/     README 用のスクリーンショット
tools/screenshots.py  スクリーンショットの撮影スクリプト
tools/make_og.py      og.png・og-en.png（SNS 共有用の画像）を作る
og.png / og-en.png    SNS 共有用の画像（英語は og-en.png）
tools/build.py        解説（docs/explanation.md）を index.html に埋め込み、英語の解説（docs/explanation.en.md）を i18n/explanation.en.html にする
docs/explanation.md   「解説」タブの原稿
docs/explanation.en.md  英語版の「How it works」タブの原稿
tools/make-en.js      英語版（en/index.html・en/manifest.webmanifest・js/i18n-en.js）を作る
tools/i18n-scan.js    JS の文字列を調べる（訳の漏れ・テンプレート文字列に直接書いた日本語）
tools/check-en.js     英語版の画面の確認（Playwright）
tools/check-cls.js    開いた直後の画面のずれ（CLS）の確認（Playwright）
```

## 更新して公開するとき

解説を直すときは `docs/explanation.md`（英語は `docs/explanation.en.md`）を編集し、`python tools/build.py`（Python 3.11 以上で `pip install markdown`）で index.html に埋め込んだうえで、`node tools/make-en.js` で英語版を作り直してください。埋め込み忘れ・作り直し忘れは CI で検出します。解説に載せた計算例の数値は、計算の式を変えたら計算し直してください。

スクリーンショット（`docs/screenshots/`、README に載せています）は `tools/screenshots.py`、og 画像（`og.png`）は `tools/make_og.py` で作ります（手順は下の「ツールの使い方」）。

ファイルを直接開いた場合（file://）はオフライン機能が動きません（計算は動きます）。

## 英語版

- 英語版は `en/`（`https://kotaooka.github.io/sampling-calc/en/`）。ブラウザの言語では切り替えず、ヘッダーのリンク（`English` / `日本語`）で切り替える。入力は URL に保存しているので、リンクにも同じ条件（`?l=…#タブ`）を付けて渡す
- 画面の文を変えたら、`i18n/en.json` に訳を足して `node tools/make-en.js` を実行する。訳が無い文があると、一覧を出して終了コード 1 で止まる
- `js/` と index.html の中のスクリプトの画面の文は `t('日本語の文')` で囲む。値は `t('不良{0}個', d)` のように `{0}` で差し込む（テンプレート文字列に日本語を直接書かない）
- 英語は数値と単位の間を空け（`5 %`）、生成のときに改行しない空白（U+00A0）に置き換える。数値に桁区切りは入れない（DESIGN.md 6.4）
- 用語は ISO 2859-1・MIL-STD-105E の英語に合わせる（inspection level、sample size code letter、normal / tightened / reduced inspection、acceptance number Ac、rejection number Re、nonconforming、nonconformities per 100 items、OC curve、AOQ・AOQL・ATI、producer's risk α・consumer's risk β）
- `node tests/test.js` が、訳の漏れ・使っていない訳・生成したファイルの食い違い・英語版に残った日本語・`{0}` の不一致を確かめる
- 画面の動作は `node tools/check-en.js`（Playwright。`npm i playwright` のうえ、または `NODE_PATH` で Playwright の入った node_modules を指す）で確かめる。日本語版と英語版に同じ条件を入れて数値が一致すること、全部のタブ・AQL の選択肢・不正な入力・ボタン・グラフのツールチップのあとで英語版に日本語が残らないこと、言語のリンク

## 開いた直後の画面のずれ（CLS）

- 「合格率」タブの結果（判定・ロットの中身・分布の見出しと凡例・100回流した場合）は、既定の入力（N=1000、不良率1 %、n=80、c=2）での中身を index.html に書いてあり、スクリプトが同じ形で置き換える。既定の入力や計算・文言を変えたら index.html の中身も合わせる（英語は `i18n/en.json` に訳を足す）
- グラフの入れ物（`.chart-wrap`）は、スクリプトが動くまで（`<html>` に `ready` が付くまで）グラフと同じ高さを取っておく（index.html の CSS）。グラフの大きさ（js/app.js の `drawChart`・`drawBars` の W・H）を変えたら、この高さも合わせる
- `node tools/check-cls.js`（Playwright）で、スクリプトを 400 ms 遅らせて配り、日英 × 390・1280px の CLS が 0.02 以下であることと、HTML に書いた中身がスクリプトの結果と同じであることを確かめる

## テスト

計算結果を scipy で求めた参照値と、AQL 表を MIL-STD-105E の写しから抽出した値（全セル）と照合します。照合ロジックは `tests/check.js` にまとめてあり、次の2通りで実行できます。

```
node tests/test.js            # 不一致があれば終了コード 1
python tests/make_reference.py  # 参照値 tests/reference.js を作り直す（scipy が必要）
```

`tests/test.html` をブラウザで開くと、同じ照合の結果を一覧で表示します。

push すると GitHub Actions（`.github/workflows/test.yml`）で、コミット済みの参照値との照合と、最新の scipy で参照値を作り直したうえでの照合が自動で実行されます。

## 実装のメモ

### 計算方法

| 項目 | 方法 |
|---|---|
| 合格率タブ | 超幾何分布による厳密計算（ロット内不良数は 不良率 × N を四捨五入した整数） |
| OC曲線 | 「自動」では n/N > 0.1 のとき超幾何分布、それ以外は二項分布。AQL が 10 を超える場合は 100 単位当たり欠点数としてポアソン分布 |
| AOQ・ATI | 不合格ロットを全数選別し、不良品を良品に置き換える前提 |
| 不良率推定 | Clopper-Pearson 法（正確法） |

超幾何分布の OC 曲線では、ロット内不良数 p × N が整数にならない点を、前後の整数での値から線形補間しています。

### AQL 表のデータ

- 出典：MIL-STD-105E（1989-05-10）表I・表II-A/B/C、DTIC ADA284013（Distribution Statement A、配布制限なし）
- `js/aql-table.js` に、矢印を読み替え済みの [サンプル数, 合格判定個数, 不合格判定個数] で格納しています
- なみ検査は、表の対角構造から独立に組んだ値と全 416 セルを照合し、一致を確認しています。きつい検査・ゆるい検査の値は R パッケージ AQLSchemes 1.7-2 から取りました
- 原本との照合：MIL-STD-105E の判読用写し（テキスト層つき PDF）から `tests/extract_mil105e.py` で表I・表II-A/B/C を機械的に抽出し（`tests/mil105e-legible.js`）、表I 全 15 行と表II-A/B/C の全 1,248 セル（3表 × 16 文字 × 26 AQL、矢印は読み替え後）が一致することをテストで確認しています
- 写しには転記の誤りが3種類あり、テストでは訂正してから照合しています（`tests/check.js` に根拠つきで記載）
  - 表II-A の「44 65」（正しくは 44 45。なみ検査の一回抜取は常に Re = Ac + 1）
  - 表I 51〜90 の行（次の行と同じ並びになっている。正しくは B B C C C E F）
  - 表I 501〜1200 の水準 III（H になっている。正しくは K）
- 抽出のやり直し：`pip install pymupdf` のうえ `python tests/extract_mil105e.py <PDF>`。数字はテキスト層の座標から、矢印は PDF のベクター図形（軸＋矢じり）から読み取ります

## ツールの使い方

Python 3.11 以上で動かします（`tools/build.py` が使う markdown の最新版（CI が入れるもの）が 3.10 以下では入らないため、ほかのスクリプトもそろえています）。スクリーンショットと og 画像の作り方は、QC Workbench のほかのツールと共通です（qc-workbench-new-tool スキルの `references/images.md`）。

### `tools/screenshots.py`

- README 用のスクリーンショットを撮り直す（`docs/screenshots/` に保存）。5 つのタブを PC 幅（1008・ライト）で、合格率タブをスマホ幅（390×844・2 倍・ダーク）で撮る。英語版も同じものを `en-*.png` として撮る
- スクリプトが自分で一時的な HTTP サーバーを立てて `index.html` を開く（別のウィンドウで `python -m http.server` を起動しなくてよい）。Service Worker は止めて撮る
- 画面と同じ字体（BIZ UDPゴシック・IBM Plex Mono）で撮るため、Google Fonts への要求を FONT_DIR の字体で返す（Google Fonts が読めない状態で撮ると日本語に中国語字形などの代替フォントが当たるため）。字体が読めていなければ中断する

```
pip install playwright pillow && python -m playwright install chromium
npm pack @fontsource/biz-udpgothic @fontsource/ibm-plex-mono  → 展開した fontsource-biz-udpgothic-*/package と fontsource-ibm-plex-mono-*/package を 1 つのフォルダ（FONT_DIR）に置く
python tools/screenshots.py FONT_DIR
```

### `tools/make_og.py`

- SNS 共有用の og 画像（`og.png`、1200×630）を作り直す。ツール名・説明・札を変えたら走らせ直す。`--en` を付けると英語の `og-en.png` を作る
- 字体は BIZ UDPゴシック。`BIZUDPGothic-Regular.ttf`・`BIZUDPGothic-Bold.ttf`（Google Fonts の `ofl/bizudpgothic`）を置いたフォルダを引数で渡す。Windows に BIZ UDPゴシックが入っていれば引数は要らない
- 文言と右の図はファイルの上の「ツールごとに変えるところ」で変える。下の共通部分は QC Workbench のほかのツールと同じなので、このリポジトリだけで直さない（直すときは references/images.md を先に直す）

```
pip install pillow
python tools/make_og.py [TTF のフォルダ]
python tools/make_og.py --en [TTF のフォルダ]
```

## コードの根拠（規格・資料）

コードの各所が依っている規格・表・資料です。`` の中は、その根拠を使っている宣言です。

### `js/aql-table.js`

- `const AQL_TABLE = {"letters":["A","B","C","D","E","F","G","H","J","K",`：MIL-STD-105E（1989）一回抜取方式の表データ
- `const AQL_TABLE = {"letters":["A","B","C","D","E","F","G","H","J","K",`：表I（サンプル文字）と表II-A/B/C（なみ・きつい・ゆるい）。矢印は解決済みで [n, Ac, Re] を格納
- `const AQL_TABLE = {"letters":["A","B","C","D","E","F","G","H","J","K",`：出典: MIL-STD-105E, DTIC ADA284013（Distribution Statement A）

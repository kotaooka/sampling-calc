<div align="center">

<img src="icons/icon-512.png" width="112" alt="">

<h1>Acceptance Sampling Calculator (sampling-calc)</h1>

<p><b>A web tool that answers two questions about taking a sample from a lot and inspecting it: how likely is this lot to be accepted, and how many items should I sample?</b><br>
The results are shown as charts.</p>

<p>
<a href="https://kotaooka.github.io/sampling-calc/en/"><b>Open the web app</b></a> ·
<a href="https://kotaooka.github.io/qc-workbench/en/"><b>QC Workbench</b></a> ·
<a href="#features"><b>Features</b></a> ·
<a href="#verification"><b>Verification</b></a> ·
<a href="README.md" lang="ja"><b>日本語</b></a>
</p>

<p>
<a href="https://github.com/kotaooka/sampling-calc/actions/workflows/test.yml"><img src="https://img.shields.io/github/actions/workflow/status/kotaooka/sampling-calc/test.yml?branch=main&style=flat&label=tests" alt="tests"></a>
<img src="https://img.shields.io/badge/PWA-offline-1d5c96?style=flat" alt="PWA offline">
<a href="LICENSE"><img src="https://img.shields.io/github/license/kotaooka/sampling-calc?style=flat&color=1d5c96" alt="License"></a>
</p>

<p>
<img src="docs/screenshots/en-mobile.png" width="300" alt="Phone screen (Acceptance tab, dark)">
</p>

</div>

- No installation needed: open it in your browser.
- **Your data and files never leave this device.** All calculations run in your browser.
- The fonts (BIZ UDPGothic, IBM Plex Mono) are loaded from Google Fonts, so opening the page connects to Google's servers.
- Once opened, it **works offline**. You can also add it to your phone or PC as an app.

## Features

Switch between calculations with the tabs at the top of the screen.

### Acceptance: will this lot be accepted?

Enter the lot size, the nonconforming items in the lot, the sample size and the acceptance number, and the tool shows the probability that the lot is accepted.

| Input | Example |
|---|---|
| Lot size | 1000 items |
| Nonconforming items in the lot | 1 % or 10 items (switch with the buttons) |
| Sample size | 80 items |
| Acceptance number | 2 (the lot is accepted if the sample contains 2 or fewer nonconforming items) |

In this example the probability of acceptance is 96.1 %. The tool also shows these charts:

- How many nonconforming items the sample is likely to contain
- If the same lot were submitted 100 times, how many times it would be accepted, and how many nonconforming items would be shipped in accepted lots
- How the probability of acceptance changes with the sample size or the percent nonconforming

![Acceptance tab](docs/screenshots/en-lot.png)

### AQL plan: how many items does the standard table say to sample?

Choose the lot size, the inspection level and the AQL, and the tool reads the sampling plan (sample size n, acceptance number Ac, rejection number Re) from the MIL-STD-105E tables for normal, tightened or reduced inspection. It also follows the arrows in the table automatically.

![AQL plan tab](docs/screenshots/en-aql.png)

### OC curves: which sampling plan is better?

Compare up to three plans by their operating characteristic (OC) curves, the probability of acceptance at each percent nonconforming. You can also switch to charts of average outgoing quality (AOQ) and average total inspection (ATI).

![OC curves tab](docs/screenshots/en-oc.png)

### Plan design: find a plan from your requirements

Enter requirements such as "accept lots at 1 % nonconforming at least 95 % of the time" (producer's risk α) and "accept lots at 5 % nonconforming no more than 10 % of the time" (consumer's risk β), and the tool finds the smallest sample size and acceptance number that meet them.

![Plan design tab](docs/screenshots/en-design.png)

### Estimation: what is the true percent nonconforming?

From an inspection result such as "300 inspected, 0 nonconforming", the tool shows how high the true fraction nonconforming could be (Clopper-Pearson confidence limits). If you enter the lot size, it also shows the largest number of nonconforming items that may remain in the uninspected part of the lot.

Switch to "Sample size" to work the other way: from a goal such as "show 1 % nonconforming or less at 95 % confidence", the tool finds how many items to inspect and how many nonconforming items you may find. With no nonconforming items allowed, this is the success-run formula: 299 items for 1 % at 95 %.

![Estimation tab](docs/screenshots/en-est.png)

### How it works: which formulas does it use?

This tab explains, with worked examples, the formulas used on each tab (hypergeometric, binomial and Poisson distributions, probability of acceptance, nonconforming items shipped, AOQ, AOQL and ATI, the plan design search, and the Clopper-Pearson method) and how to read the AQL tables.

### Tips

- **Share the conditions**: The inputs are saved in the page address (URL). Send the address and the other person sees the same results. The `日本語` link at the top right keeps the same inputs
- **Read values from a chart**: Hover over a chart (or tap it on a phone) to see the values at that point
- **Export data**: On the OC curves tab, you can copy or save the curve data as CSV and save the chart as a PNG image

### Install as an app (works offline)

Add the page to your home screen or desktop to launch it like an app. After the first visit, it works without a network connection.

| Device | How |
|---|---|
| Android (Chrome) | Menu (⋮) → "Install app" or "Add to Home screen" |
| iPhone, iPad (Safari) | Share button → "Add to Home Screen" |
| Windows, Mac (Chrome / Edge) | Install button at the right end of the address bar |

When a new version is published, it is downloaded the next time you open the page. If the screen says to reopen the page, close it once and open it again.

## Calculation definitions

The formulas and the standards and sources they come from are on the "How it works" tab (source: [docs/explanation.en.md](docs/explanation.en.md)).

## Notes on use

- **The AQL does not guarantee the quality of a lot.** Lots worse than the AQL are also accepted with some probability. Check how often they are accepted on the Acceptance tab or the OC curve
- **The AQL tables are based on MIL-STD-105E** (US Department of Defense standard, 1989). The tables of the current JIS Z 9015-1:2006 (ISO 2859-1:1999) are copyrighted and cannot be reproduced without permission, so this tool uses MIL-STD-105E, whose tables can be published as they are. The tool differs from JIS Z 9015-1 (ISO 2859-1) in the reduced inspection plans and in the switching rules between normal, tightened and reduced inspection. For example, on reduced inspection MIL-STD-105E has plans with a gap between Ac and Re, which ISO 2859-1:1999 does not have. If you follow ISO 2859-1, check the plans against the text of the standard
- The tool does not apply the switching rules. Choose normal, tightened or reduced inspection yourself
- **Nonconforming items shipped** assume that rejected lots are not shipped
- Use the results as input when deciding on an inspection plan

## Verification

On every push, GitHub Actions runs `node tests/test.js` and checks the following (all 53 match).

- **Cumulative probabilities of the binomial, hypergeometric and Poisson distributions**: values computed with Python's scipy.stats (16 cases, relative difference within 10⁻⁹)
- **Clopper-Pearson confidence limits**: values from the scipy beta distribution (5 cases, relative difference within 10⁻⁷)
- **Plan design, lot probability of acceptance and required sample size**: values computed with scipy (19 cases)
- **AQL tables**: 8 known values from MIL-STD-105E (1989-05-10), and 5 checks against every cell of Tables I and II-A/B/C read from a copy of the original

The same run also checks the English version (11 checks): every Japanese string on the screen and in the scripts has a translation, the generated English page matches the Japanese page, no Japanese is left on the English page, and the placeholders ({0} and so on) match between the original and the translation.

To regenerate the reference values, run `python tests/make_reference.py` (scipy required). To see the list in a browser, open `tests/test.html`.

## For developers

The file layout, tests and publishing steps are in [docs/development.md](docs/development.md) (in Japanese).

## License

[MIT License](LICENSE)

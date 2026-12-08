# How the calculations work

This page shows which formulas each tab uses and what it computes. The tool covers **single sampling plans for inspection by attributes**. You take a sample of n items from a lot. If the sample contains c or fewer nonconforming items (or nonconformities), the lot is accepted. If it contains more, the lot is rejected.

## Symbols

| Symbol | Meaning |
|---|---|
| N | Lot size (number of items in the lot) |
| n | Sample size |
| c (Ac) | Acceptance number. The lot is accepted if the sample contains c or fewer nonconforming items |
| Re | Rejection number. The lot is rejected if the sample contains Re or more (in single sampling on normal inspection, Re = c + 1) |
| D | Number of nonconforming items in the lot |
| p | Fraction nonconforming of the lot (= D / N). When counting nonconformities, the number of nonconformities per item |
| X | Number of nonconforming items in the sample of n (a random variable) |
| Pa | Probability of acceptance = P(X ≤ c) |
| α | Producer's risk: the probability of rejecting a lot of good quality |
| β | Consumer's risk: the probability of accepting a lot of poor quality |

## Distribution of the number of nonconforming items in the sample

Every sampling calculation starts from how likely X is to take each value. The tool uses one of three distributions, depending on the lot and the sample.

### Hypergeometric distribution (exact, takes the lot size into account)

The probability that a sample of n items drawn without replacement from a lot of N items containing D nonconforming items contains exactly d nonconforming items:

```
P(X = d) = C(D, d) × C(N − D, n − d) / C(N, n)
```

C(a, b) is the number of ways to choose b items from a. The numerator counts the ways to choose d of the D nonconforming items and n − d of the N − D conforming items. The denominator counts the ways to choose n items from N.

### Binomial distribution (approximation for large lots)

When the lot is much larger than the sample, taking one item out barely changes the fraction nonconforming of the rest. Each item can then be treated as nonconforming independently with probability p.

```
P(X = d) = C(n, d) × p^d × (1 − p)^(n − d)
```

This formula is also used when the lot size is unknown, or when product comes from a continuing process so that items of the same quality continue beyond the lot.

### Poisson distribution (counting nonconformities)

When one item can have several nonconformities (scratches, defective solder joints, and so on), quality is expressed as nonconformities per 100 items. If p is the number of nonconformities per item, the number of nonconformities in n items follows a Poisson distribution with mean λ = n × p.

```
P(X = d) = e^(−λ) × λ^d / d!
```

### Probability of acceptance and automatic choice of distribution

For every distribution, the probability of acceptance is the sum of the probabilities of c or fewer.

```
Pa = P(X = 0) + P(X = 1) + … + P(X = c)
```

With "Auto" on the OC curves tab, the hypergeometric distribution is used when a lot size N is entered and n / N is greater than 0.1. Otherwise the binomial distribution is used. On the AQL plan tab, an AQL greater than 10 is treated as nonconformities per 100 items and the Poisson distribution is used.

**Example of the binomial approximation**: For N = 1000, 1 % nonconforming (D = 10), n = 80 and c = 2, the probability of acceptance is 96.08 % with the hypergeometric distribution and 95.34 % with the binomial distribution (n / N = 0.08). The smaller the lot, the more the sample lowers the fraction nonconforming of what remains, so the hypergeometric distribution gives a higher probability of acceptance.

## Acceptance tab

The number of nonconforming items in the lot, D, is treated as known, and the calculation uses the **hypergeometric distribution exactly**. When you enter a percent nonconforming, D = percent nonconforming × N is rounded to an integer.

| Output | Formula |
|---|---|
| Probability that the lot is accepted | Pa = Σ(d = 0 to c) P(X = d) |
| Number of nonconforming items in the sample (chart) | P(X = d). c or fewer is accept, c + 1 or more is reject |
| Mean number of nonconforming items | n × D / N |
| Probability of finding at least one nonconforming item | 1 − P(X = 0) |
| Nonconforming items left in an accepted lot (mean per lot) | Σ(d = 0 to c) (D − d) × P(X = d) ÷ Pa |
| Nonconforming items shipped in 100 lots (total) | 100 × Σ(d = 0 to c) (D − d) × P(X = d) |

The nonconforming items shipped assume that rejected lots are not shipped. In an accepted lot, the d nonconforming items found in the sample are removed and the remaining D − d are shipped as they are.

**Example (default inputs)**: N = 1000, 1 % nonconforming (D = 10), n = 80, c = 2

- Probability of acceptance Pa = 96.08 %
- Probability of finding at least one nonconforming item = 56.73 % (in a little over 40 % of lots, the sample contains no nonconforming items at all)
- An accepted lot still contains 9.30 nonconforming items on average, and 893 nonconforming items are shipped in 100 lots

The numbers show that acceptance sampling decides whether to accept a lot. It does not remove nonconforming items.

## AQL plan tab

The tool reads a single sampling plan (n, Ac, Re) from the MIL-STD-105E tables.

1. **Table I**: From the lot size N and the inspection level (usually II), find the sample size code letter (A to R)
2. **Tables II-A/B/C** (normal, tightened and reduced inspection): Read n, Ac and Re from the cell where the row of the code letter meets the column of the AQL
3. If the cell has an arrow, use the first plan (code letter) in the direction of the arrow, and take n from that row as well. The screen shows this as "Arrow → letter ○"
4. If the sample size in the table is equal to or larger than the lot size, use 100 % inspection

On reduced inspection, some plans have a gap between Ac and Re (for example Ac = 1, Re = 3). When the number of nonconforming items is above Ac and below Re, MIL-STD-105E accepts the lot and reinstates normal inspection from the next lot. The tool does not apply the switching rules between normal, tightened and reduced inspection (such as how many consecutive lots must be accepted).

The OC curve and the following values on the screen are computed from the plan (n, c) with the distributions above.

- **Probability that a lot exactly at the AQL is accepted**: Pa(p = AQL)
- The percent nonconforming at which the probability of acceptance is 95 %, 50 % and 10 % (the same as "Range of quality the plan can tell apart" below)

The AQL is the quality level at which most lots are accepted. It does not guarantee the quality of an individual lot. Lots worse than the AQL are also accepted with some probability.

## OC curves tab

### OC curve

The operating characteristic (OC) curve plots the fraction nonconforming of the lot p on the horizontal axis and the probability of acceptance Pa(p) on the vertical axis. The tool varies p in small steps from 0 and computes Pa with the formulas above. The hypergeometric distribution needs an integer number of nonconforming items p × N, so values between integers are joined by straight lines (linear interpolation).

### AOQ (average outgoing quality) and AOQL

AOQ is the average fraction nonconforming of shipped product when rejected lots are 100 % screened and nonconforming items found are replaced with conforming ones (rectifying inspection).

```
AOQ = Pa × p × (N − n) / N       (when N is entered)
AOQ = Pa × p                      (when N is not entered)
```

- Accepted lot: the n sampled items have been inspected and nonconforming items removed, and the remaining N − n items contain nonconforming items at the rate p
- Rejected lot: all items are screened, so no nonconforming items remain
- AOQ is small both when quality is good (small p) and when it is poor (most lots are screened), with a maximum in between. That maximum is the **AOQL** (average outgoing quality limit): whatever the incoming quality, the average outgoing quality is no worse than this. The tool finds it by searching finely around the highest point of the curve

**Example**: For N = 1000, n = 80, c = 2 (hypergeometric), the AOQL is 1.57 % (at a lot fraction nonconforming of 2.74 %).

### ATI (average total inspection)

Under the same rectifying assumption, ATI is the average number of items inspected per lot.

```
ATI = n + (1 − Pa) × (N − n)
```

An accepted lot needs only n items inspected and a rejected lot needs all N, so this is the expected value.

### Range of quality the plan can tell apart

The tool finds the percent nonconforming at which the probability of acceptance is exactly 95 %, 50 % and 10 % by bisection (Pa always decreases as p increases, so the search range can be halved at each step).

- Percent nonconforming at 95 %: better lots are accepted with a probability of 95 % or more (corresponds to producer's risk α = 5 %)
- Percent nonconforming at 50 %: the quality at which accept and reject are equally likely
- Percent nonconforming at 10 %: worse lots are accepted with a probability of 10 % or less (corresponds to consumer's risk β = 10 %; often called the LQ (limiting quality) or LTPD)

The narrower the gap between 95 % and 10 %, the more clearly the plan separates good lots from poor lots.

## Plan design tab

The tool searches for the plan (n, c) with the smallest sample size n that accepts lots of quality p₁ with a probability of at least 1 − α and accepts lots of quality p₂ with a probability of at most β.

```
Pa(p₁) ≥ 1 − α    and    Pa(p₂) ≤ β
```

The search works as follows.

1. Try c = 0, 1, 2, … in order
2. For each c, find the smallest n with Pa(p₂) ≤ β by bisection (Pa(p₂) always decreases as n increases)
3. If that n also satisfies Pa(p₁) ≥ 1 − α, that is the answer. If not, increase c by 1

Since a larger c needs a larger n, the first c that meets the conditions gives the smallest n. If you enter the lot size N, the hypergeometric distribution is used. Otherwise the binomial distribution is used.

**Example (default inputs)**: p₁ = 1 %, α = 5 %, p₂ = 5 %, β = 10 % (binomial)

| c | Smallest n with Pa(p₂) ≤ 10 % | Pa(p₁) at that n | Result |
|---|---|---|---|
| 0 | 45 | 63.6 % | Producer's risk too large |
| 1 | 77 | 82.0 % | Same |
| 2 | 105 | 91.1 % | Same |
| 3 | 132 | 95.6 % | Met → **n = 132, c = 3** |

### Comparison with the c = 0 plan

For a c = 0 plan (reject the lot if even one nonconforming item is found), the binomial distribution gives Pa = (1 − p)^n, so the required n can be computed directly.

```
n = log(β) / log(1 − p₂), rounded up
```

For p₂ = 5 % and β = 10 %, log(0.1) / log(0.95) = 44.9 → n = 45. The sample is smaller, but even a good lot at p₁ = 1 % is accepted with a probability of only 63.6 %, so more than one lot in three is rejected.

## Estimation tab

When x nonconforming items are found in n inspected items, the tool estimates the range in which the fraction nonconforming of the lot (or process) lies. It uses the **Clopper-Pearson method (exact method)**, based on the binomial distribution. Because it uses no approximation, the confidence level is not undershot even when x = 0 or n is small.

With confidence level 1 − a (a = 0.05 for 95 %):

```
Two-sided lower limit = B⁻¹(a/2;  x,  n − x + 1)          (0 when x = 0)
Two-sided upper limit = B⁻¹(1 − a/2;  x + 1,  n − x)       (1 when x = n)
One-sided upper limit = B⁻¹(1 − a;  x + 1,  n − x)
```

B⁻¹(q; a, b) is the quantile of the beta distribution (the value at which the cumulative probability is q). The two-sided interval says the fraction nonconforming lies in this range. The one-sided upper limit says the fraction nonconforming is no worse than this. For quality assurance, the one-sided upper limit is the usual choice.

### When no nonconforming items are found

For x = 0, the one-sided upper limit simplifies to:

```
One-sided upper limit = 1 − (1 − confidence level)^(1/n)
```

For n = 300 and 95 % confidence, 1 − 0.05^(1/300) = 0.994 %. At 95 %, this is close to 3 / n (1 % in this example), which is known as the rule of three. From "300 inspected, 0 nonconforming" you can conclude that the fraction nonconforming is below 1 %, but not that there are no nonconforming items.

### Upper limit on the number of nonconforming items in the lot

If you enter the lot size N, the tool uses the hypergeometric distribution to find an upper limit on the number of nonconforming items in the whole lot.

```
largest D with P(X ≤ x | D) ≥ 1 − confidence level
```

If the lot contained D nonconforming items and the probability of finding x or fewer in the sample were less than 1 − confidence level, a lot with that many nonconforming items is very unlikely. For example, if 300 of N = 2000 items are inspected and none is nonconforming, the lot contains 18 or fewer nonconforming items at 95 % confidence.

### Required sample size (reverse calculation)

When you switch to "Sample size", the tool reverses the estimate above and finds the smallest n such that **if x or fewer nonconforming items are found in n inspected items, the fraction nonconforming can be shown to be p_u or less**.

```
one-sided upper limit ≤ p_u   ⇔   smallest n with P(X ≤ x | n, p_u) ≤ 1 − confidence level
```

P(X ≤ x | n, p_u) is the binomial cumulative probability. It decreases as n increases, so the smallest n is found by bisection.

When no nonconforming items are allowed (x = 0), solving the formula gives:

```
n = ln(1 − confidence level) / ln(1 − p_u)    (rounded up)
```

This is the same formula as the success-run (zero-failure test) formula in reliability engineering, with reliability R = 1 − p_u and confidence C = confidence level. Example: for p_u = 1 % and 95 % confidence, ln 0.05 / ln 0.99 = 298.1 → **299 items**. Allowing one nonconforming item requires 473.

If you enter the lot size N, the tool uses the hypergeometric distribution and finds the smallest n that shows the lot contains floor(p_u × N) or fewer nonconforming items (the reverse of "Upper limit on the number of nonconforming items in the lot" above). Example: for N = 1000, p_u = 1 %, 95 % confidence and x = 0, the result is 238 items, which shows the lot contains 10 or fewer nonconforming items.

Allowing more nonconforming items increases the sample size. In return, when the process is much better than p_u, a single chance nonconforming item is less likely to make the result "cannot be shown".

## Numerical methods

- Combinations and probabilities can become extremely large or small, so everything is computed with logarithms. log C(a, b) uses the log-gamma function (Lanczos approximation), and probabilities are summed in a way that avoids exponent overflow (log-sum-exp). This works even for n in the tens of thousands
- The cumulative beta distribution (regularized incomplete beta function) is computed by continued fraction expansion, and quantiles are found by bisection
- The results are checked by tests against values computed with scipy

## About the standards

- The AQL tables are Tables I and II-A/B/C of MIL-STD-105E (1989-05-10) (DTIC ADA284013, unlimited distribution)
- The tables of the current JIS Z 9015-1:2006 (ISO 2859-1:1999) are copyrighted and cannot be reproduced without permission. Because this tool publishes its source code and tables, it uses MIL-STD-105E, whose tables can be reproduced as they are
- The reduced inspection plans and the switching rules differ from JIS Z 9015-1 (ISO 2859-1). If you use the normal and tightened inspection tables as those of the current ISO 2859-1, check them against the text of the standard

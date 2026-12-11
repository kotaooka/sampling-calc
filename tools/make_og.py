import math
from qcw_og import EN, K, SOFT, render

OUT = "og.png"
NAME = ["抜取検査計算機"]
SUBTITLE = ["ロットの合格確率・AQL方式・OC曲線を", "計算し、抜取方式を比べる"]
CHIPS = [["合格確率", "AQL表", "OC曲線"], ["逆設計", "不良率の区間推定"]]
FIG_W = 360
if EN:
    OUT = "og-en.png"
    NAME = ["Acceptance", "Sampling", "Calculator"]
    SUBTITLE = ["Probability of acceptance, AQL plans", "and OC curves to compare plans"]
    CHIPS = [["Pa", "AQL tables", "OC curves"], ["Plan design", "Confidence limits"]]


def figure(d, font):
    x0, top, base, pmax = 0, 40, 340, 0.12
    lf = font("Regular", 21)
    d.text((x0 * K, (top - 14) * K), "Pa" if EN else "合格確率", font=lf, fill=SOFT, anchor="lb")
    d.line([(x0 * K, top * K), (x0 * K, base * K)], fill=(255, 255, 255, 150), width=2 * K)
    d.line([(x0 * K, base * K), (FIG_W * K, base * K)], fill=(255, 255, 255, 150), width=2 * K)
    d.text(((FIG_W / 2) * K, (base + 22) * K), "Fraction nonconforming p" if EN else "不良率p", font=lf, fill=SOFT, anchor="mt")

    def pa(p, n, c):
        return sum(math.comb(n, k) * p ** k * (1 - p) ** (n - k) for k in range(c + 1))

    for (n, c), fill, w in (((50, 1), (255, 255, 255, 140), 4), ((125, 3), (255, 255, 255), 5)):
        pts = [(x * K, (base - (base - top) * pa(pmax * (x - x0) / (FIG_W - x0), n, c)) * K) for x in range(x0, FIG_W + 1, 2)]
        d.line(pts, fill=fill, width=w * K, joint="curve")


render(OUT, NAME, SUBTITLE, CHIPS, figure)

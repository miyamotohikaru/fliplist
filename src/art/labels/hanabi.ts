import type { LabelArt } from "./types";
import type { PixelGfx } from "../gfx";

// おえかき花火シミュレーター — 描いた絵が、そのまま夜空の花火になる。
// ペンやスタンプで描いて、星の種類（菊・牡丹・冠・柳…）を選んで、うちあげる。
//
// 図の骨組み: 実物（OGの絵）どおり、夜空に花火がならぶ。
//   まんなかは「描いた絵の花火」＝ハートの形に並んだ星（型物）。左に金の菊、右に青い牡丹。
//   そのすきまに、緑・紫の小さな牡丹、ピンク・緑の小さな菊、題字の右下にも金の小さな菊。
//   千輪（小さな花がぱらぱら）も散らして、スターマインのように豪華にする
//   （2026-12-12 ユーザー「花火の量もっと増やして豪華にしてほしい」）。
//   題字は Yusei Magic（OFL・マーカーで描いたような字）を焼いたもの。「おえかき」は1字ずつ花火の色、
//   「花火」は生成り。「シミュレーター」は もようがえ と同じ手描きの細いカタカナ。
//
// 動くもの（1周3秒・6コマ、0.5秒ずつ。ゆったり）:
//   0コマ目（止まっているときの絵）は、全部の花火が開いた夜空。
//   そこから1発ずつ段をずらして「暗く垂れる → 玉がのぼる → 小さく開く → 開く」をくり返す。
//   どのコマでも、どこかで花火が開いている。千輪はコマごとに咲く場所が変わる。

const SKY = "#0c1030";
const SKY_L = "#141a48";
const NIGHT = "#070918";
const CREAM = "#fff4dc";
const INK = "#05061a";
const GOLD = "#ffcf4a";
const GOLD_D = "#a8762a";
const PINK = "#ff7ab8";
const PINK_D = "#a04a78";
const BLUE = "#6ec8ff";
const BLUE_D = "#3a6aa8";
const GREEN = "#8ee86a";
const GREEN_D = "#4a8a3a";
const PURPLE = "#c49aff";
const PURPLE_D = "#6a4aa8";

const C_GOLD = { tip: "#fff2b8", body: GOLD, dim: GOLD_D };
const C_BLUE = { tip: "#d8f0ff", body: BLUE, dim: BLUE_D };
const C_GREEN = { tip: "#e4ffd0", body: GREEN, dim: GREEN_D };
const C_PURPLE = { tip: "#f0e4ff", body: PURPLE, dim: PURPLE_D };
const C_PINK = { tip: "#ffd8ec", body: PINK, dim: PINK_D };

// ── 題字（Yusei Magic を焼いたもの）────────────────────────
const T_OEKAKI = [
  ".......................................##...##.......#....",
  "...#..#...###.........#.........##....#########..##..#..##",
  "#####.##.....####....##..##..#######...##...##...##..#..#.",
  "..##..##..#######....######......#................#..#..#.",
  ".######........#....##.##.#..#######....##.#..#...####.##.",
  "####..##......#.....##.##.#......##...###..###......##....",
  "#.##..##....####....#..##.##.#...##...###..#.......##.#...",
  "#.##..#....##.##...##..##....#.........##..#......##...##.",
  "###..##...##...##..#..##.....######....##..#..#..##.....##",
  "........................................#.................",
];
/** 1字ずつの色（お・え・か・き・花・火）。cut は字の右はし */
const OEKAKI_CUTS = [8, 17, 28, 36, 47, 58];
const OEKAKI_COLORS = [PINK, GOLD, BLUE, "#8ee86a", CREAM, CREAM];

// 「シミュレーター」（もようがえと同じ手描きの細いカタカナ）
const T_SIM = [
  "##.....###........##..........##.......",
  ".#..#....##.......##.........#####.....",
  "....#.......####..##.........#..##.....",
  "##.##..###.....#..##..#.####.##.##.####",
  ".#.#.....##....#..##.##.####...##..####",
  "..##...........#..####........##.......",
  ".##...####..#####.###........##........",
  "##......###.#####.##.........#.........",
];

function outline(g: PixelGfx, x: number, y: number, rows: readonly string[]) {
  for (const [dx, dy] of [
    [-1, -1],
    [0, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [0, 1],
    [1, 1],
  ])
    g.blit(x + dx, y + dy, rows, { "#": INK });
}

function titles(g: PixelGfx) {
  outline(g, 3, 21, T_OEKAKI);
  let from = 0;
  OEKAKI_CUTS.forEach((cut, i) => {
    const part = T_OEKAKI.map((r) => ".".repeat(from) + r.slice(from, cut));
    g.blit(3, 21, part, { "#": OEKAKI_COLORS[i] });
    from = cut;
  });
  outline(g, 3, 31, T_SIM);
  g.blit(3, 31, T_SIM, { "#": CREAM });
}

// ── 花火 ────────────────────────────────────────────────
/** 花火の段: O=開いた F=暗く垂れる S=開きかけ（小さい） R=玉がのぼる（高い） r=玉がのぼる（低い） -=なし */
type Phase = "O" | "F" | "S" | "R" | "r" | "-";

/** 菊: 放射状の光の筋（尾を引く）。fade=true で暗く垂れる */
function chrysanthemum(
  g: PixelGfx,
  cx: number,
  cy: number,
  r: number,
  fade: boolean,
  c: { tip: string; body: string; dim: string },
  rays = 12,
) {
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2 + 0.13;
    const droop = fade ? 1 : 0;
    for (let k = Math.min(3, r - 1); k <= r; k++) {
      const x = Math.round(cx + Math.cos(a) * k);
      const y = Math.round(cy + Math.sin(a) * k) + (k >= r - 1 ? droop : 0);
      const tip = k >= r - 1;
      if (fade && !tip) continue;
      g.px(x, y, fade ? c.dim : tip ? c.tip : k > r / 2 ? c.body : c.dim);
    }
  }
  if (!fade) g.px(cx, cy, c.tip);
}

/** 牡丹: 尾を引かない、丸く並んだ星（内がわにもうひと回り） */
function peony(
  g: PixelGfx,
  cx: number,
  cy: number,
  r: number,
  fade: boolean,
  c: { tip: string; body: string; dim: string },
) {
  const N = Math.max(8, Math.round(r * 2.4));
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const x = Math.round(cx + Math.cos(a) * r);
    const y = Math.round(cy + Math.sin(a) * r) + (fade ? 1 : 0);
    g.px(x, y, fade ? c.dim : c.body);
  }
  if (!fade && r >= 4) {
    const n = Math.round(r * 1.2);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.4;
      g.px(Math.round(cx + Math.cos(a) * (r - 3)), Math.round(cy + Math.sin(a) * (r - 3)), c.tip);
    }
  }
  if (!fade) g.px(cx, cy, c.tip);
}

/** 描いた絵の花火（ハートの形に並んだ星）。s は大きさ */
function heart(g: PixelGfx, cx: number, cy: number, s: number, fade: boolean) {
  const N = 26;
  const seen = new Set<string>();
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    const hx = 16 * Math.sin(t) ** 3;
    const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    const x = Math.round(cx + hx * s);
    const y = Math.round(cy + hy * s) + (fade ? 1 : 0);
    const key = `${x},${y}`;
    if (seen.has(key)) continue;
    seen.add(key);
    g.px(x, y, fade ? PINK_D : i % 3 === 0 ? "#ffd8ec" : PINK);
  }
}

/** 小さな菊: 8方向にまっすぐ飛ぶ星 */
function star(g: PixelGfx, cx: number, cy: number, r: number, fade: boolean, c: { tip: string; body: string; dim: string }) {
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ]) {
    const n = dx && dy ? r - 1 : r; // ななめは1つ短く（丸く見えるように）
    for (let k = 2; k <= n; k++) {
      const tip = k === n;
      if (fade && !tip) continue;
      g.px(cx + dx * k, cy + dy * k + (fade ? 1 : 0), fade ? c.dim : tip ? c.tip : c.body);
    }
  }
  if (!fade) g.px(cx, cy, c.tip);
}

/** 千輪: 小さな花がぱらぱら咲く（5つの星） */
function senrin(g: PixelGfx, x: number, y: number, c: string) {
  g.px(x, y, "#ffffff");
  g.px(x - 1, y, c);
  g.px(x + 1, y, c);
  g.px(x, y - 1, c);
  g.px(x, y + 1, c);
}

/** のぼっていく玉（細い尾） */
function rise(g: PixelGfx, x: number, y: number) {
  g.px(x, y, "#fff2b8");
  g.px(x, y + 1, GOLD);
  g.px(x, y + 2, GOLD_D);
  g.px(x, y + 4, GOLD_D);
}

/** 1発ぶんを段に合わせて描く */
function shell(
  g: PixelGfx,
  phase: Phase,
  cx: number,
  cy: number,
  open: (s: number, fade: boolean) => void,
) {
  if (phase === "O") open(1, false);
  else if (phase === "F") open(1, true);
  else if (phase === "S") open(0.5, false);
  else if (phase === "R") rise(g, cx, cy + 1);
  else if (phase === "r") rise(g, cx, cy + 7);
}

// ── 発行元の印 ──────────────────────────────────────────
const MARK = ["#...#", ".###.", "#####", "#o#o#", ".#o#."];
function mark(g: PixelGfx, body: string, eye: string) {
  g.blit(61, 33, MARK, { "#": body, o: eye });
}

export const art: LabelArt = {
  slug: "hanabi",
  swatch: [SKY, PINK, GOLD, BLUE, GREEN],
  draw: (g, t) => {
    const k = Math.floor(t * 6) % 6;

    // ── 夜空 ─────────────────────────────────────────────
    g.rect(0, 0, 68, 40, SKY);
    g.rect(0, 0, 68, 6, SKY_L);
    g.rect(0, 6, 68, 2, SKY_L, "half");
    g.rect(0, 20, 68, 20, NIGHT);
    // 小さな星
    for (const [x, y] of [
      [3, 2],
      [24, 1],
      [45, 3],
      [64, 1],
      [21, 16],
      [47, 17],
    ])
      g.px(x, y, "#8a90c0");

    // ── 花火（スターマイン。1発ずつ段をずらして、空がからにならないように）──
    // 段は 0〜5コマ目の順。0コマ目は全部ひらいた絵（止まっているときの絵）
    const P = (seq: string) => seq[k] as Phase;

    // 小さな花火（緑・紫の牡丹、ピンク・緑・金の小さな菊）
    shell(g, P("OFSOFS"), 22, 4, (s, f) => peony(g, 22, 4, Math.round(3 * s), f, C_GREEN));
    shell(g, P("OOF-SO"), 45, 4, (s, f) => peony(g, 45, 4, Math.round(3 * s), f, C_PURPLE));
    shell(g, P("OSOF-r"), 26, 15, (s, f) => star(g, 26, 15, Math.max(2, Math.round(4 * s)), f, C_PINK));
    shell(g, P("OF-SOO"), 46, 15, (s, f) => star(g, 46, 15, Math.max(2, Math.round(4 * s)), f, C_GREEN));
    // 題字の右下のすきまにも1発
    shell(g, P("O-SOF-"), 53, 34, (s, f) => star(g, 53, 34, Math.max(2, Math.round(4 * s)), f, C_GOLD));
    // 大きな3発（金の菊・ハート・青い牡丹）
    shell(g, P("OF-rSO"), 10, 9, (s, f) => chrysanthemum(g, 10, 9, Math.round(8 * s), f, C_GOLD, 14));
    shell(g, P("OFrRSO"), 34, 9, (s, f) => heart(g, 34, s < 1 ? 8 : 9, 0.42 * (s < 1 ? 0.5 : 1), f));
    shell(g, P("OOF-rS"), 56, 9, (s, f) => peony(g, 56, 9, Math.round(6 * s), f, C_BLUE));

    // 千輪（小さな花がぱらぱら。コマごとに場所が変わる）
    const SENRIN: [number, number, string][][] = [
      [[18, 1, PINK], [38, 17, GOLD], [64, 16, BLUE], [3, 18, PURPLE]],
      [[30, 2, GOLD], [5, 17, PURPLE], [52, 1, GREEN], [64, 2, PINK]],
      [[16, 17, BLUE], [38, 2, PINK], [63, 17, GOLD], [3, 2, GREEN]],
      [[3, 2, GREEN], [29, 1, PURPLE], [64, 15, PINK], [16, 3, GOLD]],
      [[19, 17, GOLD], [41, 1, BLUE], [65, 3, PINK], [59, 34, GREEN]],
      [[13, 1, BLUE], [37, 18, GREEN], [64, 17, PURPLE], [30, 1, PINK]],
    ];
    for (const [x, y, c] of SENRIN[k]) senrin(g, x, y, c);

    // ── 題字 ─────────────────────────────────────────────
    titles(g);

    // ── ふち ─────────────────────────────────────────────
    g.frame(0, 0, 68, 40, INK);
    mark(g, CREAM, INK);
  },
};

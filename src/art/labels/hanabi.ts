import type { LabelArt } from "./types";
import type { PixelGfx } from "../gfx";

// おえかき花火シミュレーター — 描いた絵が、そのまま夜空の花火になる。
// ペンやスタンプで描いて、星の種類（菊・牡丹・冠・柳…）を選んで、うちあげる。
//
// 図の骨組み: 実物（OGの絵）どおり、夜空に花火がならぶ。
//   まんなかは「描いた絵の花火」＝ハートの形に並んだ星（型物）。左に金の菊、右に青い牡丹。
//   題字は Yusei Magic（OFL・マーカーで描いたような字）を焼いたもの。「おえかき」は1字ずつ花火の色、
//   「花火」は生成り。「シミュレーター」は もようがえ と同じ手描きの細いカタカナ。
//
// 動くもの（1周3秒・6コマ、0.5秒ずつ。ゆったり）:
//   0コマ目（止まっているときの絵）は、3つの花火が開いた夜空。
//   1コマ目で星が暗くなって垂れる → 2・3コマ目で次の玉がのぼる → 4コマ目で小さく開く
//   → 5コマ目でハートの花火が開く → 0コマ目で左右の花火もそろう。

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
/** 菊: 放射状の光の筋（尾を引く）。fade=true で暗く垂れる */
function chrysanthemum(g: PixelGfx, cx: number, cy: number, r: number, fade: boolean) {
  const RAYS = 12;
  for (let i = 0; i < RAYS; i++) {
    const a = (i / RAYS) * Math.PI * 2 + 0.13;
    const droop = fade ? 1 : 0;
    for (let k = 3; k <= r; k++) {
      const x = Math.round(cx + Math.cos(a) * k);
      const y = Math.round(cy + Math.sin(a) * k) + (k >= r - 1 ? droop : 0);
      const tip = k >= r - 1;
      if (fade && !tip) continue;
      g.px(x, y, fade ? GOLD_D : tip ? "#fff2b8" : k > r / 2 ? GOLD : GOLD_D);
    }
  }
  if (!fade) g.px(cx, cy, "#fff2b8");
}

/** 牡丹: 尾を引かない、丸く並んだ星 */
function peony(g: PixelGfx, cx: number, cy: number, r: number, fade: boolean) {
  const N = 14;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const x = Math.round(cx + Math.cos(a) * r);
    const y = Math.round(cy + Math.sin(a) * r) + (fade ? 1 : 0);
    g.px(x, y, fade ? BLUE_D : BLUE);
  }
  if (!fade)
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.4;
      g.px(Math.round(cx + Math.cos(a) * (r - 3)), Math.round(cy + Math.sin(a) * (r - 3)), "#d8f0ff");
    }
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

/** のぼっていく玉（細い尾） */
function rise(g: PixelGfx, x: number, y: number) {
  g.px(x, y, "#fff2b8");
  g.px(x, y + 1, GOLD);
  g.px(x, y + 2, GOLD_D);
  g.px(x, y + 4, GOLD_D);
}

// ── 発行元の印 ──────────────────────────────────────────
const MARK = ["#...#", ".###.", "#####", "#o#o#", ".#o#."];
function mark(g: PixelGfx, body: string, eye: string) {
  g.blit(61, 33, MARK, { "#": body, o: eye });
}

export const art: LabelArt = {
  slug: "hanabi",
  swatch: [SKY, PINK, GOLD, BLUE, CREAM],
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

    // ── 花火 ─────────────────────────────────────────────
    const HX = 34;
    const HY = 9;
    if (k === 0 || k === 1) {
      const fade = k === 1;
      chrysanthemum(g, 11, 9, 7, fade);
      peony(g, 56, 8, 6, fade);
      heart(g, HX, HY, 0.42, fade);
    }
    if (k === 2) rise(g, HX, 16);
    if (k === 3) rise(g, HX, 9);
    if (k === 4) heart(g, HX, HY - 1, 0.2, false);
    if (k === 5) heart(g, HX, HY, 0.42, false);

    // ── 題字 ─────────────────────────────────────────────
    titles(g);

    // ── ふち ─────────────────────────────────────────────
    g.frame(0, 0, 68, 40, INK);
    mark(g, CREAM, INK);
  },
};

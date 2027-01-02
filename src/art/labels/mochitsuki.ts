import type { LabelArt } from "./types";
import type { PixelGfx } from "../gfx";
import { drawKosukumaSmall } from "../kosukuma";

// ふたりでもちつき — 友達とも、知らない人とも、息を合わせて餅をつく。
// つく人（青・杵）と こねる人（赤・しゃもじ）に分かれ、自分の丸の数だけ続けてタップ。
// つぶが 0 になったら ふたりで しあげ。はやく できるほど 上の段になる。
//
// 図の骨組み: 実物（OGの絵）どおり、夕焼けの空と 板べいの前の 土の広場。
//   左に 青いはっぴ＋白いはちまきの こすくまくん（杵の係）、
//   右に 赤いはっぴ＋紅白のはちまきの こすくまくん（しゃもじの係）。
//   ふたりの前に 木の臼と 白い餅。左の くまが 杵を ふりあげている。
//   こすくまくんは kosukuma.ts の小さい版をそのまま置く（手で描き直さない）。
//   足したのは 服と持ち物だけ: はっぴは 同じ公式の字形を 体の段だけ切り取って色を替えて重ね、
//   はちまきは 額の2段だけ同じように色を替えたもの。
//   題字は Zen Antique Soft（OFL）を下敷きに、7px幅では焼いた字が つぶれるので 手で組んだ。
//   OG の題字どおり、クリーム色の字に こげ茶のふち。OG は左に2行だが、
//   68x40 では ふたり＋臼で横幅を使い切るので、1行にして上に置いた。
//
// 動くもの（1周3秒・6コマ、0.5秒ずつ）:
//   0 杵を ふりあげた（止まったときの絵） → 1 ぺったん（餅が つぶれて 白い点が はじける） →
//   2 杵を上げる間に しゃもじで 餅を返す → 3 また ふりあげる → 4 ぺったん → 5 返す。
//   餅の湯気が ゆらゆら のぼる。

const SKY_T = "#eea48e";
const SKY_M = "#f6bf9c";
const SKY_B = "#f9d9b0";
const ROOF = "#5a4648";
const FENCE = "#8a6446";
const FENCE_D = "#6a4a34";
const EARTH = "#c98f5a";
const EARTH_D = "#b37a48";
const EARTH_L = "#d9a46c";
const USU = "#9a6236";
const USU_D = "#6a3e20";
const USU_L = "#b87a46";
const MOCHI = "#fffaf0";
const MOCHI_D = "#e6dccb";
const KINE = "#e9cb96";
const KINE_D = "#b88c58";
const SHAMOJI = "#efd2a0";
const BLUE = "#2f5fae";
const RED = "#d2382e";
const WHITE = "#ffffff";
const CREAM = "#fff3d6";
const INK = "#3a2414";
const STEAM = "#fff8ee";

// ── 題字（Zen Antique Soft を下敷きに手で組んだもの）──────────────
const G_FU = [
  "..##...",
  "...##..",
  "..##...",
  "..#....",
  "...#...",
  "....#..",
  ".#..##.",
  "#..#..#",
  "#.##..#",
];
const G_TA = [
  "..#.....",
  "######..",
  "..#.....",
  ".#..###.",
  ".#......",
  ".#......",
  "#...#...",
  "#...#...",
  "#....###",
];
const G_RI = [
  "#...#.",
  "#...##",
  "#...##",
  "#.#.##",
  "##..##",
  "#...#.",
  "...##.",
  "..##..",
  ".##...",
];
const G_DE = [
  ".....#.#",
  "####.#.#",
  "..#.....",
  ".#......",
  "#.......",
  "#.......",
  "#.......",
  ".##.....",
  "...####.",
];
const G_MO = [
  "...#...",
  "######.",
  "..#....",
  "######.",
  "..#....",
  ".##...#",
  ".#....#",
  ".#...##",
  "..###..",
];
const G_CHI = [
  "..#....",
  "######.",
  ".#.....",
  ".#.....",
  ".####..",
  "##...#.",
  ".....#.",
  "....#..",
  ".###...",
];
const G_TSU = [
  "..####.",
  "##....#",
  "......#",
  "......#",
  "......#",
  ".....#.",
  "....#..",
  "..##...",
  "##.....",
];
const G_KI = [
  "..#....",
  "#####..",
  "...#...",
  "######.",
  "....#..",
  ".####..",
  "#......",
  "#......",
  ".#####.",
];

/** 字を1字ぶんの隙間をあけて横に並べる */
function join(glyphs: readonly (readonly string[])[]): string[] {
  const h = Math.max(...glyphs.map((g) => g.length));
  const rows: string[] = [];
  for (let y = 0; y < h; y++) rows.push(glyphs.map((g) => g[y] ?? ".".repeat(g[0].length)).join("."));
  return rows;
}
const T_TITLE = join([G_FU, G_TA, G_RI, G_DE, G_MO, G_CHI, G_TSU, G_KI]);

/** クリームの字に こげ茶のふち（8方向）、右下に1段 影 */
function title(g: PixelGfx, x: number, y: number, rows: readonly string[]) {
  g.blit(x + 1, y + 2, rows, { "#": "#b0705a" });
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
  g.blit(x, y, rows, { "#": CREAM });
}

// ── こすくまくん（公式の字形そのまま）＋ はっぴ・はちまき ───────────
// はっぴ: 同じ字形を 体の段（16段目から下）だけ切り取り、中の色を替えて重ねる。
// はちまき: 額の2段（6・7段目）だけ同じように色を替え、よりの点を打つ。
function kuma(g: PixelGfx, x: number, y: number, happi: string, rope: string, twist: string) {
  drawKosukumaSmall(g, x, y);
  g.clip(x, y + 16, 20, 10);
  drawKosukumaSmall(g, x, y, { fill: happi, noMole: true });
  g.unclip();
  // えり（白いV）
  for (const [cx, cy] of [
    [6, 16],
    [7, 17],
    [8, 18],
    [13, 16],
    [12, 17],
    [11, 18],
  ])
    g.px(x + cx, y + cy, WHITE);
  // すその白い帯
  g.hline(x + 3, y + 23, 14, WHITE);
  // はちまき
  g.clip(x, y + 6, 20, 2);
  drawKosukumaSmall(g, x, y, { fill: rope });
  g.unclip();
  for (let i = 4; i <= 15; i += 3) {
    g.px(x + i, y + 6, twist);
    g.px(x + i + 1, y + 7, twist);
  }
}

// ── 臼と餅 ───────────────────────────────────────────────
// 臼は 上と下が広く、胴が少し くびれた 木の臼。段ごとの幅で組む。
const USU_W = [25, 25, 23, 22, 22, 23, 24, 25];
function usu(g: PixelGfx, squash: boolean) {
  const cx = 33;
  // 胴（31〜38段）
  USU_W.forEach((w, i) => {
    const x0 = cx - (w >> 1);
    const y = 31 + i;
    g.hline(x0, y, w, USU);
    g.px(x0, y, INK);
    g.px(x0 + w - 1, y, INK);
    g.px(x0 + 1, y, USU_L);
  });
  for (const gx of [26, 29, 32, 36, 39]) g.vline(gx, 33, 6, USU_D);
  g.vline(34, 33, 5, USU_L);
  // ふち（上から見た口）
  g.ellipse(cx, 30, 13, 2, INK);
  g.ellipse(cx, 30, 12, 1, USU_L);
  g.hline(cx - 10, 30, 21, USU_D);
  // 餅（つぶれると 横に広く 低くなる）
  if (squash) {
    g.clip(0, 0, 68, 31);
    g.ellipse(cx, 30, 11, 3, INK);
    g.ellipse(cx, 30, 10, 2, MOCHI);
    g.unclip();
    g.hline(cx - 9, 30, 19, MOCHI_D);
  } else {
    g.clip(0, 0, 68, 31);
    g.ellipse(cx, 30, 9, 5, INK);
    g.ellipse(cx, 30, 8, 4, MOCHI);
    g.unclip();
    g.hline(cx - 7, 30, 15, MOCHI_D);
    g.hline(cx - 4, 27, 2, WHITE);
    g.px(cx - 2, 26, WHITE);
  }
}

// ── 杵（左のくまが持つ）────────────────────────────────────
// (hx,hy) くまの手。(x,y) 杵の頭の左上（11x6）。頭は 横に寝かせた 丸太、右端が切り口。
// 柄は ふつう頭の下のまんなかに、side のときは 頭の左のはしに つなぐ（ぺったんの時）
function kine(g: PixelGfx, hx: number, hy: number, x: number, y: number, side = false) {
  const mx = side ? x - 1 : x + 5;
  const my = side ? y + 3 : y + 6;
  g.line(hx - 1, hy, mx - 1, my, INK);
  g.line(hx + 1, hy, mx + 1, my, INK);
  g.line(hx, hy, mx, my, KINE);
  // 頭
  g.rect(x - 1, y - 1, 13, 8, INK);
  g.px(x - 1, y - 1, null);
  g.px(x - 1, y + 6, null);
  g.px(x + 11, y - 1, null);
  g.px(x + 11, y + 6, null);
  g.rect(x, y, 11, 6, KINE);
  g.hline(x, y, 8, "#f7e2bc");
  g.hline(x, y + 5, 11, KINE_D);
  // 右の切り口（年輪）
  g.vline(x + 8, y, 6, KINE_D);
  g.rect(x + 9, y, 2, 6, "#f3dcae");
  g.px(x + 9, y + 2, KINE_D);
  g.px(x + 9, y + 3, KINE_D);
}

// ── しゃもじ（右のくまが持つ）──────────────────────────────
// (hx,hy) くまの手。(x,y) へらの まんなか
function shamoji(g: PixelGfx, hx: number, hy: number, x: number, y: number) {
  g.line(hx, hy, x + 1, y + 2, INK);
  g.line(hx, hy - 1, x + 1, y + 1, SHAMOJI);
  g.ellipse(x, y, 2, 3, INK);
  g.ellipse(x, y, 1, 2, SHAMOJI);
  g.px(x - 1, y - 1, "#fbe8c6");
}

// ── 発行元の印 ──────────────────────────────────────────
const MARK = ["#...#", ".###.", "#####", "#o#o#", ".#o#."];
function mark(g: PixelGfx, body: string, eye: string) {
  g.blit(61, 33, MARK, { "#": body, o: eye });
}

export const art: LabelArt = {
  slug: "mochitsuki",
  swatch: [SKY_M, BLUE, RED, MOCHI, USU],
  draw: (g, t) => {
    // 1周3秒・6コマ（0.5秒ずつ）。0・3=ふりあげ 1・4=ぺったん 2・5=しゃもじで返す
    const k = Math.floor(t * 6) % 6;
    const p = k % 3;
    const hit = p === 1;

    // ── 夕焼けの空・板べい・土の広場 ──────────────────────────
    g.rect(0, 0, 68, 8, SKY_T);
    g.rect(0, 8, 68, 7, SKY_M);
    g.rect(0, 15, 68, 5, SKY_B);
    g.rect(0, 14, 68, 1, SKY_B, "half");
    g.rect(0, 7, 68, 1, SKY_M, "half");
    // 遠くの屋根
    g.poly(
      [
        [0, 19],
        [6, 16],
        [14, 16],
        [19, 19],
      ],
      ROOF,
    );
    g.poly(
      [
        [46, 19],
        [52, 15],
        [62, 15],
        [68, 19],
      ],
      ROOF,
    );
    // 板べい
    g.rect(0, 19, 68, 7, FENCE);
    for (let fx = 2; fx < 68; fx += 4) g.vline(fx, 19, 7, FENCE_D);
    g.hline(0, 19, 68, FENCE_D);
    // 土
    g.rect(0, 26, 68, 14, EARTH);
    g.hline(0, 26, 68, EARTH_D);
    g.rect(0, 35, 68, 5, EARTH_L, "quarter");
    for (const [ex, ey] of [
      [3, 30],
      [49, 28],
      [12, 37],
      [57, 31],
    ])
      g.hline(ex, ey, 2, EARTH_D);

    // ── ふたりの こすくまくん ─────────────────────────────────
    // 姿は kosukuma.ts が正解。動かすのは位置だけ（ぺったんで 1ドット沈む）
    kuma(g, 4, 13 + (hit ? 1 : 0), BLUE, WHITE, BLUE);
    kuma(g, 43, 13, RED, WHITE, RED);

    // ── 臼・杵・しゃもじ ─────────────────────────────────────
    usu(g, hit);
    if (!hit) {
      // 湯気（ゆらゆら のぼる）
      const sw = k % 2;
      g.px(31 + sw, 24, STEAM);
      g.px(30 - sw, 22, STEAM);
      g.px(35 - sw, 23, STEAM);
      g.px(36 + sw, 21, STEAM);
    }
    if (hit) {
      // ぺったん: 杵の頭が餅の上。左右に はじける線
      kine(g, 21, 31, 28, 21, true);
      g.px(24, 27, WHITE);
      g.px(25, 26, WHITE);
      g.px(42, 27, WHITE);
      g.px(41, 26, WHITE);
      shamoji(g, 45, 30, 41, 21);
    } else if (p === 2) {
      // 杵を上げる途中、しゃもじで 餅を返す
      kine(g, 21, 31, 27, 16);
      shamoji(g, 45, 30, 37, 26);
    } else {
      // ふりあげた
      kine(g, 21, 31, 27, 13);
      shamoji(g, 45, 30, 41, 21);
    }

    // ── 題字 ─────────────────────────────────────────────
    title(g, 2, 2, T_TITLE);

    // ── ふち ─────────────────────────────────────────────
    g.frame(0, 0, 68, 40, INK);
    mark(g, CREAM, INK);
  },
};

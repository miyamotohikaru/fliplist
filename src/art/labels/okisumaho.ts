import type { LabelArt } from "./types";
import type { PixelGfx } from "../gfx";
import { drawKosukumaSmall, KUMA } from "../kosukuma";

// スマホを置くゲーム — スマホを置いた時間だけ、森の動物が集まってくる。
// 動かしたり さわったりすると、みんな にげちゃう。24時間まで置ける。
//
// 図の骨組み: 実物（OGの絵）どおり、森の中の明るい草地を上から見る。
//   まんなかに、伏せて置いたスマホ。そのまわりに、うさぎ・はりねずみ・きつね・かえるが集まってくる。
//   右には こすくまくん。公式の立ち姿（kosukuma.ts の小さい版。接待オセロと同じ）をそのまま置く
//   （手で描き直さない）。みんな来ると、頭に ちょうちょ が とまる。
//   題字は RocknRoll One（OFL）を焼いたもの。「スマホを」を左上、「置くゲーム」を左下に分けて置く。
//   「置」だけは縮めると黒い塊になるので、手で組んだ。白い字に焦げ茶のふち。
//
// 動くもの（1周3秒・4コマ。ゆったり。2026-11-25 ユーザー「最近のカセット動きが激しい」）:
//   0.75秒ごとに、動物が1ぴきずつ やってくる。
//   0コマ目（止まっているときの絵）は、みんな集まって ちょうちょ も とまった絵。

const GRASS = "#8fd04e";
const GRASS_L = "#a6dc62";
const GRASS_D = "#72b83c";
const LEAF = "#4fae3a";
const LEAF_L = "#74c84a";
const LEAF_D = "#3a8c2e";
const TRUNK = "#8a5a34";
const INK = "#4a2c18";
const WHITE = "#ffffff";

// ── 題字（RocknRoll One を焼いたもの）──────────────────────
const T_SUMAHO = [
  "..........................##.........#....",
  ".#######...#########......##......#######.",
  ".....###...#########..#########....##.....",
  ".....##..........##.......##.......####..#",
  "....##.......#...##.......##......###.###.",
  "....##.......##.##.....##.##.##..##..###..",
  "..###.##......###.....##..##.##..#..##.#..",
  ".##....##......##.........#..#.....##.....",
  "##.....##......##........##........######.",
  ".......................................##.",
];
// 「置」は手で組んだもの。「くゲーム」は焼いたもの
const T_OKU = [
  "###########",
  "#..#...#..#",
  "###########",
  ".....#.....",
  "###########",
  ".#..######.",
  ".#..#....#.",
  ".#..######.",
  ".#..#....#.",
  ".#..######.",
  ".##########",
];
const T_GAME = [
  "....##......##...###................#....",
  "...##.......##...##................##....",
  ".###.......########................##....",
  "##.........#...##..................#.....",
  "##........#....##....#########....##..#..",
  ".##............#......##..........#...##.",
  "..###.........##..................#...##.",
  "...###.......##.................#########",
  ".....##......#..................####...##",
];

/** 白い字に焦げ茶のふち、右下に濃い草の影 */
function title(g: PixelGfx, x: number, y: number, rows: readonly string[]) {
  g.blit(x + 1, y + 2, rows, { "#": GRASS_D });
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
  g.blit(x, y, rows, { "#": WHITE });
}

// ── 動物（1ドットの濃いふちをつけて置く）────────────────────
// b 体 / w おなか / e 目 / n 鼻
const RABBIT = [".b.b.", ".b.b.", ".bbb.", "bebeb", "bbnbb", ".bwb.", "bbbbb"];
const RABBIT_PAL = { b: "#9a6a48", w: "#f6e6d0", e: "#2a1a10", n: "#f08aa0" };
const FOX = ["o...o..", "oo.oo..", "ooooo..", "eoooe.o", "wwnww.o", ".www.oo", ".oooooo"];
const FOX_PAL = { o: "#f0802c", w: "#fff4e6", e: "#2a1a10", n: "#2a1a10" };
const HEDGEHOG = ["..s.s..", ".sssss.", "ssssssf", "sssssfe", ".sssffn"];
const HH_PAL = { s: "#7a5434", f: "#f0d8b4", e: "#2a1a10", n: "#2a1a10" };
const FROG = [".g..g.", "gegge.", "gggggg", "gwwwwg", ".g..g."];
const FROG_PAL = { g: "#5cc046", w: "#d8f4a8", e: "#1a2a10" };
FROG[1] = "geggeg";

function put(g: PixelGfx, x: number, y: number, rows: readonly string[], pal: Record<string, string>) {
  const mask: Record<string, string> = {};
  for (const k of Object.keys(pal)) mask[k] = INK;
  for (const [dx, dy] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ])
    g.blit(x + dx, y + dy, rows, mask);
  g.blit(x, y, rows, pal);
}

/** 足もとの影 */
function shadow(g: PixelGfx, cx: number, y: number, rx: number) {
  g.ellipse(cx, y, rx, 1, "#00000026");
}

// ── 伏せて置いたスマホ ───────────────────────────────────
function phone(g: PixelGfx) {
  shadow(g, 29, 24, 7);
  g.rect(23, 17, 12, 7, INK);
  g.rect(24, 18, 10, 5, "#3a3f56");
  g.hline(24, 18, 10, "#5a6080");
  // カメラ
  g.rect(25, 19, 2, 2, "#1c1f2c");
  g.px(25, 19, "#8a90b0");
}

// ── 木 ─────────────────────────────────────────────────
function tree(g: PixelGfx, cx: number, cy: number, r: number) {
  g.rect(cx - 1, cy + r - 2, 3, 4, TRUNK);
  g.disc(cx, cy, r + 1, INK);
  g.disc(cx, cy, r, LEAF);
  g.disc(cx - 1, cy - 1, r - 2, LEAF_L);
  g.hline(cx - r + 2, cy + r - 1, r * 2 - 3, LEAF_D);
}

// ── 発行元の印 ──────────────────────────────────────────
const MARK = ["#...#", ".###.", "#####", "#o#o#", ".#o#."];
function mark(g: PixelGfx, body: string, eye: string) {
  g.blit(61, 33, MARK, { "#": body, o: eye });
}

export const art: LabelArt = {
  slug: "okisumaho",
  swatch: [GRASS, LEAF, KUMA.fill, "#f0802c", "#3a3f56"],
  draw: (g, t) => {
    const s = Math.floor(t * 4) % 4;
    const n = s === 0 ? 4 : s; // 来ている動物の数

    // ── 草地 ─────────────────────────────────────────────
    g.rect(0, 0, 68, 40, GRASS);
    g.ellipse(28, 20, 22, 7, GRASS_L);
    for (const [x, y] of [
      [6, 15],
      [44, 30],
      [19, 33],
      [40, 13],
      [10, 26],
      [52, 36],
    ]) {
      g.px(x, y, GRASS_D);
      g.px(x + 2, y, GRASS_D);
      g.px(x + 1, y - 1, GRASS_D);
    }
    // 花
    for (const [x, y, c] of [
      [8, 20, "#ffffff"],
      [42, 25, "#ffe14a"],
      [17, 13, "#ff9ac0"],
    ] as const)
      g.px(x, y, c);

    // ── 木（右上）────────────────────────────────────────
    tree(g, 62, 3, 7);

    // ── スマホ と 動物 ──────────────────────────────────
    phone(g);
    if (n >= 1) {
      shadow(g, 16, 21, 3);
      put(g, 14, 14, RABBIT, RABBIT_PAL);
    }
    if (n >= 2) {
      shadow(g, 41, 26, 4);
      put(g, 38, 21, HEDGEHOG, HH_PAL);
    }
    if (n >= 3) {
      shadow(g, 43, 20, 4);
      put(g, 40, 13, FOX, FOX_PAL);
    }
    if (n >= 4) {
      shadow(g, 9, 25, 3);
      put(g, 6, 20, FROG, FROG_PAL);
    }

    // ── こすくまくん ─────────────────────────────────────
    // 姿は kosukuma.ts が正解。ここでは置くだけ（目も口も足さない）
    shadow(g, 56, 26, 8);
    drawKosukumaSmall(g, 46, 1);
    if (n >= 4) {
      // 頭に とまった ちょうちょ
      g.px(57, 1, "#ffffff");
      g.px(59, 1, "#ffffff");
      g.px(58, 2, INK);
      g.px(57, 2, "#ffe14a");
      g.px(59, 2, "#ffe14a");
    }

    // ── 題字 ─────────────────────────────────────────────
    title(g, 3, 2, T_SUMAHO);
    title(g, 3, 27, T_OKU);
    title(g, 16, 29, T_GAME);

    // ── ふち ─────────────────────────────────────────────
    g.frame(0, 0, 68, 40, INK);
    mark(g, WHITE, INK);
  },
};

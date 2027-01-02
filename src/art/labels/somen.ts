import type { LabelArt } from "./types";
import type { PixelGfx } from "../gfx";

// 流しそうめんスライダー — そうめんになって、箸をよけながら竹の樋をどこまでも流れる。
// 左右でよけ、上で跳び、下でもぐる。流れている麺をひろうと本数が増える（3D）。
//
// 図の骨組み: 実物（OGの絵）どおり、左に和紙、右に空の上の竹の樋。
//   左の和紙には、墨の題字「流し」「そうめん」（「し」の払いが右へ長く流れる）と、
//   その下に細い黒の「スライダー」（サイトの題字の色分けのとおり：墨の筆文字＋黒いゴシック）。
//   右は、雲の浮かぶ海の上を、みどりの竹の樋が奥へのびていき、遠くで左へ曲がる。
//   樋の手前に白いそうめんの束（桃色とみどりの色つきの麺が1本ずつ）。
//   右上から赤い箸が1膳下りてくる。まわりを紺の細い枠（OGの額縁）。
//   （OGにある水面の赤い輪は、小さいと「くちびる」に見えたので入れない。2027-01-02 親の指示）
//   「流し」「そうめん」は Yuji Syuku（OFL・筆文字）を焼いたものを下敷きに、
//   小さくて潰れた所（「流」のつくり・「め」の輪）を手で組み直した。
//   「スライダー」は 美咲ゴシック第2（ス・イ・ー）の字形を写し、無い ラ・ダ は同じ形で手で足した。
//
// 動くもの（1周3秒・6コマ、0.5秒ずつ。ゆったり）:
//   水のすじが いつも手前へ流れる。
//   0コマ目（止まっているときの絵）は、箸が上にいて、麺が流れてくるところ。
//   1・2コマ目で箸が下りてくる。3コマ目で箸が水をつき、白い しぶきが上がるが、麺は左へよけている。
//   4・5コマ目で箸が上へもどり、麺もまんなかへもどる。

const WASHI = "#f3ede0";
const WASHI_D = "#e2d9c4";
const WASH = "#cfe4e8"; // 和紙のすみの水色のにじみ
const INK = "#1a1a1a";
const NAVY = "#2e5b82";
const SKY = "#7fb2e0";
const SKY_L = "#a9cdee";
const SEA = "#3f78b0";
const SEA_L = "#5a92c6";
const CLOUD = "#ffffff";
const CLOUD_D = "#d6e6f4";
const BAMBOO = "#8bb45c";
const BAMBOO_L = "#c8dc8a";
const BAMBOO_D = "#5e8a3a";
const WATER = "#86c8bc";
const WATER_L = "#d4f0ea";
const WATER_D = "#5aa89c";
const NOODLE = "#ffffff";
const NOODLE_D = "#e6e0cc";
const PINK = "#ef8fa0";
const GREEN = "#7cc46a";
const CHOP = "#d2452c";
const CHOP_D = "#8e2a1a";

// ── 題字 ────────────────────────────────────────────────
// 「流」（Yuji Syuku を下敷きに手で組んだもの）
const T_RYU = [
  ".......##....",
  ".##.....#....",
  "..##.########",
  "........#....",
  "##.....#..##.",
  ".##..#######.",
  ".............",
  ".....#..#..#.",
  "..#..#..#..#.",
  "..#..#..#..#.",
  ".##.##..#..#.",
  "##..#...#..#.",
  "#..#.......##",
];
// 「し」。払いが右へ長く流れて、先は少し上へ はらうだけ（曲げると「っ」に見える）
const T_SHI = [
  "##..................",
  "##..................",
  "##..................",
  "##..................",
  "##..................",
  "##..................",
  "##..................",
  "##..................",
  "##..................",
  ".##.................",
  "..###..............#",
  "....###############.",
];
// 「そうめん」（Yuji Syuku を下敷きに手で組んだもの。1字ずつ）
const T_SO = [
  ".#####..",
  "....##..",
  "...##...",
  "..##....",
  "########",
  "...##...",
  "..##....",
  "..##....",
  "...###..",
  ".....##.",
];
const T_U = [
  "..###..",
  "....##.",
  ".......",
  ".####..",
  "##..##.",
  ".....##",
  ".....##",
  "....##.",
  "...##..",
  ".##....",
];
const T_ME = [
  "....#....",
  ".#..#....",
  ".#.#####.",
  "..##...##",
  ".##.....#",
  "##.#....#",
  "#..#....#",
  "#.#.....#",
  ".#.....#.",
  "....###..",
];
const T_N = [
  "...##....",
  "...##....",
  "..##.....",
  "..##.....",
  ".##.##...",
  ".###.##..",
  "##...##..",
  "##...##.#",
  "#.....###",
];
// 「スライダー」（美咲ゴシック第2 の字形。ラ・ダは同じ形で足した）
//   美咲ゴシック第2 Copyright(C) 2002-2021 Num Kadoma（改変・再配布自由）
const T_SLIDER: readonly (readonly string[])[] = [
  [".......", ".#####.", ".....#.", ".....#.", "....#..", "..##.#.", "##....#"], // ス
  [".#####.", ".......", "#######", "......#", ".....#.", "...##..", ".##...."], // ラ
  ["......#", ".....#.", "....#..", "..###..", "##..#..", "....#..", "....#.."], // イ
  ["..#.#.#", "..####.", ".#...#.", "#.##.#.", "....#..", "..##...", "##....."], // ダ
  [".......", ".......", "#......", ".######", ".......", ".......", "......."], // ー
];

function ink(g: PixelGfx, x: number, y: number, rows: readonly string[]) {
  g.blit(x, y, rows, { "#": INK });
}

// ── 右の景色 ─────────────────────────────────────────────
const VX = 36; // 景色の左はし（和紙のふちの奥）

/** 樋の中心と半幅（y ごと）。手前 y=40 で中心50・半幅9、奥 y=12 で中心54・半幅1.5 */
function trough(y: number): [number, number] {
  const u = (40 - y) / 28; // 0=手前, 1=奥
  const cx = 50 + 4 * u;
  const hw = 9 - 7.5 * Math.pow(u, 0.8);
  return [cx, hw];
}

function scenery(g: PixelGfx, k: number) {
  // 空と海（樋は雲より高いところを通っている）
  g.rect(VX, 0, 68 - VX, 11, SKY);
  g.rect(VX, 0, 68 - VX, 4, SKY_L);
  g.rect(VX, 11, 68 - VX, 29, SEA);
  g.hline(VX, 11, 68 - VX, SEA_L);
  for (let x = VX + 1; x < 68; x += 4) g.px(x + (k % 2) * 2, 13, SEA_L);
  // 海の上の雲（上から見おろす）
  const cloud = (cx: number, cy: number, r: number) => {
    g.ellipse(cx, cy + 1, r + 1, 1, CLOUD_D);
    g.ellipse(cx, cy, r, 2, CLOUD);
    g.disc(cx - r + 2, cy - 1, 2, CLOUD);
  };
  cloud(45, 16, 4);
  cloud(63, 21, 4);
  cloud(64, 12 + 14, 2);
  cloud(43, 27, 3);

  // 奥で左へ曲がる樋
  g.hline(48, 9, 5, BAMBOO);
  g.hline(50, 10, 4, BAMBOO_L);
  g.hline(52, 11, 3, BAMBOO);
  // 手前へのびる樋
  for (let y = 12; y < 40; y++) {
    const [cx, hw] = trough(y);
    const l = Math.round(cx - hw);
    const r = Math.round(cx + hw);
    g.hline(l, y, r - l + 1, BAMBOO);
    const wall = hw > 5 ? 2 : 1;
    if (r - l > 2 * wall) g.hline(l + wall, y, r - l - 2 * wall + 1, WATER);
    g.px(l, y, BAMBOO_L);
    g.px(r, y, BAMBOO_L);
    if (hw > 5) g.px(r - 1, y, BAMBOO_D);
  }
  // 竹の節（奥ほど つまる）
  for (const y of [15, 20, 27, 36]) {
    const [cx, hw] = trough(y);
    g.px(Math.round(cx - hw), y, BAMBOO_D);
    g.px(Math.round(cx + hw), y, BAMBOO_D);
    if (hw > 5) g.px(Math.round(cx - hw) + 1, y, BAMBOO_D);
  }
  // 水のすじ（手前へ流れる）
  for (let i = 0; i < 4; i++) {
    const v = ((i * 6 + k * 2) % 24) / 24; // 0..1 奥→手前
    const y = Math.round(14 + v * v * 25);
    const [cx, hw] = trough(y);
    const len = Math.max(1, Math.round(hw * 0.6));
    const ox = i % 2 ? -Math.round(hw * 0.4) : Math.round(hw * 0.2);
    g.hline(Math.round(cx + ox - len / 2), y, len, WATER_L);
  }

}

// ── そうめんの束 ─────────────────────────────────────────
/** 手前の麺の束。dx で左右にずれる */
function noodles(g: PixelGfx, dx: number) {
  const cx = 50 + dx; // 束のまんなか
  // 束の先（奥）はほそく、手前は広がる。縦のすじ＝麺の1本1本
  for (let y = 28; y < 40; y++) {
    const hw = 1 + Math.floor((y - 28) / 3);
    for (let x = cx - hw; x <= cx + hw; x++) g.px(x, y, (x - cx) % 2 === 0 ? NOODLE : NOODLE_D);
    g.px(cx - hw - 1, y, WATER_D);
    g.px(cx + hw + 1, y, WATER_D);
  }
  g.hline(cx - 1, 27, 3, WATER_D);
  // 色つきの麺（桃色・みどり）
  for (let y = 30; y < 40; y++) {
    g.px(cx - 1 - Math.floor((y - 30) / 4), y, PINK);
    g.px(cx + 1 + Math.floor((y - 30) / 4), y, GREEN);
  }
}

// ── 箸 ───────────────────────────────────────────────────
const SPLASH = [
  "#...#...#",
  ".#.###.#.",
  ".#######.",
  "#########",
  ".#######.",
];
/** 箸の先の y（コマごと）。右上から、水をつく所へ向かって斜めに下りる */
const CHOP_TIP = [13, 17, 21, 24, 19, 15];
const NOODLE_DX = [0, 0, -1, -3, -2, 0];
const RX = 52; // 箸が水をつく所
const RY = 24;

function chopsticks(g: PixelGfx, k: number) {
  const ty = CHOP_TIP[k];
  const tx = RX + Math.round((RY + 1 - ty) * 0.45);
  // 2本で1膳。先は寄って、上へいくほど ひらく（つまむ形）
  const stick = (x0: number, y0: number, x1: number, y1: number) => {
    g.line(x0, y0, x1, y1, CHOP);
    g.line(x0 + 1, y0, x1 + 1, y1, CHOP_D);
  };
  stick(tx - 1, ty, tx + 8, ty - 30);
  stick(tx + 2, ty, tx + 16, ty - 30);
}

// ── 発行元の印 ──────────────────────────────────────────
const MARK = ["#...#", ".###.", "#####", "#o#o#", ".#o#."];
function mark(g: PixelGfx, body: string, eye: string) {
  g.blit(61, 33, MARK, { "#": body, o: eye });
}

export const art: LabelArt = {
  slug: "somen",
  swatch: [WASHI, INK, BAMBOO, SEA, CHOP],
  draw: (g, t) => {
    const k = Math.floor(t * 6) % 6;

    // ── 右の景色 ──────────────────────────────────────────
    scenery(g, k);
    noodles(g, NOODLE_DX[k]);
    chopsticks(g, k);
    // 箸が水をつく3コマ目だけ、白い しぶき（王冠の形。箸の先をつつむ）
    if (k === 3) g.blit(RX - 3, RY - 4, SPLASH, { "#": CLOUD });

    // ── 和紙（右のふちは波打つ）───────────────────────────
    for (let y = 0; y < 40; y++) {
      const edge = 39 + [0, 1, 1, 2, 1, 1, 0, -1, -1, 0][y % 10];
      g.hline(0, y, edge, WASHI);
      g.px(edge, y, WASHI_D);
    }
    g.noise(1, 1, 37, 38, WASHI_D, 0.05, 7);
    // すみの水色のにじみ
    g.disc(0, 0, 7, WASH, "half");
    g.disc(0, 40, 5, WASH, "half");

    // ── 題字 ─────────────────────────────────────────────
    ink(g, 3, 2, T_RYU);
    ink(g, 18, 2, T_SHI);
    let x = 3;
    for (const rows of [T_SO, T_U, T_ME, T_N]) {
      ink(g, x, 18, rows);
      x += rows[0].length + 1;
    }
    T_SLIDER.forEach((rows, i) => ink(g, 3 + i * 7, 30, rows));

    // 紺の細い枠（OGの額縁の線）
    g.frame(0, 0, 68, 40, NAVY);

    mark(g, CLOUD, SEA);
  },
};

import type { LabelArt } from "./types";
import type { PixelGfx } from "../gfx";

// おとすなチョコレート — 超高速のランニングマシンから流れてくるチョコを、
// こすくまくんのおしりのホクロでキャッチする。5秒で何個入れられるか（100個中）。
//
// 図の骨組み: 実物（OGの絵・プレイ画面）どおり、ランニングマシンのベルトを手前から見る。
//   黒いベルトが右奥へのびて、両がわに赤と白のレール。ベルトの上に色とりどりの丸いチョコ。
//   奥のはしの向こうから、こすくまくんの頭がのぞいている。地は明るい木の床と生成りの壁。
//   こすくまくんは**公式3Dデータ**（kosukuma_base model.blend）を、少し右を向いた角度（30°）から
//   輪郭線つきで描き出し、面積平均で縮めたもの（もようがえと同じ作り方。手で描き直さない）。
//   題字は Zen Maru Gothic Black（OFL）を焼いたもの。「おとすな」は紺に白のふち（実物の題字の色）、
//   「チョコレート」は実物のロゴと同じ白い角丸の札に紺の字。小さい「ョ」だけ手で整えた。
//
// 動くもの（1周3秒）: ゆったり（2026-11-25 ユーザー「最近のカセット動きが激しい」）。
//   0.75秒ごとに、チョコが1つぶん奥へ流れる。奥のはしまで来たチョコは消える（こすくまくんが食べた）。
//   食べたコマで、こすくまくんがほんの少し上下する。

const WALL = "#f8ecd8";
const WALL_L = "#fcf5ea";
const FLOOR = "#f0cf9a";
const FLOOR_D = "#e2bb80";
const BELT = "#3c3d44";
const BELT_D = "#2e2f35";
const BELT_L = "#5a5c64";
const RAIL = "#e8443e";
const RAIL_D = "#b82e2a";
const RAIL_W = "#fbeee8";
const RAIL_G = "#c9ccd2";
const NAVY = "#1f2a6b";
const WHITE = "#ffffff";
const CHOCO = [
  ["#8a4a24", "#b06838"], // ミルク
  ["#e8403a", "#ff7a6a"], // 赤
  ["#f2c230", "#ffe070"], // 黄
  ["#f08ab8", "#ffb8d8"], // ピンク
  ["#48b04a", "#80d878"], // 緑
  ["#3a8ae0", "#78b8ff"], // 青
];

// ── こすくまくん（公式3Dデータを30°右から描き出して 18x26 に縮めたもの）──
// # 輪郭 / L 光 / o 地 / d 影 / e 目と鼻。ベルトの奥のはしより下は隠れる
const KUMA3D = [
  "...##........###..",
  ".##LL########LLL#.",
  "#ooLLLLLLLLLLLLLL#",
  "#oooLLLLLLLLLLL#o#",
  "#dooooLLLLLLLLLL##",
  "#dddoooLLLLLLLLL#.",
  ".#ddoooooLLLLLLL#.",
  ".#ddooooooooLLLLL#",
  ".#ooooooooooooooo#",
  ".#ooooooooooooooo#",
  ".#ddooooooooooooo#",
  ".#dddoooooooooeoL#",
  ".#ddddoooooeoooLo#",
  ".#dddddoooooeooo#.",
  "..#ddddddooooooo#.",
  "..##ddddddddddd##.",
  ".#odddddddddd####.",
  "#ooddodddddoooL#..",
  ".##doooooooLLLL#..",
  "..#dooooooLLLLL#..",
  "..#dooooooooLLL#..",
  "..#ddoooooooooo#..",
  "...#ddddooooood#..",
  "...#ddddddddd##...",
  "...#o########.....",
  "...###............",
];
const KX = 47;
const KY = 2;

// ── ベルト。奥のはし y=TOP、手前は画面の下の外 ──────────────
const TOP = 16;
const BOT = 40;
/** ベルトの左右のはし（y ごと）。右奥へのびる */
function edges(y: number): [number, number] {
  const k = (y - TOP) / (BOT - TOP);
  return [46 - 50 * k, 64 - 9 * k];
}

// ベルトの上のチョコ。[横の位置 0..1, 奥からの位置 0..1, 色]
const CHOCOS: Array<[number, number, number]> = [
  [0.3, 0.06, 0],
  [0.7, 0.1, 1],
  [0.5, 0.18, 2],
  [0.25, 0.26, 3],
  [0.72, 0.3, 0],
  [0.45, 0.38, 4],
  [0.2, 0.46, 5],
  [0.62, 0.5, 1],
];
const STEP = 0.08; // 1コマで流れる量

const T_OTOSUNA = [
  "...#...........#............##.........#.....",
  "...#...........#............######.....##....",
  ".#####.#.......##......###########...#######.",
  "######.##......#####........##.......###..###",
  "...#....#......#####.......###........##.##..",
  "..######......###.........##.##......##..##..",
  ".########.....#...........#####.....##...##..",
  "####...##....##............####.....##.####..",
  "##.#...##.....##............##........##.####",
  "####.####.....######.......###........#######",
  "..#...#.........###........##..........###...",
];
const T_CHOCO = [
  "...###..........................................#...",
  ".#####.............######...##..................#...",
  "....#...............#####...##..................##..",
  "########....####........#...##.......######.....###.",
  "...##..........#........#...##..###...#####.....####",
  "...##.......####...######...#####...............#...",
  "...#...........#....####.....###................#...",
  "..##........####................................#...",
];

// ── 発行元の印 ──────────────────────────────────────────
const MARK = ["#...#", ".###.", "#####", "#o#o#", ".#o#."];
function mark(g: PixelGfx, body: string, eye: string) {
  g.blit(61, 33, MARK, { "#": body, o: eye });
}

// チョコの粒（奥ほど小さい）。c 地 / h 光
const DROP = [
  ["hc", "cc"],
  [".hc.", "hccc", ".cc."],
  [".hhc.", "hcccc", "ccccc", ".ccc."],
];
function choco(g: PixelGfx, u: number, v: number, c: number) {
  const y = Math.round(TOP + (BOT - TOP) * v);
  const [l, r] = edges(y);
  const x = Math.round(l + (r - l) * u);
  const shape = DROP[v < 0.2 ? 0 : v < 0.38 ? 1 : 2];
  const w = shape[0].length;
  const [base, hi] = CHOCO[c];
  g.hline(x - Math.floor(w / 2) + 1, y + shape.length - 1, w, BELT_D); // 影
  g.blit(x - Math.floor(w / 2), y - 1, shape, { c: base, h: hi });
}

export const art: LabelArt = {
  slug: "otosuna-choco",
  swatch: [BELT, RAIL, CHOCO[0][0], CHOCO[2][0], NAVY],
  draw: (g, t) => {
    const s = Math.floor(t * 4) % 4; // 0.75秒ごと

    // ── 壁と木の床 ───────────────────────────────────────
    g.rect(0, 0, 68, 40, FLOOR);
    g.rect(0, 0, 68, 9, WALL);
    g.hline(0, 1, 68, WALL_L);
    g.hline(0, 9, 68, WALL_L);
    for (let k = 0; k < 6; k++) g.line(-10 + k * 16, 40, 20 + k * 10, 10, FLOOR_D);

    // ── こすくまくん（ベルトの向こう）────────────────────
    const ate = s === 2 ? -1 : 0;
    g.blit(KX, KY + ate, KUMA3D, {
      "#": "#3c342c",
      L: "#fffbe4",
      o: "#f4ecc4",
      d: "#decd96",
      e: "#141008",
    });

    // ── ベルトとレール ───────────────────────────────────
    for (let y = TOP; y < BOT; y++) {
      const [l, r] = edges(y);
      const k = (y - TOP) / (BOT - TOP);
      const L = Math.round(l);
      const R = Math.round(r);
      g.hline(L, y, R - L + 1, BELT);
      // 左のレール（手前ほど太い）
      const lw = 2 + Math.round(3 * k);
      g.hline(L - lw, y, lw, RAIL);
      g.px(L - Math.ceil(lw / 2), y, RAIL_W);
      g.px(L - 1, y, RAIL_G);
      // 右のレール
      const rw = 2 + Math.round(2 * k);
      g.hline(R + 1, y, rw, RAIL);
      g.px(R + 1, y, RAIL_G);
      g.px(R + 1 + Math.floor(rw / 2), y, RAIL_W);
      if (y > TOP + 1) g.px(R + rw + 1, y, RAIL_D);
    }
    // 奥のはしのローラー
    {
      const [l, r] = edges(TOP);
      g.hline(Math.round(l) - 2, TOP - 1, Math.round(r - l) + 5, RAIL_D);
      g.hline(Math.round(l), TOP, Math.round(r - l) + 1, BELT_L);
    }
    // ベルトの細かい粒（流れの筋）
    for (let i = 0; i < 26; i++) {
      const v = ((i * 37) % 100) / 100;
      const u = ((i * 53) % 100) / 100;
      const y = Math.round(TOP + 2 + (BOT - TOP - 2) * v);
      const [l, r] = edges(y);
      g.px(Math.round(l + (r - l) * u), y, BELT_L);
    }

    // ── チョコ（奥へ流れて、奥のはしで消える）──────────
    // 奥のはしまで来たら、札の下（手前）からまた出てくる。いつも同じ数が流れている
    for (const [u, v0, c] of CHOCOS) {
      const v = 0.04 + ((((v0 - 0.04 - s * STEP) % 0.5) + 0.5) % 0.5);
      choco(g, u, v, c);
    }

    // ── 題字 ─────────────────────────────────────────────
    // 「おとすな」紺に白のふち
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
      g.blit(3 + dx, 2 + dy, T_OTOSUNA, { "#": WHITE });
    g.blit(3, 2, T_OTOSUNA, { "#": NAVY });
    // 「チョコレート」白い角丸の札
    const PW = T_CHOCO[0].length + 6;
    g.rect(2, 28, PW, 11, WHITE);
    g.rect(1, 29, PW + 2, 9, WHITE);
    g.hline(3, 39, PW - 2, "#00000022");
    g.blit(5, 30, T_CHOCO, { "#": NAVY });

    // ── ふち ─────────────────────────────────────────────
    g.frame(0, 0, 68, 40, NAVY);
    mark(g, WHITE, NAVY);
  },
};

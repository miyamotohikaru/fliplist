import type { LabelArt } from "./types";
import type { PixelGfx } from "../gfx";
import { drawKosukumaSmall, KUMA } from "../kosukuma";

// こすくまくんの100本ノック — こすくまくんが打つ100本のノックを、何本キャッチできるか挑戦する。
// 最初のボールにタッチして、そのまま線をなぞってキャッチする。
//
// 図の骨組み: 実物（OGの絵）どおり、外野の芝と 内野の土のグラウンド。
//   右には バットを持った こすくまくん。公式の小さい立ち姿（kosukuma.ts）をそのまま置く
//   （手で描き直さない。足したのは持ち物のバットだけ）。
//   左上には 自分のグラブ。こすくまくんのバットから グラブまで、ボールが青い線でつながっている
//   （ゲームの「タッチして そのまま なぞろう！」の見本の絵と同じ、線でつながった玉）。
//   題字は OG のとおり、クリーム色の札に焦げ茶の字。「こすくまくんの」は小さく上に、「100本ノック」は大きく下に。
//   「100本ノック」は ゲーム内の字（M PLUS Rounded 1c、OFL）の Black を12pxで焼いたもの。
//   横幅が札に入らないので、横を0.88に縮めて1字ずつ焼き、字のあいだを1pxに詰めた。
//   「こすくまくんの」は こすくまくんの横に入る幅（41px）が要るので、美咲ゴシックの字形を
//   手で5px幅に詰めたもの（Murecho も M PLUS Rounded も 7〜8px に縮めると化けて読めない）。
//
// 動くもの（1周3秒・6コマ、0.5秒ずつ。ゆったり）:
//   0コマ目（止まっているときの絵）＝ こすくまくんが打ったところ。ボール4つが線でつながり、
//   いちばん手前のボールに「ここにタッチ」の輪。
//   1〜4コマ目で グラブが線をなぞって、1つずつキャッチしていく。4コマ目で全部とれて きらっ。
//   そのあいだに こすくまくんは バットを構えなおし、5コマ目は グラブが戻って 次のノックを待つ。

const FENCE = "#3b8a6a";
const GRASS = "#8fd05a";
const GRASS_L = "#a6dc6e";
const DIRT = "#e2b071";
const DIRT_D = "#d39d5c";
const DIRT_L = "#ebc189";
const CREAM = "#fff3d8";
const CREAM_D = "#c8935a";
const INK = "#4a2814";
const WHITE = "#ffffff";
const BLUE = "#22b8f0";
const BLUE_L = "#9adcf6";
const BAT = "#f6cc84";
const BAT_D = "#8a5a2c";
const GLOVE = "#b8652e";
const GLOVE_L = "#d98a4a";
const GLOVE_D = "#6e3a18";

// ── 題字 ───────────────────────────────────────────────
// 「100本ノック」M PLUS Rounded 1c Black（ゲーム内と同じ字）12px・横0.88 を1字ずつ焼いて、字のあいだを1pxに詰めたもの
const T_KNOCK = [
  ".......................##..............................",
  "..##..####...####......##...........##...........##....",
  "####..#####..#####.##########.......##..........#######",
  "####.##..##.##..##..########.......###.#.##.##..#######",
  "#.##.##..##.##..##....####.........##..####.##.###...##",
  "..##.##..##.##..##...######.......###..##.#.##.##...###",
  "..##.##..##.##..##..##.##.##......###.......##......##.",
  "..##.##..##.##..##.###.##.###...####.......##......###.",
  "..##..####...####..##########.#####......####...#####..",
  "..##...###....###......##.....###.......###.....####...",
  ".......................##..............................",
];

// 「こすくまくんの」美咲ゴシックの字形を5px幅に詰めたもの（1字ずつ。字のあいだは1px）
const KANA: Record<string, readonly string[]> = {
  こ: [".###.", ".....", ".....", ".....", "#....", "#....", ".####"],
  す: ["...#.", "#####", "..##.", ".#.#.", "..##.", "...#.", "..#.."],
  く: ["...#", "..#.", ".#..", "#...", ".#..", "..#.", "...#"],
  ま: ["..#..", "#####", "..#..", "#####", "..#..", ".###.", "#.#.#"],
  ん: ["..#...", "..#...", ".#....", ".##...", "#..#.#", "#..#.#", "#...#."],
  の: ["......", ".####.", "#.#..#", "#.#..#", "#.#..#", ".#...#", "....#."],
};
const SMALL_TITLE = "こすくまくんの";

function kanaRow(g: PixelGfx, x: number, y: number, s: string, c: string) {
  for (const ch of s) {
    const rows = KANA[ch];
    g.blit(x, y, rows, { "#": c });
    x += rows[0].length + 1;
  }
}

// ── グラブ（こちらに手のひらを向けた自分のグラブ）──────────
// d ふち / o 革 / l 明るい革 / p ポケット
const GLOVE_ROWS = [
  "..d.d.d..",
  ".dodododd",
  ".dododold",
  "ddooooold",
  "dloppppod",
  "dlopppppd",
  ".dopppod.",
  "..doood..",
  "...ddd...",
];
function glove(g: PixelGfx, cx: number, cy: number) {
  g.blit(cx - 4, cy - 4, GLOVE_ROWS, { d: GLOVE_D, o: GLOVE, l: GLOVE_L, p: "#e8a868" });
}

/** 白いボール（焦げ茶のふち、赤い縫い目1点） */
function ball(g: PixelGfx, cx: number, cy: number) {
  g.disc(cx, cy, 2, INK);
  g.disc(cx, cy, 1, WHITE);
  g.px(cx - 1, cy - 1, WHITE);
  g.px(cx + 1, cy, "#e0484a");
}

/** キャッチしたときの きらっ */
function sparkle(g: PixelGfx, cx: number, cy: number, r: number) {
  g.px(cx, cy - r, WHITE);
  g.px(cx, cy + r, WHITE);
  g.px(cx - r, cy, WHITE);
  g.px(cx + r, cy, WHITE);
  if (r > 5) {
    g.px(cx, cy - r - 1, WHITE);
    g.px(cx - r - 1, cy, WHITE);
  }
}

/** バット。持ち手 (hx,hy) から先 (tx,ty) へ。先の半分は太く、焦げ茶のふち */
function bat(g: PixelGfx, hx: number, hy: number, tx: number, ty: number) {
  const mx = Math.round((hx + tx) / 2);
  const my = Math.round((hy + ty) / 2);
  g.line(hx, hy, mx, my, BAT_D);
  for (const [dx, dy] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
    [1, -1],
    [-1, 1],
  ])
    g.line(mx + dx, my + dy, tx + dx, ty + dy, BAT_D);
  g.line(mx, my, tx, ty, BAT);
  g.line(mx + 1, my, tx + 1, ty, BAT);
  g.px(tx + 1, ty, BAT_D);
}

// ── 発行元の印 ──────────────────────────────────────────
const MARK = ["#...#", ".###.", "#####", "#o#o#", ".#o#."];
function mark(g: PixelGfx, body: string, eye: string) {
  g.blit(61, 33, MARK, { "#": body, o: eye });
}

// ボールの位置（グラブ側から）。グラブは 0=はじめの位置、1〜4=そのボールの位置
const G0: [number, number] = [6, 6];
const BALLS: [number, number][] = [
  [13, 7],
  [20, 8],
  [27, 9],
  [34, 10],
];

export const art: LabelArt = {
  slug: "knock100",
  swatch: [DIRT, GRASS, CREAM, INK, BLUE],
  draw: (g, t) => {
    const k = Math.floor(t * 6) % 6;
    // 0=打った 1〜3=なぞってキャッチ 4=全部とれた 5=次を待つ
    const at = k <= 4 ? k : 0; // グラブの位置（0=はじめ）
    const left = k === 0 ? 0 : k <= 4 ? k : 4; // とったボールの数

    // ── グラウンド ───────────────────────────────────────
    g.rect(0, 0, 68, 40, GRASS);
    for (let y = 2; y < 14; y += 4) g.rect(0, y, 68, 2, GRASS_L);
    g.rect(0, 0, 68, 1, FENCE);
    g.ellipse(56, 44, 74, 33, DIRT);
    for (const [x, y, w] of [
      [4, 24, 7],
      [30, 20, 6],
      [52, 30, 5],
      [20, 16, 4],
    ] as const)
      g.hline(x, y, w, DIRT_D);
    g.hline(40, 17, 5, DIRT_L);

    // ── 線でつながったボール と グラブ ─────────────────────
    const [gx, gy] = at === 0 ? G0 : BALLS[at - 1];
    if (left < 4) {
      // なぞる線（グラブから 残りのボールへ）
      let [px, py] = [gx, gy];
      for (let i = left; i < 4; i++) {
        const [bx, by] = BALLS[i];
        g.line(px, py, bx, by, BLUE);
        g.line(px, py + 1, bx, by + 1, BLUE);
        [px, py] = [bx, by];
      }
      for (let i = left; i < 4; i++) {
        const [bx, by] = BALLS[i];
        if (i === left) {
          // いちばん手前のボールに「ここにタッチ」の輪
          g.ring(bx, by, 4, BLUE_L, 1);
        }
        ball(g, bx, by);
      }
    }
    glove(g, gx, gy);
    if (k >= 1 && k <= 4) sparkle(g, gx, gy, k === 4 ? 6 : 5);

    // ── バット（持ち物。こすくまくんの後ろに置く）──────────
    // 0〜3コマ目は 打ったあとの斜め、4・5コマ目は 立てて構えなおす
    const [tx, ty] = k <= 3 ? [37, 4] : [43, 1];
    bat(g, 47, 17, tx, ty);
    if (k === 0) {
      // カキーン（打った音のかわりの短い線）
      g.px(tx - 3, ty + 4, WHITE);
      g.px(tx - 4, ty + 5, WHITE);
      g.px(tx - 2, ty - 2, WHITE);
      g.px(tx - 3, ty - 3, WHITE);
    }

    // ── こすくまくん（姿は kosukuma.ts が正解。置くだけ）────
    g.ellipse(56, 25, 9, 1, "#00000026");
    drawKosukumaSmall(g, 46, 0);

    // ── 題字の札 ─────────────────────────────────────────
    // 上の段（こすくまくんの）と下の段（100本ノック）。こすくまくんの足もとを避けて L字にする
    g.rect(0, 16, 45, 11, CREAM_D);
    g.rect(0, 26, 58, 14, CREAM_D);
    g.rect(1, 17, 43, 10, CREAM);
    g.rect(1, 27, 56, 12, CREAM);
    g.px(0, 16, DIRT);
    g.px(44, 16, DIRT);
    kanaRow(g, 2, 18, SMALL_TITLE, INK);
    g.blit(2, 27, T_KNOCK, { "#": INK });

    mark(g, INK, CREAM);
  },
};

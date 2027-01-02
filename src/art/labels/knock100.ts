import type { LabelArt } from "./types";
import type { PixelGfx } from "../gfx";

// こすくまくんの100本ノック — こすくまくんが打つ100本のノックを、何本キャッチできるか挑戦する。
// 最初のボールにタッチして、そのまま線をなぞってキャッチする。
//
// 図の骨組み: 実物（OGの絵）どおり、外野の芝と 内野の土のグラウンド。
//   こすくまくんは出さない（一覧で となりの「スマホを置くゲーム」「やさしさシミュレーター」と
//   同じ立ち姿が並ぶので、ユーザーの指示で外した 2027-01-02）。
//   左上に 自分のグラブ。右の外から打ちこまれたボールが、青い線でつながって グラブまで並ぶ
//   （ゲームの「タッチして そのまま なぞろう！」の見本の絵と同じ、線でつながった玉）。
//   題字は OG のとおり、クリーム色の札に焦げ茶の字。「こすくまくんの」は小さく上に、「100本ノック」は大きく下に。
//   「100本ノック」は ゲーム内の字（M PLUS Rounded 1c、OFL）の Black を12pxで焼いたもの。
//   横幅が札に入らないので、横を0.88に縮めて1字ずつ焼き、字のあいだを1pxに詰めた。
//   「こすくまくんの」は 美咲ゴシックの字形を手で5px幅に詰めたもの
//   （Murecho も M PLUS Rounded も 7〜8px に縮めると化けて読めない）。
//
// 動くもの（1周3秒・6コマ、0.5秒ずつ。ゆったり）:
//   0コマ目（止まっているときの絵）＝ ボール4つが線でつながって飛んできたところ。
//   いちばん手前のボールに「ここにタッチ」の輪。
//   1〜4コマ目で グラブが線をなぞって、1つずつキャッチしていく。4コマ目で全部とれて きらっ。
//   5コマ目は グラブが戻って 次のノックを待つ。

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


// ── 発行元の印 ──────────────────────────────────────────
const MARK = ["#...#", ".###.", "#####", "#o#o#", ".#o#."];
function mark(g: PixelGfx, body: string, eye: string) {
  g.blit(61, 33, MARK, { "#": body, o: eye });
}

// ボールの位置（グラブ側から）。グラブは 0=はじめの位置、1〜4=そのボールの位置
const G0: [number, number] = [6, 6];
const BALLS: [number, number][] = [
  [15, 7],
  [27, 8],
  [39, 9],
  [51, 10],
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

    // ── 打ちこまれてきた方向（右の外へのびる線）──────────
    if (left < 4) {
      const [lx, ly] = BALLS[3];
      for (let x = lx + 4; x < 68; x += 3) g.px(x, ly + 1 + Math.floor((x - lx) / 12), BLUE_L);
    }

    // ── 題字の札 ─────────────────────────────────────────
    // 上の段（こすくまくんの）と下の段（100本ノック）を1枚の札に
    g.rect(0, 16, 58, 24, CREAM_D);
    g.rect(1, 17, 56, 22, CREAM);
    g.px(0, 16, DIRT);
    g.px(57, 16, DIRT);
    kanaRow(g, 2, 18, SMALL_TITLE, INK);
    g.blit(2, 27, T_KNOCK, { "#": INK });

    mark(g, INK, CREAM);
  },
};

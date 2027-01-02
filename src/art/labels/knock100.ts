import type { LabelArt } from "./types";
import type { PixelGfx } from "../gfx";

// こすくまくんの100本ノック — こすくまくんが打つ100本のノックを、何本キャッチできるか挑戦する。
// 最初のボールにタッチして、そのまま線をなぞってキャッチする。
//
// 図の骨組み: 横から見たグラウンド。左で 選手が低くかまえ、右のボールかごの方から
//   ゴロが つぎつぎと はねながら飛んでくる（100本ノックの「休みなく来る」感じ）。
//   右上の得点板は ゲームと同じ「○/100」。選手の頭に あせ。
//   こすくまくんは出さない（一覧で となりのカセットと同じ立ち姿が並ぶので、ユーザーの指示で外した 2027-01-02）。
//   題字は OG のとおり、クリーム色の札に焦げ茶の字。「こすくまくんの」は小さく上に、「100本ノック」は大きく下に。
//   「100本ノック」は ゲーム内の字（M PLUS Rounded 1c、OFL）の Black を12pxで焼いたもの。
//   横幅が札に入らないので、横を0.88に縮めて1字ずつ焼き、字のあいだを1pxに詰めた。
//   「こすくまくんの」は 美咲ゴシックの字形を手で5px幅に詰めたもの
//   （Murecho も M PLUS Rounded も 7〜8px に縮めると化けて読めない）。
//
// 動くもの（1周3秒・6コマ、0.5秒ずつ。ゆったり）:
//   ボール3つが 12ドットおきに並んで、1コマ2ドットずつ左へ はねながら進む（6コマでちょうど1つ分。切れ目なく続く）。
//   3コマ目で いちばん左のボールが グラブに入って きらっ、得点板が 36/100 → 37/100。
//   0コマ目（止まっているときの絵）は ボール3つが飛んでくるところ。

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

// ── 小さい数字（得点板）3x5 ─────────────────────────
const DIGIT: Record<string, readonly string[]> = {
  "0": ["###", "#.#", "#.#", "#.#", "###"],
  "1": [".#", "##", ".#", ".#", ".#"],
  "3": ["###", "..#", "###", "..#", "###"],
  "6": ["###", "#..", "###", "#.#", "###"],
  "7": ["###", "..#", ".#.", ".#.", ".#."],
  "/": ["..#", "..#", ".#.", "#..", "#.."],
};
function digits(g: PixelGfx, x: number, y: number, s: string, c: string) {
  for (const ch of s) {
    const rows = DIGIT[ch];
    g.blit(x, y, rows, { "#": c });
    x += rows[0].length + 1;
  }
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
}

// ── 選手（横向き・右を向いて低くかまえる）────────────────
// k 紺のふち / n 紺のぼうし / h かみ / s はだ / w ユニフォーム / d 影の白
const PLAYER = [
  "..kkkkk.....",
  ".knnnnnk....",
  ".knnnnnkkkk.",
  ".khhhsssk...",
  "..khsssssk..",
  "..khssssk...",
  "..kkwwwkk...",
  ".kwwwwwwwk..",
  ".kwwwwwwwwk.",
  ".kdwwwwkkkk.",
  ".kkkkkkk....",
  ".kwwwwwwk...",
  "kwwk..kwwk..",
  "kwk....kwk..",
  "kkk....kkkk.",
];

/** グラブ */
function glove(g: PixelGfx, x: number, y: number) {
  g.disc(x, y, 2, GLOVE_D);
  g.disc(x, y, 1, GLOVE);
  g.px(x + 1, y - 1, GLOVE_L);
}

const MARK = ["#...#", ".###.", "#####", "#o#o#", ".#o#."];
function mark(g: PixelGfx, body: string, eye: string) {
  g.blit(61, 33, MARK, { "#": body, o: eye });
}

const PX = 3; // 選手の左はし
const PY = 4; // 選手の上はし
const GROUND = 18; // ボールがはねる地面
const GLOVE_X = PX + 13;
const GLOVE_Y = GROUND - 2;
const SPACING = 12;
/** はねる高さ（着地から着地まで12ドット） */
function bounceH(x: number) {
  const p = ((((x - GLOVE_X) % SPACING) + SPACING) % SPACING) / SPACING;
  return Math.round(Math.sin(p * Math.PI) * 5);
}

export const art: LabelArt = {
  slug: "knock100",
  swatch: [DIRT, GRASS, CREAM, INK, BLUE],
  draw: (g, t) => {
    const k = Math.floor(t * 6) % 6;

    // ── グラウンド ───────────────────────────────────────
    g.rect(0, 0, 68, 40, GRASS);
    g.rect(0, 0, 68, 1, FENCE);
    g.rect(0, 3, 68, 1, GRASS_L);
    g.rect(0, 7, 68, 33, DIRT);
    g.hline(0, 7, 68, DIRT_D);
    for (const [x, y, w] of [
      [24, 10, 5],
      [44, 12, 6],
      [8, 11, 3],
    ] as const)
      g.hline(x, y, w, DIRT_L);

    // ── ボールのかご（右。ここからノックが来る）──────────────
    g.rect(57, 13, 9, 6, BLUE);
    g.hline(57, 18, 9, "#1786b4");
    g.frame(57, 13, 9, 6, INK);
    for (const [bx, by] of [
      [58, 11],
      [61, 11],
      [64, 11],
      [60, 10],
      [63, 10],
    ] as const) {
      g.disc(bx, by + 1, 1, INK);
      g.px(bx, by + 1, WHITE);
    }

    // ── 得点板（○/100）──────────────────────────────────
    // ボールは1コマ2ドットずつ左へ。3コマ目で いちばん左のボールがグラブに入る
    const off = (((6 - k * 2) % SPACING) + SPACING) % SPACING;
    const xs = [0, 1, 2, 3].map((i) => GLOVE_X + off + i * SPACING);
    const caughtNow = k === 3;
    const count = k >= 3 ? 37 : 36;
    g.rect(42, 1, 25, 8, FENCE);
    g.frame(42, 1, 25, 8, INK);
    digits(g, 44, 2, `${count}/100`, WHITE);

    // ── ゴロ（つぎつぎに来る）──────────────────────────────
    for (const x of xs) {
      if (x <= GLOVE_X || x > 53) continue;
      const h = bounceH(x);
      g.hline(x - 1, GROUND + 1, 3, DIRT_D);
      ball(g, x, GROUND - 1 - h);
    }

    // ── 選手 ─────────────────────────────────────────────
    g.ellipse(PX + 6, GROUND + 1, 7, 1, DIRT_D);
    g.blit(PX, PY, PLAYER, { k: INK, n: "#22366e", h: "#4a2e1c", s: "#f2c49a", w: WHITE, d: "#d8dce4" });
    glove(g, GLOVE_X, GLOVE_Y);
    if (caughtNow) {
      ball(g, GLOVE_X, GLOVE_Y - 1);
      sparkle(g, GLOVE_X, GLOVE_Y - 1, 4);
    }
    // あせ
    g.px(PX + 1, PY + 4 + (k % 2), BLUE_L);
    g.px(PX, PY + 6 + (k % 2), BLUE_L);

    // ── 題字の札 ─────────────────────────────────────────
    g.rect(0, 20, 58, 20, CREAM_D);
    g.rect(1, 21, 56, 18, CREAM);
    kanaRow(g, 2, 21, SMALL_TITLE, INK);
    g.blit(2, 28, T_KNOCK, { "#": INK });

    mark(g, INK, CREAM);
  },
};

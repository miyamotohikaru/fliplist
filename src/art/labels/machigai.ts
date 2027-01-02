import type { LabelArt } from "./types";
import type { PixelGfx } from "../gfx";

// まちがいさがしメーカー — 好きなものをならべて、間違いを1〜5か所しかけるだけ。
// 自分だけの間違い探しを作って、みんなに出題できる。
//
// 図の骨組み: 実物のトップ画面どおり、水色の方眼の地に 木のテーブルの絵を2枚。
//   どちらも ランチョンマットに オムライスのお皿、カップ、ケーキ、赤いミニカー。
//   ちがうのは ミニカーの向きだけ（トップ画面の見本と同じ間違い）。
//   題字は OG の絵の色分けのとおり、「まちがいさがし」は白に紺のふち、「メーカー」は黄色に紺のふち。
//   「まちがいさがし」は Yusei Magic、「メーカー」は Zen Kaku Gothic New Black（どちらも OFL）を焼いたもの。
//   題名の表記は ユーザーの呼び方（ひらがな）。サイトは「間違い探しメーカー」。
//
// 動くもの（1周3秒・6コマ、0.5秒ずつ。ゆったり）:
//   0〜2コマ目は、虫めがねが 左の絵から右の絵へ 1コマずつ さがして動く。
//   3コマ目で 右の絵のミニカーに 赤い丸がつく（見つけた）。4・5コマ目は そのまま。

const BG = "#a6dbf4";
const GRID = "#c2e7f8";
const NAVY = "#1e2a4a";
const WHITE = "#ffffff";
const YELLOW = "#ffd21e";
const SHADOW = "#7fb8d6";
const WOOD = "#d9a468";
const WOOD_D = "#c08a50";
const MAT = "#e8a89a";
const MAT_D = "#c98476";
const PLATE = "#ffffff";
const PLATE_D = "#d8dce4";
const EGG = "#ffd23a";
const KETCHUP = "#d8342a";
const CUP = "#d8342a";
const COFFEE = "#6a3a24";
const CAKE = "#fff4dc";
const BERRY = "#e8342e";
const CAR = "#e0302a";
const CAR_W = "#ffffff";
const GREEN = "#3c9a4a";
const FOUND = "#ff2a3a";
const LENS = "#d8f2ff";
const HANDLE = "#8a5a2a";

// ── 題字 ────────────────────────────────────────────────
// 「まちがいさがし」（Yusei Magic を焼いたもの）
const T_MACHIGAI = [
  ".....................#........................#.......",
  "...#................##.............#.........##..#....",
  "#####...#.......#..###.#...........#.....#..###..#....",
  "...#...#####...###.#...#....#...#####...###.#....#....",
  "#####...#.......#.##...#....#......#.....#.##....#....",
  "...#...##......##.#.#..#.....#.....#....##.#.#...#...#",
  "#..##......#...#..#.#..#.#...#..#..#....#..#.#...#...#",
  "#..#.......#...#.##.....#.......#.......#.##.....#...#",
  "###.....###...#..#..............#####..#..#.......###.",
];
// 「メーカー」（Zen Kaku Gothic New Black を焼いたもの）
const T_MAKER = [
  ".....#..............#............",
  ".....#..............##...........",
  "..####...........#######.........",
  "...##...#######....##.##..#######",
  "...###..#######....##.##..#######",
  "..##.#............##..##.........",
  "###..............##..##..........",
  ".................#...##..........",
];

const AROUND = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
] as const;

/** 紺のふち（8方向）をつけて置く */
function outlined(g: PixelGfx, x: number, y: number, rows: readonly string[], fill: string) {
  for (const [dx, dy] of AROUND) g.blit(x + dx, y + dy, rows, { "#": NAVY });
  g.blit(x, y, rows, { "#": fill });
}

// ── テーブルの絵（1枚）──────────────────────────────────
const CW = 29; // 白いふちを入れた幅
const CH = 16;

/** carUp: ミニカーが縦向き（右の絵）。左の絵は横向き */
function card(g: PixelGfx, x: number, y: number, carUp: boolean) {
  // 影・白いふち・木
  g.rect(x + 1, y + 1, CW, CH, SHADOW);
  g.rect(x, y, CW, CH, WHITE);
  g.rect(x + 1, y + 1, CW - 2, CH - 2, WOOD);
  for (const gy of [y + 4, y + 9, y + 13]) g.hline(x + 1, gy, CW - 2, WOOD_D);
  g.vline(x + 18, y + 1, 3, WOOD_D);
  // ランチョンマット
  g.rect(x + 6, y + 3, 17, 10, MAT_D);
  g.rect(x + 6, y + 3, 17, 9, MAT);
  // お皿とオムライス
  g.ellipse(x + 14, y + 8, 6, 4, PLATE_D);
  g.ellipse(x + 14, y + 7, 6, 4, PLATE);
  g.ellipse(x + 14, y + 7, 4, 2, EGG);
  // ケチャップのギザギザ
  for (let i = 0; i < 5; i++) g.px(x + 12 + i, y + 6 + (i % 2), KETCHUP);
  g.px(x + 18, y + 10, GREEN);
  g.px(x + 10, y + 10, KETCHUP);
  // フォーク（マットの右）
  g.vline(x + 21, y + 5, 6, PLATE_D);
  g.hline(x + 20, y + 4, 3, PLATE_D);
  // カップ（右上）
  g.disc(x + 25, y + 3, 2, CUP);
  g.px(x + 25, y + 3, COFFEE);
  // ケーキ（左上）
  g.poly(
    [
      [x + 2, y + 2],
      [x + 5, y + 2],
      [x + 3, y + 6],
    ],
    CAKE,
  );
  g.px(x + 3, y + 2, BERRY);
  // ミニカー（左下）。窓は白、タイヤは紺
  if (carUp) {
    g.rect(x + 2, y + 8, 3, 5, CAR);
    g.hline(x + 2, y + 9, 3, CAR_W);
    for (const [tx, ty] of [[x + 1, y + 9], [x + 5, y + 9], [x + 1, y + 11], [x + 5, y + 11]]) g.px(tx, ty, NAVY);
  } else {
    g.rect(x + 1, y + 10, 5, 3, CAR);
    g.vline(x + 4, y + 10, 3, CAR_W);
    for (const [tx, ty] of [[x + 2, y + 9], [x + 4, y + 9], [x + 2, y + 13], [x + 4, y + 13]]) g.px(tx, ty, NAVY);
  }
}

/** 赤い丸（線だけ・2ドットの太さ） */
function ring(g: PixelGfx, cx: number, cy: number, r: number) {
  for (let y = -r - 1; y <= r + 1; y++)
    for (let x = -r - 1; x <= r + 1; x++) {
      const d = Math.sqrt(x * x + y * y);
      if (d <= r + 0.5 && d > r - 0.6) g.px(cx + x, cy + y, FOUND);
    }
}

/** 虫めがね（レンズの中心 cx,cy） */
function loupe(g: PixelGfx, cx: number, cy: number) {
  g.line(cx + 2, cy + 2, cx + 4, cy + 4, HANDLE);
  g.line(cx + 3, cy + 2, cx + 5, cy + 4, HANDLE);
  g.disc(cx, cy, 3, NAVY);
  g.disc(cx, cy, 2, LENS);
  g.px(cx - 1, cy - 1, WHITE);
}

// ── 発行元の印 ──────────────────────────────────────────
const MARK = ["#...#", ".###.", "#####", "#o#o#", ".#o#."];
function mark(g: PixelGfx, body: string, eye: string) {
  g.blit(61, 33, MARK, { "#": body, o: eye });
}

const L = { x: 3, y: 13 };
const R = { x: 36, y: 15 };
/** 虫めがねの通り道（0〜2コマ目） */
const SEARCH: [number, number][] = [
  [L.x + 20, L.y + 6],
  [R.x - 3, R.y + 3],
  [R.x + 12, R.y + 9],
];

export const art: LabelArt = {
  slug: "machigai",
  swatch: [BG, WOOD, MAT, CAR, YELLOW],
  draw: (g, t) => {
    const k = Math.floor(t * 6) % 6;

    // ── 水色の方眼 ──────────────────────────────────────
    g.rect(0, 0, 68, 40, BG);
    for (let x = 4; x < 68; x += 7) g.vline(x, 0, 40, GRID);
    for (let y = 4; y < 40; y += 7) g.hline(0, y, 68, GRID);

    // ── 2枚の絵 ─────────────────────────────────────────
    card(g, L.x, L.y, false);
    card(g, R.x, R.y, true);

    if (k <= 2) {
      const [lx, ly] = SEARCH[k];
      loupe(g, lx, ly);
    } else {
      // 見つけた: 右の絵のミニカーに赤い丸
      ring(g, R.x + 3, R.y + 10, 4);
    }

    // ── 題字 ─────────────────────────────────────────────
    outlined(g, 3, 2, T_MACHIGAI, WHITE);
    outlined(g, 4, 31, T_MAKER, YELLOW);

    // ── ふち ─────────────────────────────────────────────
    g.frame(0, 0, 68, 40, NAVY);
    mark(g, NAVY, BG);
  },
};

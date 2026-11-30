import type { LabelArt } from "./types";
import type { PixelGfx } from "../gfx";

// マーラータンシミュレーター — 世界中の具から好きなだけ選んで、自分だけのマーラータンを作る。
// できたら、こすくまくんが見た目と栄養のバランスで採点する（うんち〜さいこうマッチョ）。
//
// 図の骨組み: 実物（OGの絵・3Dのどんぶり）どおり、木の机に置いた白いどんぶりを斜め上から見る。
//   赤いスープに、しいたけ・れんこん・青梗菜・えび・団子が山盛り。ラー油と唐辛子が浮いている。
//   題字「マーラータン」は Potta One（OFL・中華の看板のような太字）を焼いたもの。赤に焦げ茶のふち。
//   「シミュレーター」は、どんぶりの白い胴に赤で入れる（器に刷った屋号のように）。
//   字は もようがえ と同じ手描きの細いカタカナ。
//
// 動くもの（1周3秒・4コマ。ゆったり。2026-11-25 ユーザー「最近のカセット動きが激しい」）:
//   ゲームと同じく、具がひとつ上から落ちてきて、スープに入る。
//   0コマ目（止まっているときの絵）は、落ちる前のどんぶり。
//   1コマ目で上に具（しいたけ）、2コマ目でスープに着いてしぶき、3コマ目で波紋。

const WOOD = "#f0d4a4";
const WOOD_L = "#f8e4c2";
const WOOD_D = "#e0bc88";
const BOWL = "#ffffff";
const BOWL_S = "#e6e3dc";
const BOWL_D = "#c4beb2";
const EDGE = "#3a1a10";
const SOUP = "#e8582c";
const SOUP_D = "#c8401e";
const SOUP_L = "#ff8c4a";
const CHILI = "#a8180c";
const SESAME = "#fff0c0";
const RED = "#e33b2a";
const WHITE = "#ffffff";

// ── 題字（Potta One を焼いたもの）──────────────────────────
const T_MALA = [
  "#...................######...............##..............",
  "######...............#####...............####.......##...",
  "######..................................######.....###...",
  "...###..............#####...............###.###....###...",
  "....##....#######...######....#######...####.##.....#....",
  "######....#######......###....#######...######.........##",
  ".####.......####........##......####....#..###.......####",
  "..###..................###.................##.....#######",
  "..###.................###..................##.....####...",
  "...##.................##..................###.....##.....",
  "......................##..................##.............",
];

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

/** 赤い字に焦げ茶のふち、右下に影 */
function title(g: PixelGfx, x: number, y: number, rows: readonly string[]) {
  g.blit(x + 1, y + 2, rows, { "#": WOOD_D });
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
    g.blit(x + dx, y + dy, rows, { "#": EDGE });
  g.blit(x, y, rows, { "#": RED });
}

// ── 具（1ドットの濃いふちをつけて置く）───────────────────
// b 茶 / B 濃い茶 / w 白
const SHIITAKE = ["..bbbb..", ".bbwbbb.", "bbbbwbwb", "bwbwbbbb", ".bbbwbB.", "..BBBB.."];
const SHII_PAL = { b: "#8a5230", B: "#5e3418", w: "#f6e8cc" };
// c 生成り / h 穴 / s 影
const LOTUS = ["..cccc..", ".chcchc.", "cccccccc", "chcchcch", ".ccsccs.", "..ssss.."];
const LOTUS_PAL = { c: "#fbf2dc", h: "#b0703e", s: "#e2d2b2" };
// g 葉 / G 葉脈 / l 茎
const BOKCHOY = ["...ggg....", ".gggGggg..", "gggGgGgggl", "ggGggglll.", ".gggllll..", "...lll...."];
const BOK_PAL = { g: "#5cc04a", G: "#3a9438", l: "#e4f6c8" };
// o えび / O 濃い / w 白
const SHRIMP = ["..ooo..", ".owOOo.", "oO..wOo", "o....Oo", ".o..oO.", "..ooo.."];
const SHRIMP_PAL = { o: "#ffb09a", O: "#f06a4a", w: "#ffffff" };
// 団子
const BALL = [".www.", "wwwww", "wwwws", ".wss."];
const BALL_PAL = { w: "#fffaf0", s: "#d8cfc0" };
// ランチョンミート
const MEAT = ["pppppp", "pPpppp", "ppppPp", "PPPPPP"];
const MEAT_PAL = { p: "#f6a0a0", P: "#d87070" };
// えのき
const ENOKI = ["y.y.y", "yyyyy", ".yyy.", ".yyy.", ".yyy."];
const ENOKI_PAL = { y: "#f8f0c8" };

const INK = "#5a2414";
/** 具を濃いふちつきで置く */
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

// ── どんぶり（ふちの楕円の中心 34,22）────────────────────
const CX = 34;
const CY = 22;

function bowl(g: PixelGfx) {
  // 机に落ちる影
  g.ellipse(CX + 2, 38, 24, 3, "#00000022");
  // 胴（下へすぼまる）。y=22〜38
  for (let y = CY; y <= 38; y++) {
    const k = (y - CY) / (38 - CY);
    const hw = Math.round(27 - 7 * k * k);
    g.hline(CX - hw, y, hw * 2 + 1, BOWL);
    g.px(CX - hw, y, EDGE);
    g.px(CX + hw, y, EDGE);
    // 右がわの陰
    g.hline(CX + hw - 5, y, 5, BOWL_S);
    g.px(CX + hw - 1, y, BOWL_D);
  }
  g.hline(CX - 20, 38, 41, EDGE);
  // ふち
  g.ellipse(CX, CY, 27, 8, EDGE);
  g.ellipse(CX, CY, 26, 7, BOWL);
  // 内がわ（奥の壁が見える）
  g.ellipse(CX, CY, 24, 6, BOWL_S);
  // スープ
  g.ellipse(CX, CY + 1, 23, 5, SOUP);
  g.ellipse(CX + 3, CY + 3, 18, 2, SOUP_D);
  // ラー油の光
  for (const [x, y] of [
    [16, 21],
    [24, 25],
    [44, 25],
    [52, 22],
    [36, 26],
    [19, 24],
  ])
    g.hline(x, y, 2, SOUP_L);
  // 唐辛子とごま
  for (const [x, y] of [
    [14, 23],
    [30, 26],
    [48, 26],
    [55, 23],
  ])
    g.px(x, y, CHILI);
  for (const [x, y] of [
    [22, 26],
    [41, 26],
    [50, 24],
  ])
    g.px(x, y, SESAME);
}

function ingredients(g: PixelGfx) {
  // 奥から手前の順に、山盛りにする
  put(g, 22, 14, LOTUS, LOTUS_PAL);
  put(g, 31, 13, BOKCHOY, BOK_PAL);
  put(g, 41, 14, LOTUS, LOTUS_PAL);
  put(g, 14, 18, BALL, BALL_PAL);
  put(g, 50, 17, ENOKI, ENOKI_PAL);
  put(g, 29, 18, MEAT, MEAT_PAL);
  put(g, 18, 20, SHIITAKE, SHII_PAL);
  put(g, 36, 18, SHRIMP, SHRIMP_PAL);
  put(g, 45, 19, BOKCHOY, BOK_PAL);
  put(g, 27, 22, SHIITAKE, SHII_PAL);
  put(g, 54, 21, BALL, BALL_PAL);
}

// ── 発行元の印 ──────────────────────────────────────────
const MARK = ["#...#", ".###.", "#####", "#o#o#", ".#o#."];
function mark(g: PixelGfx, body: string, eye: string) {
  g.blit(61, 33, MARK, { "#": body, o: eye });
}

export const art: LabelArt = {
  slug: "malatang",
  swatch: [SOUP, BOWL, WOOD, "#5cc04a", RED],
  draw: (g, t) => {
    const s = Math.floor(t * 4) % 4;

    // ── 机（木目）────────────────────────────────────────
    g.rect(0, 0, 68, 40, WOOD);
    for (const [y, x, w] of [
      [3, 0, 22],
      [8, 40, 28],
      [13, 4, 14],
      [18, 56, 12],
      [27, 0, 8],
      [33, 58, 10],
    ])
      g.hline(x, y, w, WOOD_D);
    for (const [y, x, w] of [
      [5, 30, 20],
      [11, 0, 10],
      [24, 60, 8],
      [36, 0, 12],
    ])
      g.hline(x, y, w, WOOD_L);

    bowl(g);
    ingredients(g);

    // ── 題字 ─────────────────────────────────────────────
    title(g, 5, 2, T_MALA);
    // どんぶりの胴に「シミュレーター」
    g.blit(CX - 19, 30, T_SIM, { "#": RED });

    // ── 落ちてくる具（題字の前を通る）────────────────────
    const DX = 37;
    if (s === 1) put(g, DX, 7, SHIITAKE, SHII_PAL);
    if (s === 2) {
      put(g, DX, 15, SHIITAKE, SHII_PAL);
      // しぶき
      for (const [x, y] of [
        [DX - 3, 17],
        [DX + 10, 17],
        [DX - 2, 15],
        [DX + 9, 15],
      ])
        g.px(x, y, SOUP_L);
    }
    if (s === 3) {
      put(g, DX, 17, SHIITAKE, SHII_PAL);
      for (const x of [DX - 4, DX - 3, DX + 10, DX + 11]) g.px(x, 24, SOUP_L);
    }

    // ── ふち ─────────────────────────────────────────────
    g.frame(0, 0, 68, 40, EDGE);
    mark(g, RED, WHITE);
  },
};

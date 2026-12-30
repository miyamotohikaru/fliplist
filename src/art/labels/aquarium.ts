import type { LabelArt } from "./types";
import type { PixelGfx } from "../gfx";

// アクアリウムシミュレーター — こすくまくんと、自分だけの水槽を作る。
// 土・石・流木・水草・生き物・器具を置いて「完成」を押すと、こすくまくんが
// 構図・配色・環境・生き物・見せ方で採点する（うんち〜神の水景）。
//
// 図の骨組み: 実物（OGの絵）どおり、暗い部屋の水槽。上に白く光るLEDのライト。
//   水槽の中は、左に みどりの水草、右に 赤い水草、まんなかに 流木、手前に 石と 砂の小道。
//   ネオンテトラの群れが泳ぐ。題字は 水槽の下に、金色で2段。
//   題字は Kaisei Tokumin ExtraBold（OFL・明朝の太字）を焼いたもの。OGの金色の明朝の題字に合わせた。
//
// 動くもの（1周3秒・6コマ、0.5秒ずつ。ゆったり）:
//   ネオンテトラの群れが 右へ泳いで、また左へもどる。水草が ゆらゆら。泡がのぼる。
//   0コマ目（止まっているときの絵）は、群れが まんなかより少し左にいるところ。

const ROOM = "#0c1628";
const ROOM_L = "#16233a";
const LED = "#2a2e36";
const LED_ON = "#f4f8ff";
const RAY = "#1c4650";
const GLASS = "#6fa6b4";
const GLASS_L = "#a8d4de";
const WATER = "#123c44";
const WATER_D = "#0d2e36";
const SOIL = "#2a221c";
const SOIL_L = "#3e3228";
const SAND = "#b8ac94";
const SAND_D = "#8e846e";
const MOSS = "#4f9a3a";
const MOSS_L = "#7cc450";
const LEAF = "#5cb84a";
const LEAF_L = "#9ade5e";
const LEAF_D = "#2f7a34";
const RED_PLANT = "#d8462a";
const RED_L = "#f08a3a";
const RED_D = "#9a2a1e";
const WOOD = "#7a5638";
const WOOD_L = "#a8805a";
const WOOD_D = "#4e3624";
const ROCK = "#c8b07c";
const ROCK_D = "#8e7650";
const NEON_B = "#5ce0ff";
const NEON_R = "#ec3a4a";
const BUBBLE = "#9fd8e6";
const GOLD = "#e8c27a";
const GOLD_D = "#3a2c1a";

// ── 題字 ────────────────────────────────────────────────
// 「アクアリウム」（Kaisei Tokumin ExtraBold を焼いたもの）
const T_AQUA = [
  "..........##..............#....#...........",
  "#######...##.#.#######.##.##...###.....#...",
  ".#.#.##...####..#.#.##..#.##.##..##...##...",
  "...##....##.##....##....#.##.#...##...#....",
  "...#.....#..#.....#....##.##.#...#....#..#.",
  "..##.......##....##.......#.....##...######",
  "..#.......##.....#.......##....##...####..#",
  ".#......##......#.......##....##...........",
];
// 「シミュレーター」（Kaisei Tokumin ExtraBold を焼いたもの）
const T_SIM = [
  "##......###.........................##..........",
  ".##......##........##...............####........",
  "##...#..##.........##...#...........####........",
  "##..##..###...###..##..#..#######..#####.#######",
  ".#.##...###...###..##.##..#######..#.###.#######",
  "..##...##......##..####..............###........",
  "###.....###..#####.###..............##.#........",
  "##.......###.#......#.............###...........",
];

/** 金の字。右下に暗い影 */
function goldTitle(g: PixelGfx, x: number, y: number, rows: readonly string[]) {
  g.blit(x + 1, y + 1, rows, { "#": GOLD_D });
  g.blit(x, y, rows, { "#": GOLD });
}

// ── 水槽の中 ─────────────────────────────────────────────
const TX = 4; // 水槽の内がわ 左
const TW = 60; // 内がわの幅
const TOP = 6; // 水面
const BOTTOM = 21; // 底の下はし

/** 1本の茎の水草。sway で先が左右にゆれる */
function stem(g: PixelGfx, x: number, base: number, h: number, c: string, cl: string, sway: number) {
  for (let i = 0; i < h; i++) {
    const y = base - i;
    const dx = i > h / 2 ? sway : 0;
    g.px(x + dx, y, c);
    if (i % 2 === 0) {
      g.px(x + dx - 1, y, cl);
      g.px(x + dx + 1, y, c);
    }
  }
}

function aquascape(g: PixelGfx, k: number) {
  const sway = [0, 0, 1, 1, 0, 0][k];
  // 水
  g.rect(TX, TOP, TW, BOTTOM - TOP, WATER);
  g.rect(TX, BOTTOM - 7, TW, 7, WATER_D);
  // 上からの光のすじ
  for (const rx of [20, 30, 42]) g.line(rx, TOP, rx - 4, BOTTOM - 4, RAY);
  // 水面のきらめき
  g.hline(TX, TOP, TW, GLASS);
  for (let x = TX + 2; x < TX + TW; x += 5) g.px(x + (k % 2), TOP + 1, GLASS_L);

  // 左の みどりの水草（背の高い茂み）。ふさを重ねて、葉のつぶを散らす
  for (const [x, y, r] of [
    [7, BOTTOM - 6, 4],
    [11, BOTTOM - 8, 4],
    [6, BOTTOM - 11, 3],
    [10, BOTTOM - 13, 3],
    [15, BOTTOM - 6, 3],
  ])
    g.disc(x + (y < BOTTOM - 10 ? sway : 0), y, r, LEAF_D);
  for (const [x, y, r] of [
    [7, BOTTOM - 7, 3],
    [11, BOTTOM - 9, 3],
    [6, BOTTOM - 12, 2],
    [10, BOTTOM - 14, 2],
    [15, BOTTOM - 7, 2],
  ])
    g.disc(x + (y < BOTTOM - 10 ? sway : 0), y, r, LEAF);
  g.noise(TX, TOP + 1, 15, BOTTOM - TOP - 4, LEAF_L, 0.12, 3 + k);
  stem(g, 13, BOTTOM - 10, 4, LEAF, LEAF_L, sway);
  // 右の 赤い水草（同じように ふさを重ねる）
  for (const [x, y, r] of [
    [53, BOTTOM - 6, 4],
    [58, BOTTOM - 8, 4],
    [61, BOTTOM - 5, 3],
    [55, BOTTOM - 11, 3],
    [60, BOTTOM - 12, 3],
  ])
    g.disc(x - (y < BOTTOM - 10 ? sway : 0), y, r, RED_D);
  for (const [x, y, r] of [
    [53, BOTTOM - 7, 3],
    [58, BOTTOM - 9, 3],
    [61, BOTTOM - 6, 2],
    [55, BOTTOM - 12, 2],
    [60, BOTTOM - 13, 2],
  ])
    g.disc(x - (y < BOTTOM - 10 ? sway : 0), y, r, RED_PLANT);
  g.noise(49, TOP + 1, 15, BOTTOM - TOP - 4, RED_L, 0.12, 11 + k);

  // まんなかの 流木（根もとから 枝が3本）
  g.vline(33, BOTTOM - 9, 7, WOOD);
  g.vline(34, BOTTOM - 8, 6, WOOD_D);
  g.line(33, BOTTOM - 9, 28, TOP + 3, WOOD);
  g.line(34, BOTTOM - 9, 39, TOP + 2, WOOD);
  g.line(33, BOTTOM - 7, 25, BOTTOM - 10, WOOD_D);
  g.line(34, BOTTOM - 6, 43, BOTTOM - 11, WOOD);
  g.px(28, TOP + 3, WOOD_L);
  g.px(39, TOP + 2, WOOD_L);
  g.line(31, TOP + 7, 30, TOP + 4, WOOD_L);

  // 底: ソイル・砂の小道・苔のじゅうたん
  g.rect(TX, BOTTOM - 3, TW, 3, SOIL);
  g.hline(TX, BOTTOM - 3, TW, SOIL_L);
  g.poly(
    [
      [30, BOTTOM - 3],
      [37, BOTTOM - 3],
      [42, BOTTOM - 1],
      [26, BOTTOM - 1],
    ],
    SAND,
  );
  g.hline(31, BOTTOM - 2, 3, SAND_D);
  g.ellipse(13, BOTTOM - 2, 10, 1, MOSS);
  g.ellipse(53, BOTTOM - 2, 9, 1, MOSS);
  for (const mx of [8, 14, 19, 48, 54, 59]) g.px(mx, BOTTOM - 3, MOSS_L);

  // 石（穴のある 黄虎石）
  const rock = (cx: number, cy: number, r: number) => {
    g.disc(cx, cy, r, ROCK_D);
    g.disc(cx - 1, cy - 1, r - 1, ROCK);
    g.px(cx, cy - 1, ROCK_D);
    g.px(cx - 2, cy, ROCK_D);
  };
  rock(21, BOTTOM - 4, 3);
  rock(46, BOTTOM - 3, 2);
}

// ── ネオンテトラの群れ ───────────────────────────────────
// 群れの中の位置（左向きで描くときは反転する）
const SCHOOL = [
  [0, 0],
  [5, -2],
  [8, 1],
  [3, 3],
  [11, -1],
  [7, 4],
  [13, 2],
];
/** 1コマごとの 群れの左はし と 向き（1=右へ／-1=左へ） */
const SWIM: [number, number][] = [
  [17, 1],
  [21, 1],
  [25, 1],
  [27, -1],
  [23, -1],
  [19, -1],
];

function tetra(g: PixelGfx, x: number, y: number, dir: number) {
  // 3ドットの体: 上は青い線、下は赤。頭のほうは青だけ
  const head = dir > 0 ? x + 2 : x;
  const tail = dir > 0 ? x : x + 2;
  g.hline(x, y, 3, NEON_B);
  g.px(dir > 0 ? x : x + 1, y + 1, NEON_R);
  g.px(dir > 0 ? x + 1 : x + 2, y + 1, NEON_R);
  g.px(head, y + 1, "#d8e8f0");
  g.px(tail - dir, y, NEON_B);
}

// ── 発行元の印 ──────────────────────────────────────────
const MARK = ["#...#", ".###.", "#####", "#o#o#", ".#o#."];
function mark(g: PixelGfx, body: string, eye: string) {
  g.blit(61, 33, MARK, { "#": body, o: eye });
}

export const art: LabelArt = {
  slug: "aquarium",
  swatch: [ROOM, WATER, LEAF, RED_PLANT, GOLD],
  draw: (g, t) => {
    const k = Math.floor(t * 6) % 6;

    // ── 部屋 ────────────────────────────────────────────
    g.rect(0, 0, 68, 40, ROOM);
    g.ellipse(34, 14, 36, 14, ROOM_L);

    // ── LEDライト ──────────────────────────────────────
    g.rect(8, 1, 52, 2, LED);
    g.hline(9, 2, 50, LED_ON);
    g.vline(9, 3, 2, LED);
    g.vline(58, 3, 2, LED);

    // ── 水槽 ────────────────────────────────────────────
    g.frame(TX - 1, TOP - 1, TW + 2, BOTTOM - TOP + 2, GLASS);
    aquascape(g, k);
    // 泡（右の赤い水草のあいだから のぼる）
    for (let i = 0; i < 2; i++) {
      const by = BOTTOM - 5 - ((k * 2 + i * 6) % 12);
      g.px(45 + i, by, BUBBLE);
    }
    // 群れ
    const [sx, dir] = SWIM[k];
    for (const [dx, dy] of SCHOOL) {
      const fx = dir > 0 ? sx + dx : sx + 13 - dx;
      tetra(g, fx, 11 + dy, dir);
    }
    // ガラスの つや
    g.vline(TX, TOP + 1, 5, GLASS_L);
    // 台
    g.rect(TX - 2, BOTTOM + 1, TW + 4, 1, "#24324a");

    // ── 題字 ─────────────────────────────────────────────
    goldTitle(g, 4, 23, T_AQUA);
    goldTitle(g, 4, 31, T_SIM);

    // ── ふち ─────────────────────────────────────────────
    g.frame(0, 0, 68, 40, ROOM_L);
    mark(g, GOLD, ROOM);
  },
};

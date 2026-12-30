import type { LabelArt } from "./types";
import type { PixelGfx } from "../gfx";

// 教習所の教官シュミレーター — 教習車の助手席に座る教官になって、生徒の運転を見守る。
// となりの席から「ブレーキ」で止めたり、「なぐる」で止めたり、「乗っ取る」で運転を代わったりする。
//
// 図の骨組み: 実物（OGの絵）どおり、晴れた日の うめぼし教習所のコース。右に 黄色い教習車
//   （屋根に「教習車」の札・ドアに うめぼしの印・うしろに 初心者マーク・窓に 生徒と教官の頭）。
//   左に題字。「教習所の」は 青い札に白い字、「教官」は 黄色に紺の太いふち、
//   「シュミレーター」は 白に紺のふち（OGの題字の色分けのとおり）。
//   「教習所の」は Zen Maru Gothic Black、「教官」は RocknRoll One、「シュミレーター」は M PLUS Rounded 1c Black（どれも OFL）を焼いたもの。
//   題名の「シュミレーター」はサイトの表記のまま。
//
// 動くもの（1周3秒・6コマ、0.5秒ずつ。ゆったり）:
//   0〜2コマ目は、教習車が走っている（道の白線がうしろへ流れる）。
//   3コマ目で 教官のブレーキ。車が前へ1ドット つんのめって、タイヤのうしろに すべったあと、教官の頭の上に「！」。
//   4・5コマ目は止まったまま。

const SKY = "#8fd0ff";
const SKY_L = "#c4e8ff";
const CLOUD = "#ffffff";
const GROUND = "#e9d6a6";
const GROUND_D = "#cdb47e";
const LINE_W = "#ffffff";
const GRASS = "#7cc860";
const GRASS_D = "#4f9a40";
const NAVY = "#1e2a5a";
const BLUE = "#2f6fdc";
const BLUE_L = "#5c95f0";
const YELLOW = "#ffd21e";
const YELLOW_D = "#e8a010";
const CAR = "#ffd23a";
const CAR_D = "#d99a12";
const CAR_L = "#fff0a0";
const GLASS = "#bfe6ff";
const GLASS_D = "#7ab8e0";
const TIRE = "#2a2a30";
const HUB = "#c8ccd6";
const RED = "#e8342e";
const WHITE = "#ffffff";
const SKIN = "#f2c49a";
const HAIR = "#3a2a24";

// ── 題字 ────────────────────────────────────────────────
// 「教習所の」（Zen Maru Gothic Black を焼いたもの）
const T_KYOSHUJO = [
  ".....#...###.###........##.........",
  "######...########.########....###..",
  ".#######..###.###..##.#.....######.",
  "########.########..#######..#.##.#.",
  ".######....###.#..########.##.#..##",
  "####.##....####...###.#.#..##.#..##",
  "####.##...######..##..#.#..####..#.",
  "###..##...######..##.##.#...##.###.",
  ".####.##..######..#..#..#......##..",
  ".#................#.....#..........",
];
// 「教官」（RocknRoll One を焼いたもの）
const T_KYOKAN = [
  "..#..................#......",
  "..##..#.##..........###.....",
  "#######.##.....#############",
  ".######.#####..#############",
  "..###########..####.....#.##",
  "#########..#.....#########..",
  "..##..###.##.....##.....##..",
  ".#####..#.##.....#########..",
  "#######.####.....########...",
  "....##...##......##.........",
  ".#######.##......#########..",
  ".#####..####.....##.....##..",
  "...##..##.###....##....###..",
  "..###..#...##....#########..",
  "...##............##......#..",
];
// 「シュミレーター」（M PLUS Rounded 1c Black を焼いたもの）
const T_SHUMI = [
  ".##..........####..#.............####........",
  "..#..#..##...####..#.............#####.......",
  "###.##.####..##....#...#........##..##.......",
  ".#..##...##..####..#..##.######.#####..######",
  "...##....#.........#..#............##........",
  ".####....##.#####..####...........###........",
  ".##....####..#####.###...........###.........",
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

/** 「教官」: 黄色。下半分を 少し濃くして、ふちの下に もう1段の影 */
function kyokanTitle(g: PixelGfx, x: number, y: number) {
  g.blit(x + 1, y + 2, T_KYOKAN, { "#": NAVY });
  outlined(g, x, y, T_KYOKAN, YELLOW);
  const lower = T_KYOKAN.map((r, i) => (i >= Math.floor(T_KYOKAN.length * 0.6) ? r : r.replace(/#/g, ".")));
  g.blit(x, y, lower, { "#": YELLOW_D });
}

/** 「教習所の」: 青い札に白い字 */
function pillTitle(g: PixelGfx, x: number, y: number) {
  const w = T_KYOSHUJO[0].length + 6;
  const h = T_KYOSHUJO.length + 3;
  g.rect(x + 1, y - 1, w - 2, h + 2, NAVY);
  g.rect(x, y, w, h, NAVY);
  g.rect(x + 1, y, w - 2, h, BLUE);
  g.rect(x + 2, y + 1, w - 4, h - 2, BLUE);
  g.hline(x + 2, y, w - 4, BLUE_L);
  g.blit(x + 3, y + 2, T_KYOSHUJO, { "#": WHITE });
}

// ── 教習車（右向き）────────────────────────────────────
function car(g: PixelGfx, x: number, y: number) {
  // 車体
  g.rect(x - 1, y + 5, 29, 7, NAVY);
  g.rect(x, y + 6, 27, 5, CAR);
  g.hline(x, y + 6, 27, CAR_L);
  g.hline(x, y + 10, 27, CAR_D);
  g.px(x - 1, y + 5, SKY);
  g.px(x + 27, y + 5, SKY);
  // キャビン
  const cy = y + 1;
  g.rect(x + 5, cy, 16, 6, NAVY);
  g.rect(x + 6, cy + 1, 14, 5, CAR);
  g.rect(x + 7, cy + 2, 5, 3, GLASS);
  g.rect(x + 13, cy + 2, 6, 3, GLASS);
  g.px(x + 18, cy + 2, GLASS_D);
  g.px(x + 11, cy + 2, GLASS_D);
  // 窓の中: 運転席の生徒（前の窓）と 助手席の教官（うしろの窓・紺のぼうし）
  g.rect(x + 15, cy + 3, 2, 2, SKIN);
  g.hline(x + 15, cy + 2, 2, HAIR);
  g.rect(x + 9, cy + 3, 2, 2, SKIN);
  g.hline(x + 9, cy + 2, 2, NAVY);
  // 屋根の「教習車」の札
  g.frame(x + 9, cy - 3, 9, 4, NAVY);
  g.rect(x + 10, cy - 2, 7, 2, WHITE);
  g.hline(x + 11, cy - 1, 5, RED);
  // ドアの うめぼし教習所の白い札（赤い丸）
  g.rect(x + 9, y + 7, 8, 3, WHITE);
  g.px(x + 10, y + 8, RED);
  g.hline(x + 12, y + 8, 4, RED);
  // 初心者マーク（うしろ）
  g.px(x + 2, y + 7, "#3cb44a");
  g.px(x + 3, y + 7, YELLOW);
  g.px(x + 2, y + 8, "#3cb44a");
  g.px(x + 3, y + 8, YELLOW);
  // ライト
  g.px(x + 26, y + 7, WHITE);
  g.px(x, y + 7, RED);
  // タイヤ
  for (const wx of [x + 6, x + 21]) {
    g.disc(wx, y + 11, 3, NAVY);
    g.disc(wx, y + 11, 2, TIRE);
    g.px(wx, y + 11, HUB);
  }
}

// ── 発行元の印 ──────────────────────────────────────────
const MARK = ["#...#", ".###.", "#####", "#o#o#", ".#o#."];
function mark(g: PixelGfx, body: string, eye: string) {
  g.blit(61, 33, MARK, { "#": body, o: eye });
}

const CAR_X = 37;
const CAR_Y = 17;
/** 道の白線の流れ（止まったら動かない） */
const SCROLL = [0, 3, 6, 8, 8, 8];
/** つんのめり: 3コマ目で前へ1ドット、4コマ目でゆりもどし */
const NUDGE = [0, 0, 0, 1, 0, 0];

export const art: LabelArt = {
  slug: "kyokan",
  swatch: [SKY, CAR, BLUE, NAVY, GROUND],
  draw: (g, t) => {
    const k = Math.floor(t * 6) % 6;

    // ── 空とコース ──────────────────────────────────────
    g.rect(0, 0, 68, 40, SKY);
    g.rect(0, 0, 68, 5, SKY_L);
    // 雲
    g.ellipse(56, 8, 7, 2, CLOUD);
    g.ellipse(52, 6, 4, 2, CLOUD);
    g.ellipse(60, 6, 3, 2, CLOUD);
    // 遠くの植えこみ
    g.rect(0, 22, 68, 3, GRASS);
    for (let x = 0; x < 68; x += 4) g.disc(x + 1, 22, 2, GRASS);
    g.hline(0, 24, 68, GRASS_D);
    // コース
    g.rect(0, 25, 68, 15, GROUND);
    g.hline(0, 25, 68, GROUND_D);
    // 白線（流れる）
    for (let x = -12; x < 80; x += 12) {
      const sx = x - (SCROLL[k] % 12);
      g.hline(sx, 37, 6, LINE_W);
    }
    // 止まる線
    g.hline(0, 33, 68, GROUND_D);

    // ── 教習車 ──────────────────────────────────────────
    car(g, CAR_X + NUDGE[k], CAR_Y);
    if (k === 3) {
      // すべったあと と「！」
      g.hline(CAR_X + 1, CAR_Y + 14, 4, TIRE);
      g.hline(CAR_X + 16, CAR_Y + 14, 4, TIRE);
      g.vline(CAR_X + 10, CAR_Y - 9, 3, RED);
      g.px(CAR_X + 10, CAR_Y - 5, RED);
      // 前へ とぶ 線
      g.hline(CAR_X + 29, CAR_Y + 4, 2, NAVY);
      g.hline(CAR_X + 29, CAR_Y + 8, 2, NAVY);
    } else if (k <= 2) {
      // 走っている けむり
      g.px(CAR_X - 3 - (k % 2), CAR_Y + 11, WHITE);
      g.px(CAR_X - 5, CAR_Y + 10 - (k % 2), WHITE);
    }

    // ── 題字 ─────────────────────────────────────────────
    pillTitle(g, 2, 2);
    kyokanTitle(g, 4, 16);
    outlined(g, 3, 32, T_SHUMI, WHITE);

    // ── ふち ─────────────────────────────────────────────
    g.frame(0, 0, 68, 40, NAVY);
    mark(g, WHITE, NAVY);
  },
};

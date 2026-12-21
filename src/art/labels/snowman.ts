import type { LabelArt } from "./types";
import type { PixelGfx } from "../gfx";

// ゆきだるまシミュレーター — 雪玉を転がして、自分だけの雪だるまを作る。
// 雪の上を通ると玉が大きくなる。できたら かざって、こすくまくんが採点する（うんち〜ゆきだるまの神）。
//
// 図の骨組み: 実物（OGの絵）どおり、雪の庭。右に できあがった雪だるま
//   （あかい ニットぼう・あかい マフラー・すみの め・にんじんの はな・ほっぺ・えだの うで・ボタン）。
//   うしろに雪のつもった もみの木。左上に題字。
//   題字「ゆきだるま」は Kosugi Maru（Apache 2.0・丸ゴシック）を少し太らせて焼いたもの。紺の字に雪がつもる。
//   「シミュレーター」は もようがえ と同じ手描きのカタカナを、マフラーの赤で。
//
// 動くもの（1周3秒・6コマ、0.5秒ずつ。ゆったり）:
//   下の雪の上を、雪玉が左から右へ ころがっていく。通ったあとは雪がはがれて、玉は少しずつ大きくなる。
//   0コマ目（止まっているときの絵）は、いちばん大きくなったところ。雪は ちらちら降っている。

const SKY = "#d6ebf8";
const SKY_L = "#eaf5fc";
const SNOW = "#ffffff";
const SNOW_S = "#e2eef8";
const SNOW_D = "#b8cfe4";
const LINE = "#4a6a8e";
const TRACK = "#a8bfd6";
const PINE = "#2f7a4a";
const PINE_D = "#215c38";
const TRUNK = "#6a4428";
const RED = "#d8392f";
const RED_D = "#a82820";
const COAL = "#2a2a30";
const CARROT = "#f08a2a";
const CHEEK = "#f6a8b8";
const TWIG = "#7a5232";
const NAVY = "#2c4a78";
const GRASS = "#8fb86a";
const GRASS_D = "#5f8a48";
const DIRT = "#9a7a56";

// ── 題字 ────────────────────────────────────────────────
// 「ゆきだるま」（Kosugi Maru を少し太らせて焼いたもの）
const T_YUKI = [
  "...........................#...................",
  "....##.......##.......##..###..######.....##...",
  "#..####...########.##########.....##...########",
  "#.######...#######...##..........##.......##...",
  "###.##.##.########...##.####....####...########",
  "##..##.##......##....##.#.....#######...#######",
  "###.##.##..#######...#........##....##..####...",
  "#.######..##........##.#.......####.##.#######.",
  "#..####...##........##.##......##.#.##.##.##.##",
  "...##......######...#..######..######..#####..#",
  "..##.....................................#.....",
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

/** 紺の字に、雪が つもる（各列のいちばん上に白を1ドット）。右下に うすい影 */
function snowTitle(
  g: PixelGfx,
  x: number,
  y: number,
  rows: readonly string[],
  ink: string,
) {
  g.blit(x + 1, y + 1, rows, { "#": SNOW_D });
  g.blit(x, y, rows, { "#": ink });
  const w = rows[0].length;
  for (let cx = 0; cx < w; cx++)
    for (let cy = 0; cy < rows.length; cy++)
      if (rows[cy][cx] === "#" && (cy === 0 || rows[cy - 1][cx] !== "#")) {
        g.px(x + cx, y + cy - 1, SNOW);
      }
}

// ── もみの木（雪がつもっている）────────────────────────────
function pine(g: PixelGfx, cx: number, top: number, h: number) {
  g.rect(cx - 1, top + h - 2, 2, 4, TRUNK);
  const tiers = 3;
  for (let i = 0; i < tiers; i++) {
    const ty = top + Math.floor((i * h) / (tiers + 0.5));
    const hw = 2 + i * 2;
    const th = Math.floor(h / tiers) + 2;
    for (let y = 0; y < th; y++) {
      const w = Math.round(((y + 1) / th) * hw);
      g.hline(cx - w, ty + y, w * 2, y === th - 1 ? PINE_D : PINE);
    }
    // 枝につもった雪
    g.hline(cx - Math.round(hw * 0.5), ty + 1, Math.round(hw * 0.7), SNOW);
  }
}

// ── 雪だるま ─────────────────────────────────────────────
function snowball(g: PixelGfx, cx: number, cy: number, r: number) {
  g.disc(cx, cy, r + 1, LINE);
  g.disc(cx, cy, r, SNOW);
  // 右下に影
  g.disc(cx + 1, cy + 1, r - 1, SNOW_S);
  g.disc(cx - 1, cy - 1, r - 2, SNOW);
}

function snowman(g: PixelGfx) {
  const cx = 58;
  // えだの うで
  g.line(51, 27, 45, 22, TWIG);
  g.line(47, 24, 46, 21, TWIG);
  g.line(65, 27, 67, 25, TWIG);
  // からだ・あたま
  snowball(g, cx, 31, 7);
  snowball(g, cx, 18, 5);
  // ボタン
  g.px(cx, 30, COAL);
  g.px(cx, 33, COAL);
  // かお
  g.px(cx - 2, 17, COAL);
  g.px(cx + 2, 17, COAL);
  g.hline(cx, 19, 2, CARROT);
  g.px(cx - 3, 19, CHEEK);
  g.px(cx + 4, 19, CHEEK);
  // あかい ニットぼう
  g.rect(cx - 4, 11, 9, 3, RED);
  g.hline(cx - 3, 10, 7, RED);
  g.hline(cx - 2, 9, 5, RED);
  g.hline(cx - 5, 13, 11, RED_D);
  g.disc(cx, 7, 1, SNOW);
  // あかい マフラー
  g.hline(cx - 5, 23, 11, RED);
  g.hline(cx - 4, 24, 9, RED_D);
  g.rect(cx + 2, 25, 2, 4, RED);
}

// ── ころがる雪玉 ───────────────────────────────────────────
// 1段ごとの 位置（玉の中心x）と 大きさ
const ROLL = [
  { x: 7, r: 3 },
  { x: 13, r: 3 },
  { x: 19, r: 4 },
  { x: 26, r: 5 },
  { x: 32, r: 5 },
  { x: 39, r: 6 },
];
const GROUND_Y = 36; // 玉が のっている雪の面

function rollingBall(g: PixelGfx, step: number) {
  const { x, r } = ROLL[step];
  // 通ったあと: 雪がはがれて、下の草と土が見える
  const end = x - 1;
  if (end > 3) {
    g.rect(3, GROUND_Y - 3, end - 3, 4, SNOW_D);
    g.rect(3, GROUND_Y - 2, end - 3, 3, GRASS);
    for (let px = 4; px < end; px += 3)
      g.px(px, GROUND_Y - 1 + (px % 2), GRASS_D);
    for (let px = 6; px < end; px += 7) g.hline(px, GROUND_Y, 2, DIRT);
  }
  const cy = GROUND_Y - r;
  snowball(g, x, cy, r);
  // まわっているのがわかるように、まきこんだ土と草を少し
  for (const [a0, c] of [
    [0, DIRT],
    [2.4, GRASS_D],
  ] as const) {
    const a = a0 + step * 1.1;
    g.px(
      x + Math.round(Math.cos(a) * (r - 1.5)),
      cy + Math.round(Math.sin(a) * (r - 1.5)),
      c,
    );
  }
}

// ── 降る雪 ──────────────────────────────────────────────
const FLAKES = [
  [8, 26],
  [22, 28],
  [34, 22],
  [44, 6],
  [52, 1],
  [64, 8],
  [40, 15],
  [15, 31],
];

// ── 発行元の印 ──────────────────────────────────────────
const MARK = ["#...#", ".###.", "#####", "#o#o#", ".#o#."];
function mark(g: PixelGfx, body: string, eye: string) {
  g.blit(61, 33, MARK, { "#": body, o: eye });
}

export const art: LabelArt = {
  slug: "snowman",
  swatch: [SKY, SNOW, RED, PINE, CARROT],
  draw: (g, t) => {
    const k = Math.floor(t * 6) % 6;
    const step = (k + 5) % 6; // 0コマ目は いちばん大きい玉

    // ── 空と雪の庭 ───────────────────────────────────────
    g.rect(0, 0, 68, 40, SKY);
    g.rect(0, 0, 68, 6, SKY_L);
    pine(g, 47, 4, 14);
    pine(g, 66, 2, 16);
    g.ellipse(34, 30, 44, 12, SNOW_S);
    g.rect(0, 26, 68, 14, SNOW);
    g.hline(0, 25, 68, SNOW_S);
    // 雪の ふくらみ と きらきら
    g.ellipse(12, 29, 9, 1, SNOW_S);
    g.ellipse(34, 28, 6, 1, SNOW_S);
    for (const [sx, sy] of [
      [6, 27],
      [24, 30],
      [44, 33],
    ]) {
      g.px(sx, sy, SNOW_D);
      g.px(sx + 1, sy + 1, SNOW_S);
    }

    snowman(g);
    rollingBall(g, step);

    // 降る雪（コマごとに少しずつ下へ）
    for (const [fx, fy] of FLAKES) {
      const y = (fy + k * 2) % 40;
      const x = fx + (k % 2);
      g.px(x, y, SNOW);
    }

    // ── 題字 ─────────────────────────────────────────────
    snowTitle(g, 3, 3, T_YUKI, NAVY);
    g.blit(5, 17, T_SIM, { "#": SNOW_D });
    g.blit(4, 16, T_SIM, { "#": RED });

    // ── ふち ─────────────────────────────────────────────
    g.frame(0, 0, 68, 40, LINE);
    mark(g, SNOW, LINE);
  },
};

import type { LabelArt } from "./types";
import type { PixelGfx } from "../gfx";

// おべんとうシミュレーター — 好きなおかずを好きなだけ詰めて、自分だけのお弁当を作る。
// できたら、こすくまくんが いろどり・つめかた・バランス・しなかず・ひとてま で採点する。
//
// 図の骨組み: 実物（OGの絵・3Dのわっぱ）どおり、お弁当を真上から見る。ラベル全体がお弁当箱。
//   ふちは わっぱ の木。上の段におかず（卵焼き・から揚げ・ポテトサラダのカップ・たこさんウインナー・
//   ブロッコリー・ミニトマト）、草のバランで区切って、下はごはん。
//   題字「おべんとう」は、ごはんの上に のり で切って貼った字（ゲームの「かざり：のりを切って貼る」）。
//   書体は Kiwi Maru Medium（OFL）を焼いて、のりの帯らしく横に1ドット太らせた。
//   「シミュレーター」は ケチャップ でしぼった字（ゲームの「しぼる」）。もようがえ と同じ手描きのカタカナ。
//   右に梅干し。
//
// 動くもの（1周3秒・6コマ、0.5秒ずつ。ゆったり）:
//   0コマ目（止まっているときの絵）は、できあがったお弁当。
//   1コマ目で ケチャップの字が消えて、ケチャップのボトルが来る → 2〜4コマ目で「シミ」「シミュレ」「シミュレータ」と
//   しぼって書いていく → 5コマ目で書きおわって、ボトルはいなくなる。

const TABLE = "#8a5a32";
const WOOD = "#e2c08e";
const WOOD_L = "#efd6ac";
const WOOD_D = "#b98a52";
const EDGE = "#5a3a1e";
const BOX_IN = "#e9d2a6";
const RICE = "#fbfaf3";
const RICE_S = "#ebe7d8";
const NORI = "#1e2721";
const NORI_L = "#3a4a3e";
const KETCHUP = "#d42c22";
const KETCHUP_L = "#f0584a";
const INK = "#4a2a14";

// ── 題字 ────────────────────────────────────────────────
// 「おべんとう」（Kiwi Maru Medium を焼いたもの。「と」だけは焼くと崩れるので手で組んだ）
const T_BENTO = [
  "...................................................###..",
  "..#........................##........#.............####.",
  "..###............###.......#.........#..................",
  "#####.###.....##..#.......##.........##..##........####.",
  "..##....#....####.........#...........###.........##..#.",
  "...#####....##..##........#..........##...............##",
  "..##...##...#.....##.....####...#...#.................##",
  ".###....#..........##....##.#..##...#.................#.",
  "##.#...##...............##..####....#................##.",
  ".###.###................#....##......######........###..",
  "...................................................#....",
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
/** しぼって書いていく区切り（字の右はし）。シミ／シミュレ／シミュレータ／全部 */
const SIM_CUTS = [0, 11, 22, 35, 39];

// ── おかず（1ドットの濃いふちをつけて置く）──────────────────
// 卵焼き: y 黄 / Y 巻いた線
const TAMAGO = ["yyyyyyyyy", "yYYYYYYYy", "yYyyyyyYy", "yYyYYYyYy", "yYyyyyyYy", "yyyyyyyyy"];
const TAMAGO_PAL = { y: "#ffd84a", Y: "#e9a628" };
// から揚げ: k 衣 / K 濃い / h 光
const KARAAGE = [".kkk.k.", "kkhkkkk", "khkkKkk", "kkkkkKk", ".kKkkk.", "..kkk.."];
const KARAAGE_PAL = { k: "#c8742c", K: "#9a521c", h: "#eaa456" };
// ポテトサラダ（ピンクのシリコンカップ）: p カップ / c ポテト / o にんじん / g グリンピース
const POTATO = [
  ".p.ppp.p.",
  "ppcccccpp",
  ".ccocgcc.",
  "pccccccop",
  ".cgcccgc.",
  "pccocccpp",
  ".ppcccpp.",
  "..p.p.p..",
];
const POTATO_PAL = { p: "#ff8fb8", c: "#f8eec4", o: "#f0883a", g: "#6cc04a" };
// たこさんウインナー: r 赤 / R 濃い / e 目 / w 光
const TAKO = [".rrrr.", "rwrrrr", "rerrer", "rrrrrr", "rRrRrR", "r.r.r."];
const TAKO_PAL = { r: "#ec4a3e", R: "#b8302a", e: "#2a1410", w: "#ff9a8a" };
// ブロッコリー: g 房 / G 濃い / s 茎
const BROCCOLI = [".gg.gg.", "gGgggGg", "ggGgGgg", ".gggg..", "..ss...", "..ss..."];
const BROCCOLI_PAL = { g: "#4caf3a", G: "#2e8a2c", s: "#b6dc7a" };
// ミニトマト: t 赤 / w 光 / v へた
const TOMATO = [".vv.", "tvwt", "tttt", ".tt."];
const TOMATO_PAL = { t: "#e8302a", w: "#ff9a8a", v: "#3a9a3a" };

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

// ── わっぱ（ラベル全体がお弁当箱）──────────────────────────
// 中は x4〜63、y4〜35。ふちは3ドット
function box(g: PixelGfx) {
  g.rect(0, 0, 68, 40, TABLE);
  // 角を丸めた板
  const round = (x: number, y: number, w: number, h: number, r: number, c: string) => {
    g.rect(x + r, y, w - r * 2, h, c);
    g.rect(x, y + r, w, h - r * 2, c);
    for (let i = 0; i < r; i++) {
      const cut = r - i - (i === 0 ? 0 : 1);
      g.hline(x + Math.max(0, cut), y + i, w - Math.max(0, cut) * 2, c);
      g.hline(x + Math.max(0, cut), y + h - 1 - i, w - Math.max(0, cut) * 2, c);
    }
  };
  round(1, 1, 66, 38, 4, EDGE);
  round(2, 2, 64, 36, 3, WOOD);
  // 木目
  g.hline(6, 2, 20, WOOD_L);
  g.hline(40, 37, 18, WOOD_D);
  g.vline(2, 12, 14, WOOD_L);
  g.vline(65, 10, 16, WOOD_D);
  // 内がわ
  g.rect(4, 4, 60, 32, EDGE);
  g.rect(5, 4, 58, 31, BOX_IN);
}

function okazu(g: PixelGfx) {
  // 上の段（y4〜12）。すきまから見える箱の底に、レタスを敷く
  g.rect(5, 4, 58, 9, "#9ed46a");
  g.hline(5, 4, 58, "#7cbc4c");
  put(g, 6, 5, TAMAGO, TAMAGO_PAL);
  put(g, 17, 6, KARAAGE, KARAAGE_PAL);
  put(g, 26, 4, POTATO, POTATO_PAL);
  put(g, 37, 6, TAKO, TAKO_PAL);
  put(g, 45, 5, BROCCOLI, BROCCOLI_PAL);
  put(g, 54, 7, TOMATO, TOMATO_PAL);
  put(g, 58, 5, TOMATO, TOMATO_PAL);
}

/** 草のバラン（ぎざぎざの仕切り） */
function baran(g: PixelGfx) {
  for (let x = 5; x < 63; x++) {
    const h = [3, 2, 1][x % 3];
    g.vline(x, 14 - h, h, x % 3 === 0 ? "#2e9a48" : "#4cbc5e");
  }
  g.hline(5, 14, 58, "#2e9a48");
}

function rice(g: PixelGfx) {
  g.rect(5, 15, 58, 20, RICE);
  // 米つぶ
  for (let y = 15; y < 35; y++)
    for (let x = 5; x < 63; x++) if (((x * 7919) ^ (y * 104729)) % 13 === 0) g.hline(x, y, 2, RICE_S);
  // ごま
  for (const [x, y] of [
    [7, 16],
    [60, 17],
    [48, 34],
    [57, 25],
    [6, 33],
  ])
    g.px(x, y, "#2a2622");
}

function umeboshi(g: PixelGfx) {
  g.disc(54, 30, 3, "#8a1c26");
  g.disc(54, 30, 2, "#c8283a");
  g.px(53, 29, "#f07080");
  g.px(55, 31, "#a82030");
}

/** のりの字（横に1ドット太らせる） */
function noriTitle(g: PixelGfx, x: number, y: number) {
  g.blit(x + 1, y, T_BENTO, { "#": NORI });
  g.blit(x, y, T_BENTO, { "#": NORI });
  // のりのつや（左上だけ少し明るく）
  g.blit(x, y, T_BENTO.slice(0, 1), { "#": NORI_L });
}

/** ケチャップの字。upto は書きおわった列（字の右はし） */
function ketchupTitle(g: PixelGfx, x: number, y: number, upto: number) {
  if (upto <= 0) return;
  const part = T_SIM.map((r) => r.slice(0, upto));
  g.blit(x + 1, y + 1, part, { "#": "#e8c8b8" }); // ごはんに落ちる影
  g.blit(x, y, part, { "#": KETCHUP });
}

// ケチャップのボトル（口を下に向けて しぼる）
const BOTTLE = [".rrr.", "rRrrr", "rwwwr", "rrrrr", ".rrr.", "..c..", "..c.."];
function bottle(g: PixelGfx, tipX: number, tipY: number) {
  const x = tipX - 2;
  const y = tipY - 6;
  const pal = { r: KETCHUP, R: KETCHUP_L, w: "#fff4e0", c: "#f6f0e4" };
  const mask: Record<string, string> = { r: INK, R: INK, w: INK, c: INK };
  for (const [dx, dy] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ])
    g.blit(x + dx, y + dy, BOTTLE, mask);
  g.blit(x, y, BOTTLE, pal);
}

// ── 発行元の印 ──────────────────────────────────────────
const MARK = ["#...#", ".###.", "#####", "#o#o#", ".#o#."];
function mark(g: PixelGfx, body: string, eye: string) {
  g.blit(61, 33, MARK, { "#": body, o: eye });
}

export const art: LabelArt = {
  slug: "bento",
  swatch: [WOOD, RICE, "#ffd84a", "#ec4a3e", "#4caf3a"],
  draw: (g, t) => {
    const k = Math.floor(t * 6) % 6;

    box(g);
    okazu(g);
    baran(g);
    rice(g);
    umeboshi(g);
    noriTitle(g, 6, 16);

    // ケチャップで「シミュレーター」をしぼる
    const SX = 6;
    const SY = 27;
    const upto = k === 0 || k === 5 ? 39 : SIM_CUTS[k - 1];
    ketchupTitle(g, SX, SY, upto);
    if (k >= 1 && k <= 4) bottle(g, SX + Math.max(1, upto), SY + 3);

    // ── ふち ─────────────────────────────────────────────
    g.frame(0, 0, 68, 40, EDGE);
    mark(g, "#fff4e0", EDGE);
  },
};

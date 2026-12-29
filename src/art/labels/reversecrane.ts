import type { LabelArt } from "./types";
import type { PixelGfx } from "../gfx";

// おえかきぬいぐるみバトル — 描いた絵がぬいぐるみになって、クレーンゲームの景品になる。
// 8人で景品の山の上を走りまわって、アームを取り合う（GETされた回数で順位が決まる）。
//
// 図の骨組み: 実物（OGの絵）どおり、夜のクレーンゲームの中。右に、アームにつかまれた
//   クレヨンで描いた青いぬいぐるみ（白い目・べろ・ピンクのほっぺ・頭に黄色いわっか）。
//   下はパステルの景品の山。そこから ピンクのぬいぐるみ（これも誰かの絵）が跳んで、アームを取りにいく。
//   上のふちには筐体の電飾。左に題字を3段。
//   「おえかき」は Klee One SemiBold（OFL・えんぴつの手本の字）を焼いて、1字ずつクレヨンの色で。
//   「ぬいぐるみ」は Mochiy Pop One（OFL・丸くて太い字）を焼いて、クリームにピンクの影。
//   「バトル」は Dela Gothic One（OFL・いちばん太い字）を焼いて、黄色に濃いふち。
//
// 動くもの（1周3秒・6コマ、0.5秒ずつ。ゆったり）:
//   アームと青いぬいぐるみが ゆらゆら揺れて、足をばたつかせる。
//   ピンクのぬいぐるみが山から跳んで、いちばん高いところで青い子の足に手がとどく（星が出る）→ また山へ。
//   0コマ目（止まっているときの絵）は、ピンクの子が山の上で構えているところ。電飾は1コマごとに入れ替わる。

const NIGHT = "#1c1640";
const NIGHT_D = "#120e2c";
const WALL = "#2a2258";
const GLOW = "#3b3078";
const FRAME = "#e86aa0";
const BULB_A = "#ffe27a";
const BULB_B = "#ff8fc0";
const BULB_OFF = "#5a3a6e";
const METAL = "#c8ccd6";
const METAL_L = "#f2f4f8";
const METAL_D = "#7a7f8e";
const TIP = "#ec5a7e";
const CREAM = "#fff6e8";
const YELLOW = "#ffd23f";
const ORANGE = "#f08a2a";

// ── 題字 ────────────────────────────────────────────────
// 「おえかき」（Klee One SemiBold を焼いたもの）
const T_OEKAKI = [
  "..........................#...",
  "..#.......###.....#.......###.",
  ".######....##.....##.#...####.",
  "###...#..####...####.##...####",
  "..####....##.....#.#..#...###.",
  ".###.##...##....##.#...#.#..##",
  "####.##..#.#.....###.....##...",
  ".##.##..#..####...#.......###.",
];
/** 1字ずつ クレヨンの色（字の左はし・右はし） */
const OEKAKI_CRAYON: [number, number, string][] = [
  [0, 7, "#ff6b6b"],
  [8, 14, "#ffd23f"],
  [15, 23, "#7ad86a"],
  [24, 30, "#6ec4ff"],
];
// 「ぬいぐるみ」（Mochiy Pop One を焼いたもの）
const T_NUIGURUMI = [
  "....##................#...#####...###....",
  ".#.###...##...##....###...#####...###..#.",
  ".######..##...###..###.##....##.....#..#.",
  ".##.#.##.##....##.###..#...####....###.#.",
  "#####.##.##.......##......######..######.",
  "#.######..#.......##...........#.##.#.###",
  "#.######..##.#....###.....###..#.#.##..##",
  "#####.##..####.....####...######.####.##.",
  "###.####...###.......###..######..##..#..",
  ".....#......................##...........",
];
// 「バトル」（Dela Gothic One を焼いたもの）
const T_BATTLE = [
  ".........##...........................",
  "...##.#####...####..........###.###...",
  "..###.####....####..........###.###...",
  "..###..###....#####.........###.###...",
  "..###..####...##########....###.###...",
  ".####..####...##########....###.###.#.",
  ".####...###...####.#####....###.######",
  "####....####..####.....#..#####.######",
  "####....####..####........####..#####.",
  "..#......#....####.........##....##...",
];

const AROUND = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const;

function oekakiTitle(g: PixelGfx, x: number, y: number) {
  for (const [a, b, c] of OEKAKI_CRAYON) {
    const part = T_OEKAKI.map((r) => r.slice(a, b));
    g.blit(x + a + 1, y + 1, part, { "#": NIGHT_D });
    g.blit(x + a, y, part, { "#": c });
  }
}

function nuiTitle(g: PixelGfx, x: number, y: number) {
  g.blit(x + 1, y + 1, T_NUIGURUMI, { "#": FRAME });
  g.blit(x, y, T_NUIGURUMI, { "#": CREAM });
}

function battleTitle(g: PixelGfx, x: number, y: number) {
  for (const [dx, dy] of AROUND) g.blit(x + dx, y + dy, T_BATTLE, { "#": NIGHT_D });
  g.blit(x + 1, y + 1, T_BATTLE, { "#": NIGHT_D });
  g.blit(x + 1, y + 2, T_BATTLE, { "#": NIGHT_D });
  g.blit(x, y + 1, T_BATTLE, { "#": ORANGE });
  g.blit(x, y, T_BATTLE, { "#": YELLOW });
}

// ── クレヨンで描いた 青いぬいぐるみ ─────────────────────────
// b 青 / B 濃い青 / l 明るい青 / w 白（クレヨンの目）/ k 黒 / p ほっぺ / t べろ / y わっか
const BLUE = [
  ".....yyy.....",
  "....y...y....",
  "...lbbbbbb...",
  "..lbbbbbbbbb.",
  ".lwwwbbbwwwb.",
  ".lwwkwbbwkwbb",
  "bbwwwbbbwwwbb",
  "bbbbbbbbbbbbb",
  "bpbkbbbbbkbpb",
  "bbbbkkkkkbbbB",
  "bbbbbbtbbbbBB",
  ".bbbbbbbbbbB.",
];
const BLUE_PAL = {
  b: "#46b4e8",
  B: "#2e86c0",
  l: "#8cd6f6",
  w: "#fffbe8",
  k: "#1a1420",
  p: "#ff8fb0",
  t: "#ffd8e0",
  y: "#ffd23f",
};
const BLUE_FEET = [
  [".bB......bB..", ".bB.......bB."],
  ["..bB.....bB..", ".bB......bB.."],
];

// ── 跳んでくる ピンクのぬいぐるみ（ねこの絵）─────────────────
// p ピンク / P 濃い / k 目 / r くち
const PINK = [
  "p.....p",
  "pp...pp",
  "ppppppp",
  "pkpppkp",
  "ppprppp",
  "PpppppP",
  ".pP.Pp.",
];
const PINK_PAL = { p: "#ff9ccc", P: "#d86aa0", k: "#1a1420", r: "#c83a6a" };

function plush(g: PixelGfx, x: number, y: number, rows: readonly string[], pal: Record<string, string>) {
  const mask: Record<string, string> = {};
  for (const k of Object.keys(pal)) mask[k] = NIGHT_D;
  for (const [dx, dy] of AROUND) g.blit(x + dx, y + dy, rows, mask);
  g.blit(x, y, rows, pal);
}

// ── アーム ─────────────────────────────────────────────
function claw(g: PixelGfx, cx: number, hubY: number) {
  // 上のレールから下りる棒
  g.vline(cx, 2, hubY - 2, METAL_D);
  g.vline(cx + 1, 2, hubY - 2, METAL);
  // まんなかの軸
  g.rect(cx - 3, hubY, 8, 3, METAL);
  g.hline(cx - 3, hubY, 8, METAL_L);
  g.hline(cx - 3, hubY + 2, 8, METAL_D);
  // 左右の爪（外へひらいて、下で内へ曲がる）
  for (const s of [-1, 1]) {
    const ox = s < 0 ? cx - 3 : cx + 4;
    g.px(ox + s, hubY + 1, METAL);
    g.px(ox + s * 2, hubY + 2, METAL);
    g.vline(ox + s * 3, hubY + 3, 6, METAL);
    g.vline(ox + s * 3 + (s < 0 ? -1 : 1), hubY + 4, 4, METAL_D);
    g.px(ox + s * 2, hubY + 9, METAL);
    // 先の ピンクの玉
    g.rect(ox + s * 2 - (s < 0 ? 1 : 0), hubY + 10, 2, 2, TIP);
  }
}

// ── 景品の山 ───────────────────────────────────────────
const PILE_COLORS = ["#f6c0d6", "#c6dcf8", "#f8e6a0", "#c4ecc8", "#ddd0f8", "#ffd0b0"];
function pile(g: PixelGfx) {
  let seed = 7;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(rnd() * 70) - 1;
    const y = 35 + Math.floor(rnd() * 5) - (x > 42 ? 1 : 0);
    const c = PILE_COLORS[i % PILE_COLORS.length];
    g.disc(x, y, 2, c);
    g.px(x - 1, y - 1, "#ffffff");
  }
}

// ── 発行元の印 ──────────────────────────────────────────
const MARK = ["#...#", ".###.", "#####", "#o#o#", ".#o#."];
function mark(g: PixelGfx, body: string, eye: string) {
  g.blit(61, 33, MARK, { "#": body, o: eye });
}

// 1コマごとの ゆれ（アーム）と 跳ぶ高さ（ピンクの子）
const SWAY = [0, 1, 1, 0, -1, -1];
const JUMP = [0, 1, 3, 4, 3, 1];

export const art: LabelArt = {
  slug: "reversecrane",
  swatch: [NIGHT, "#46b4e8", FRAME, YELLOW, METAL],
  draw: (g, t) => {
    const k = Math.floor(t * 6) % 6;

    // ── 筐体の中 ─────────────────────────────────────────
    g.rect(0, 0, 68, 40, NIGHT);
    g.ellipse(52, 20, 22, 16, WALL);
    g.ellipse(52, 18, 12, 9, GLOW);
    // ガラスの映りこみ（ななめの光）
    g.line(40, 30, 50, 4, WALL);
    g.line(62, 30, 66, 20, WALL);
    // 上のレール
    g.hline(42, 2, 25, METAL_D);
    // 電飾
    for (let x = 2; x < 66; x += 3) {
      const on = (x / 3 + k) % 2 < 1;
      g.px(x, 1, on ? ((x / 3) % 4 < 2 ? BULB_A : BULB_B) : BULB_OFF);
    }

    pile(g);

    // ── アームと 青いぬいぐるみ ──────────────────────────
    const sx = SWAY[k];
    const cx = 54 + sx;
    const hubY = 6;
    plush(g, cx - 6, hubY + 17, BLUE_FEET[k % 2], { b: BLUE_PAL.b, B: BLUE_PAL.B });
    plush(g, cx - 6, hubY + 5, BLUE, BLUE_PAL);
    claw(g, cx, hubY);

    // ── 跳んでくる ピンクの子 ─────────────────────────────
    const px = 49;
    const py = 28 - JUMP[k];
    plush(g, px, py, PINK, PINK_PAL);
    if (JUMP[k] > 0) {
      // 手をあげる
      g.px(px - 1, py + 2, PINK_PAL.p);
      g.px(px - 2, py + 1, PINK_PAL.p);
      g.px(px + 7, py + 2, PINK_PAL.p);
      g.px(px + 8, py + 1, PINK_PAL.p);
    }
    if (JUMP[k] === 4) {
      // とどいた！
      const hx = px + 9;
      const hy = py - 1;
      g.px(hx, hy - 1, YELLOW);
      g.px(hx, hy + 1, YELLOW);
      g.px(hx - 1, hy, YELLOW);
      g.px(hx + 1, hy, YELLOW);
      g.px(hx, hy, "#ffffff");
    }

    // ── 題字 ─────────────────────────────────────────────
    oekakiTitle(g, 3, 4);
    nuiTitle(g, 2, 14);
    battleTitle(g, 3, 26);

    // ── ふち ─────────────────────────────────────────────
    g.frame(0, 0, 68, 40, FRAME);
    mark(g, CREAM, FRAME);
  },
};

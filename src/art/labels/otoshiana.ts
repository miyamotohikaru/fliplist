import type { LabelArt } from "./types";
import type { PixelGfx } from "../gfx";
import { drawKosukumaSmall } from "../kosukuma";

// 落とし穴シミュレーター — 穴をほって、なかみ（こな・みず・スポンジ・ボール）をつめ、
// しろい ふたを じめんに にせて ぬって かくす。こすくまくんが走ってきて、落ちたら点をくれる。
//
// 図の骨組み: 実物（OGの絵）どおり、地面を横から切った断面。
//   上は しげみ と 草、下は赤茶の土（石・根っこ・みみず）。右寄りに 四角い穴。
//   穴の底には みず が入っていて、こすくまくんが はまっている。まわりに あわ。
//   こすくまくんは公式の小さい版（kosukuma.ts の drawKosukumaSmall）をそのまま置き、
//   穴の中だけに見えるよう clip する。水の中の体は、同じ公式の形を水の色に染めて重ね、透けて見せる。
//   右上の草の上には 梅干しのお皿（OGの絵の右上にあるもの）。
//   題字は Reggae One（OFL）の形を見本に、1ドットの線で組み直したもの（下の「題字」の注）。
//   色は OGの絵（こげ茶の字に白いふち）の2色を入れ替えて、白い字に こげ茶のふち（8方向）。
//   OGどおりだと白いふちが板のように広がり、一覧の大きさで字が読めなかった。
//   「落とし穴」は しげみの上、「シミュレーター」は その下に 草の線をまたいで置く（OGの絵と同じ並び）。
//
// 動くもの（1周3秒・6コマ、0.5秒ずつ。ゆったり）:
//   あわが 1コマに2ドットずつ のぼっていく。水面のきらきらが ゆっくり横へずれる。
//   こすくまくんは 3コマごとに 1ドット ぷかっと浮き沈みし、4コマ目だけ まばたき。
//   土の中の みみずが 体をくねらせる。0コマ目は OGの絵と同じ「はまった」ところ。

const SKY = "#bfe6f7";
const BUSH_D = "#5f8f44";
const BUSH = "#7fae52";
const BUSH_L = "#a2cc6a";
const GRASS = "#7cc443";
const GRASS_L = "#a6dc62";
const SOIL_T = "#9c4f2c";
const SOIL = "#b9683a";
const SOIL_L = "#c98048";
const SOIL_D = "#85401f";
const PIT = "#7a3a20";
const PIT_D = "#5c2a14";
const STONE = "#b3a595";
const STONE_D = "#8c7c6c";
const ROOT = "#d9a35a";
const WORM = "#e68a98";
const WORM_D = "#c46474";
const WATER = "#5aa6dc";
const WATER_D = "#3f86c4";
const WATER_L = "#a8dcf8";
const KUMA_WET = "#bfe0ea";
const WHITE = "#ffffff";
const INK = "#4e2a12";
const PLUM = "#c8323c";
const PLUM_D = "#8e1e28";
const PLATE = "#f4f4f4";
const PLATE_D = "#b9c4cc";

// ── 題字 ───────────────────────────────────────────────
// Reggae One（OFL）を 12〜14px で焼くと、筆のかすれが字の中の白い点になって
// 一覧の大きさでは読めなかった。焼いた形（太さの抑揚・はらいの向き）を見本に、
// 1ドットの途切れない線で1字ずつ組み直した。中に白が入りこまないこと。
// 「落」は くさかんむり＋さんずい＋「各」が分かる程度に大胆に省いた。
const G_OTO = [
  "..#.....#..",
  "###########",
  "..#.....#..",
  "##...#.....",
  "....######.",
  "...#...##..",
  "##...##..##",
  "....######.",
  "....#....#.",
  ".#..#....#.",
  "##..#....#.",
  "#...######.",
];
const G_TO = [
  "..##.....",
  "...#.....",
  "...#...##",
  "...#.##..",
  "...##....",
  "..##.....",
  ".##......",
  "##.......",
  "#........",
  "#........",
  "##.......",
  ".#######.",
];
const G_SHI = [
  ".#......",
  ".#......",
  ".#......",
  ".#......",
  ".#......",
  ".#......",
  ".#......",
  ".#......",
  ".#.....#",
  ".#....#.",
  ".##..##.",
  "..####..",
];
const G_ANA = [
  ".....##.....",
  "############",
  "#..........#",
  "#...#..#...#",
  "...##..##...",
  "...#....#...",
  "..##....##..",
  "..#......#..",
  ".##......#..",
  ".#.......#..",
  "##.......#.#",
  "#.........##",
];
// 「シミュレーター」9行。「ュ」は小さく下に寄せる（「エ」に見えないように、縦は右だけ）
const K_SHI = ["##....", "..#...", "......", "##...#", "..#..#", "....#.", "...#..", ".##...", "#....."];
const K_MI = ["###..", "...##", ".....", "###..", "...##", ".....", "###..", "...##", "....."];
const K_YU = ["....", "....", "....", "....", "###.", "..#.", "..#.", "####", "...."];
const K_RE = ["#....", "#....", "#....", "#....", "#....", "#...#", "#..#.", "#.#..", "##..."];
const K_BAR = ["....", "....", "....", "....", "####", "....", "....", "....", "...."];
const K_TA = ["..#....", ".######", ".#....#", "#.#...#", "...#.#.", ".....#.", "....#..", "..##...", "##....."];
/** 字を gap 列あけて横に並べる */
function join(gap: number, ...glyphs: string[][]): string[] {
  return glyphs[0].map((_, r) => glyphs.map((gl) => gl[r]).join(".".repeat(gap)));
}
const T_OTOSHIANA = join(2, G_OTO, G_TO, G_SHI, G_ANA);
const T_SIM = join(1, K_SHI, K_MI, K_YU, K_RE, K_BAR, K_TA, K_BAR);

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

/** 白い字に こげ茶のふち（8方向・一続き）をつけて置く */
function outlined(g: PixelGfx, x: number, y: number, rows: readonly string[]) {
  for (const [dx, dy] of AROUND) g.blit(x + dx, y + dy, rows, { "#": INK });
  g.blit(x, y, rows, { "#": WHITE });
}

// ── 発行元の印 ──────────────────────────────────────────
const MARK = ["#...#", ".###.", "#####", "#o#o#", ".#o#."];
function mark(g: PixelGfx, body: string, eye: string) {
  g.blit(61, 33, MARK, { "#": body, o: eye });
}

const GROUND = 13; // 草の上の線
const PX0 = 44; // 穴の左のかべ
const PW = 22; // かべこみの幅（中は こすくまくんの幅と同じ 20）
const PY1 = 31; // 穴の底（この下の行から 印）
const WATER_Y = 27; // 水面

/** あわ（x, 0コマ目の y, 半径） */
const BUBBLES: [number, number, number][] = [
  [47, 24, 1],
  [62, 20, 1],
  [46, 16, 0],
  [60, 26, 0],
  [63, 14, 0],
];

export const art: LabelArt = {
  slug: "otoshiana",
  swatch: [BUSH, SOIL, WATER, INK, PLUM],
  draw: (g, t) => {
    const k = Math.floor(t * 6) % 6;

    // ── 空としげみ ──────────────────────────────────────
    g.rect(0, 0, 68, GROUND, SKY);
    for (let x = -2; x < 70; x += 9) g.disc(x + 3, 4, 5, BUSH_D);
    g.rect(0, 5, 68, GROUND - 5, BUSH_D);
    for (let x = -4; x < 70; x += 7) g.disc(x + 2, 9, 4, BUSH);
    for (let x = 0; x < 68; x += 11) g.px(x + 4, 8, BUSH_L);

    // ── 土 ───────────────────────────────────────────────
    g.rect(0, GROUND + 2, 68, 40 - GROUND - 2, SOIL);
    g.rect(0, GROUND + 2, 68, 8, SOIL_T);
    g.rect(0, GROUND + 9, 68, 2, SOIL, "half");
    g.rect(0, 33, 68, 7, SOIL_L, "half");
    g.noise(0, GROUND + 2, 68, 40 - GROUND - 2, SOIL_D, 0.05, 7);
    // 草
    g.rect(0, GROUND, 68, 3, GRASS);
    for (let x = 1; x < 68; x += 3) g.px(x, GROUND - 1, GRASS);
    g.hline(0, GROUND, 68, GRASS_L);
    // 根っこ
    for (const [rx, len] of [[6, 3], [21, 4], [37, 3]] as const) {
      g.vline(rx, GROUND + 3, len, ROOT);
      g.px(rx + 1, GROUND + 3 + len, ROOT);
    }
    // 石
    for (const [sx, sy] of [[31, 28], [4, 34], [22, 35], [50, 34], [39, 33]] as const) {
      g.rect(sx, sy, 3, 2, STONE);
      g.hline(sx, sy + 1, 3, STONE_D);
    }
    // みみず（くねくね）
    for (let i = 0; i < 10; i++) {
      const y = 29 + Math.round(Math.sin(i * 0.8 - k * (Math.PI / 3)));
      g.px(8 + i, y, WORM);
      g.px(8 + i, y + 1, WORM_D);
    }

    // ── 穴 ───────────────────────────────────────────────
    g.rect(PX0, GROUND + 1, PW, PY1 - GROUND, PIT_D);
    g.rect(PX0 + 1, GROUND + 1, PW - 2, PY1 - GROUND - 1, PIT);

    // こすくまくん（穴の中だけ見える）
    const bob = k >= 3 ? 1 : 0;
    g.clip(PX0 + 1, GROUND + 1, PW - 2, PY1 - GROUND - 1);
    drawKosukumaSmall(g, PX0 + 1, GROUND + 1 + bob, { blink: k === 4 });
    g.unclip();

    // 水。水の中の体は、同じ公式の形を水の色に染めて重ね直す（透けて見える）
    g.rect(PX0 + 1, WATER_Y, PW - 2, PY1 - WATER_Y, WATER);
    g.clip(PX0 + 1, WATER_Y + 1, PW - 2, PY1 - WATER_Y - 1);
    drawKosukumaSmall(g, PX0 + 1, GROUND + 1 + bob, { fill: KUMA_WET, line: WATER_D, mole: WATER_D });
    g.unclip();
    g.hline(PX0 + 1, PY1 - 1, PW - 2, WATER_D);
    g.hline(PX0 + 1, WATER_Y, PW - 2, WATER);
    for (let x = 0; x < PW - 2; x++) if ((x + k) % 5 < 2) g.px(PX0 + 1 + x, WATER_Y, WATER_L);

    // あわ（のぼる）
    for (const [bx, by, r] of BUBBLES) {
      const span = WATER_Y - GROUND - 1;
      const y = GROUND + 1 + ((by - GROUND - 1 - k * 2 + span * 4) % span);
      if (r > 0) {
        g.disc(bx, y, r, WATER_L);
        g.px(bx, y, WHITE);
      } else g.px(bx, y, WATER_L);
    }

    // ── 梅干しのお皿 ─────────────────────────────────────
    g.rect(55, GROUND - 1, 10, 1, PLATE_D);
    g.rect(54, GROUND - 2, 12, 1, PLATE);
    for (const [ux, uy] of [[57, GROUND - 4], [60, GROUND - 4], [63, GROUND - 4], [58, GROUND - 6], [61, GROUND - 6]] as const) {
      g.disc(ux, uy + 1, 1, PLUM);
      g.px(ux + 1, uy + 2, PLUM_D);
      g.px(ux - 1, uy, WHITE);
    }

    // ── 題字 ─────────────────────────────────────────────
    outlined(g, 2, 1, T_OTOSHIANA);
    outlined(g, 2, 15, T_SIM);

    // ── ふち ─────────────────────────────────────────────
    g.frame(0, 0, 68, 40, INK);
    mark(g, INK, SOIL);
  },
};

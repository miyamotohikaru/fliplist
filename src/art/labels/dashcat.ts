import type { LabelArt } from "./types";
import { PixelGfx } from "../gfx";

// ドラねこダッシュ — さかなをくわえて、ママからにげろ！
// タップでジャンプして、うめぼしを ひろいながら 走りつづける ランゲーム。
//
// 図の骨組み: 実物（OGの絵）どおり、夜のお祭り通り。足もとは 水色と紺の いちまつもようの床。
//   左に おこった黄色いママ（赤いチェックのエプロン・白い手ぶくろ・茶色いくつ）が 手をのばして追いかけ、
//   まんなかを 青いさかなを くわえたクリーム色のねこが 走る。右には 黄色いギザギザにつつまれた うめぼし。
//   題字は OG の色分けのとおり、ド=ピンク・ラ=水色・ね=黄色・こ=むらさき・ダ=ピンク・ッ=水色・シ=黄色・ュ=むらさき。
//   黒いふちの外に白いふち（OG の クレヨンの題字と同じ2重のふち）。ママとねこにも OG と同じ白いふちをつける。
//   書体は Cherry Bomb One（OFL）。焼くと丸がつぶれて塊になるので、焼いた字形をもとに ほぼ手で組み直した（とくに「ね」）。
//   （第一候補の Rampart One は中が空いた立体の書体で、この大きさだと線が切れて読めなかった）
//
// 動くもの（1周3秒・6コマ、0.5秒ずつ。ゆったり）:
//   床と うめぼしが 1コマ2ドットずつ 左へ流れる（ねこが走っている）。うめぼしは ねこの口もとで消える。
//   ねこの足と ママの足は 1コマごとに「のびる／ちぢむ」を くりかえす。ママの頭の湯気も 交互に出る。

const SKY = "#170c2a";
const SKY_L = "#24143c";
const STAR = "#8a6ab8";
const AWN = "#5e1d4e";
const AWN_L = "#84336e";
const SHOP = "#2a1640";
const INK = "#120c1c";
const WHITE = "#ffffff";
const PINK = "#ff3c9e";
const CYAN = "#22c8e8";
const YELLOW = "#ffe21a";
const PURPLE = "#a448e8";
const MAMA = "#ffd81c";
const CHEEK = "#ff7eb0";
const APRON = "#e3302c";
const SHOE = "#7a4420";
const CAT = "#f6dcaa";
const CAT_L = "#fff4dc";
const FISH = "#2aa8e0";
const FISH_D = "#1a4f9a";
const UME = "#e0282c";
const TEAL = "#27c3cf";
const TEAL_D = "#1a8f9e";
const FLOOR_D = "#0c1e2c";
const EDGE = "#dffaff";

// ── 題字（Cherry Bomb One を焼いて手で直したもの）──────────────
const G_DO = [
  "##..#.#",
  "##..#.#",
  "##.....",
  "####...",
  "#####..",
  "##.###.",
  "##..##.",
  "##.....",
  "##.....",
  "##.....",
];
const G_RA = [
  ".#####.",
  ".#####.",
  ".......",
  ".......",
  "#######",
  "#######",
  ".....##",
  "....##.",
  "..###..",
  "###....",
];
const G_NE = [
  "..##....",
  "######..",
  "..##....",
  "..##.##.",
  "..####.#",
  ".###...#",
  "#.##...#",
  "..##.###",
  "..##.#.#",
  "..##.###",
];
const G_KO = [
  ".......",
  "..####.",
  "..####.",
  ".......",
  ".......",
  ".......",
  "##.....",
  "##.....",
  ".######",
  "..#####",
];
const G_DA = [
  "..#.#.#",
  ".##.#.#",
  ".#####.",
  "##..##.",
  "#.#.##.",
  "..###..",
  "...##..",
  "..##...",
  ".##....",
  "##.....",
];
const G_TSU = [
  "#.#..#",
  ".#.#.#",
  ".....#",
  "....##",
  "..##..",
  "##....",
];
const G_SHI = [
  "##.....",
  ".##....",
  ".......",
  "##....#",
  ".##..##",
  "....##.",
  "...##..",
  "..##...",
  "###....",
  "##.....",
];
const G_YU = [
  "####.",
  "...#.",
  "...#.",
  "#####",
];

/** [字, 色, 上からのずれ] */
const TITLE: [readonly string[], string, number][] = [
  [G_DO, PINK, 0],
  [G_RA, CYAN, 0],
  [G_NE, YELLOW, 0],
  [G_KO, PURPLE, 0],
  [G_DA, PINK, 0],
  [G_TSU, CYAN, 4],
  [G_SHI, YELLOW, 0],
  [G_YU, PURPLE, 6],
];

/** 黒いふち＋白いふちの題字 */
function title(g: PixelGfx, x0: number, y0: number) {
  const place: [readonly string[], string, number, number][] = [];
  let x = x0;
  for (const [rows, c, dy] of TITLE) {
    place.push([rows, c, x, y0 + dy]);
    x += rows[0].length + 1;
  }
  // 白いふち（2ドット外・角は丸める）
  for (const [rows, , px, py] of place)
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        if (Math.abs(dx) === 2 && Math.abs(dy) === 2) continue;
        g.blit(px + dx, py + dy, rows, { "#": WHITE });
      }
  // 黒いふち（1ドット外）
  for (const [rows, , px, py] of place)
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) g.blit(px + dx, py + dy, rows, { "#": INK });
  for (const [rows, c, px, py] of place) g.blit(px, py, rows, { "#": c });
}

// ── うめぼし（黄色いギザギザに つつまれている）────────────────
const UMEBOSHI = [
  "..y.y..",
  ".yyyyy.",
  "yyrrryy",
  ".yrkry.",
  "yyrrryy",
  ".yyyyy.",
  "..y.y..",
];

// ── ママ（おこって 手をのばして 追いかけてくる）────────────────
const MAMA_TOP = [
  ".kkk.....kkk.....",
  "kYYYk...kYYYk....",
  "kYYYYkkkYYYYk....",
  ".kYYYYYYYYYk.....",
  "kYYYYkYYYYkYk....",
  "kYYYYYkYYkYYk....",
  "kYYYYYYYYYYYk....",
  "kYppYYkYYkYpk....",
  ".kYYYYYYkkYk.....",
  "..kkkkkkkkk......",
  "..kkrrrrrkkkkkkk.",
  "..krqrqrqrYYYYYww",
  ".krrrrrrrrkkkkkww",
  ".krqrqrqrqk......",
  "krrrrrrrrrrk.....",
];
const MAMA_LEGS_A = [
  ".kYk.....kYk.",
  "kbbbk...kbbbk",
];
const MAMA_LEGS_B = [
  "....kYkkYk...",
  "...kbbbbbbk..",
];
const MAMA_PAL = { k: INK, Y: MAMA, p: CHEEK, r: APRON, q: "#ff9a8a", w: WHITE, b: SHOE };

function mama(g: PixelGfx, step: boolean) {
  const x = 1;
  const y = 16;
  g.blit(x, y, MAMA_TOP, MAMA_PAL);
  g.blit(x, y + 15, step ? MAMA_LEGS_B : MAMA_LEGS_A, MAMA_PAL);
  // 湯気（おこっている）
  if (step) g.px(0, 22, WHITE);
  else g.px(1, 21, WHITE);
}

// ── ねこ（青いさかなを くわえている）────────────────────────
const CAT_HEAD = [
  ".kk....kk..",
  ".kck..kcck.",
  ".kpckkkcpck",
  "kccccccccck",
  "kcccccckcck",
  "kccccccccck",
  "kllccccccck",
  ".kllllllk..",
  "..kkkkkk...",
];
const FISH_ROWS = [
  "kk..kkkk..",
  "kbkbdbdbk.",
  "kbbbdbdbwk",
  "kbkbdbdbk.",
  "kk..kkkk..",
];
const CAT_PAL = { k: INK, c: CAT, l: CAT_L, p: CHEEK };
const FISH_PAL = { k: INK, b: FISH, d: FISH_D, w: WHITE };

function cat(g: PixelGfx, stretch: boolean) {
  const by = stretch ? 0 : -1;
  // 足（クリーム色・先は白）
  if (stretch) {
    g.line(24, 29, 20, 31, CAT);
    g.line(25, 29, 21, 31, CAT);
    g.line(35, 29, 39, 31, CAT);
    g.line(36, 29, 40, 31, CAT);
    g.px(20, 31, CAT_L);
    g.px(40, 31, CAT_L);
  } else {
    g.line(27, 29, 29, 31, CAT);
    g.line(33, 29, 31, 31, CAT);
    g.line(28, 29, 30, 31, CAT);
    g.px(29, 31, CAT_L);
    g.px(31, 31, CAT_L);
  }
  // ふさふさの しっぽ（上にはねる）
  g.disc(21, 25 + by, 2, CAT);
  g.disc(19, 23 + by, 2, CAT_L);
  // からだ
  g.ellipse(29, 27 + by, 6, 2, CAT);
  g.hline(25, 28 + by, 9, CAT_L);
  // 頭とさかな
  g.blit(33, 20 + by, CAT_HEAD, CAT_PAL);
  g.blit(41, 23 + by, FISH_ROWS, FISH_PAL);
}

/** 別のバッファに描いたものを、外側1ドットの白いふちをつけて貼る */
function rim(g: PixelGfx, src: PixelGfx) {
  for (let y = 0; y < src.h; y++)
    for (let x = 0; x < src.w; x++) {
      if (src.get(x, y)[3] > 0) continue;
      let near = false;
      for (let dy = -1; dy <= 1 && !near; dy++)
        for (let dx = -1; dx <= 1; dx++) if (src.get(x + dx, y + dy)[3] > 0) near = true;
      if (near) g.px(x, y, WHITE);
    }
  g.paste(src, 0, 0);
}

const MARK = ["#...#", ".###.", "#####", "#o#o#", ".#o#."];
function mark(g: PixelGfx, body: string, eye: string) {
  g.blit(61, 33, MARK, { "#": body, o: eye });
}

export const art: LabelArt = {
  slug: "dashcat",
  swatch: [SKY, TEAL, PINK, MAMA, FISH],
  draw: (g, t) => {
    const k = Math.floor(t * 6) % 6;
    const run = k % 2 === 0;
    const scroll = (k * 2) % 12;

    // ── 夜のお祭り通り ──────────────────────────────────
    g.rect(0, 0, 68, 40, SKY);
    g.rect(0, 14, 68, 18, SKY_L);
    for (const [sx, sy] of [[3, 2], [64, 3], [20, 15], [56, 16], [45, 14]]) g.px(sx, sy, STAR);
    // 屋台のひさし（星もよう）と 奥のゲーム機
    g.rect(22, 17, 46, 4, AWN);
    for (let x = 22; x < 68; x += 6) g.rect(x, 21, 3, 1, AWN);
    for (let x = 25; x < 68; x += 10) {
      g.px(x, 18, AWN_L);
      g.hline(x - 1, 19, 3, AWN_L);
    }
    g.rect(24, 22, 44, 10, SHOP);

    // ── いちまつの床 ─────────────────────────────────────
    g.hline(0, 32, 68, EDGE);
    for (let row = 0; row < 2; row++)
      for (let i = -1; i < 7; i++) {
        const x = i * 12 - scroll + row * 6;
        g.rect(x, 33 + row * 3, 6, 3, row === 0 ? TEAL : TEAL_D);
        g.rect(x + 6, 33 + row * 3, 6, 3, FLOOR_D);
      }

    // ── うめぼし（口もとで消える）────────────────────────
    g.clip(51, 14, 16, 18);
    for (let i = 0; i < 3; i++) g.blit(53 + i * 12 - scroll, 23, UMEBOSHI, { y: YELLOW, r: UME, k: "#8a1418" });
    g.unclip();

    // ママとねこは 白いふちで くっきり（OG の絵と同じ）
    const fg = new PixelGfx(68, 40);
    mama(fg, !run);
    cat(fg, run);
    rim(g, fg);

    // ── 題字 ─────────────────────────────────────────────
    title(g, 4, 3);

    g.frame(0, 0, 68, 40, INK);
    mark(g, WHITE, FLOOR_D);
  },
};

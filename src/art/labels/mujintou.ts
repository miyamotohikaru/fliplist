import type { LabelArt } from "./types";
import type { PixelGfx } from "../gfx";

// 無人島生存シュミレーター — 家にある1234種の中から7つを選んで、無人島へ持っていく。
// 選んだもので、何時間生きられるかが決まる。
//
// 図の骨組み: 実物（ゲームの入口の画面）どおり、クリーム色の地に 黄色い集中線。
//   題字は2段。「無人島生存」は 白に黒いふちと 水色の影、「シュミレーター」は 黄色に黒いふちと ピンクの影
//   （ゲーム内の題字の色分けのとおり）。
//   下は島のまわりの海。その上に 持っていく7つのマスが並ぶ
//   （浮き輪・ギター・テント・漫画全巻・金の延べ棒・サーフボード、7つ目は あき）。
//   題字は ゲームのCSSと同じ M PLUS Rounded 1c Black（OFL）を焼いたもの。
//   漢字は焼いたままだと つぶれるので、同じ太さで手で直した。題名の「シュミレーター」はサイトの表記のまま。
//
// 動くもの（1周3秒・6コマ、0.5秒ずつ。ゆったり）:
//   集中線が ゆっくり回る。波が流れる。
//   1〜2コマ目で 梅干しのつぼが 上から7つ目のマスへ下りてきて、3コマ目で入る（マスのふちが光る）。
//   0コマ目（止まっているときの絵）は、6つ入って 7つ目があいているところ。

const CREAM = "#fff6e5";
const RAY = "#ffe394";
const INK = "#1c1c24";
const WHITE = "#ffffff";
const CYAN = "#2ec4e8";
const YELLOW = "#ffd43a";
const PINK = "#ff4f93";
const SEA = "#48bfe6";
const SEA_D = "#2f9fd0";
const FOAM = "#d8f4ff";
const SLOT = "#eef7fb";
const SLOT_HI = "#fff38a";

// ── 題字 ────────────────────────────────────────────────
// 「無人島生存」（M PLUS Rounded 1c Black を 14px で焼いて、1字ずつ手で直したもの）
const K_MU = [
  "..##.......",
  ".##########",
  "##.#.#.#.#.",
  "...#.#.#.#.",
  "###########",
  "...#.#.#.#.",
  "...#.#.#.#.",
  ".#########.",
  "...........",
  ".#..#..#..#",
  "#..#..#..#.",
];
const K_JIN = [
  "....##.....",
  "....##.....",
  "....##.....",
  "....##.....",
  "....###....",
  "...####....",
  "...##.##...",
  "..##...##..",
  ".##.....##.",
  "##.......##",
  "#.........#",
];
const K_TOU = [
  "....##.....",
  ".########..",
  ".##....##..",
  ".########..",
  ".##....##..",
  ".########..",
  ".##........",
  ".##########",
  ".#..#..#.##",
  ".#..#..#..#",
  ".#######.##",
];
const K_SEI = [
  "..##.##....",
  ".##..##....",
  ".#########.",
  "##...##....",
  ".....##....",
  ".########..",
  ".....##....",
  ".....##....",
  ".....##....",
  ".....##....",
  "###########",
];
const K_SON = [
  "....##.....",
  "###########",
  "...##......",
  "..##.#####.",
  ".##.....##.",
  "###....##..",
  ".##.#######",
  ".##....##..",
  ".##....##..",
  ".##....##..",
  ".##..###...",
];
/** 1字ずつを 1ドットあけて つなげる */
function join(chars: readonly (readonly string[])[]): string[] {
  return chars[0].map((_, r) => chars.map((c) => c[r]).join("."));
}
const T_MUJINTOU = join([K_MU, K_JIN, K_TOU, K_SEI, K_SON]);

// 「シュミレーター」（M PLUS Rounded 1c Black を 10px・横0.9 で焼いたもの）
const T_SIM = [
  "###.............######..##...............##............",
  ".##...#.........#######.##...............######........",
  "##....#..####...........##..............###..##........",
  "###..##....##....#####..##....#.#######.####.##.#######",
  ".....##.....#....#####..##...##.#######.#.#####.#######",
  "....##......#...........##..##.............###.........",
  ".####....#####..#######.######............####.........",
  "####....#######.#######.####.............###...........",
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

function outlined(g: PixelGfx, x: number, y: number, rows: readonly string[], fill: string) {
  for (const [dx, dy] of AROUND) g.blit(x + dx, y + dy, rows, { "#": INK });
  g.blit(x, y, rows, { "#": fill });
}

/** ゲームの題字と同じ: 黒ふちの外がわの右下に、色の影が1ドットのぞく */
function popTitle(g: PixelGfx, x: number, y: number, rows: readonly string[], fill: string, shadow: string) {
  for (const [dx, dy] of AROUND) g.blit(x + dx + 1, y + dy + 1, rows, { "#": shadow });
  outlined(g, x, y, rows, fill);
}

// ── 持っていく物（5x5）──────────────────────────────────
const ITEMS: { rows: string[]; pal: Record<string, string> }[] = [
  // 浮き輪
  {
    rows: [".rwr.", "w...r", "r...r", "r...w", ".rwr."],
    pal: { r: "#e8342e", w: WHITE },
  },
  // ギター
  {
    rows: ["....n", "...n.", ".oon.", "ooOo.", ".oo.."],
    pal: { n: "#5a3420", o: "#e08a2e", O: "#5a3420" },
  },
  // テント
  {
    rows: ["..g..", ".ggg.", "ggkgg", "gkkkg", "bbbbb"],
    pal: { g: "#3fae4a", k: "#1d5a2a", b: "#8a6a44" },
  },
  // 漫画全巻
  {
    rows: ["rbgyp", "wwwww", "rbgyp", "rbgyp", "rbgyp"],
    pal: { r: "#e8342e", b: "#2f6fdc", g: "#3fae4a", y: "#f2c01e", p: "#c04fd8", w: WHITE },
  },
  // 金の延べ棒
  {
    rows: [".....", ".yyy.", "yLLLy", "yyyyy", "ddddd"],
    pal: { y: "#f2b81e", L: "#fff0a0", d: "#b07a10" },
  },
  // サーフボード
  {
    rows: ["...cc", "..ccc", ".cwc.", "ccc..", "cc..."],
    pal: { c: "#2f8fe8", w: WHITE },
  },
];
// 7つ目: 梅干しのつぼ
const JAR = [".kkk.", ".bbb.", "bbrbb", "bbbbb", ".bbb."];
const JAR_PAL = { k: "#4a2c1a", b: "#a8683a", r: "#e0283a" };

const SLOT_X = 3;
const SLOT_Y = 30;
const SLOT_STEP = 8;
/** つぼの上はし（マスの中に入ると SLOT_Y + 1）。0コマ目は まだ無い */
const JAR_Y: (number | null)[] = [null, 24, 27, SLOT_Y + 1, SLOT_Y + 1, SLOT_Y + 1];

function slot(g: PixelGfx, i: number, lit: boolean) {
  const x = SLOT_X + i * SLOT_STEP;
  g.rect(x, SLOT_Y, 7, 7, lit ? SLOT_HI : INK);
  g.rect(x + 1, SLOT_Y + 1, 5, 5, SLOT);
  // 角を丸く
  for (const [cx, cy] of [
    [x, SLOT_Y],
    [x + 6, SLOT_Y],
    [x, SLOT_Y + 6],
    [x + 6, SLOT_Y + 6],
  ])
    g.px(cx, cy, SEA);
}

// ── 発行元の印 ──────────────────────────────────────────
const MARK = ["#...#", ".###.", "#####", "#o#o#", ".#o#."];
function mark(g: PixelGfx, body: string, eye: string) {
  g.blit(61, 33, MARK, { "#": body, o: eye });
}

export const art: LabelArt = {
  slug: "mujintou",
  swatch: [CREAM, YELLOW, CYAN, PINK, SEA],
  draw: (g, t) => {
    const k = Math.floor(t * 6) % 6;

    // ── 集中線（1周で ちょうど1本ぶん回る）──────────────
    g.rect(0, 0, 68, 40, CREAM);
    const N = 12;
    const cx = 34;
    const cy = 14;
    const base = (k / 6) * ((Math.PI * 2) / N);
    for (let i = 0; i < N; i++) {
      const a0 = base + (i * Math.PI * 2) / N;
      const a1 = a0 + Math.PI / N / 1.4;
      g.poly(
        [
          [cx, cy],
          [cx + Math.cos(a0) * 80, cy + Math.sin(a0) * 80],
          [cx + Math.cos(a1) * 80, cy + Math.sin(a1) * 80],
        ],
        RAY,
      );
    }

    // ── 海 ──────────────────────────────────────────────
    g.rect(0, 27, 68, 13, SEA);
    g.hline(0, 27, 68, FOAM);
    g.rect(0, 38, 68, 2, SEA_D);
    for (let x = -8; x < 76; x += 11) {
      g.hline(x + ((k * 2) % 11), 29, 3, FOAM);
      g.hline(x + 5 - ((k * 2) % 11), 38, 3, FOAM);
    }

    // ── 7つのマス ───────────────────────────────────────
    for (let i = 0; i < 7; i++) slot(g, i, i === 6 && k === 3);
    ITEMS.forEach((it, i) => g.blit(SLOT_X + i * SLOT_STEP + 1, SLOT_Y + 1, it.rows, it.pal));
    const jy = JAR_Y[k];
    if (jy !== null) {
      const jx = SLOT_X + 6 * SLOT_STEP + 1;
      if (jy < SLOT_Y + 1) {
        // 下りてくる すじ
        g.px(jx - 1, jy + 1, WHITE);
        g.px(jx + 5, jy + 2, WHITE);
      }
      g.blit(jx, jy, JAR, JAR_PAL);
      if (k === 3) {
        // 入った きらめき
        g.px(jx - 2, SLOT_Y - 2, SLOT_HI);
        g.px(jx + 6, SLOT_Y - 2, SLOT_HI);
        g.px(jx + 2, SLOT_Y - 3, SLOT_HI);
      }
    }

    // ── 題字 ─────────────────────────────────────────────
    popTitle(g, 4, 2, T_MUJINTOU, WHITE, CYAN);
    popTitle(g, 6, 16, T_SIM, YELLOW, PINK);

    // ── ふち ─────────────────────────────────────────────
    g.frame(0, 0, 68, 40, INK);
    mark(g, WHITE, INK);
  },
};

import type { LabelArt } from "./types";
import type { PixelGfx } from "../gfx";
import { drawKosukumaSmall } from "../kosukuma";

// パン屋さんシミュレーター — 3Dの作業台で、生地をこねて、はっこうさせて、形を作って、
// 温度と時間を決めて焼く。焼けたパンは こすくまくんが見て点をつける。
//
// 図の骨組み: 実物（OGの絵）どおり。左に、めんぼうに吊るした クリーム色の紙の札（下は白いレース）。
//   札に こげ茶の題字「パン屋さん／シミュレーター」。右は 夜のパン屋さんの暗い店内で、
//   札のとなりに こすくまくん（kosukuma.ts の小さい版をそのまま置く。描き直さない）。両耳と顔が切れないよう、
//   札の幅を 46 に詰めて、こすくまくんを まるごと 47..66 に収めた。体の下は天板のうしろ。
//   下は クリーム色の紙を敷いた天板に、焼きたての パンが並ぶ（左から バゲット・クロワッサン・メロンパン・
//   うずまきパン・あんパン。OGの天板に並ぶパンから選んだ）。
//   題字は Kaisei Decol Bold（OFL）を焼いたもの。「パン屋さん」は 13px、「シミュレーター」は 11〜12px 相当。
//   小さくすると細い線が消えるので、「パ」の半濁点・「屋」と「シミュレーター」の字は 焼いたものを下じきに手で組み直した。
//   小さい「ュ」は ほかの字の半分ほどの高さで下に寄せ、「コ」と読まれないようにした。
//
// 動くもの（1周3秒・6コマ、0.5秒ずつ。ゆったり）:
//   焼きたてのパンに「キラッ」が渡っていく（メロンパン → バゲット → うずまきパン → なし）。
//   こすくまくんは動かさない（まばたきで目を閉じると、鼻が口に見えるのでやめた）。0コマ目は メロンパンが光る絵。

const NIGHT = "#2e1f18";
const NIGHT_L = "#46302a";
const SHELF = "#5e3c28";
const SHELF_L = "#7a5034";
const WOOD = "#c98d52";
const WOOD_L = "#e0a96a";
const WOOD_D = "#8f5a32";
const PAPER = "#fbf3e2";
const PAPER_D = "#eadbbd";
const LACE = "#ffffff";
const INK = "#4a2c1c";
const PIN = "#b65a40";
const PIN_L = "#d8806a";
const PIN_D = "#7e3524";
const CRUST = "#c8782e";
const CRUST_D = "#8e4a1c";
const CRUST_L = "#e6a552";
const MELON = "#f2c862";
const MELON_D = "#d09a38";
const SHINE = "#fff6e8";

// ── 題字（Kaisei Decol Bold を焼いたもの。読みにくい所は手で直した）────────
// 下そろえで並べる。高さは字ごとにちがってよい
// 「屋」は 札が低くなったので1段詰めて11段に（2段の題字のあいだに1ドットのすき間を空けるため）
const G_PA = [
  "......###",
  "......#.#",
  "..#...###",
  "..#.##...",
  "..#.##...",
  ".##..#...",
  ".##..#...",
  ".##..##..",
  "##....#..",
  "#.....##.",
];
const G_N = [
  ".##...#.",
  ".###..##",
  "......##",
  "......#.",
  ".....##.",
  "....##..",
  "..####..",
  "####....",
  ".##.....",
];
const G_YA = [
  "##########",
  "#........#",
  "##########",
  "#.........",
  "#.#######.",
  "#...#..#..",
  "#..#...##.",
  "#.#######.",
  "#.....#...",
  "#..#####..",
  "#.########",
];
const G_SA = [
  "..##...",
  "..##.##",
  "######.",
  "##.#...",
  "...##..",
  ".####..",
  "##..#..",
  "##.....",
  "##...#.",
  ".#####.",
];
const G_NN = [
  "....##....",
  "...##.....",
  "...##.....",
  "..##......",
  "..##......",
  "..###...##",
  ".##.#...##",
  "##..#...#.",
  "##..#####.",
  "....####..",
];

const G_SHI = [
  "##....",
  "..#..#",
  ".....#",
  "##..#.",
  "..#.#.",
  "...#..",
  "..#...",
  ".#....",
  "#.....",
];
const G_MI = [
  "##...",
  "..##.",
  ".....",
  "##...",
  "..##.",
  ".....",
  "##...",
  "..###",
  ".....",
];
const G_XYU = [
  ".###",
  "...#",
  "...#",
  "####",
  "....",
];
const G_RE = [
  "#....",
  "#....",
  "#....",
  "#...#",
  "#..#.",
  "#.#..",
  "##...",
  ".....",
  ".....",
];
const G_BAR = [
  ".....",
  ".....",
  ".....",
  "....#",
  "#####",
  ".....",
  ".....",
  ".....",
  ".....",
];
const G_TA = [
  "..#...",
  ".#####",
  ".#..#.",
  "#.#.#.",
  "...##.",
  "...#..",
  "..#...",
  "##....",
  "......",
];

/** 字を下そろえで横に並べる */
function row(glyphs: readonly (readonly string[])[], gap: number): string[] {
  const h = Math.max(...glyphs.map((gl) => gl.length));
  const out: string[] = Array.from({ length: h }, () => "");
  glyphs.forEach((gl, i) => {
    const w = gl[0].length;
    const pad = h - gl.length;
    for (let y = 0; y < h; y++) {
      out[y] += y < pad ? ".".repeat(w) : gl[y - pad];
      if (i < glyphs.length - 1) out[y] += ".".repeat(gap);
    }
  });
  return out;
}
const T_PANYA = row([G_PA, G_N, G_YA, G_SA, G_NN], 0);
const T_SIM = row([G_SHI, G_MI, G_XYU, G_RE, G_BAR, G_TA, G_BAR], 1);

// ── 札（めんぼうに吊るした紙）────────────────────────────
const SIGN_X = 1;
const SIGN_W = 46;
const PAPER_Y = 3;
const LACE_Y = 25;
function sign(g: PixelGfx) {
  const x = SIGN_X;
  const w = SIGN_W;
  // 紙（かげ → 紙 → 下の白いレース）
  g.rect(x + 1, PAPER_Y + 1, w - 1, LACE_Y - PAPER_Y + 3, "#00000040");
  g.rect(x, PAPER_Y, w, LACE_Y - PAPER_Y, PAPER);
  g.vline(x + w - 1, PAPER_Y + 1, LACE_Y - PAPER_Y - 1, PAPER_D);
  // レース: 白い帯に穴、下のふちは波
  g.rect(x, LACE_Y, w, 2, LACE);
  for (let i = x; i < x + w; i += 3) {
    g.px(i + 1, LACE_Y, PAPER_D);
    g.px(i, LACE_Y + 2, LACE);
    g.px(i + 1, LACE_Y + 2, LACE);
  }
  // めんぼう（左右に取っ手）
  g.rect(x, 1, w, 3, PIN);
  g.hline(x, 1, w, PIN_L);
  g.hline(x, 3, w, PIN_D);
  g.px(x + 12, 2, PIN_L);
  g.px(x + 29, 2, PIN_L);
  // 両はしの取っ手（こすくまくんの耳にかからないよう、札の幅の中に収める）
  g.vline(x, 1, 3, PIN_D);
  g.vline(x + w - 1, 1, 3, PIN_D);
}

// ── パン（手前の天板に大きく。左から バゲット・メロンパン・クロワッサン）──
// ユーザーの指定で「パンをもっと主張」させるため、天板を高くして 3つを大きく描いた
function baguette(g: PixelGfx, x: number, y: number) {
  g.blit(
    x,
    y,
    [
      "......dddddddddddddd....",
      "...dddLLLLLLLLLLLLLLdd..",
      "..dLLcLLLcLLLcLLLcLLLLd.",
      ".dLcccLLcccLLcccLLcccLLd",
      "dccccLccccLccccLccccLccd",
      "dcccccccccccccccccccccd.",
      ".ddcccccccccccccccccdd..",
      "...dddddddddddddddddd...",
    ],
    { d: CRUST_D, L: CRUST_L, c: CRUST },
  );
}
function melonPan(g: PixelGfx, cx: number, cy: number) {
  g.ellipse(cx, cy, 7, 6, CRUST_D);
  g.ellipse(cx, cy - 1, 6, 5, MELON_D);
  g.ellipse(cx, cy - 1, 6, 4, MELON);
  // こうしの筋（ななめに交わる）
  for (let y = cy - 4; y <= cy + 2; y++)
    for (let x = cx - 5; x <= cx + 5; x++) {
      const dx = (x - cx) / 6;
      const dy = (y - cy + 1) / 4.5;
      if (dx * dx + dy * dy > 0.8) continue;
      if ((x + y) % 4 === 0 || (x - y + 100) % 4 === 0) g.px(x, y, MELON_D);
    }
  g.px(cx - 3, cy - 4, "#fff0b8");
  g.px(cx - 2, cy - 4, "#fff0b8");
  g.px(cx - 4, cy - 3, "#fff0b8");
}
function croissant(g: PixelGfx, x: number, y: number) {
  g.blit(
    x,
    y,
    [
      "......dddd......",
      "....ddLLLLdd....",
      "..ddLdLLLLdLdd..",
      ".dLLdLLcLLLdLLd.",
      "dLcdLLccccLLdcLd",
      "dccdLcccccccdccd",
      ".ddcdcccccccdcdd",
      "...ddccccccccdd.",
      ".....dddddddd...",
    ],
    { d: CRUST_D, L: CRUST_L, c: CRUST },
  );
}

/** キラッ（小→大） */
function glint(g: PixelGfx, x: number, y: number, big: boolean) {
  g.px(x, y, SHINE);
  g.px(x - 1, y, SHINE);
  g.px(x + 1, y, SHINE);
  g.px(x, y - 1, SHINE);
  g.px(x, y + 1, SHINE);
  if (big) {
    g.px(x - 2, y, SHINE);
    g.px(x + 2, y, SHINE);
    g.px(x, y - 2, SHINE);
    g.px(x, y + 2, SHINE);
  }
}

// ── 発行元の印 ──────────────────────────────────────────
const MARK = ["#...#", ".###.", "#####", "#o#o#", ".#o#."];
function mark(g: PixelGfx, body: string, eye: string) {
  g.blit(61, 33, MARK, { "#": body, o: eye });
}

const KX = 47;
const KY = 11; // 肩（小さい版の16段目）から下は 天板のうしろに隠れる

export const art: LabelArt = {
  slug: "bakery",
  swatch: [PAPER, INK, CRUST, MELON, PIN],
  draw: (g, t) => {
    const k = Math.floor(t * 6) % 6;

    // ── 夜の店内（奥の棚）──────────────────────────────────
    g.rect(0, 0, 68, 40, NIGHT);
    g.rect(0, 0, 68, 14, NIGHT_L, "half");
    g.hline(0, 14, 68, SHELF_L);
    g.hline(0, 15, 68, SHELF);

    // こすくまくん（札のとなり。姿は kosukuma.ts のまま）
    // ユーザーの指定で 肩より上だけ見せる。体は天板のうしろ
    drawKosukumaSmall(g, KX, KY);

    // ── 札と題字 ─────────────────────────────────────────
    sign(g);
    g.blit(SIGN_X + 1, 4, T_PANYA, { "#": INK });
    g.blit(SIGN_X + 2, 16, T_SIM, { "#": INK });

    // ── 天板（木のふちに クリーム色の紙）────────────────────
    g.rect(0, 26, 68, 14, WOOD_D);
    g.hline(0, 26, 68, WOOD);
    g.rect(0, 27, 68, 12, PAPER_D);
    g.hline(0, 27, 68, WOOD_L);
    g.hline(0, 38, 68, WOOD);

    // パン（大きく3つ）
    baguette(g, 1, 29);
    melonPan(g, 32, 32);
    croissant(g, 40, 28);

    // キラッ（メロンパン → バゲット → クロワッサン を渡っていく）
    if (k === 0) glint(g, 29, 28, true);
    else if (k === 1) glint(g, 29, 28, false);
    else if (k === 2) glint(g, 9, 30, false);
    else if (k === 3) glint(g, 9, 30, true);
    else if (k === 4) glint(g, 46, 29, false);

    // ── ふち ─────────────────────────────────────────────
    g.frame(0, 0, 68, 40, NIGHT);
    mark(g, INK, PAPER);
  },
};

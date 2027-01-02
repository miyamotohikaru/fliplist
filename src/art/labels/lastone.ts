import type { LabelArt } from "./types";
import type { PixelGfx } from "../gfx";

// Last One — 100人で走りだして、すぐに1人になる。光る弾のすき間を抜けて、何メートル進めるかのゲーム。
//
// 図の骨組み: 実物のゲーム画面どおり、青い海にかかる橋の道（灰色・オレンジと白のしまの手すり・黄色い線）。
//   道の奥に 紫の一つ目のモンスター（黄色い角・ピンクの輪）、そこから青とピンクの光る弾が広がる。
//   手前に 最後の1人の兵士（黄色いヘルメット・緑の服）。兵士からモンスターへ 水色の光の弾道。
//   左の海の上に題字「Last / One」を2段で。ゲームのロゴの色分けのとおり、黄色→オレンジに紺のふちと厚み。
//   題字は Titan One（OFL）を焼いたもの。第一候補の Train One は二重線の字で、
//   この大きさでは線がつぶれて「a」「e」の穴が消えたため替えた。
//
// 動くもの（1周3秒・6コマ、0.5秒ずつ。ゆったり）:
//   道の白い破線が 1コマ2ドットずつ手前へ流れる（走っている）。
//   光る弾の輪が モンスターから1コマずつ広がって手前へ来る。
//   兵士は 2〜4コマ目に左へよけて、弾のすき間を抜ける。足は1コマおきに入れかわる。

const SEA = "#2a86c8";
const SEA_D = "#1f6fae";
const WAVE = "#6cbcec";
const ROAD = "#b9b5ad";
const ROAD_D = "#a09c94";
const LANE = "#f2b21e";
const DASH = "#ffffff";
const RAIL_O = "#f07a1e";
const RAIL_W = "#ffffff";
const NAVY = "#1c2a5e";
const YELLOW = "#ffd21e";
const ORANGE = "#ff8a12";
const ORANGE_D = "#e0560a";
const PURPLE = "#8a2ee0";
const PURPLE_D = "#5a1aa8";
const PURPLE_L = "#b66cff";
const PINK = "#ff3aa8";
const HORN = "#ffd21e";
const EYE = "#ffffff";
const IRIS = "#ff6ab8";
const ORB_B = "#2f7bff";
const ORB_R = "#ff2f6a";
const ORB_C = "#ffffff";
const BEAM = "#9ff0ff";
const HELMET = "#ffb01e";
const HELMET_D = "#d9800a";
const SUIT = "#3f7a4a";
const SUIT_D = "#26502e";

// ── 題字（Titan One を焼いたもの）────────────────────────
const T_LAST = [
  "####.........................####..",
  "####.........................####..",
  "####.......####......#####...#####.",
  "####.....########..########.#######",
  "####.....########..#######..#######",
  "####......#..####..####......####..",
  "####......#######..#######...####..",
  "####.....########...#######..####..",
  "#######.#########..##.#####..#####.",
  "#######..########.########....####.",
  "#######..########..#######....####.",
];
const T_ONE = [
  "....###.........................",
  "..#######.......................",
  ".#########..###.###......#####..",
  ".####.####..########....#######.",
  "#####.#####.#########..#########",
  "#####.#####.####..###.#####.###.",
  "#####.#####.####..###.#########.",
  "#####.####..####..###.#######...",
  ".####.####..####..###..####..##.",
  ".#########..####..###..########.",
  "..#######...####..###...#######.",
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

/** ロゴの字: 紺の厚み（下へ2段）→ 紺のふち → 黄色、下の段はオレンジ */
function logo(g: PixelGfx, x: number, y: number, rows: readonly string[]) {
  for (const dy of [1, 2]) for (const [ax, ay] of AROUND) g.blit(x + ax, y + ay + dy, rows, { "#": NAVY });
  g.blit(x, y + 1, rows, { "#": ORANGE_D });
  for (const [ax, ay] of AROUND) g.blit(x + ax, y + ay, rows, { "#": NAVY });
  g.blit(x, y, rows, { "#": YELLOW });
  const lower = rows.map((r, i) => (i >= 6 ? r : r.replace(/#/g, ".")));
  g.blit(x, y, lower, { "#": ORANGE });
}

// ── 橋の道 ──────────────────────────────────────────────
/** y の高さでの道の左右（奥ほどせまい） */
function edges(y: number): [number, number] {
  const l = Math.round(44 - (y * 6) / 39);
  const r = Math.round(58 + (y * 10) / 39);
  return [l, r];
}

function road(g: PixelGfx, k: number) {
  for (let y = 0; y < 40; y++) {
    const [l, r] = edges(y);
    g.hline(l, y, r - l + 1, ROAD);
    // 手すり（オレンジと白のしま、1コマずつ流れる）
    const c = Math.floor((y + k * 2) / 3) % 2 === 0 ? RAIL_O : RAIL_W;
    g.px(l - 1, y, c);
    g.px(r + 1, y, c);
    g.px(l - 2, y, SEA_D);
    // 黄色い線
    g.px(l + 1, y, LANE);
    g.px(r - 1, y, LANE);
  }
  // 中央の破線（1コマ2ドットずつ手前へ）
  for (let y = -6 + ((k * 2) % 6); y < 40; y += 6) {
    for (let j = 0; j < 3; j++) {
      const yy = y + j;
      if (yy < 0 || yy >= 40) continue;
      const [l, r] = edges(yy);
      g.px(Math.round((l + r) / 2), yy, DASH);
    }
  }
  // 道のよごれ
  for (const [x, y] of [[47, 20], [55, 26], [45, 33], [58, 14]] as const) g.px(x, y, ROAD_D);
}

// ── モンスター ──────────────────────────────────────────
function monster(g: PixelGfx, cx: number, cy: number) {
  // 角
  g.poly([[cx - 6, cy - 2], [cx - 3, cy - 5], [cx - 7, cy - 9]], PURPLE_D);
  g.poly([[cx + 6, cy - 2], [cx + 3, cy - 5], [cx + 7, cy - 9]], PURPLE_D);
  g.poly([[cx - 5, cy - 3], [cx - 4, cy - 5], [cx - 7, cy - 8]], HORN);
  g.poly([[cx + 5, cy - 3], [cx + 4, cy - 5], [cx + 7, cy - 8]], HORN);
  // 体
  g.disc(cx, cy, 6, PURPLE_D);
  g.disc(cx, cy - 1, 5, PURPLE);
  g.px(cx - 3, cy - 4, PURPLE_L);
  g.px(cx - 4, cy - 3, PURPLE_L);
  // ピンクの輪（体のうしろ半分は隠れる体で、前だけ見せる）
  g.hline(cx - 9, cy + 2, 3, PINK);
  g.hline(cx + 7, cy + 2, 3, PINK);
  g.hline(cx - 7, cy + 3, 15, PINK);
  g.hline(cx - 4, cy + 4, 9, PINK);
  // 目
  g.disc(cx, cy - 1, 3, EYE);
  g.disc(cx + 1, cy - 1, 1, IRIS);
  g.px(cx + 1, cy - 1, PURPLE_D);
}

// ── 光る弾 ──────────────────────────────────────────────
function orb(g: PixelGfx, x: number, y: number, c: string) {
  g.disc(x, y, 2, c);
  g.px(x, y, ORB_C);
  g.px(x - 1, y, ORB_C);
  g.px(x, y - 1, ORB_C);
}

/**
 * 弾の輪（下向きの扇）が2つ、3コマずれて広がる。
 * 角度は 0=右・90=真下。1つ目の輪は 3・4コマ目に兵士の高さへ来て、まん中の少し右に弾がある
 * → 兵士は左へよけて すき間を抜ける。2つ目の輪は 0コマ目に来て、まん中がすき間。
 */
const WAVES = [
  { shift: 0, angles: [20, 48, 76, 130, 160] },
  { shift: 3, angles: [16, 48, 132, 164] },
];
function orbs(g: PixelGfx, cx: number, cy: number, k: number) {
  g.clip(40, 0, 28, 40);
  WAVES.forEach((w, wi) => {
    const r = 9 + ((k + w.shift) % 6) * 4;
    w.angles.forEach((a, i) => {
      const rad = (a * Math.PI) / 180;
      const x = Math.round(cx + Math.cos(rad) * r * 1.05);
      const y = Math.round(cy + Math.sin(rad) * r * 0.8);
      if (x + 2 >= 59 && y + 2 >= 31) return; // 発行元の印にはかけない
      orb(g, x, y, (i + wi) % 2 === 0 ? ORB_B : ORB_R);
    });
  });
  g.unclip();
}

// ── 兵士（うしろ姿）────────────────────────────────────
function soldier(g: PixelGfx, x: number, y: number, k: number) {
  // 足元の水色の輪
  g.hline(x - 3, y + 8, 7, BEAM);
  g.px(x - 4, y + 7, BEAM);
  g.px(x + 4, y + 7, BEAM);
  // 足（1コマおきに入れかわる）
  if (k % 2 === 0) {
    g.vline(x - 1, y + 5, 3, SUIT_D);
    g.vline(x + 1, y + 5, 2, SUIT_D);
  } else {
    g.vline(x - 1, y + 5, 2, SUIT_D);
    g.vline(x + 1, y + 5, 3, SUIT_D);
  }
  // 体
  g.rect(x - 2, y + 2, 5, 3, SUIT);
  g.hline(x - 2, y + 4, 5, SUIT_D);
  // ヘルメット
  g.hline(x - 1, y - 1, 3, HELMET);
  g.rect(x - 2, y, 5, 2, HELMET);
  g.hline(x - 2, y + 1, 5, HELMET_D);
  g.px(x - 1, y, YELLOW);
}

// ── 発行元の印 ──────────────────────────────────────────
const MARK = ["#...#", ".###.", "#####", "#o#o#", ".#o#."];
function mark(g: PixelGfx, body: string, eye: string) {
  g.blit(61, 33, MARK, { "#": body, o: eye });
}

const MON = { x: 51, y: 10 };
/** 兵士の横位置（2〜4コマ目に左へよける） */
const SOLDIER_X = [51, 51, 48, 48, 48, 51];

export const art: LabelArt = {
  slug: "lastone",
  swatch: [SEA, ROAD, PURPLE, YELLOW, ORANGE],
  draw: (g, t) => {
    const k = Math.floor(t * 6) % 6;

    // ── 海 ───────────────────────────────────────────────
    g.rect(0, 0, 68, 40, SEA);
    for (const [x, y] of [[4, 2], [20, 6], [33, 3], [10, 34], [26, 36], [62, 4], [36, 18], [64, 12]] as const) {
      const xx = x + (k % 2);
      g.hline(xx, y, 3, WAVE);
    }

    road(g, k);

    // ── 弾道・モンスター・弾・兵士 ──────────────────────
    const sx = SOLDIER_X[k];
    const sy = 29;
    for (let y = MON.y + 6; y < sy - 1; y++) if ((y + k) % 3 !== 0) g.px(sx, y, BEAM);
    monster(g, MON.x, MON.y);
    orbs(g, MON.x, MON.y, k);
    soldier(g, sx, sy, k);

    // ── 題字 ─────────────────────────────────────────────
    logo(g, 3, 3, T_LAST);
    logo(g, 6, 20, T_ONE);

    // ── ふち ─────────────────────────────────────────────
    g.frame(0, 0, 68, 40, NAVY);
    mark(g, NAVY, YELLOW);
  },
};

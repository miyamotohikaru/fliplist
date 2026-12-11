// カセットの動く絵を GIF に書き出す（資料に貼る用）。
//   node tools/export-gifs.mjs            … 全部
//   node tools/export-gifs.mjs hanabi ... … 指定した slug だけ
//
// 書き出し先:
//   gif/cassette/<番号>-<slug>.gif … 一覧と同じカセット（外装つき・背景は透明）
//   gif/label/<番号>-<slug>.gif    … ラベルの絵だけ
// 番号は公開順。サイトの一覧の「No.」と同じ（公開中のものだけを flips.ts の並びで数える）。
// まだ公開していないものは番号なしの <slug>.gif。
// 番号が変わったときのために、同じ slug の古いファイル（番号ちがい・番号なし）は消してから書く。
//
// 動きはサイトと同じ。1周3秒を12コマ（0.25秒ずつ）に割って描き、
// 同じ絵が続くコマは1コマにまとめる（その分だけ長く見せる）。
// 新しいカセットを足したり、絵を直したりしたら、毎回これを走らせて gif/ も一緒にコミットする。
import { createJiti } from "jiti";
import fs from "node:fs";
import path from "node:path";

const ZOOM = 8;
const PERIOD_CS = 300; // 1周の長さ（1/100秒）。PixelCanvas の period={3} と揃える
const STEPS = 12; // PixelCanvas の STEPS と揃える

const jiti = createJiti(import.meta.url, { interopDefault: true, alias: { "@": path.resolve("src") } });
const root = path.resolve("src");
const { PixelGfx } = await jiti.import(path.join(root, "art/gfx.ts"));
const { drawCartridge } = await jiti.import(path.join(root, "art/cartridge.ts"));
const { CART } = await jiti.import(path.join(root, "art/spec.ts"));
const { LABELS } = await jiti.import(path.join(root, "art/labels/index.ts"));
const { FLIPS } = await jiti.import(path.join(root, "data/flips.ts"));
const { isOpen } = await jiti.import(path.join(root, "components/retro/util.ts"));

// ── 1コマを描く ─────────────────────────────────────────
function drawLabel(art, t) {
  const g = new PixelGfx(CART.LABEL_W, CART.LABEL_H);
  art.draw(g, t);
  return g;
}
function drawCassette(flip, art, t) {
  // 一覧と同じ平たいカセット（Cartridge.tsx の flat）。封の札は貼らない
  const g = new PixelGfx(CART.W, CART.H);
  drawCartridge(g, { shellName: flip.shell, code: flip.code, flat: true });
  g.paste(drawLabel(art, t), CART.LABEL_X, CART.LABEL_Y);
  return g;
}

// ── GIF を組む ──────────────────────────────────────────
function lzw(pixels, minCode) {
  const clear = 1 << minCode;
  const eoi = clear + 1;
  let size = minCode + 1;
  let next = eoi + 1;
  let dict = new Map();
  const out = [];
  let cur = 0;
  let bits = 0;
  const emit = (c) => {
    cur |= c << bits;
    bits += size;
    while (bits >= 8) {
      out.push(cur & 255);
      cur >>>= 8;
      bits -= 8;
    }
  };
  emit(clear);
  let prefix = pixels[0];
  for (let i = 1; i < pixels.length; i++) {
    const k = pixels[i];
    const key = prefix * 256 + k;
    const v = dict.get(key);
    if (v !== undefined) {
      prefix = v;
      continue;
    }
    emit(prefix);
    if (next < 4096) {
      if (next >= 1 << size) size++;
      dict.set(key, next++);
    } else {
      emit(clear);
      dict = new Map();
      size = minCode + 1;
      next = eoi + 1;
    }
    prefix = k;
  }
  emit(prefix);
  emit(eoi);
  if (bits > 0) out.push(cur & 255);
  return out;
}

function encodeGif(frames, w, h) {
  // frames: { rgba: Uint8Array(w*h*4), delay: 1/100秒 }
  const colors = new Map(); // "r,g,b" → index（0 は透明に取っておく）
  let transparent = false;
  const indexed = frames.map(({ rgba }) => {
    const idx = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      if (rgba[i * 4 + 3] < 128) {
        transparent = true;
        idx[i] = 0;
        continue;
      }
      const key = (rgba[i * 4] << 16) | (rgba[i * 4 + 1] << 8) | rgba[i * 4 + 2];
      let c = colors.get(key);
      if (c === undefined) {
        c = colors.size + 1;
        if (c > 255) throw new Error("色が255を超えた。GIFにできない");
        colors.set(key, c);
      }
      idx[i] = c;
    }
    return idx;
  });
  let bitsPer = 1;
  while (1 << bitsPer < colors.size + 1) bitsPer++;
  const tableSize = 1 << bitsPer;
  const minCode = Math.max(2, bitsPer);

  const b = [];
  const u16 = (n) => b.push(n & 255, (n >> 8) & 255);
  b.push(...Buffer.from("GIF89a"));
  u16(w);
  u16(h);
  b.push(0x80 | 0x70 | (bitsPer - 1), 0, 0);
  const table = new Uint8Array(tableSize * 3);
  for (const [key, i] of colors) {
    table[i * 3] = key >> 16;
    table[i * 3 + 1] = (key >> 8) & 255;
    table[i * 3 + 2] = key & 255;
  }
  b.push(...table);
  // くり返し再生
  b.push(0x21, 0xff, 0x0b, ...Buffer.from("NETSCAPE2.0"), 0x03, 0x01, 0x00, 0x00, 0x00);
  frames.forEach(({ delay }, f) => {
    b.push(0x21, 0xf9, 0x04, (2 << 2) | (transparent ? 1 : 0));
    u16(delay);
    b.push(0, 0);
    b.push(0x2c);
    u16(0);
    u16(0);
    u16(w);
    u16(h);
    b.push(0);
    b.push(minCode);
    const data = lzw(indexed[f], minCode);
    for (let i = 0; i < data.length; i += 255) {
      const chunk = data.slice(i, i + 255);
      b.push(chunk.length, ...chunk);
    }
    b.push(0);
  });
  b.push(0x3b);
  return Buffer.from(b);
}

function zoomUp(g, z) {
  const w = g.w ?? g.width;
  const h = g.h ?? g.height;
  const out = new Uint8Array(w * z * h * z * 4);
  for (let y = 0; y < h * z; y++)
    for (let x = 0; x < w * z; x++) {
      const s = (Math.floor(y / z) * w + Math.floor(x / z)) * 4;
      const d = (y * w * z + x) * 4;
      out[d] = g.data[s];
      out[d + 1] = g.data[s + 1];
      out[d + 2] = g.data[s + 2];
      out[d + 3] = g.data[s + 3];
    }
  return out;
}

/** 12コマ描いて、同じ絵が続くところはまとめる */
function animate(drawAt, w, h) {
  const frames = [];
  for (let i = 0; i < STEPS; i++) {
    const g = drawAt(i / STEPS);
    const rgba = zoomUp(g, ZOOM);
    const delay = Math.round(PERIOD_CS / STEPS);
    const last = frames[frames.length - 1];
    if (last && Buffer.compare(Buffer.from(last.rgba), Buffer.from(rgba)) === 0) last.delay += delay;
    else frames.push({ rgba, delay });
  }
  return encodeGif(frames, w * ZOOM, h * ZOOM);
}

// ── 書き出す ────────────────────────────────────────────
const only = process.argv.slice(2);
const targets = FLIPS.filter((f) => LABELS[f.slug] && (only.length === 0 || only.includes(f.slug)));
if (targets.length === 0) {
  console.error("書き出すカセットが見つからない:", only.join(" "));
  process.exit(1);
}
fs.mkdirSync("gif/cassette", { recursive: true });
fs.mkdirSync("gif/label", { recursive: true });
// サイトの一覧と同じ番号（公開中のものだけを数える）
const opened = FLIPS.filter(isOpen);
const digits = Math.max(2, String(opened.length).length);
function fileName(flip) {
  const n = opened.indexOf(flip);
  return n < 0 ? `${flip.slug}.gif` : `${String(n + 1).padStart(digits, "0")}-${flip.slug}.gif`;
}
function removeOld(dir, slug) {
  for (const f of fs.readdirSync(dir))
    if (f === `${slug}.gif` || new RegExp(`^\\d+-${slug.replace(/[-]/g, "\\-")}\\.gif$`).test(f))
      fs.unlinkSync(path.join(dir, f));
}
for (const flip of targets) {
  const art = LABELS[flip.slug];
  const name = fileName(flip);
  removeOld("gif/cassette", flip.slug);
  removeOld("gif/label", flip.slug);
  fs.writeFileSync(`gif/cassette/${name}`, animate((t) => drawCassette(flip, art, t), CART.W, CART.H));
  fs.writeFileSync(`gif/label/${name}`, animate((t) => drawLabel(art, t), CART.LABEL_W, CART.LABEL_H));
  console.log(`${name}  ${flip.title}`);
}

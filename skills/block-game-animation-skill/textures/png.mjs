// PNG files without any library: write RGBA, read the common kinds (grey, RGB, palette, RGBA; 1 to 8 bits).
import zlib from 'node:zlib';
const T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
const crc = b => { let c = ~0; for (const v of b) c = T[(c ^ v) & 255] ^ c >>> 8; return ~c >>> 0; };
const chunk = (type, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(type, 4, 'latin1'); data.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + data.length)), 8 + data.length); return b; };

export function encode({ width: w, height: h, data }) {
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 6, 0, 0, 0], 8);
  const raw = Buffer.alloc(h * (w * 4 + 1)); for (let y = 0; y < h; y++) raw.set(data.subarray(y * w * 4, (y + 1) * w * 4), y * (w * 4 + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

export function decode(b) {
  if (b.length < 33 || b.readUInt32BE(0) !== 0x89504E47) throw Error('not a PNG file');
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20), depth = b[24], type = b[25]; if ((depth !== 8 && !([1, 2, 4].includes(depth) && [0, 3].includes(type))) || b[28] || ![0, 2, 3, 4, 6].includes(type)) throw Error('please save the PNG again as a normal 8 bit, non-interlaced file');
  if (w > 4096 || h > 4096) throw Error('picture is too large');
  let p = 8, pal, alpha = Buffer.alloc(0); const parts = []; while (p + 8 <= b.length) { const n = b.readUInt32BE(p), t = b.toString('latin1', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + n); if (t === 'PLTE') pal = d; if (t === 'tRNS') alpha = d; if (t === 'IDAT') parts.push(d); p += 12 + n; }
  const ch = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type], s = zlib.inflateSync(Buffer.concat(parts)), row = Math.ceil(w * ch * depth / 8), px = Buffer.alloc(h * row), out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) { const f = s[y * (row + 1)]; for (let i = 0; i < row; i++) {
    const a = i >= ch ? px[y * row + i - ch] : 0, u = y ? px[(y - 1) * row + i] : 0, c = y && i >= ch ? px[(y - 1) * row + i - ch] : 0, e = a + u - c, A = Math.abs(e - a), U = Math.abs(e - u), C = Math.abs(e - c);
    px[y * row + i] = s[y * (row + 1) + 1 + i] + [0, a, u, a + u >> 1, A <= U && A <= C ? a : U <= C ? u : c][f]; } }
  const see = [0, 2, 4].map(k => alpha.length > k + 1 ? alpha.readUInt16BE(k) * (depth < 8 ? 255 / ((1 << depth) - 1) : 1) : -1), clear = q => (type === 2 ? [0, 1, 2] : [0]).every(k => q[k] === see[k]) ? 0 : 255; // grey and RGB files can name one see-through colour
  const small = (x, y) => { const v = px[y * row + (x * depth >> 3)] >> 8 - depth - (x * depth & 7) & (1 << depth) - 1; return [type === 3 ? v : v * 255 / ((1 << depth) - 1)]; }; // several pixels in one byte
  for (let i = 0; i < w * h; i++) { const q = depth < 8 ? small(i % w, i / w | 0) : px.subarray(i * ch, i * ch + ch); out.set(type === 6 ? q : type === 2 ? [q[0], q[1], q[2], clear(q)] : type === 3 ? [pal[q[0] * 3], pal[q[0] * 3 + 1], pal[q[0] * 3 + 2], alpha[q[0]] ?? 255] : [q[0], q[0], q[0], type === 4 ? q[1] : clear(q)], i * 4); }
  return { width: w, height: h, data: out };
}

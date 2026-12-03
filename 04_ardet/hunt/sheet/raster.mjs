// минимальный растровый холст для node: fillRect, пути (заливка чёт-нечёт), drawImage, альфа
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
const NAMED = { black: [0, 0, 0], white: [255, 255, 255], red: [255, 0, 0], transparent: [0, 0, 0] };
function parse(c) {
  if (c && typeof c === 'object' && c.stops) return c.stops.length ? parse(c.stops[0][1]) : [0, 0, 0, 1];
  if (typeof c !== 'string') return [0, 0, 0, 1];
  c = c.trim();
  if (c[0] === '#') {
    if (c.length === 4) return [parseInt(c[1] + c[1], 16), parseInt(c[2] + c[2], 16), parseInt(c[3] + c[3], 16), 1];
    if (c.length === 9) return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16), parseInt(c.slice(7, 9), 16) / 255];
    return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16), 1];
  }
  const m = c.match(/rgba?\(([^)]+)\)/);
  if (m) { const v = m[1].split(',').map(Number); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; }
  if (NAMED[c]) return [...NAMED[c], c === 'transparent' ? 0 : 1];
  return [128, 0, 128, 1];
}
export function makeCanvas(w = 0, h = 0) {
  const cv = { _w: w, _h: h, data: new Uint8ClampedArray(w * h * 4) };
  Object.defineProperty(cv, 'width', { get() { return this._w; }, set(v) { this._w = v; this.data = new Uint8ClampedArray(v * this._h * 4); } });
  Object.defineProperty(cv, 'height', { get() { return this._h; }, set(v) { this._h = v; this.data = new Uint8ClampedArray(this._w * v * 4); } });
  let ctx = null;
  cv.getContext = () => ctx || (ctx = makeCtx(cv));
  cv.style = {};
  return cv;
}
function makeCtx(cv) {
  let T = [1, 0, 0, 1, 0, 0], path = [], sub = null;
  const st = [];
  const ctx = {
    canvas: cv, globalAlpha: 1, _fill: [0, 0, 0, 1], _fs: '#000', globalCompositeOperation: 'source-over', lineWidth: 1, font: '', textAlign: 'left', textBaseline: 'top', imageSmoothingEnabled: false, filter: 'none', lineCap: 'butt', lineJoin: 'miter',
    _ss: '#000',
    get fillStyle() { return this._fs; }, set fillStyle(v) { this._fs = v; this._fill = parse(v); },
    get strokeStyle() { return this._ss; }, set strokeStyle(v) { this._ss = v; this._stroke = parse(v); },
    save() { st.push({ T: T.slice(), a: this.globalAlpha, fs: this._fs, ss: this._ss, lw: this.lineWidth, gco: this.globalCompositeOperation }); },
    restore() { const s = st.pop(); if (!s) return; T = s.T; this.globalAlpha = s.a; this.fillStyle = s.fs; this.strokeStyle = s.ss; this.lineWidth = s.lw; this.globalCompositeOperation = s.gco; },
    translate(x, y) { T[4] += T[0] * x + T[2] * y; T[5] += T[1] * x + T[3] * y; },
    scale(a, b) { T[0] *= a; T[1] *= a; T[2] *= b; T[3] *= b; },
    rotate(r) { const c = Math.cos(r), s = Math.sin(r), [a, b, cc, d] = T; T[0] = a * c + cc * s; T[1] = b * c + d * s; T[2] = -a * s + cc * c; T[3] = -b * s + d * c; },
    setTransform(a, b, c, d, e, f) { if (typeof a === 'object') T = [a.a, a.b, a.c, a.d, a.e, a.f]; else T = [a ?? 1, b ?? 0, c ?? 0, d ?? 1, e ?? 0, f ?? 0]; },
    resetTransform() { T = [1, 0, 0, 1, 0, 0]; },
    getTransform() { return { a: T[0], b: T[1], c: T[2], d: T[3], e: T[4], f: T[5] }; },
    _px(x, y, col, a) {
      if (x < 0 || y < 0 || x >= cv._w || y >= cv._h) return;
      const i = (y * cv._w + x) * 4, al = a * col[3];
      if (al <= 0) return;
      if (this.globalCompositeOperation === 'destination-out') { cv.data[i + 3] *= (1 - al); return; }
      const da = cv.data[i + 3] / 255, oa = al + da * (1 - al);
      for (let k = 0; k < 3; k++) cv.data[i + k] = oa ? (col[k] * al + cv.data[i + k] * da * (1 - al)) / oa : 0;
      cv.data[i + 3] = oa * 255;
    },
    fillRect(x, y, w, h) {
      if (!(w > 0 && h > 0)) { if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; } if (!(w > 0 && h > 0)) return; }
      const x0 = Math.round(T[0] * x + T[2] * y + T[4]), y0 = Math.round(T[1] * x + T[3] * y + T[5]);
      const x1 = Math.round(T[0] * (x + w) + T[2] * (y + h) + T[4]), y1 = Math.round(T[1] * (x + w) + T[3] * (y + h) + T[5]);
      const ax = Math.min(x0, x1), bx = Math.max(x0, x1), ay = Math.min(y0, y1), by = Math.max(y0, y1);
      for (let yy = Math.max(0, ay); yy < Math.min(cv._h, by); yy++) for (let xx = Math.max(0, ax); xx < Math.min(cv._w, bx); xx++) this._px(xx, yy, this._fill, this.globalAlpha);
    },
    clearRect(x, y, w, h) { const x0 = Math.round(x + T[4]), y0 = Math.round(y + T[5]); for (let yy = y0; yy < y0 + h; yy++) for (let xx = x0; xx < x0 + w; xx++) if (xx >= 0 && yy >= 0 && xx < cv._w && yy < cv._h) cv.data.fill(0, (yy * cv._w + xx) * 4, (yy * cv._w + xx) * 4 + 4); },
    strokeRect(x, y, w, h) { this.beginPath(); this.rect(x, y, w, h); this.stroke(); },
    beginPath() { path = []; sub = null; },
    _pt(x, y) { return [T[0] * x + T[2] * y + T[4], T[1] * x + T[3] * y + T[5]]; },
    moveTo(x, y) { sub = [this._pt(x, y)]; path.push(sub); },
    lineTo(x, y) { if (!sub) return this.moveTo(x, y); sub.push(this._pt(x, y)); },
    closePath() { if (sub && sub.length) sub.push(sub[0]); },
    rect(x, y, w, h) { this.moveTo(x, y); this.lineTo(x + w, y); this.lineTo(x + w, y + h); this.lineTo(x, y + h); this.closePath(); },
    arc(cx, cy, r, a0, a1, ccw) { this.ellipse(cx, cy, r, r, 0, a0, a1, ccw); },
    ellipse(cx, cy, rx, ry, rot, a0, a1, ccw) {
      let d = a1 - a0; if (ccw) d = -((a0 - a1) % (2 * Math.PI) || 2 * Math.PI); if (Math.abs(d) > 2 * Math.PI) d = 2 * Math.PI * Math.sign(d);
      const n = 48; if (!sub) { sub = []; path.push(sub); }
      for (let i = 0; i <= n; i++) { const a = a0 + d * i / n, x = Math.cos(a) * rx, y = Math.sin(a) * ry; sub.push(this._pt(cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot))); }
    },
    quadraticCurveTo(cpx, cpy, x, y) { if (!sub) return; const [sx, sy] = sub[sub.length - 1], c = this._pt(cpx, cpy), e = this._pt(x, y); for (let i = 1; i <= 12; i++) { const t = i / 12; sub.push([(1 - t) ** 2 * sx + 2 * (1 - t) * t * c[0] + t * t * e[0], (1 - t) ** 2 * sy + 2 * (1 - t) * t * c[1] + t * t * e[1]]); } },
    bezierCurveTo(c1x, c1y, c2x, c2y, x, y) { if (!sub) return; const [sx, sy] = sub[sub.length - 1], a = this._pt(c1x, c1y), b = this._pt(c2x, c2y), e = this._pt(x, y); for (let i = 1; i <= 16; i++) { const t = i / 16, u = 1 - t; sub.push([u ** 3 * sx + 3 * u * u * t * a[0] + 3 * u * t * t * b[0] + t ** 3 * e[0], u ** 3 * sy + 3 * u * u * t * a[1] + 3 * u * t * t * b[1] + t ** 3 * e[1]]); } },
    fill() {
      const segs = []; let ymin = 1e9, ymax = -1e9;
      for (const s of path) for (let i = 0; i < s.length; i++) { const a = s[i], b = s[(i + 1) % s.length]; segs.push([a, b]); ymin = Math.min(ymin, a[1]); ymax = Math.max(ymax, a[1]); }
      for (let y = Math.max(0, Math.floor(ymin)); y <= Math.min(cv._h - 1, Math.ceil(ymax)); y++) {
        const yc = y + 0.5, xs = [];
        for (const [a, b] of segs) if ((a[1] <= yc) !== (b[1] <= yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
        xs.sort((u, v) => u - v);
        for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) this._px(x, y, this._fill, this.globalAlpha);
      }
    },
    stroke() {
      for (const s of path) for (let i = 0; i + 1 < s.length; i++) {
        let [x0, y0] = s[i], [x1, y1] = s[i + 1]; const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
        for (let k = 0; k <= n; k++) this._px(Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), this._stroke || [0, 0, 0, 1], this.globalAlpha);
      }
    },
    clip() {}, fillText() {}, strokeText() {}, measureText: s => ({ width: String(s).length * 5 }),
    setLineDash() {}, createPattern: () => '#808080',
    createLinearGradient() { const g = { stops: [], addColorStop(o, c) { this.stops.push([o, c]); } }; return g; },
    createRadialGradient() { const g = { stops: [], addColorStop(o, c) { this.stops.push([o, c]); } }; return g; },
    getImageData(x, y, w, h) { const d = new Uint8ClampedArray(w * h * 4); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const sx = x + i, sy = y + j; if (sx < 0 || sy < 0 || sx >= cv._w || sy >= cv._h) continue; d.set(cv.data.subarray((sy * cv._w + sx) * 4, (sy * cv._w + sx) * 4 + 4), (j * w + i) * 4); } return { width: w, height: h, data: d }; },
    putImageData(img, x, y) { for (let j = 0; j < img.height; j++) for (let i = 0; i < img.width; i++) { const sx = x + i, sy = y + j; if (sx < 0 || sy < 0 || sx >= cv._w || sy >= cv._h) continue; cv.data.set(img.data.subarray((j * img.width + i) * 4, (j * img.width + i) * 4 + 4), (sy * cv._w + sx) * 4); } },
    createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; },
    drawImage(img, ...a) {
      if (!img || !img.data) return;
      let sx = 0, sy = 0, sw = img.width, sh = img.height, dx, dy, dw, dh;
      if (a.length === 2) { [dx, dy] = a; dw = sw; dh = sh; } else if (a.length === 4) { [dx, dy, dw, dh] = a; } else { [sx, sy, sw, sh, dx, dy, dw, dh] = a; }
      const [ox, oy] = this._pt(dx, dy), kx = dw / sw * T[0], ky = dh / sh * T[3];
      const W = Math.round(sw * kx), H = Math.round(sh * ky);
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const u = Math.floor(sx + i / kx), v = Math.floor(sy + j / ky); if (u < 0 || v < 0 || u >= img.width || v >= img.height) continue;
        const k = (v * img.width + u) * 4; if (!img.data[k + 3]) continue;
        this._px(Math.round(ox) + i, Math.round(oy) + j, [img.data[k], img.data[k + 1], img.data[k + 2], img.data[k + 3] / 255], this.globalAlpha);
      }
    },
  };
  return ctx;
}
const CRC = (() => { const t = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; })();
const crc = b => { let c = -1; for (const v of b) c = CRC[(c ^ v) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (type, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
export function savePNG(cv, file, scale = 1, bg = [40, 38, 34]) {
  const W = cv.width * scale, H = cv.height * scale, raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) {
    raw[y * (W * 3 + 1)] = 0;
    for (let x = 0; x < W; x++) {
      const k = (Math.floor(y / scale) * cv.width + Math.floor(x / scale)) * 4, a = cv.data[k + 3] / 255, o = y * (W * 3 + 1) + 1 + x * 3;
      for (let c = 0; c < 3; c++) raw[o + c] = Math.round(cv.data[k + c] * a + bg[c] * (1 - a));
    }
  }
  const hdr = Buffer.alloc(13); hdr.writeUInt32BE(W, 0); hdr.writeUInt32BE(H, 4); hdr[8] = 8; hdr[9] = 2;
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

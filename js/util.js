/*! © 2026 David Kao｜CC BY-NC-ND 4.0｜https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hant */
/** util.js — 數學、雜訊與幾何小工具 */
import * as THREE from 'three';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
/** 平滑過渡；a > b 時方向相反 */
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rng = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v) * 2 - 1;
}
export function fbm(x, y, o = 4) { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; a *= 0.5; } return s; }

/** 點到折線：距離 d、沿線距離 s、左右側 side */
export function polyDist(x, z, pts) {
  let best = 1e9, s = 0, at = 0, side = 1;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, t = clamp(((x - ax) * dx + (z - az) * dz) / L2), d = Math.hypot(x - ax - dx * t, z - az - dz * t), L = Math.sqrt(L2);
    if (d < best) { best = d; at = s + L * t; side = Math.sign(dx * (z - az) - dz * (x - ax)) || 1; }
    s += L;
  }
  return { d: best, s: at, side };
}
export const polyLen = pts => pts.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
export function polyAt(pts, s) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az);
    if (s <= L || i === pts.length - 2) { const t = s / L; return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, dx: (bx - ax) / L, dz: (bz - az) / L }; }
    s -= L;
  }
}
/** 用函式取樣出一條折線 */
export const sampleLine = (f, a, b, step = 4) => { const n = Math.max(1, Math.round(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => f(a + ((b - a) * i) / n)); };

/** 沿折線掃掠斷面 profile[[側向, 高度]…]，用於道路、牆、護岸、橋面 */
export function sweep(pts, profile, yAt = () => 0, { closed = false, caps = true, uvScale = 0.25 } = {}) {
  const pr = closed ? [...profile, profile[0]] : profile, m = pr.length, pos = [], uv = [], idx = []; let s = 0;
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L, y = yAt(p[0], p[1], i);
    if (i) s += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
    let w = 0; pr.forEach((q, k) => { if (k) w += Math.hypot(q[0] - pr[k - 1][0], q[1] - pr[k - 1][1]); pos.push(p[0] + nx * q[0], y + q[1], p[1] + nz * q[0]); uv.push(w * uvScale, s * uvScale); });
  });
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < m - 1; k++) { const a = i * m + k, b = a + m; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (closed && caps) { const e = (pts.length - 1) * m; for (let k = 1; k < profile.length - 1; k++) idx.push(0, k + 1, k, e, e + k, e + k + 1); }
  g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals(); return g;
}
export const boxProfile = (w, h, y = 0) => [[-w / 2, y], [-w / 2, y + h], [w / 2, y + h], [w / 2, y]];

/** 產生部件：套用位移、旋轉、縮放與頂點色，方便合併 */
export function part(g, color, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1] } = {}) {
  g = g.index ? g.toNonIndexed() : g.clone(); const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...(Array.isArray(s) ? s : [s, s, s]))));
}
export const merge = list => THREE.mergeGeometries(list, false);
export const Box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const Cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
export const Ball = (r, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h);
/** 兩點間的圓柱 */
export function rod(a, b, r1, r2 = r1, color = '#888', n = 6) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = Cyl(r2, r1, d.length(), n).toNonIndexed();
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(...A.add(B).multiplyScalar(0.5).toArray()); return part(g, color);
}

/** 畫布貼圖 */
export function canvasTex(w, h, draw, { repeat = false, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
/** 可無縫拼接的灰階雜訊貼圖（混凝土、柏油、土壤細節） */
export function grainTex(size, seed, { base = 200, amp = 40, cells = 8, cracks = 0, specks = 0 } = {}) {
  return canvasTex(size, size, (x, w) => {
    const r = rng(seed), im = x.createImageData(w, w), G = [cells, cells * 2, cells * 5].map(n => ({ n, a: Float32Array.from({ length: n * n }, () => r() * 2 - 1) }));
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
      let v = 0, k = 0.55; for (const { n, a } of G) { const u = (i / w) * n, q = (j / w) * n, a0 = u | 0, b0 = q | 0, f = smooth(0, 1, u - a0), g = smooth(0, 1, q - b0), a1 = (a0 + 1) % n, b1 = (b0 + 1) % n; v += k * lerp(lerp(a[b0 * n + a0], a[b0 * n + a1], f), lerp(a[b1 * n + a0], a[b1 * n + a1], f), g); k *= 0.6; }
      const c = base + v * amp + (r() - 0.5) * amp * 0.5, o = (j * w + i) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = c; im.data[o + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    for (let i = 0; i < specks; i++) { const v = r() > 0.5 ? 255 : 40; x.fillStyle = `rgba(${v},${v},${v},.25)`; x.beginPath(); x.arc(r() * w, r() * w, 0.6 + r() * 1.8, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(40,40,40,.35)'; for (let i = 0; i < cracks; i++) { let a = r() * w, b = r() * w; x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 8; k++) x.lineTo((a += (r() - 0.5) * 30), (b += (r() - 0.5) * 30)); x.stroke(); }
  }, { repeat: true });
}
/** 可拼接的水面法線貼圖 */
export function waterNormal(size = 256) {
  const r = rng(7), W = Array.from({ length: 46 }, () => { const k = 1 + Math.floor(r() * r() * 15), a = r() * 6.283, kx = Math.round(Math.cos(a) * k), ky = Math.round(Math.sin(a) * k); return { kx, ky, p: r() * 6.28, a: 1 / (1 + Math.hypot(kx, ky)) }; });
  return canvasTex(size, size, (x, w) => {
    const im = x.createImageData(w, w);
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { let dx = 0, dy = 0; for (const q of W) { const c = Math.cos(((i * q.kx + j * q.ky) / w) * 6.28318 + q.p) * q.a; dx += c * q.kx; dy += c * q.ky; } const o = (j * w + i) * 4; im.data[o] = 128 + clamp(dx * 0.11, -1, 1) * 127; im.data[o + 1] = 128 + clamp(dy * 0.11, -1, 1) * 127; im.data[o + 2] = 255; im.data[o + 3] = 255; }
    x.putImageData(im, 0, 0);
  }, { repeat: true, srgb: false });
}

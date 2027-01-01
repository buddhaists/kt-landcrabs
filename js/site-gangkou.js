/*! © 2026 David Kao｜CC BY-NC-ND 4.0｜https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hant */
/** site-gangkou.js — 滿州鄉港口溪：版橋改善工程、護堤、友善網格棧道（海在東側） */
import * as THREE from 'three';
import { clamp, lerp, smooth, noise, fbm, polyDist, sampleLine, sweep, boxProfile, rng, rod, part, merge, Box, Cyl } from './util.js';
import { C3 } from './site.js';
import { excavator, animExcavator, vehicle, house, sign, lampPost, boat, cone, glow, M as MM } from './models.js';
import { plantMesh } from './flora.js';

const river = x => 10 * Math.sin(x * 0.014), hw = x => 21 + smooth(40, 150, x) * 16;
const TRIB = [[24, -240], [18, -160], [28, -112], [24, -84], [31, -58], [38, -40], [46, -18]];
const LANE = [[-60, -49], [-20, -50], [10, -52], [31, -53], [56, -52], [104, -46]], ROAD = sampleLine(x => [x, -92 + 5 * Math.sin(x * 0.017)], -230, 230, 8);
const coast = z => 150 + 9 * Math.sin(z * 0.021) + (z < -70 ? (z + 70) * -0.1 : 0);
const works = (x, z) => smooth(20, 10, Math.abs(z + 52) - 6) * smooth(26, 15, polyDist(x, z, TRIB).d);
function H(x, z, s) {
  const e = fbm(x * 0.03, z * 0.03) * 0.8, dn = -92 - z, rid = z < -104 ? (-104 - z) * 0.42 * (0.75 + 0.5 * fbm(x * 0.012 + 3, z * 0.012)) : 0, sd = z > 96 ? (z - 96) * 0.17 * (1 + fbm(x * 0.02, z * 0.02 + 9)) : 0; let h = 3.3 + e + Math.min(rid, 70) + Math.min(sd, 34); if (Math.abs(z + 60) < 34) h = lerp(h, 3.5, 0.6);
  h = lerp(h, 3.7, smooth(9, 4.5, Math.abs(z - (-92 + 5 * Math.sin(x * 0.017)))));
  const d = z - river(x), a = Math.abs(d), w = hw(x), bank = d > 0 ? 25 : 13, ch = a < w ? -2.9 + 2.5 * (a / w) ** 2 : lerp(-0.4, h, smooth(0, bank, a - w) ** 0.85); if (a < w + bank) h = Math.min(h, ch + noise(x * 0.16, z * 0.16) * 0.12);
  const T = polyDist(x, z, TRIB), k = works(x, z), tw = 4.6 + smooth(-60, -20, z) * 3.2, tb = lerp(11, s === 1 ? 2.6 : s === 2 ? 7 : 11, k); if (T.d < tw + tb && z < 6) { const c = T.d < tw ? -1.5 + 1 * (T.d / tw) ** 2 : lerp(-0.5, h, smooth(0, tb, T.d - tw)); h = Math.min(h, c); }
  if (s === 1) h -= k * smooth(tw + 2, tw + 5, T.d) * (0.9 + noise(x * 0.22, z * 0.22) * 0.5); // 土坡遭挖除
  const c = x - coast(z); if (c > -34) h = Math.min(h, a < w ? h : lerp(2.8, -0.6, smooth(-34, 0, c))); if (c > 0) h = Math.min(h, -0.6 - c * 0.075); return Math.max(h, -9);
}
const forestS = (x, z) => { const d = z - river(x) - hw(x); return smooth(12, 19, d) * smooth(150, 118, x) * smooth(120, 80, z - river(x)); };
const veg = (x, z, s) => { if (H(x, z, s) < 1.35 || Math.abs(z - (-92 + 5 * Math.sin(x * 0.017))) < 6.5) return 0; const T = polyDist(x, z, TRIB).d, L = polyDist(x, z, LANE).d; if (L < 3.2) return 0; const k = works(x, z), strip = s === 1 && k > 0.25 ? 0 : 1; const N = smooth(28, 14, T) * strip, S = forestS(x, z), hill = smooth(-106, -122, z); if (s === 2 && Math.abs(z - river(x) - hw(x) - 17) < 1.9 && x > -40 && x < 104) return 0; if (z < -60 && z > -88 && x < -30) return 0.04 * strip; if (Math.hypot(x - 78, z + 66) < 15 || Math.hypot(x - 4, z - 56) < 6) return 0; return Math.max(N, S, hill * 0.75, 0.12); };
const deckY = -0;
export default {
  id: 'gangkou', digs: [1], seed: 21, box: [-200, -170, 400, 320], sea: [1, 0], start: 1, H, crabs: { sesarmid: 56, cardisoma: 16 }, water: { shallow: '#5f9080', deep: '#16505f', muddy: 0 }, roadCost: 5,
  zone: (x, z, s) => { const T = polyDist(x, z, TRIB); const p = s === 1 ? Math.max(smooth(12, 4, T.d) * smooth(-70, -52, z), smooth(70, 0, Math.hypot((x - 78) * 0.62, z - river(x)))) : 0; return [0, p, smooth(coast(z) + 10, coast(z) - 25, x)]; },
  paint(c, x, z, h, s, sl) {
    const n = noise(x * 0.07, z * 0.07) * 0.5 + 0.5, k = works(x, z), v = veg(x, z, s); if (x - coast(z) > -34 && h < 3) c.copy(C3.sand).lerp(C3.wetsand, smooth(1, -0.6, h)); else if (h < 1.5) c.copy(C3.mud).lerp(C3.wetsand, n * 0.5 + (z < river(x) ? 0.25 : 0)); else { c.copy(C3.grass).lerp(C3.dry, n * 0.7); c.lerp(C3.floor, clamp(v * 0.85)); } if (h > 12) c.lerp(C3.hill, 0.8);
    if (s === 1 && k > 0.2 && h > -0.3) c.lerp(C3.raw, smooth(0.2, 0.5, k) * 0.92); c.multiplyScalar(0.86 + n * 0.24);
  },
  focus: [-24, -88, 108, 88],
  dens: {
    tree: (x, z, s) => veg(x, z, s) * (z > 0 ? 0.55 : 0.62) * (s === 2 && works(x, z) > 0.25 ? 0.45 : 1), pandan: (x, z, s) => { const d = z - river(x) - hw(x); return veg(x, z, s) * (d > 10 && d < 34 ? 0.5 : 0.1); }, shrub: (x, z, s) => veg(x, z, s) * 0.34,
    grass: (x, z, s) => { const h = H(x, z, s); return h > 1.3 && h < 9 && (s !== 1 || works(x, z) < 0.2) && Math.abs(z - (-92 + 5 * Math.sin(x * 0.017))) > 5.5 && polyDist(x, z, LANE).d > 2.6 ? 0.42 : 0; }, reed: (x, z, s) => { const h = H(x, z, s); return h > 0.75 && h < 1.7 && x < 95 && (s !== 1 || works(x, z) < 0.15) ? 0.32 * smooth(-0.1, 0.35, noise(x * 0.05, z * 0.05 + 4)) : 0; },
    rock: (x, z, s) => { const h = H(x, z, s), T = polyDist(x, z, TRIB).d; return (h > -1 && h < 1.4 && x > 110 ? 0.1 : 0) + (T < 9 && z < -20 ? 0.16 : 0) + (s === 1 && works(x, z) > 0.4 ? 0.07 : 0); }
  },
  road: { pts: ROAD, hw: 3.3, n: 5, speed: 10 }, roadY: (x, z, S) => (Math.abs(z + 92) < 14 ? Math.max(3.7, S.heightAt(x, z)) : z < -88 ? 3.7 : Math.max(S.heightAt(x, z), 3.2)),
  walls: [{ pts: [[20, -66], [24.5, -52], [30, -38]], pass: [1, 0.1, 0.8], h: 1.4 }, { pts: [[36, -68], [41, -52], [49, -38]], pass: [1, 0.1, 0.8], h: 1.4 }],
  spawn(r, k, S) { if (r() < 0.6) { const x = -70 + r() * 175, z = river(x) + hw(x) + 20 + r() * 26; return { x, z, dx: 0, dz: -1, run: 40 }; } const sd = r() > 0.5 ? 1 : -1, z = -78 + r() * 42, c = polyDist(28, z, TRIB), cx = 24 + (z + 84) * 0.28, x = cx + sd * (16 + r() * 14); return { x, z, dx: -sd, dz: 0.35, run: 14 }; },
  decks: [], people: [['scholar', 6, 55, 2.9], ['engineer', 57, -58, -0.7], ['resident', 52, -58.5, 0.6], ['volunteer', 0, 57, 2.6]], traps: [[12, 50, 2.7], [52, -44, -1.9, [2]]], board: [66, -62, -0.5],
  labels: [{ p: [31, 7, -53], t: '港口溪版橋' }, { p: [-35, 17, 0], t: '港口吊橋' }, { p: [-85, 11, 4], t: '港墘大橋' }, { p: [46, 4.5, -40], t: '30 公尺護堤', s: [1] }, { p: [60, 6, 47], t: '友善網格棧道（構想）', s: [2] }, { p: [100, 4, 44], t: '南岸陸蟹核心帶' }, { p: [172, 4, 0], t: '河海交會口' }, { p: [49, 5, -66], t: '土坡遭清除', s: [1] }],
  build(S) {
    const M = S.M, R = rng(8); S.camp.position.set(3, 6, 57); S.roadMesh(ROAD, 7, M.road); S.wall(ROAD.filter(p => p[0] > 4 && p[0] < 46), 0.3, 0.8, (x, z) => 3.8, M.concrete).position.z = 4;
    // 沿河小路與版橋（三種狀態）
    const L1 = [[-60, -49], [-20, -50], [10, -52], [18.5, -52.4]], L2 = [[43.5, -52.6], [56, -52], [104, -46]]; for (const l of [L1, L2]) S.mesh(sweep(sampleLineP(l), [[-2.1, -0.6], [-1.9, 0.09], [1.9, 0.09], [2.1, -0.6]], (x, z) => Math.max(H(x, z, 0), 2.7)), M.concrete);
    const slab = (y, w, a, b, m, st) => S.mesh(sweep([[a, -52.5], [b, -52.7]], boxProfile(w, 0.42), () => y, { closed: true }), m, st), pier = (xs, y, st) => { for (const x of xs) S.wall([[x, -54.6], [x, -50.6]], 0.55, y + 2.2, () => -2.2, M.concrete, st); };
    slab(2.35, 3.8, 18, 44, M.concrete, [0]); pier([26.5, 35.5], 2.35, [0]); slab(2.35, 3.8, 17, 24.5, M.concrete, [1]); slab(2.35, 3.8, 38.5, 44, M.concrete, [1]); pier([26.5], 0.4, [1]);
    const reb = []; for (let i = 0; i < 9; i++) { const z = -54.2 + i * 0.42; reb.push(rod([24.4, 2.55, z], [25.6 + R(), 2.2 + R() * 0.7, z + R() * 0.3], 0.025, 0.025, '#8a4b30', 4), rod([38.6, 2.55, z], [37.2 - R(), 2.1 + R() * 0.7, z], 0.025, 0.025, '#8a4b30', 4)); } for (let i = 0; i < 12; i++) reb.push(part(Box(0.6 + R(), 0.35, 0.5 + R() * 0.8), '#b9b5a8', { p: [27 + R() * 9, -0.7 + R() * 0.3, -56 + R() * 7], r: [R(), R() * 3, R()] })); S.mesh(merge(reb), MM.matte, [1]);
    slab(3.05, 5, 16.5, 45.5, M.smooth, [2]); pier([22, 40], 3.05, [2]); for (const z of [-55, -50.2]) { S.wall([[16.5, z], [45.5, z]], 0.12, 0.1, () => 4.3, M.steel, [2]); const p = []; for (let x = 17; x <= 45.5; x += 2) p.push(rod([x, 3.4, z], [x, 4.4, z], 0.05, 0.05, '#8b969b')); S.mesh(merge(p), MM.paint, [2]); }
    // 護堤：直立光滑面 vs. 砌石緩坡
    for (const w of S.walls) { const pts = sampleLineP(w.pts); S.wall(pts, 0.5, 3.4, () => 0 - 0.5, M.smooth, [1]); const it = []; for (let i = 0; i < 170; i++) { const p = pts[(R() * pts.length) | 0], o = (R() - 0.5) * 5, x = p[0] + o + R(), z = p[1] + (R() - 0.5) * 3; it.push({ x, y: H(x, z, 2) + 0.05, z, r1: 0.3 + R() * 0.7, r2: R(), r3: R() }); } S.add(plantMesh('rock', it), [2]); }
    const ex = excavator(); ex.position.set(53, H(53, -46, 1), -46); ex.rotation.y = -1.5; S.add(ex, [1]); S.ticks.push((dt, t, s) => s.state === 1 && animExcavator(ex, dt)); const tk = vehicle('truck', '#c4552e'); tk.position.set(62, H(62, -50, 0) + 0.15, -51); tk.rotation.y = 1.5; tk.userData.lamps.visible = false; S.add(tk, [1]); const cs = new THREE.Group(); for (let i = 0; i < 9; i++) { const c = cone(), x = 14 - i * 0.2, z = -57 + i * 1.1; c.position.set(i < 5 ? 12 : 48.5, Math.max(H(12, z, 1), 2.7) + 0.05, -55 + (i % 5) * 1.2); cs.add(c); } S.add(cs, [1]);
    // 港口吊橋：塔柱、主索、吊索
    const bx = -35, za = -26, zb = 44, ty = 15, dy = z => 5.2 + 1.1 * Math.cos(((z - 9) / 35) * 1.57), P = []; for (const z of [za, zb]) for (const o of [-1.7, 1.7]) P.push(part(Cyl(0.34, 0.45, ty + 2, 12), '#b5402f', { p: [bx + o, ty / 2 - 1, z] })); for (const z of [za, zb]) P.push(part(Box(4.2, 0.6, 0.6), '#b5402f', { p: [bx, ty - 0.6, z] }), part(Box(4, 0.5, 0.5), '#b5402f', { p: [bx, 9, z] }));
    const cy = z => { const u = (z - 9) / 35; return 6.8 + (ty - 6.8) * u * u; }; for (const o of [-1.7, 1.7]) { let q = [bx + o, 3, za - 17]; for (let z = za; z <= zb; z += 2.5) { const p = [bx + o, cy(z), z]; P.push(rod(q, p, 0.07, 0.07, '#d9dcd8', 5)); if (z > za && z < zb) P.push(rod(p, [bx + o * 0.75, dy(z), z], 0.022, 0.022, '#d9dcd8', 4), rod([bx + o * 0.75, dy(z), z], [bx + o * 0.75, dy(z) + 1.1, z], 0.03, 0.03, '#d9dcd8', 4)); q = p; } P.push(rod(q, [bx + o, 3, zb + 17], 0.07, 0.07, '#d9dcd8', 5)); } S.mesh(merge(P), MM.paint);
    const dk = sampleLine(z => [bx, z], za - 6, zb + 6, 2.5); S.mesh(sweep(dk, boxProfile(2.5, 0.14), (x, z) => (z < za ? lerp(3.4, dy(za), (z - za + 6) / 6) : z > zb ? lerp(dy(zb), 3.2, (z - zb) / 6) : dy(z)), { closed: true }), M.wood);
    // 港墘大橋
    const gb = sampleLine(z => [-85, z], -93, 96, 6); S.mesh(sweep(gb, boxProfile(8, 0.9), (x, z) => 5 + 1.6 * Math.cos(clamp((z - 0) / 95, -1, 1) * 1.57) - 1.3, { closed: true }), M.concrete); for (const o of [-3.9, 3.9]) S.mesh(sweep(gb, boxProfile(0.25, 0.9), (x, z) => 5.9 + 1.6 * Math.cos(clamp(z / 95, -1, 1) * 1.57) - 1.3, { closed: true }), M.rail).position.x = o; for (const z of [-22, 0, 22]) S.wall([[-88, z], [-82, z]], 1.4, 9, () => -4, M.concrete);
    // 友善網格棧道：抬高、透光、陸蟹可由下方通行
    const bw = sampleLine(x => [x, river(x) + hw(x) + 17], -40, 104, 4), by = (x, z) => H(x, z, 2) + 1.35; S.mesh(sweep(bw, [[-1.15, 0], [1.15, 0]], by, { uvScale: 0.6 }), M.grid, [2]); const pr = []; bw.forEach(([x, z], i) => { const y = by(x, z); for (const o of [-1.15, 1.15]) { pr.push(rod([x, y - 2, z + o], [x, y + 1.05, z + o], 0.055, 0.055, '#77624a', 6)); const n = bw[i + 1]; if (n) pr.push(rod([x, y + 1, z + o], [n[0], by(...n) + 1, n[1] + o], 0.045, 0.045, '#8a7356', 5), rod([x, y, z + o], [n[0], by(...n), n[1] + o], 0.06, 0.06, '#77624a', 5)); } }); S.mesh(merge(pr), MM.matte, [2]);
    // 聚落、解說牌、舢舨
    [[-150, -72, 2], [-134, -70, 1], [-118, -72, 2], [-64, -72, 1], [-46, -74, 2], [-28, -72, 1], [92, -72, 1], [112, -73, 2], [128, -72, 1]].forEach(([x, z, f], i) => { const h = house(i + 4, { floors: f, w: 8 + (i % 3) }); h.position.set(x, H(x, z, 0), z); h.rotation.y = i % 2 ? 0 : 0.06; S.add(h); }); for (const x of [-120, -40, 60, 120]) { const l = lampPost(); l.position.set(x, 3.7, -87 + 5 * Math.sin(x * 0.017)); l.rotation.y = 1.57; S.add(l); }
    const s1 = sign(['港口溪', '陸蟹之河'], { w: 2.6, h: 1.5 }); s1.position.set(12, H(12, 56, 0), 58); s1.rotation.y = 3.0; S.add(s1); const b1 = boat(); b1.rotation.y = 0.3; S.add(b1); S.ticks.push((dt, t, s) => { b1.position.set(66, s.level + 0.02 + Math.sin(t) * 0.05, 4); b1.rotation.z = Math.sin(t * 0.8) * 0.03; });
  }
};
function sampleLineP(pts, st = 2.5) { const out = []; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / st)); for (let k = 0; k < n; k++) out.push([lerp(a, c, k / n), lerp(b, d, k / n)]); } out.push(pts[pts.length - 1]); return out; }

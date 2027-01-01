/*! © 2026 David Kao｜CC BY-NC-ND 4.0｜https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hant */
/** site-alangyi.js — 牡丹鄉旭海：阿塱壹古道入口水泥路與 75 公分擋土牆（海在東側） */
import * as THREE from 'three';
import { clamp, lerp, smooth, noise, fbm, polyDist, sampleLine, sweep, boxProfile, rng, rod, part, merge, Box, Cyl } from './util.js';
import { C3 } from './site.js';
import { excavator, animExcavator, vehicle, house, sign, cone, M as MM } from './models.js';
import { plantMesh } from './flora.js';

const coast = z => 66 + 7 * Math.sin(z * 0.02) + 3 * Math.sin(z * 0.061), rx = z => 10 + 6 * Math.sin(z * 0.02 + 0.3), WX = z => rx(z) + 3.4;
const ROAD = sampleLine(z => [rx(z), z], -168, 168, 5), CREEK = [[-120, 40], [-70, 26], [-30, 34], [10, 30], [70, 38]];
function H(x, z, s) {
  const t = coast(z) - x, e = fbm(x * 0.04, z * 0.04) * 0.9; let h = t < 0 ? Math.max(-9, -0.8 + t * 0.1) : t < 26 ? lerp(-0.8, 3.1, smooth(0, 26, t)) : 3.1 + smooth(26, 44, t) * 0.8 + e * smooth(26, 40, t); if (t > 18 && t < 27) h += 0.35 * Math.sin(((t - 18) / 9) * 3.14);
  const w = rx(z) - 14 - x; if (w > 0) h += Math.min(150, w * 0.42 * smooth(0, 26, w) * (1 + 0.75 * fbm(x * 0.014 + 5, z * 0.014))) + noise(x * 0.06, z * 0.06) * smooth(10, 50, w) * 2;
  h = lerp(h, 4, smooth(9, 3.6, Math.abs(x - rx(z)))); const C = polyDist(x, z, CREEK); if (x < rx(z) - 5 || x > rx(z) + 5) { if (C.d < 9 && t > 2) h = Math.min(h, lerp(x > 12 ? 1.1 : h - 1.4, h, smooth(1, 9, C.d))); } return h;
}
const gap = z => [-112, -78, -44, -8, 22, 58, 92, 124].some(g => Math.abs(z - g) < 5);
const veg = (x, z, s) => { const t = coast(z) - x, a = x - rx(z); if (t < 25 || Math.abs(a) < (s === 0 ? 3.1 : 3.6)) return 0; if (Math.hypot(x + 6, z - 128) < 15 || Math.hypot(x - 1, z + 6) < 5) return 0; if (a > 0) return s === 0 ? 1 : s === 1 ? (a > 21 ? 0.55 : 0) : 0.72; return smooth(-3, -6, a) * 0.95; };
export default {
  id: 'alangyi', digs: [1, 2], seed: 83, box: [-190, -170, 380, 340], sea: [1, 0], start: 1, H, crabs: { sesarmid: 44, hermit: 26 }, water: { shallow: '#4fa39a', deep: '#0a4165' }, roadCost: 1.8,
  zone: (x, z) => [0, 0, 0],
  paint(c, x, z, h, s, sl) { const t = coast(z) - x, a = x - rx(z), n = noise(x * 0.08, z * 0.08) * 0.5 + 0.5, v = veg(x, z, s); if (t < 25) c.copy(C3.cob).lerp(C3.sand, smooth(0.35, 0.8, n) * 0.55).lerp(C3.wetsand, smooth(1, -1, h) * 0.4); else { c.copy(C3.grass).lerp(C3.dry, n * 0.6); c.lerp(C3.floor, clamp(v * 0.85)); } if (h > 14) c.lerp(C3.hill, 0.85); if (sl > 1 && h > 8) c.lerp(C3.rock, 0.5); if (s === 1 && a > 2 && a < 21) c.lerp(C3.raw, 0.75).lerp(C3.con, n * 0.25); c.multiplyScalar(0.84 + n * 0.26); },
  focus: [-70, -170, 170, 340],
  dens: {
    tree: (x, z, s) => { const a = x - rx(z); return veg(x, z, s) * (a < 0 ? 0.68 : s === 2 ? 0.14 : 0.18); }, pandan: (x, z, s) => { const a = x - rx(z); return veg(x, z, s) * (a > 0 ? 0.42 : a > -16 ? 0.25 : 0.04); }, shrub: (x, z, s) => veg(x, z, s) * (x > rx(z) ? 0.6 : x > rx(z) - 30 ? 0.35 : 0.06),
    grass: (x, z, s) => { const t = coast(z) - x, a = x - rx(z); return t > 22 && a > -40 && Math.abs(a) > (s === 0 ? 1.6 : 3) && !(s === 1 && a > 0 && a < 22) ? 0.4 : s === 0 && Math.abs(a) < 0.6 ? 0.5 : 0; }, rock: (x, z, s) => { const t = coast(z) - x; return t > -8 && t < 24 ? 0.5 : 0; }
  },
  road: { pts: ROAD, hw: 2.5, n: 2, speed: 5, kinds: ['scooter', 'truck'] }, roadY: () => 4,
  walls: [{ pts: sampleLine(z => [WX(z), z], -140, 140, 5), pass: [1, 0.05, 0.62], h: 0.95 }],
  spawn(r) { const z = -120 + r() * 235, x = rx(z) - 7 - r() * 24; return { x, z, dx: 1, dz: 0, run: 70 }; },
  decks: [{ pts: ROAD, hw: 2.7, s: [0, 1, 2], y: () => 4.1 }], people: [['scholar', 2, -8, 1.3], ['resident', 1, -1, 1.7], ['engineer', 17, 14, -1.2], ['volunteer', 19, -14, -1.8]], traps: [[4, -20, 1.5], [22, 20, -1.6]], board: [2, 7, 1.35],
  labels: [{ p: [WX(-30), 6.6, -30], t: '75 公分擋土牆', s: [1] }, { p: [rx(-62), 6.5, -62], t: '水泥路面', s: [1] }, { p: [rx(-62), 6.5, -62], t: '原泥土農路', s: [0] }, { p: [28, 6, -44], t: '靠海側灌叢遭清除', s: [1] }, { p: [28, 8, -44], t: '補植海岸林', s: [2] }, { p: [WX(-8), 6.6, -8], t: '牆面開口・打粗', s: [2] }, { p: [-28, 22, 0], t: '內陸海岸林' }, { p: [62, 3, 60], t: '礫石灘' }, { p: [rx(-140), 9, -140], t: '往阿塱壹古道' }, { p: [-6, 10, 128], t: '旭海巡哨所' }],
  build(S) {
    const M = S.M, R = rng(15); S.camp.position.set(3, 7.5, 1);
    S.mesh(sweep(ROAD, [[-1.9, -0.4], [-1.7, 0.08], [-0.7, 0.03], [0.7, 0.13], [0.9, 0.03], [1.7, 0.08], [1.9, -0.4]], () => 4), M.dirt, [0]); S.mesh(sweep(ROAD, [[-2.7, -0.5], [-2.6, 0.12], [2.6, 0.12], [2.7, -0.5]], () => 4), M.smooth, [1]); S.mesh(sweep(ROAD, [[-2.7, -0.5], [-2.6, 0.12], [2.6, 0.12], [2.7, -0.5]], () => 4), M.rough, [2]); { const P = []; for (let z = -165; z < 165; z += 5) P.push(part(Box(5.1, 0.012, 0.05), '#6f6d66', { p: [rx(z), 4.126, z] })); S.mesh(merge(P), MM.matte, [1]); }
    // 75 公分擋土牆：光滑連續 → 開口、打粗、局部移除
    S.wall(S.walls[0].pts, 0.32, 0.95, () => 3.86, M.smooth, [1]); { const A = sampleLine(z => [WX(z), z], -140, 140, 2); let run = []; const P = []; for (const p of A) { if (gap(p[1])) { if (run.length > 1) P.push(run); run = []; } else run.push(p); } if (run.length > 1) P.push(run); P.forEach((l, i) => { S.mesh(sweep(l, [[-0.16, 0], [-0.16, 0.95], [0.16, 0.95], [1.5, 0]], () => 3.86, { closed: true }), M.rough, [2]); }); const holes = []; for (const p of A) if (!gap(p[1]) && Math.round(p[1]) % 6 === 0) holes.push(part(Box(0.05, 0.34, 0.55), '#15191a', { p: [WX(p[1]) - 0.175, 4.2, p[1]] })); if (holes.length) S.mesh(merge(holes), MM.matte, [2]); }
    const rb = []; for (let i = 0; i < 70; i++) { const g = [-112, -78, -44, -8, 22, 58, 92, 124][(R() * 8) | 0], z = g + (R() - 0.5) * 8; rb.push({ x: WX(z) + 0.6 + R() * 2, y: 4, z, r1: R() * 0.35, r2: R(), r3: R() }); } S.add(plantMesh('rock', rb), [2]);
    const ex = excavator(); ex.position.set(WX(-64) + 6, H(WX(-64) + 6, -64, 1), -64); ex.rotation.y = -1.9; S.add(ex, [1]); const eb = excavator(true); eb.position.set(WX(58) + 6.5, H(WX(58) + 6.5, 58, 2), 58); eb.rotation.y = -1.57; S.add(eb, [2]); S.ticks.push((dt, t, s) => { if (s.state === 1) animExcavator(ex, dt); if (s.state === 2) animExcavator(eb, dt); }); const cs = new THREE.Group(); for (let i = 0; i < 7; i++) { const c = cone(); c.position.set(rx(-56) - 2 + i * 0.7, 4.12, -54); cs.add(c); } S.add(cs, [1]);
    // 補植苗木支架
    const P = []; for (let i = 0; i < 46; i++) { const z = -130 + R() * 260, x = rx(z) + 7 + R() * 14, y = H(x, z, 2); P.push(rod([x - 0.5, y, z], [x, y + 1.5, z], 0.035, 0.03, '#b89a6a', 5), rod([x + 0.5, y, z + 0.3], [x, y + 1.5, z], 0.035, 0.03, '#b89a6a', 5), rod([x, y, z - 0.5], [x, y + 1.5, z], 0.035, 0.03, '#b89a6a', 5)); } S.mesh(merge(P), MM.matte, [2]);
    // 古道入口與巡哨所
    const g = new THREE.Group(); g.position.set(rx(-146), 4, -146); g.add(new THREE.Mesh(merge([rod([-3.6, -1, 0], [-3.6, 4.3, 0], 0.2, 0.17, '#7a5a3c', 9), rod([3.6, -1, 0], [3.6, 4.3, 0], 0.2, 0.17, '#7a5a3c', 9), rod([-4.6, 4.2, 0], [4.6, 4.2, 0], 0.17, 0.17, '#6b4d33', 9), rod([-4.2, 3.4, 0], [4.2, 3.4, 0], 0.11, 0.11, '#6b4d33', 9)]), MM.matte)); S.add(g); const sg = sign(['阿塱壹古道', '旭海端入口'], { w: 3, h: 1.6 }); sg.position.set(rx(-134) - 5.4, H(rx(-134) - 5.4, -134, 0), -134); sg.rotation.y = 0.7; S.add(sg);
    const h = house(3, { floors: 2, w: 10, d: 8 }); h.position.set(-6, H(-6, 128, 0) - 0.2, 128); h.rotation.y = 1.5; S.add(h); const tw = new THREE.Mesh(merge([rod([0, 0, 0], [0, 9, 0], 0.09, 0.05, '#d9dcd8', 7), part(Box(1.6, 0.9, 0.04), '#c8443a', { p: [0.85, 8.3, 0] })]), MM.paint); tw.position.set(1, 4, 118); S.add(tw); const s3 = sign(['旭海—觀音鼻', '自然保留區'], { w: 2.6, h: 1.4, bg: '#2f5a49' }); s3.position.set(rx(-120) - 5, 4, -118); s3.rotation.y = 0.5; S.add(s3);
  }
};

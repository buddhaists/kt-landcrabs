/*! © 2026 David Kao｜CC BY-NC-ND 4.0｜https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hant */
/** flora.js — 海岸林植物：闊葉海岸樹、林投、海岸灌叢、草叢、蘆葦、礫石（全部以 InstancedMesh 繪製） */
import * as THREE from 'three';
import { rng, canvasTex, part, merge, rod, noise } from './util.js';

const wind = { value: 0 }, eye = { value: new THREE.Vector3() }, aim = { value: new THREE.Vector3() };
/** 鏡頭與觀看點之間的植物會自動縮起，避免擋住畫面 */
export const setSight = (a, b) => { eye.value.copy(a); aim.value.copy(b); };
let atlas, protos;
/** 葉簇貼圖：左上闊葉、右上細葉草、左下灌叢；右下為不透明白色供樹幹使用 */
function makeAtlas() {
  return canvasTex(1024, 1024, x => {
    const r = rng(11); x.clearRect(0, 0, 1024, 1024);
    const leaf = (cx, cy, L, W, a, col) => { x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = col; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(W, L * 0.45, 0, L); x.quadraticCurveTo(-W, L * 0.45, 0, 0); x.fill(); x.strokeStyle = 'rgba(255,255,230,.28)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, L * 0.9); x.stroke(); x.restore(); };
    const cluster = (ox, oy, n, L, W, R, hue) => { for (let i = 0; i < n; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * R, l = 34 + (i / n) * 34 + r() * 10; leaf(ox + Math.cos(a) * d, oy + Math.sin(a) * d, L * (0.7 + r() * 0.5), W, a - 1.57 + (r() - 0.5) * 1.4, `hsl(${hue + r() * 22},${22 + r() * 16}%,${l}%)`); } };
    cluster(256, 256, 120, 78, 36, 165, 84); cluster(256, 768, 170, 54, 20, 180, 80);
    for (let i = 0; i < 90; i++) { const bx = 540 + r() * 456, h = 220 + r() * 270, b = (r() - 0.5) * 150; x.strokeStyle = `hsl(${68 + r() * 26},${22 + r() * 16}%,${36 + r() * 30}%)`; x.lineWidth = 4 + r() * 5; x.beginPath(); x.moveTo(bx, 512); x.quadraticCurveTo(bx, 512 - h * 0.6, Math.min(1014, Math.max(522, bx + b)), 512 - h); x.stroke(); }
    x.fillStyle = '#fff'; x.fillRect(516, 516, 508, 508);
  });
}
const OPAQUE = [0.75, 0.25];
const solid = g => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, ...OPAQUE); return g; };
/** 葉卡片：法線朝外，讓樹冠受光柔和 */
function cards(r, n, c, R, size, rect, shade = [0.62, 1.12]) {
  const pos = [], nor = [], uv = [], col = [], [u0, v0, u1, v1] = rect, q = new THREE.Quaternion(), e = new THREE.Euler(), N = new THREE.Vector3(), P = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * ((i + 0.5) / n), a = i * 2.39996, k = Math.sqrt(1 - y * y), rad = 0.62 + r() * 0.42; N.set(Math.cos(a) * k, y, Math.sin(a) * k); P.set(c[0] + N.x * R[0] * rad, c[1] + N.y * R[1] * rad, c[2] + N.z * R[2] * rad);
    q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), N.clone().add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5)).normalize()).multiply(new THREE.Quaternion().setFromEuler(e.set(0, 0, r() * 6.28)));
    const s = size * (0.75 + r() * 0.5), sh = shade[0] + (shade[1] - shade[0]) * Math.min(1, Math.max(0, 0.5 + N.y * 0.5)) * (0.85 + r() * 0.3), V = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE.Vector3(a * s, b * s, 0).applyQuaternion(q).add(P)), U = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    for (const t of [0, 1, 2, 0, 2, 3]) { pos.push(...V[t].toArray()); nor.push(N.x, N.y * 0.8 + 0.35, N.z); uv.push(...U[t]); col.push(sh, sh, sh); }
  }
  const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); return g;
}
const BROAD = [0, 0.5, 0.5, 1], SHRUB = [0, 0, 0.5, 0.5], GRASS = [0.502, 0.502, 0.998, 0.99];
function tree(seed, h, w, lite) {
  const r = rng(seed), out = [], top = [r() * 1.2 - 0.6, h * 0.55, r() * 1.2 - 0.6]; out.push(solid(rod([0, -0.6, 0], top, 0.34, 0.2, '#8a7560', lite ? 4 : 6)));
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.28 + r(), R = w * (0.42 + r() * 0.2), e = [top[0] + Math.cos(a) * R, h * (0.68 + r() * 0.2), top[2] + Math.sin(a) * R]; out.push(solid(rod(top, e, 0.15, 0.06, '#7d6a55', lite ? 3 : 4)), cards(r, lite ? 6 : 18, e, [w * 0.42, h * 0.2, w * 0.42], w * (lite ? 0.4 : 0.27), BROAD)); }
  out.push(cards(r, lite ? 8 : 24, [top[0], h * 0.88, top[2]], [w * 0.5, h * 0.2, w * 0.5], w * (lite ? 0.42 : 0.28), BROAD)); return merge(out);
}
/** 林投：支柱根、分枝與螺旋劍形葉 */
function pandanus(seed, lite) {
  const r = rng(seed), out = [], base = [0, 1.1, 0]; for (let i = 0; i < (lite ? 0 : 6); i++) { const a = (i / 6) * 6.28 + r() * 0.5; out.push(solid(rod([Math.cos(a) * (0.7 + r() * 0.5), -0.5, Math.sin(a) * (0.7 + r() * 0.5)], [0, 1 + r() * 0.5, 0], 0.07, 0.05, '#9b8362', 4))); }
  out.push(solid(rod([0, 0.5, 0], [0, 1.9, 0], 0.17, 0.14, '#9b8362', 6)));
  const heads = [[0, 3.6, 0], [1.3, 3, 0.5], [-0.9, 3.1, 1], [-0.4, 2.9, -1.3]];
  for (const h of heads) {
    out.push(solid(rod([0, 1.7, 0], h, 0.12, 0.09, '#a08a68', 5))); const pos = [], col = [];
    const nl = lite ? 9 : 24, ns = lite ? 2 : 3; for (let i = 0; i < nl; i++) { const a = i * 2.4, t = i / nl, L = 1.5 + r() * 0.5, up = 1.25 - t * 1.25, dx = Math.cos(a), dz = Math.sin(a), W = lite ? 0.17 : 0.085; let p0 = [h[0], h[1] + t * -0.25, h[2]], prev; for (let k = 0; k <= ns; k++) { const s = k / ns, rr = L * s * (0.55 + 0.45 * Math.cos(up * 0.7)), y = p0[1] + L * (Math.sin(up) * s - 0.95 * s * s * (0.45 + t * 0.6)), w = W * (1 - s * 0.92), c = [p0[0] + dx * rr, y, p0[2] + dz * rr], A = [c[0] - dz * w, c[1], c[2] + dx * w], B = [c[0] + dz * w, c[1], c[2] - dx * w]; if (prev) { pos.push(...prev[0], ...prev[1], ...A, ...prev[1], ...B, ...A); const g = 0.75 + s * 0.4; for (let m = 0; m < 6; m++) col.push(0.3 * g, 0.45 * g, 0.2 * g); } prev = [A, B]; } }
    const g = new THREE.BufferGeometry(), n = pos.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); const N = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const v = new THREE.Vector3(pos[i * 3] - h[0], pos[i * 3 + 1] - h[1] + 0.9, pos[i * 3 + 2] - h[2]).normalize(); v.toArray(N, i * 3); } g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.push(solid(g));
  }
  out.push(solid(part(new THREE.IcosahedronGeometry(0.24, 1), '#d98a3a', { p: [1.1, 2.5, 0.7] }))); return merge(out);
}
const shrub = (seed, lite) => { const r = rng(seed); return merge([cards(r, lite ? 7 : 20, [0, 0.75, 0], [1.25, 0.8, 1.25], lite ? 1.15 : 0.78, SHRUB), cards(r, lite ? 3 : 9, [1, 0.5, 0.5], [0.8, 0.55, 0.8], lite ? 0.9 : 0.6, SHRUB)]); };
function grass(h, w, n, seed) { const r = rng(seed), l = []; for (let i = 0; i < n; i++) { const g = new THREE.PlaneGeometry(w, h).toNonIndexed(), u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, GRASS[0] + u.getX(k) * (GRASS[2] - GRASS[0]), GRASS[1] + u.getY(k) * (GRASS[3] - GRASS[1])); const nn = g.attributes.normal; g.translate(0, h / 2 - 0.05, 0); g.rotateY((i / n) * Math.PI + r() * 0.4); g.translate((r() - 0.5) * w * 0.4, 0, (r() - 0.5) * w * 0.4); for (let k = 0; k < nn.count; k++) nn.setXYZ(k, 0, 1, 0); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(u.count * 3).fill(1), 3)); l.push(g); } return merge(l); }
function rock(seed) { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, n = p.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + noise(x * 1.6 + seed * 9, z * 1.6 + y * 2.1) * 0.28; p.setXYZ(i, x * k, y * k * 0.62, z * k * 0.85); const s = 0.8 + noise(x * 5 + seed, y * 5 + z * 3) * 0.2; c.set([s, s * 0.98, s * 0.94], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return solid(g); }

export const KINDS = {
  tree: { cast: true, sway: 0.16, s: [0.75, 1.35], hue: ['#a9bd80', '#8fae78', '#bcc489', '#7f9f6b'] },
  pandan: { cast: true, sway: 0.08, s: [0.8, 1.4], hue: ['#ffffff', '#e6f0d2', '#d4dfb8'] },
  shrub: { cast: true, sway: 0.07, s: [0.8, 1.7], hue: ['#b9cc8a', '#a3bd80', '#c9cf93'] },
  grass: { cast: false, sway: 0.16, s: [0.7, 1.4], hue: ['#cfd395', '#b5c786', '#dcd6a0'] },
  reed: { cast: false, sway: 0.24, s: [0.8, 1.3], hue: ['#d6d09c', '#bfc68e'] },
  rock: { cast: true, sway: 0, s: [0.25, 1], hue: ['#8d8c86', '#a19c90', '#77787a'] }
};
export function floraKit() {
  if (protos) return protos; atlas = makeAtlas();
  return (protos = { tree: tree(3, 8, 6.4), pandan: pandanus(5), shrub: shrub(8), grass: grass(0.9, 1.3, 3, 4), reed: grass(2.4, 1.7, 4, 6), rock: rock(2), lite: { tree: tree(3, 8, 6.4, true), pandan: pandanus(5, true), shrub: shrub(8, true) } });
}
export const windTick = dt => { wind.value += dt; };
/** 依距離切換精細度：遠處用簡化模型，草叢直接略過 */
export function plantLod(m, cam) {
  const b = m.boundingSphere, d = Math.max(0, b.center.distanceTo(cam) - b.radius), k = m.userData.kind, L = protos.lite[k]; if (L) { const g = d > 38 ? L : protos[k]; if (m.geometry !== g) m.geometry = g; } else if (k !== 'rock') m.count = d > 85 ? 0 : m.userData.n;
}
export function plantMesh(kind, items) {
  const geo = floraKit()[kind], K = KINDS[kind], grow = { value: 1 }, leafy = kind !== 'rock';
  const mat = new THREE.MeshLambertMaterial({ map: leafy ? atlas : null, vertexColors: true, alphaTest: leafy ? 0.42 : 0, side: leafy ? THREE.DoubleSide : THREE.FrontSide });
  mat.onBeforeCompile = s => {
    s.uniforms.uW = wind; s.uniforms.uGrow = grow; s.uniforms.uEye = eye; s.uniforms.uAim = aim;
    s.vertexShader = 'uniform float uW,uGrow;uniform vec3 uEye,uAim;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed=position*uGrow;\n#ifdef USE_INSTANCING\nvec3 pc=instanceMatrix[3].xyz+vec3(0.,${kind === 'tree' ? '4.5' : kind === 'pandan' ? '2.2' : '.6'},0.);vec3 ab=uAim-uEye;float tt=clamp(dot(pc-uEye,ab)/max(dot(ab,ab),.01),0.,.8);float cd=distance(pc,uEye+ab*tt);transformed*=mix(.001,1.,smoothstep(${kind === 'tree' ? '4.2,6.4' : kind === 'pandan' ? '2.4,3.8' : '1.,2.'},cd))*mix(.001,1.,smoothstep(${kind === 'grass' ? '.8,1.6' : '2.6,4.4'},distance(pc,uEye)));vec2 o=instanceMatrix[3].xz;float sw=sin(uW*1.5+o.x*.13+o.y*.17+position.x)*.6+sin(uW*2.7+o.x*.4)*.4;transformed.xz+=sw*${K.sway.toFixed(3)}*pow(max(position.y,0.)*.35,1.4);\n#endif`);
    if (leafy) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
  };
  mat.customProgramCacheKey = () => 'plant-' + kind;
  const m = new THREE.InstancedMesh(geo, mat, items.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  items.forEach((t, i) => { const s = K.s[0] + (K.s[1] - K.s[0]) * t.r1; M.compose(new THREE.Vector3(t.x, t.y, t.z), q.setFromEuler(e.set((t.r2 - 0.5) * 0.14, t.r3 * 6.28, (t.r1 - 0.5) * 0.14)), new THREE.Vector3(s, s * (0.85 + t.r2 * 0.3), s)); m.setMatrixAt(i, M); m.setColorAt(i, c.set(K.hue[(t.r3 * 97 | 0) % K.hue.length]).multiplyScalar(0.85 + t.r2 * 0.3)); });
  m.userData.n = items.length; m.castShadow = K.cast; m.receiveShadow = true; m.userData.grow = grow; m.userData.kind = kind; m.computeBoundingSphere(); return m;
}

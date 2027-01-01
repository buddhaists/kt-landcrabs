/*! © 2026 David Kao｜CC BY-NC-ND 4.0｜https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hant */
/**
 * crabs.js — 陸蟹族群模擬：出洞 → 降海 → 釋幼 → 回返，並與道路、車輛、牆面互動
 * 陸蟹在畫面中放大顯示，遠看時放大倍率更高，方便觀察。
 */
import * as THREE from 'three';
import { part, merge, Ball, Cyl, rod, clamp, rng } from './util.js';

const time = { value: 0 }, mag = { value: 3 };
export const setCrabScale = v => { mag.value = v; };
const tag = (g, ph, pivot = [0, 0, 0]) => { const n = g.attributes.position.count, a = new Float32Array(n), p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i] = ph; p.set(pivot, i * 3); } g.setAttribute('aPh', new THREE.BufferAttribute(a, 1)); g.setAttribute('aPv', new THREE.BufferAttribute(p, 3)); return g; };
const limbs = (P, col, tip, W, H, n = 4, len = 1, lo = false) => { const q = lo ? 4 : 7;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const z = 0.022 - i * 0.021, a = (0.75 - i * 0.48) * 0.9, pv = [s * W * 0.82, H, z], L = len * [0.058, 0.066, 0.064, 0.054][i], dx = s * Math.cos(a), dz = Math.sin(a) * 0.8, k = [pv[0] + dx * L * 0.75, H + 0.034, z + dz * L * 0.75], m = [pv[0] + dx * L * 1.25, H + 0.004, z + dz * L * 1.25], f = [pv[0] + dx * L * 1.62, -0.002, z + dz * L * 1.62], ph = i * 1.7 + (s > 0 ? 0 : 3.14) + 10;
    P.push(tag(merge([rod(pv, k, 0.0105, 0.0092, col, q), rod(k, m, 0.0088, 0.0062, col, q), rod(m, f, 0.0052, 0.0012, tip, lo ? 3 : 5), part(Ball(0.0094, lo ? 4 : 7, lo ? 3 : 5), col, { p: k })]), ph, pv));
  }
};
/** 兇狠圓軸蟹型：厚實圓隆的背甲、大小不等的螯 */
function crabGeo(kind, lo) {
  const big = kind === 'cardisoma', W = big ? 0.044 : 0.034, D = big ? 0.034 : 0.029, H = big ? 0.026 : 0.018, shell = big ? '#8b7385' : '#8f5a3c', claw = big ? '#d9c4a0' : '#d4603a', leg = big ? '#7c5f6d' : '#7d5238', P = [], y = big ? 0.042 : 0.032;
  const c = new THREE.SphereGeometry(1, lo ? 14 : 26, lo ? 9 : 18), p = c.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), Y = p.getY(i), z = p.getZ(i); if (!big) { x = Math.sign(x) * Math.pow(Math.abs(x), 0.72); z = Math.sign(z) * Math.pow(Math.abs(z), 0.8); } x *= 1 + z * (big ? 0.2 : 0.06); const g = 1 - 0.08 * Math.exp(-((Math.abs(x) - 0.28) ** 2) * 60) * (Y > 0 ? 1 : 0) - 0.05 * Math.exp(-(z ** 2) * 50) * (Y > 0 ? 1 : 0); p.setXYZ(i, x * W, (Y > 0 ? Y * H : Y * H * 0.7) * g + y, z * D); } c.computeVertexNormals();
  P.push(tag(part(c, shell), 0)); P.push(tag(part(Ball(1, lo ? 10 : 16, lo ? 6 : 10), big ? '#e4d6bd' : '#d9b48c', { p: [0, y - 0.006, 0.001], s: [W * 0.92, H * 0.62, D * 0.93] }), 0));
  for (const s of [-1, 1]) P.push(tag(merge([rod([s * 0.012, y + 0.004, D * 0.9], [s * 0.015, y + 0.016, D * 1.02], 0.0024, 0.0024, claw, 6), part(Ball(0.0044, 10, 8), '#14100e', { p: [s * 0.015, y + 0.018, D * 1.03] })]), 0));
  for (const s of [-1, 1]) { const k = s > 0 ? (big ? 1.32 : 1.05) : 0.9, e = [s * W * 0.95, y - 0.004, D * 0.95], q = [s * W * 0.62, y - 0.012, D * 1.5], L = 0.03 * k; P.push(tag(merge([rod([s * W * 0.72, y - 0.006, D * 0.5], e, 0.008, 0.009, leg, 7), rod(e, q, 0.009, 0.01, claw, 7), part(Ball(1, 14, 10), claw, { p: [q[0] - s * L * 0.35, q[1], q[2] + 0.004], s: [L * 0.62, 0.0125 * k, 0.0095 * k] }), rod([q[0] - s * L * 0.7, q[1] - 0.005, q[2] + 0.005], [q[0] - s * L * 1.55, q[1] - 0.004, q[2] + 0.004], 0.006 * k, 0.0012, '#f3e8d2', 6), rod([q[0] - s * L * 0.7, q[1] + 0.007, q[2] + 0.005], [q[0] - s * L * 1.5, q[1] + 0.001, q[2] + 0.004], 0.0052 * k, 0.0012, claw, 6)]), 5, e)); }
  limbs(P, leg, big ? '#c8a98c' : '#c98a5c', W, y - 0.006, 4, big ? 1 : 0.86, lo);
  const r = rng(4), egg = []; for (let i = 0; i < (lo ? 16 : 46); i++) egg.push(part(new THREE.IcosahedronGeometry(lo ? 0.009 : 0.0062, 0), r() > 0.5 ? '#5c3320' : '#7b4526', { p: [(r() - 0.5) * W * 1.25, y - H * 0.55 - r() * 0.012, -D * 0.25 + (r() - 0.5) * D * 1.1] })); P.push(tag(merge(egg), -2, [0, y - 0.01, 0])); return merge(P);
}
/** 陸寄居蟹：螺殼、左大螯與步足 */
function hermitGeo(lo) {
  const P = [], S = []; for (let i = 0; i < (lo ? 14 : 26); i++) { const t = i / (lo ? 13 : 25), a = t * 13, R = 0.032 * (1 - t) ** 1.25 + 0.002, r = 0.027 * (1 - t) ** 1.1 + 0.002; S.push(part(Ball(r, lo ? 7 : 10, lo ? 5 : 8), i % 3 ? '#d8c6a4' : '#b79a73', { p: [Math.cos(a) * R * 0.75, 0.034 + Math.sin(a) * R * 0.6 + t * 0.03, -0.01 - t * 0.055] })); } P.push(tag(merge(S), 0));
  P.push(tag(part(Ball(1, 12, 8), '#8d5b74', { p: [0, 0.026, 0.026], s: [0.014, 0.012, 0.02] }), 0)); for (const s of [-1, 1]) P.push(tag(merge([rod([s * 0.006, 0.032, 0.04], [s * 0.01, 0.05, 0.052], 0.0018, 0.0018, '#c28f8a', 5), part(Ball(0.0034, 8, 6), '#111', { p: [s * 0.01, 0.051, 0.053] })]), 0));
  P.push(tag(merge([rod([-0.012, 0.022, 0.034], [-0.02, 0.018, 0.052], 0.007, 0.009, '#8d5b74', 7), part(Ball(1, 12, 8), '#7a5a96', { p: [-0.019, 0.017, 0.064], s: [0.0135, 0.012, 0.017] })]), 5, [-0.012, 0.022, 0.034])); limbs(P, '#9a6a74', '#6f4d7e', 0.016, 0.024, 3, 0.72, lo); return merge(P);
}
const GEO = {}; export const crabGeometry = (k, lo = false) => (GEO[k + lo] ??= k === 'hermit' ? hermitGeo(lo) : crabGeo(k, lo));
export function crabMaterial(instanced = true) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.04 }), fix = s => {
    s.uniforms.uMag = mag; s.uniforms.uT = time;
    s.vertexShader = `uniform float uMag,uT;attribute float aPh;attribute vec3 aPv;${instanced ? 'attribute vec3 aAn;' : ''}\n` + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed=position;vec3 an=${instanced ? 'aAn' : 'vec3(uT*2.,.45,1.)'};
      if(aPh>9.){float a=an.x+aPh;vec3 q=transformed-aPv;float r=sin(a)*.42*an.y;float c=cos(r),s=sin(r);q=vec3(q.x*c+q.z*s,q.y+max(0.,cos(a))*.16*an.y*length(q.xz),-q.x*s+q.z*c);transformed=q+aPv;}
      else if(aPh>4.){vec3 q=transformed-aPv;float r=sin(an.x*.3+aPv.x*40.)*.12;q.yz=mat2(cos(r),sin(r),-sin(r),cos(r))*q.yz;transformed=q+aPv;}
      else if(aPh<-1.){transformed=mix(aPv,transformed,an.z);}
      transformed.y+=sin(an.x*2.)*.0014*an.y;${instanced ? 'transformed*=uMag;' : ''}`);
  }; m.onBeforeCompile = fix; m.customProgramCacheKey = () => 'crab' + instanced; return m;
}
const dummy = new THREE.Object3D(), col = new THREE.Color();
const TINT = { cardisoma: ['#ffffff', '#e6cfd8', '#d8c7b8', '#c9b6cf'], sesarmid: ['#ffffff', '#e9b89a', '#c9d0b0', '#ffc9a0'], hermit: ['#ffffff', '#d5b6e6', '#ffd9c0'] };

/** 一個場域的陸蟹族群 */
export class Colony {
  constructor(site, kinds) {
    this.site = site; this.r = rng(site.seed + 5); this.group = new THREE.Group(); this.pools = []; this.stats = { home: 0, released: 0, killed: 0, blocked: 0 }; this.list = [];
    for (const [kind, n] of Object.entries(kinds)) {
      const g = crabGeometry(kind, true).clone(), an = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aAn', an); const m = new THREE.InstancedMesh(g, crabMaterial(), n); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; const pool = { m, an, kind }; this.pools.push(pool); this.group.add(m);
      for (let i = 0; i < n; i++) { const c = { pool, i, size: 0.8 + this.r() * 0.45, ph: this.r() * 9 }; m.setColorAt(i, col.set(TINT[kind][i % TINT[kind].length])); this.spawn(c, true); this.list.push(c); }
    }
    // 釋幼時散入水中的蚤狀幼體
    const N = 500, pg = new THREE.BufferGeometry(); this.pp = new Float32Array(N * 3).fill(-99); this.pl = new Float32Array(N); this.pn = 0; pg.setAttribute('position', new THREE.BufferAttribute(this.pp, 3).setUsage(THREE.DynamicDrawUsage)); this.larvae = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#ffe7b8', size: 0.16, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })); this.larvae.frustumCulled = false; this.larvae.renderOrder = 4; this.group.add(this.larvae);
  }
  reset() { Object.assign(this.stats, { home: 0, released: 0, killed: 0, blocked: 0 }); this.list.forEach(c => this.spawn(c, true)); }
  spawn(c, spread = false) {
    const s = this.site.spawn(this.r, c.pool.kind); Object.assign(c, { x: s.x, z: s.z, hx: s.x, hz: s.z, dx: s.dx, dz: s.dz, state: 'hide', wait: this.r() * (spread ? 14 : 26), sp: 1.5 + this.r() * 1, egg: 1, y: 0, amp: 0, tries: 0, wob: this.r() * 9, a: this.r() * 6.28, vis: 0 });
    if (spread && this.r() < 0.12 + 0.6 * (this.act ?? 0.5)) { const run = this.r() * s.run * 0.8; let x = c.x, z = c.z, ok = true; for (let k = 0; k < run; k += 1.5) { const nx = x + c.dx * 1.5, nz = z + c.dz * 1.5; if (this.site.hitWall(x, z, nx, nz) || this.site.heightAt(nx, nz) < 1.3) { ok = false; break; } x = nx; z = nz; } if (ok || this.r() < 0.5) { c.x = x; c.z = z; c.state = 'down'; c.vis = 1; } }
  }
  puff(x, y, z) { for (let i = 0; i < 26; i++) { const k = this.pn++ % this.pl.length; this.pp.set([x + (Math.random() - 0.5) * 0.9, y + 0.05, z + (Math.random() - 0.5) * 0.9], k * 3); this.pl[k] = 2.5 + Math.random() * 2; } }
  step(c, dt, dirx, dirz, level) {
    const S = this.site, w = Math.sin(this.t * 0.5 + c.wob) * 0.42, L = Math.hypot(dirx, dirz) || 1; let ux = dirx / L, uz = dirz / L;[ux, uz] = [ux * Math.cos(w) - uz * Math.sin(w), ux * Math.sin(w) + uz * Math.cos(w)];
    if (c.slide > 0) { c.slide -= dt; [ux, uz] = [-dirz / L * c.sd, dirx / L * c.sd]; }
    const v = c.sp * (c.climb > 0 ? 0.35 : 1), nx = c.x + ux * v * dt, nz = c.z + uz * v * dt, wall = c.climb > 0 ? null : S.hitWall(c.x, c.z, nx, nz); c.climb = Math.max(0, (c.climb ?? 0) - dt);
    if (wall) { if (c.slide > 0) { c.sd *= -1; return true; } if (this.r() < wall.pass) { c.climb = 1.1; c.lift = wall.h; c.x = nx; c.z = nz; } else { c.tries++; if (c.tries > 5) { this.stats.blocked++; c.state = 'stuck'; c.wait = 9; return false; } c.sd = this.r() > 0.5 ? 1 : -1; c.slide = 1.6 + this.r() * 2.4; } }
    else { c.x = nx; c.z = nz; } c.a = Math.atan2(ux, uz) + Math.PI / 2; c.amp = 1; c.ph += dt * v * 7; return true; // 橫行：身體側向朝著前進方向
  }
  update(dt, t, activity, level) {
    this.t = t; this.act = activity; time.value = t; const S = this.site, F = this.focus; for (const p of this.pools) p.n = 0; let act = 0;
    for (const c of this.list) {
      c.amp = 0; const kind = c.pool.kind;
      if (c.state === 'hide') { c.wait -= dt * (0.05 + activity * 1.3); c.vis = Math.max(0, c.vis - dt); if (c.wait <= 0) c.state = 'down'; }
      else if (c.state === 'down') { act++; c.vis = Math.min(1, c.vis + dt); this.step(c, dt, c.dx, c.dz); if (S.heightAt(c.x, c.z) < level + 0.04 && !S.onDeck(c.x, c.z)) { c.state = 'release'; c.wait = 3.6; } else if (S.out(c.x, c.z)) this.spawn(c); }
      else if (c.state === 'release') { act++; c.wait -= dt; c.amp = 0.6; c.ph += dt * 16; c.a += Math.sin(t * 14) * dt * 1.2; if (c.egg === 1 && c.wait < 2.2) { c.egg = 0.02; this.stats.released++; this.puff(c.x, level, c.z); S.onRelease?.(); } if (c.wait <= 0) { c.state = 'up'; c.tries = 0; } }
      else if (c.state === 'up') { act++; this.step(c, dt, c.hx - c.x, c.hz - c.z); if (Math.hypot(c.hx - c.x, c.hz - c.z) < 2) { this.stats.home++; this.spawn(c); } }
      else if (c.state === 'stuck') { c.wait -= dt; if (c.wait < 1) c.vis = Math.max(0, c.wait); if (c.wait <= 0) this.spawn(c); }
      else if (c.state === 'dead') { c.wait -= dt; if (c.wait < 1) c.vis = Math.max(0, c.wait); if (c.wait <= 0) this.spawn(c); }
      if (c.state !== 'dead' && c.vis > 0.5 && S.traffic && S.traffic.hits(c.x, c.z)) { c.state = 'dead'; c.wait = 14; this.stats.killed++; S.onKill?.(c); }
      const y = S.surfaceY(c.x, c.z), lift = c.climb > 0 ? Math.sin((c.climb / 1.1) * Math.PI) * c.lift : 0; dummy.position.set(c.x, y + 0.02 + lift, c.z); dummy.rotation.set(0, c.a, c.state === 'dead' ? 0.12 : 0); const s = c.size * c.vis; dummy.scale.set(s, c.state === 'dead' ? s * 0.22 : s, s); dummy.updateMatrix(); const { m, an } = c.pool; m.setMatrixAt(c.i, dummy.matrix); an.setXYZ(c.i, c.ph, c.amp, kind === 'hermit' ? 0.01 : c.egg);
    }
    for (const p of this.pools) { p.m.instanceMatrix.needsUpdate = true; p.an.needsUpdate = true; } this.active = act;
    const pl = this.pl, pp = this.pp; for (let i = 0; i < pl.length; i++) if (pl[i] > 0) { pl[i] -= dt; pp[i * 3] += Math.sin(t * 2 + i) * dt * 0.35 + S.sea[0] * dt * 0.3; pp[i * 3 + 2] += Math.cos(t * 1.7 + i * 2) * dt * 0.35 + S.sea[1] * dt * 0.3; if (pl[i] <= 0) pp[i * 3 + 1] = -99; } this.larvae.geometry.attributes.position.needsUpdate = true;
  }
}

/*! © 2026 David Kao｜CC BY-NC-ND 4.0｜https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hant */
/**
 * site.js — 場域共用引擎：可在「工程前／工程後／友善方案」間漸變的地形、植被、構造物、車流、人物，
 * 以及棲地連通度（最小阻力路徑）計算。
 */
import * as THREE from 'three';
import { clamp, lerp, smooth, rng, noise, fbm, polyDist, polyAt, polyLen, sweep, boxProfile, grainTex, canvasTex } from './util.js';
import { plantMesh, plantLod } from './flora.js';
import { Colony } from './crabs.js';
import { Water } from './water.js';
import { person, animPerson, vehicle, trapCam, board, glow, cone, barrier } from './models.js';

let mats;
export function materials() {
  if (mats) return mats; const con = grainTex(256, 3, { base: 205, amp: 34, cells: 6, cracks: 3, specks: 160 }), rough = grainTex(256, 9, { base: 170, amp: 80, cells: 24, specks: 900 }), soil = grainTex(256, 5, { base: 210, amp: 60, cells: 7, specks: 500 });
  const road = canvasTex(256, 512, (x, w, h) => { const r = rng(2); x.fillStyle = '#55585a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = 60 + r() * 60; x.fillStyle = `rgba(${v},${v},${v},.5)`; x.fillRect(r() * w, r() * h, 2, 2); } x.fillStyle = 'rgba(40,42,44,.35)'; x.fillRect(48, 0, 26, h); x.fillRect(182, 0, 26, h); x.fillStyle = '#e4e2d8'; x.fillRect(16, 0, 6, h); x.fillRect(w - 22, 0, 6, h); x.fillStyle = '#e9b949'; x.fillRect(w / 2 - 4, 40, 8, 240); }, { repeat: true });
  const wood = canvasTex(256, 256, (x, w, h) => { const r = rng(6); for (let i = 0; i < 8; i++) { x.fillStyle = `hsl(${28 + r() * 8},${24 + r() * 10}%,${36 + r() * 12}%)`; x.fillRect(0, i * 32, w, 30); x.fillStyle = '#1d1712'; x.fillRect(0, i * 32 + 30, w, 2); x.strokeStyle = 'rgba(30,20,10,.25)'; for (let k = 0; k < 6; k++) { x.beginPath(); const y = i * 32 + r() * 30; x.moveTo(0, y); x.lineTo(w, y + r() * 4 - 2); x.stroke(); } } }, { repeat: true });
  const grid = canvasTex(128, 128, (x, w) => { x.clearRect(0, 0, w, w); x.strokeStyle = '#a9b3ae'; x.lineWidth = 9; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, w); x.moveTo(0, i * 32); x.lineTo(w, i * 32); x.stroke(); } }, { repeat: true });
  const S = (o) => new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.92, ...o });
  return (mats = { con, soilTex: soil, concrete: S({ color: '#c9c7be', map: con }), smooth: S({ color: '#d9d8d0', map: con, roughness: 0.6 }), rough: S({ color: '#a8a18f', map: rough, bumpMap: rough, bumpScale: 3 }), road: S({ map: road }), dirt: S({ color: '#a58a63', map: soil }), wood: S({ map: wood }), grid: S({ map: grid, alphaTest: 0.4, metalness: 0.5, roughness: 0.5 }), steel: S({ color: '#8b969b', metalness: 0.6, roughness: 0.4 }), red: S({ color: '#b5402f', roughness: 0.6 }), rail: S({ color: '#dfe3df', roughness: 0.6 }) });
}

/** 車流：沿道路行駛、保持車距、遇管制停等 */
class Traffic {
  constructor(site, { pts, hw = 3.4, n = 6, speed = 11, kinds = ['car', 'scooter', 'car', 'truck'], stops = null }) {
    Object.assign(this, { site, pts, hw, speed, stops, closed: false, len: polyLen(pts) }); const C = ['#c9ced0', '#8f2f2a', '#2f5a78', '#d9d4c4', '#3b4144', '#5e7f6a']; this.group = new THREE.Group();
    this.cars = Array.from({ length: n }, (_, i) => { const g = vehicle(kinds[i % kinds.length], C[i % C.length]), dir = i % 2 ? 1 : -1; this.group.add(g); return { g, dir, s: (this.len * (i + 0.5)) / n, v: speed, k: 0.85 + ((i * 37) % 10) / 32 }; });
  }
  update(dt, night, density) {
    this.cars.forEach((c, i) => {
      const L = this.len; c.on = i < Math.ceil(this.cars.length * density); let want = this.speed * c.k, gap = 1e9; for (const o of this.cars) if (o !== c && o.dir === c.dir && o.on) { const d = (((o.s - c.s) * c.dir) % L + L) % L; if (d < gap) gap = d; } if (gap < 14) want = Math.min(want, Math.max(0, (gap - 7.5) * 1.4));
      if (this.closed && this.stops) { const st = c.dir > 0 ? this.stops[0] : this.stops[1], d = (st - c.s) * c.dir; if (d > -1 && d < 22) want = Math.min(want, Math.max(0, (d - 4) * 0.9)); }
      c.v += clamp(want - c.v, -14 * dt, 5 * dt); c.s += c.v * c.dir * dt; if (c.s > L) c.s -= L; if (c.s < 0) c.s += L;
      const p = polyAt(this.pts, c.s), off = this.hw * 0.48 * c.dir; c.x = p.x - p.dz * off; c.z = p.z + p.dx * off; c.dx = p.dx * c.dir; c.dz = p.dz * c.dir; c.g.visible = c.on; c.g.position.set(c.x, this.site.roadY(c.x, c.z) + 0.15, c.z); c.g.rotation.y = Math.atan2(c.dx, c.dz); for (const w of c.g.userData.wheels) w.rotation.x += (c.v * dt) / 0.33; c.g.userData.lamps.visible = night > 0.15;
    });
  }
  hits(x, z) { for (const c of this.cars) if (c.on && c.v > 2) { const a = x - c.x, b = z - c.z, f = a * c.dx + b * c.dz, l = Math.abs(a * c.dz - b * c.dx); if (Math.abs(f) < c.g.userData.len / 2 + 0.2 && l < (c.g.userData.kind === 'scooter' ? 0.45 : 0.95)) return true; } return false; }
}

const seg = (ax, az, bx, bz, cx, cz, dx, dz) => { const o = (px, pz, qx, qz, rx, rz) => (qx - px) * (rz - pz) - (qz - pz) * (rx - px); return o(ax, az, bx, bz, cx, cz) * o(ax, az, bx, bz, dx, dz) < 0 && o(cx, cz, dx, dz, ax, az) * o(cx, cz, dx, dz, bx, bz) < 0; };
export const C3 = Object.fromEntries(Object.entries({ sand: '#cdb58a', wetsand: '#a08b66', mud: '#6f6350', soil: '#8a6a47', raw: '#a9744a', floor: '#5f5a3a', grass: '#7d8a4c', dry: '#a39a5f', rock: '#8a857a', con: '#bdb9ac', hill: '#4f6a3a', cob: '#8f8d86' }).map(([k, v]) => [k, new THREE.Color(v)]));

export class Site {
  constructor(env, def, q) {
    Object.assign(this, { env, def, id: def.id, seed: def.seed, sea: def.sea, state: 0, group: new THREE.Group(), byState: [], people: [], cams: [], labels: def.labels, walls: def.walls ?? [], lamps: [], windows: [], ticks: [] }); this.M = materials();
    const [x0, z0, w, d] = def.box, st = q.low ? 2.6 : 2; this.nx = Math.round(w / st) + 1; this.nz = Math.round(d / st) + 1; this.x0 = x0; this.z0 = z0; this.w = w; this.d = d;
    this.hs = [0, 1, 2].map(s => { const a = new Float32Array(this.nx * this.nz); for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) a[j * this.nx + i] = def.H(x0 + (i / (this.nx - 1)) * w, z0 + (j / (this.nz - 1)) * d, s); return a; }); this.cur = this.hs[0].slice();
    this.terrain(); this.far(); this.plants(q);
    this.water = new Water(env, { box: [x0, z0, w, d], ...def.water }); this.htex = new THREE.DataTexture(new Uint16Array(this.nx * this.nz * 4), this.nx, this.nz, THREE.RGBAFormat, THREE.HalfFloatType); this.htex.minFilter = this.htex.magFilter = THREE.LinearFilter; this.water.u.uH.value = this.htex; this.group.add(this.water.mesh);
    if (def.road) { this.traffic = new Traffic(this, def.road); this.group.add(this.traffic.group); this.spot = new THREE.SpotLight('#ffe6b0', 0, 46, 0.5, 0.7, 1.3); this.group.add(this.spot, this.spot.target); }
    this.camp = new THREE.PointLight('#ffcf8a', 0, 34, 1.5); this.group.add(this.camp); def.build(this);
    for (const [role, x, z, a] of def.people) { const p = person(role); p.position.set(x, this.surfaceY(x, z), z); p.rotation.y = a; p.userData.site = this; this.group.add(p); this.people.push(p); }
    for (const [x, z, a, s] of def.traps) { const t = trapCam(); t.position.set(x, 0, z); t.rotation.y = a; this.group.add(t); t.userData.a = a; t.userData.states = s ?? [0, 1, 2]; this.cams.push(t); }
    const [bx, bz, ba] = def.board; this.board = board(); this.board.position.set(bx, 0, bz); this.board.rotation.y = ba; this.group.add(this.board);
    this.crabs = new Colony(this, q.low ? Object.fromEntries(Object.entries(def.crabs).map(([k, v]) => [k, Math.ceil(v * 0.6)])) : def.crabs); this.group.add(this.crabs.group); this.apply(def.start ?? 1, true);
  }
  /* ----- 地形 ----- */
  terrain() {
    const g = new THREE.PlaneGeometry(this.w, this.d, this.nx - 1, this.nz - 1); g.rotateX(-Math.PI / 2); g.translate(this.x0 + this.w / 2, 0, this.z0 + this.d / 2); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.nx * this.nz * 3), 3)); this.geo = g;
    this.cols = [0, 1, 2].map(s => this.paint(s)); this.lv = { value: 0 }; const m = (this.tmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, map: this.M.soilTex }));
    m.onBeforeCompile = s => { s.uniforms.uLv = this.lv; s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvP=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = 'varying vec3 vP;uniform float uLv;float wetK;\n' + s.fragmentShader.replace('#include <map_fragment>', 'vec3 t1=texture2D(map,vP.xz*.13).rgb,t2=texture2D(map,vP.xz*.021+.3).rgb;diffuseColor.rgb*=mix(vec3(1.),t1*1.25,.75)*mix(vec3(1.),t2*1.25,.7);wetK=smoothstep(uLv+.75,uLv+.12,vP.y);diffuseColor.rgb*=mix(1.,.56,wetK);').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.34,wetK*.85);'); }; m.customProgramCacheKey = () => 'terrain';
    const t = new THREE.Mesh(g, m); t.receiveShadow = true; this.ground = t; this.group.add(t);
  }
  paint(s) { const { nx, nz } = this, a = new Float32Array(nx * nz * 3), H = this.hs[s], c = new THREE.Color(), dx = this.w / (nx - 1); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, x = this.x0 + i * dx, z = this.z0 + (j / (nz - 1)) * this.d, sl = Math.hypot(H[j * nx + Math.min(nx - 1, i + 1)] - H[j * nx + Math.max(0, i - 1)], H[Math.min(nz - 1, j + 1) * nx + i] - H[Math.max(0, j - 1) * nx + i]) / (2 * dx); this.def.paint(c, x, z, H[k], s, sl); c.toArray(a, k * 3); } return a; }
  far() {
    const pos = [], col = [], idx = [], st = 18, n = 74, o = -(n * st) / 2, c = new THREE.Color(), D = this.def; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = o + i * st, z = o + j * st, h = D.H(x, z, 0); pos.push(x, h - 0.7, z); D.paint(c, x, z, h, 0, 0.1); col.push(c.r * 0.92, c.g * 0.92, c.b * 0.92); }
    const inB = (i, j) => { const x = o + i * st, z = o + j * st; return x > this.x0 && x < this.x0 + this.w && z > this.z0 && z < this.z0 + this.d; }; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { if (inB(i, j) && inB(i + 1, j) && inB(i, j + 1) && inB(i + 1, j + 1)) continue; const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); this.group.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })));
  }
  morph(from, to, t) {
    const p = this.geo.attributes.position, c = this.geo.attributes.color, A = from.h, B = this.hs[to], CA = from.c, CB = this.cols[to]; for (let k = 0; k < A.length; k++) { const h = A[k] + (B[k] - A[k]) * t; this.cur[k] = h; p.array[k * 3 + 1] = h; } for (let k = 0; k < CA.length; k++) c.array[k] = CA[k] + (CB[k] - CA[k]) * t;
    p.needsUpdate = c.needsUpdate = true; this.geo.computeVertexNormals(); const D = this.htex.image.data, hf = THREE.DataUtils.toHalfFloat, z = this.def.zone, nx = this.nx; if (!this.zones) this.zones = [0, 1, 2].map(s => { const a = new Float32Array(this.cur.length * 3); for (let k = 0; k < this.cur.length; k++) { const v = z ? z(this.x0 + ((k % nx) / (nx - 1)) * this.w, this.z0 + (((k / nx) | 0) / (this.nz - 1)) * this.d, s) : [0, 0, 0]; a.set(v, k * 3); } return a; });
    const Z = this.zones[to]; for (let k = 0; k < this.cur.length; k++) { D[k * 4] = hf(this.cur[k]); D[k * 4 + 1] = hf(Z[k * 3]); D[k * 4 + 2] = hf(Z[k * 3 + 1]); D[k * 4 + 3] = hf(Z[k * 3 + 2]); } this.htex.needsUpdate = true;
  }
  heightAt(x, z) { const u = ((x - this.x0) / this.w) * (this.nx - 1), v = ((z - this.z0) / this.d) * (this.nz - 1); if (u < 0 || v < 0 || u >= this.nx - 1 || v >= this.nz - 1) return this.def.H(x, z, this.state); const i = u | 0, j = v | 0, f = u - i, g = v - j, a = this.cur, k = j * this.nx + i; return lerp(lerp(a[k], a[k + 1], f), lerp(a[k + this.nx], a[k + this.nx + 1], f), g); }
  roadY(x, z) { return this.def.roadY ? this.def.roadY(x, z, this) : this.heightAt(x, z); }
  onDeck(x, z) { for (const d of this.def.decks ?? []) if (d.s.includes(this.state) && polyDist(x, z, d.pts).d < d.hw) return d; return null; }
  surfaceY(x, z) { const d = this.onDeck(x, z); return d ? d.y(x, z, this) : this.heightAt(x, z); }
  out(x, z) { return x < this.x0 + 4 || z < this.z0 + 4 || x > this.x0 + this.w - 4 || z > this.z0 + this.d - 4; }
  hitWall(ax, az, bx, bz) { for (const w of this.walls) { const pass = w.pass[this.state]; if (pass >= 1) continue; for (let i = 0; i < w.pts.length - 1; i++) if (seg(ax, az, bx, bz, ...w.pts[i], ...w.pts[i + 1])) return { pass: w.soft ?? pass, h: w.h }; } return null; }
  spawn(r, k) { return this.def.spawn(r, k, this); }
  /* ----- 植被：同一株植物在三種狀態下是否存在，分組後漸變 ----- */
  /** 人物周圍與對話鏡頭的視線上不種高的植物，免得擋住臉 */
  nearPerson(x, z, pad = 2.4) { return this.def.people.some(([, px, pz, a]) => { const dx = Math.sin(a + 0.35), dz = Math.cos(a + 0.35), t = Math.min(6.5, Math.max(-0.5, (x - px) * dx + (z - pz) * dz)); return Math.hypot(x - px - dx * t, z - pz - dz * t) < pad; }); }
  plants(q) {
    const r = rng(this.seed), step = { tree: 5.4, pandan: 4.6, shrub: 2.9, grass: 2.2, reed: 1.9, rock: 2.6 }, bins = {};
    for (const [kind, f] of Object.entries(this.def.dens)) { const st = step[kind] * (q.low ? 1.3 : 1); for (let z = this.z0; z < this.z0 + this.d; z += st) for (let x = this.x0; x < this.x0 + this.w; x += st) { const px = x + r() * st, pz = z + r() * st, th = r(), r1 = r(), r2 = r(), r3 = r(); let mask = 0, y = 0; for (let s = 0; s < 3; s++) if (th < f(px, pz, s)) mask |= 1 << s; if (!mask || (kind !== 'grass' && kind !== 'rock' && this.nearPerson(px, pz))) continue; y = Math.min(...[0, 1, 2].filter(s => mask & (1 << s)).map(s => this.def.H(px, pz, s))); const cell = Math.floor((px - this.x0) / 82) + '_' + Math.floor((pz - this.z0) / 82); (bins[kind + mask + cell] ??= { kind, mask, items: [] }).items.push({ x: px, y: y - 0.05, z: pz, r1, r2, r3 }); } }
    this.flora = Object.values(bins).map(b => { const m = plantMesh(b.kind, b.items); m.userData.states = [0, 1, 2].filter(s => b.mask & (1 << s)); this.group.add(m); return m; });
  }
  /* ----- 加入構造物；states 指定在哪些狀態出現 ----- */
  add(o, states) { o.traverse(c => { if (c.isMesh && !c.material.transparent) { c.castShadow = c.castShadow || !c.isInstancedMesh; c.receiveShadow = true; } if (c.userData?.win) this.windows.push(c.userData.win); if (c.userData?.lamp && c.userData.lamp.isSprite) this.lamps.push(c.userData.lamp); }); this.group.add(o); if (states) { o.userData.states = states; this.byState.push(o); } return o; }
  mesh(g, m, states) { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return this.add(o, states); }
  wall(pts, w, h, y, m, states) { return this.mesh(sweep(pts, boxProfile(w, h), y, { closed: true }), m, states); }
  roadMesh(pts, w, m, states, lift = 0.1) { return this.mesh(sweep(pts, [[-w / 2 - 0.3, -0.5], [-w / 2, lift], [w / 2, lift], [w / 2 + 0.3, -0.5]], (x, z) => this.roadY(x, z), { uvScale: 1 / (w + 1.7) }), m, states); }
  closure(a, b) { // 福安橋、龜山橋兩端的封路設施
    this.close = new THREE.Group(); for (const [x, z, ang, face] of [a, b]) { const g = new THREE.Group(); g.position.set(x, this.roadY(x, z) + 0.1, z); g.rotation.y = ang; const B = barrier('護蟹封路中'); B.rotation.y = face; g.add(B); for (let i = 0; i < 6; i++) { const c = cone(); c.position.set(-3.2 + i * 1.28, 0, face ? 2.4 : -2.4); g.add(c); } this.close.add(g); } this.close.visible = false; this.group.add(this.close);
  }
  setClosed(on) { this.closed = on; if (this.traffic) this.traffic.closed = on; if (this.close) { this.close.visible = on; if (on) gsap.fromTo(this.close.scale, { y: 0.01 }, { y: 1, duration: 0.7, ease: 'back.out(1.6)' }); } this._fr = null; }
  apply(s, instant = false) {
    const from = { h: this.cur.slice(), c: this.geo.attributes.color.array.slice() }, prev = this.state; this.state = s; this._fr = this._fr ?? null; this.tw?.kill(); const o = { t: 0 }; if (instant) this.morph(from, s, 1); else { let n = 0; this.tw = gsap.to(o, { t: 1, duration: 1.8, ease: 'power2.inOut', onUpdate: () => { if (n++ % 2 === 0) this.morph(from, s, o.t); }, onComplete: () => this.morph(from, s, 1) }); }
    for (const m of this.flora) { const on = m.userData.states.includes(s), g = m.userData.grow; if (on) m.visible = true; gsap.killTweensOf(g); if (instant) { g.value = on ? 1 : 0.001; m.visible = on; } else gsap.to(g, { value: on ? 1 : 0.001, duration: on ? 1.8 : 1.1, ease: 'power2.inOut', onComplete: () => (m.visible = on) }); }
    for (const m of this.byState) { const on = m.userData.states.includes(s); gsap.killTweensOf(m.scale); if (instant) { m.scale.y = 1; m.visible = on; } else if (on !== m.visible || on) { if (on && !m.visible) { m.visible = true; gsap.fromTo(m.scale, { y: 0.01 }, { y: 1, duration: 1.5, ease: 'power2.out' }); } else if (!on) gsap.to(m.scale, { y: 0.01, duration: 1, ease: 'power2.in', onComplete: () => { m.visible = false; m.scale.y = 1; } }); } }
    for (const c of this.cams) c.visible = c.userData.states.includes(s); if (this.traffic) this.traffic.group.visible = !this.def.noRoad?.includes(s); if (this.def.autoClose) this.setClosed(s === 2); this.def.onState?.(this, s, instant); this.crabs.reset(); if (prev !== s) this.onState?.(s);
  }
  /* ----- 每格更新 ----- */
  update(dt, t, cam, talking) {
    const e = this.env, night = e.night, lv = e.tide + e.storm * 0.35 + e.flood; this.level = lv; this.lv.value = lv; this.water.update(dt, lv); this.water.u.uFlood.value = e.flood;
    const act = clamp(0.22 + e.index); if (this.traffic) { const d = this.traffic.group.visible ? 1 : 0; this.traffic.update(dt, night, d * lerp(1, 0.7, night)); }
    this.crabs.update(dt, t, act, lv); if (!this.group.visible) return;
    if (this.spot) { let best = null, bd = 1e9; if (night > 0.15 && this.traffic.group.visible) for (const c of this.traffic.cars) { if (!c.on) continue; const d = Math.hypot(c.x - this.focus.x, c.z - this.focus.z); if (d < bd) { bd = d; best = c; } } this.spot.intensity = best ? 130 * night : 0; if (best) { const y = best.g.position.y; this.spot.position.set(best.x + best.dx * 2, y + 1, best.z + best.dz * 2); this.spot.target.position.set(best.x + best.dx * 20, y - 0.6, best.z + best.dz * 20); } }
    this.camp.intensity = 36 * night; for (const l of this.lamps) l.material.opacity = 0.05 + night * 0.85; for (const w of this.windows) w.emissiveIntensity = night * 1.1; for (const c of this.cams) c.userData.led.material.opacity = Math.sin(t * 3 + c.position.x) > 0.3 ? 0.9 : 0.1;
    for (const p of this.people) { p.position.y = this.surfaceY(p.position.x, p.position.z); animPerson(p, t, talking === p, cam.position); } for (const c of this.cams) c.position.y = this.heightAt(c.position.x, c.position.z); this.board.position.y = this.heightAt(this.board.position.x, this.board.position.z); for (const f of this.ticks) f(dt, t, this); if ((this.lt = (this.lt ?? 0) - dt) < 0) { this.lt = 0.3; for (const m of this.flora) plantLod(m, cam.position); }
  }
  /* ----- 棲地破碎化：從潮線往內陸計算最小阻力 ----- */
  analyse(s, closed = false) {
    const st = 4, W = Math.floor(this.w / st), D = Math.floor(this.d / st), N = W * D, cost = new Float32Array(N), kind = new Uint8Array(N), V = this.def.dens, X = i => this.x0 + (i + 0.5) * st, Z = j => this.z0 + (j + 0.5) * st, H = this.hs[s];
    const ht = (x, z) => H[Math.round(((z - this.z0) / this.d) * (this.nz - 1)) * this.nx + Math.round(((x - this.x0) / this.w) * (this.nx - 1))], road = this.def.road, walls = this.walls.filter(w => w.pass[s] < 1), hasRoad = road && !this.def.noRoad?.includes(s);
    for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const x = X(i), z = Z(j), h = ht(x, z), k = j * W + i, g = Math.max(V.tree?.(x, z, s) ?? 0, V.pandan?.(x, z, s) ?? 0, (V.shrub?.(x, z, s) ?? 0)); let c = 1.7, t = 0; if (h < 0.3) { t = 1; c = 1; } else if (g > 0.2) { t = 2; c = 1; } if (hasRoad && h >= 0.3 && polyDist(x, z, road.pts).d < road.hw + 1) { t = 3; c = closed ? 1.6 : this.def.roadCost ?? 9; } if (t !== 1) for (const w of walls) if (polyDist(x, z, w.pts).d < st * 0.62) { t = 4; c = w.pass[s] < 0.04 ? 400 : 1.6 / w.pass[s]; } kind[k] = t; cost[k] = c; }
    const dist = new Float32Array(N).fill(1e9), B = []; const push = (k, d) => { if (d < dist[k]) { dist[k] = d; (B[d | 0] ??= []).push(k); } }; for (let k = 0; k < N; k++) if (kind[k] === 1) push(k, 0);
    for (let b = 0; b < 700; b++) { const L = B[b]; if (!L) continue; for (let q = 0; q < L.length; q++) { const k = L[q]; if ((dist[k] | 0) !== b) continue; const i = k % W; for (const [n, ok] of [[k - 1, i > 0], [k + 1, i < W - 1], [k - W, k >= W], [k + W, k < N - W]]) if (ok) push(n, dist[k] + cost[n]); } }
    // 棲地塊：道路與高阻力構造視為切割線
    const seen = new Uint8Array(N); let big = 0, tot = 0, patches = 0; for (let k = 0; k < N; k++) if (kind[k] === 2 && !seen[k]) { let n = 0; const Q = [k]; seen[k] = 1; while (Q.length) { const a = Q.pop(), i = a % W; n++; for (const [m, ok] of [[a - 1, i > 0], [a + 1, i < W - 1], [a - W, a >= W], [a + W, a < N - W]]) if (ok && kind[m] === 2 && !seen[m]) { seen[m] = 1; Q.push(m); } } tot += n; if (n >= 12) patches++; big = Math.max(big, n); }
    return { W, D, kind, dist, patches, st };
  }
  /** 這格林地是否比工程前明顯更難走到潮線 */
  static stuck(a, base, i) { return a.kind[i] === 2 && a.dist[i] - base.dist[i] > 7 && a.dist[i] > 8; }
  /** 連通指數：以工程前的阻力為基準，評估目前林地到潮線的可達程度（0–100） */
  frag(s = this.state, closed = this.closed) {
    this.frs ??= {}; const k = s + (closed ? 'c' : ''); if (this.frs[k]) return this.frs[k]; const base = (this.base ??= this.analyse(0)), a = s === 0 ? base : this.analyse(s, closed); const F = this.def.focus ?? [this.x0, this.z0, this.w, this.d]; a.crop = [Math.floor((F[0] - this.x0) / a.st), Math.floor((F[1] - this.z0) / a.st), Math.floor(F[2] / a.st), Math.floor(F[3] / a.st)]; const [cx, cz, cw, cd] = a.crop; let v = 0, n = 0, n0 = 0, keep = 0, stuck = 0, r0 = 0, r1 = 0; const near = 45;
    for (let i = 0; i < a.kind.length; i++) { const ci = i % a.W, cj = (i / a.W) | 0; if (ci < cx || ci >= cx + cw || cj < cz || cj >= cz + cd) continue; const h0 = base.kind[i] === 2 && base.dist[i] < near, h1 = a.kind[i] === 2 && base.dist[i] < near; if (!h0 && !h1) continue; n++; if (h0) { n0++; r0 += base.dist[i]; r1 += Math.min(a.dist[i], 90); if (h1) keep++; if (Site.stuck(a, base, i)) stuck++; } if (h1) v += Math.exp(-Math.max(0, a.dist[i] - base.dist[i]) / 9); } a.index = Math.round((v / n) * 100); a.area = keep / n0; a.stuck = stuck / n0; a.res = r1 / r0; return (this.frs[k] = a);
  }
}

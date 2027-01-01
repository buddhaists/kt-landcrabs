/*! © 2026 David Kao｜CC BY-NC-ND 4.0｜https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hant */
/** models.js — 人物、車輛、施工機具、交通錐、監測相機、房舍等程序化模型 */
import * as THREE from 'three';
import { part, merge, rod, Box, Cyl, Ball, canvasTex, rng } from './util.js';

export const M = {
  paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.08 }),
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }),
  gloss: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.35 }),
  lampW: new THREE.MeshBasicMaterial({ color: '#fff4d2' }), lampR: new THREE.MeshBasicMaterial({ color: '#ff2a18' })
};
const mesh = (g, m = M.matte, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };
export const glowTex = canvasTex(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
export const glow = (color, size, o = 0.8) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o })); s.scale.setScalar(size); return s; };

/* ---------- 人物 ---------- */
const LOOK = {
  scholar: { skin: '#c99872', top: '#6d7f57', leg: '#4b4a3c', hair: '#2b2623' },
  volunteer: { skin: '#d8a985', top: '#27506b', leg: '#2b3440', hair: '#1e1a1a' },
  resident: { skin: '#b98660', top: '#a6483c', leg: '#3f4657', hair: '#8d8a86' },
  engineer: { skin: '#cd9d78', top: '#c9cdd0', leg: '#38465c', hair: '#221f1e' }
};
export function person(role) {
  const L = LOOK[role], g = new THREE.Group(), body = new THREE.Group(), cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10), P = [];
  P.push(part(cap(0.2, 0.36), L.top, { p: [0, 1.17, 0], s: [1.06, 1, 0.72] }), part(cap(0.17, 0.08), L.leg, { p: [0, 0.92, 0], s: [1.08, 1, 0.8] }), part(Cyl(0.06, 0.07, 0.12), L.skin, { p: [0, 1.49, 0] }));
  if (role === 'volunteer' || role === 'engineer') { const v = role === 'volunteer' ? '#d7f03c' : '#ff7d1f'; P.push(part(cap(0.212, 0.26), v, { p: [0, 1.2, 0], s: [1.07, 1, 0.76] })); for (const y of [1.08, 1.26]) P.push(part(Cyl(0.232, 0.232, 0.045, 16), '#f4f6f4', { p: [0, y, 0], s: [1.02, 1, 0.73] })); }
  if (role === 'scholar') P.push(part(Box(0.34, 0.42, 0.17), '#7a4f31', { p: [0, 1.2, -0.23] }), part(Box(0.04, 0.45, 0.02), '#5b3b25', { p: [0.12, 1.22, 0.155] }), part(Box(0.04, 0.45, 0.02), '#5b3b25', { p: [-0.12, 1.22, 0.155] }));
  if (role === 'resident') P.push(part(Cyl(0.225, 0.27, 0.3, 14), '#d9c9a4', { p: [0, 0.98, 0.02], s: [1, 1, 0.78] }));
  const head = new THREE.Group(), H = [part(Ball(0.135, 18, 14), L.skin, { s: [0.94, 1.12, 1] }), part(Ball(0.142, 16, 10), L.hair, { p: [0, 0.035, -0.02], s: [0.98, 1.08, 1] }), part(Ball(0.128, 16, 12), L.skin, { p: [0, -0.015, 0.03], s: [0.93, 1.08, 0.95] }), part(Ball(0.02, 8, 6), L.skin, { p: [0, -0.015, 0.155] }), part(Ball(0.03, 8, 6), L.skin, { p: [0.128, 0, 0] }), part(Ball(0.03, 8, 6), L.skin, { p: [-0.128, 0, 0] }), part(Box(0.07, 0.01, 0.01), '#9a4f42', { p: [0, -0.075, 0.142] })];
  for (const s of [-1, 1]) H.push(part(Ball(0.016, 8, 6), '#1b1715', { p: [s * 0.047, 0.022, 0.142] }), part(Box(0.045, 0.008, 0.01), L.hair, { p: [s * 0.047, 0.058, 0.146] }));
  if (role === 'scholar') H.push(part(Cyl(0.25, 0.25, 0.015, 20), '#b9a26c', { p: [0, 0.09, 0] }), part(Cyl(0.12, 0.145, 0.12, 16), '#b9a26c', { p: [0, 0.15, 0] }));
  if (role === 'engineer') H.push(part(new THREE.SphereGeometry(0.17, 18, 8, 0, 6.3, 0, 1.57), '#f5f4ee', { p: [0, 0.045, 0] }), part(Cyl(0.2, 0.2, 0.015, 20), '#f5f4ee', { p: [0, 0.05, 0.03] }));
  if (role === 'resident') H.push(part(new THREE.ConeGeometry(0.33, 0.2, 22), '#d8bd7c', { p: [0, 0.17, 0] }));
  if (role === 'volunteer') H.push(part(Cyl(0.146, 0.146, 0.04, 18), '#222', { p: [0, 0.075, 0] }), part(Box(0.06, 0.05, 0.04), '#444', { p: [0, 0.075, 0.15] }));
  const hm = mesh(merge(H)); head.add(hm); head.position.set(0, 1.66, 0); if (role === 'volunteer' || role === 'scholar') { const s = glow('#fff1c4', 0.34, 0.8); s.position.set(0, 0.08, 0.2); head.add(s); g.userData.lamp = s; }
  body.add(mesh(merge(P))); const limb = (x, y, up, lo, c1, c2, r) => { const a = new THREE.Group(); a.position.set(x, y, 0); a.add(mesh(merge([part(cap(r, up), c1, { p: [0, -up / 2 - 0.02, 0] })]))); const b = new THREE.Group(); b.position.y = -up - 0.06; b.add(mesh(merge([part(cap(r * 0.86, lo), c2, { p: [0, -lo / 2, 0] })]))); a.add(b); body.add(a); return [a, b]; };
  const sleeve = role === 'resident' || role === 'scholar' ? L.top : L.top, [la, lb] = limb(-0.255, 1.4, 0.22, 0.2, sleeve, L.skin, 0.058), [ra, rb] = limb(0.255, 1.4, 0.22, 0.2, sleeve, L.skin, 0.058), [ll] = limb(-0.1, 0.9, 0.34, 0.34, L.leg, L.leg, 0.085), [rl] = limb(0.1, 0.9, 0.34, 0.34, L.leg, L.leg, 0.085);
  for (const l of [ll, rl]) l.children[1].add(mesh(part(Box(0.13, 0.1, 0.28), role === 'scholar' || role === 'engineer' ? '#2e3a30' : '#3a3230', { p: [0, -0.42, 0.05] })));
  for (const h of [lb, rb]) h.add(mesh(part(Ball(0.058, 10, 8), L.skin, { p: [0, -0.27, 0] })));
  const prop = { scholar: () => { const n = mesh(merge([part(Box(0.24, 0.02, 0.32), '#3e6b62'), part(Box(0.21, 0.012, 0.29), '#f6f1df', { p: [0, 0.016, 0] })])); n.position.set(0, -0.29, 0.1); lb.add(n); }, volunteer: () => { const n = new THREE.Group(); n.add(new THREE.Mesh(Cyl(0.032, 0.032, 0.42), M.lampR), mesh(part(Cyl(0.03, 0.03, 0.14), '#222', { p: [0, 0.27, 0] }))); n.position.set(0, -0.48, 0.05); const s = glow('#ff3a20', 0.55, 0.55); s.position.y = -0.05; n.add(s); rb.add(n); }, resident: () => { const n = mesh(merge([part(Cyl(0.17, 0.13, 0.2, 14), '#b88d52'), part(new THREE.TorusGeometry(0.16, 0.012, 6, 18, 3.14), '#8f6b39', { p: [0, 0.1, 0] })])); n.position.set(0, -0.42, 0.03); rb.add(n); }, engineer: () => { const n = mesh(part(Cyl(0.035, 0.035, 0.7), '#dfe7f0', { r: [0, 0, 1.57] })); n.position.set(0.1, -0.27, 0.06); rb.add(n); } }; prop[role]();
  body.add(head); g.add(body); const hit = new THREE.Mesh(new THREE.CapsuleGeometry(0.75, 1.3, 2, 8), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 1.1; g.add(hit);
  Object.assign(g.userData, { role, hit, body, head, la, lb, ra, rb, ll, rl, ph: Math.random() * 9 }); return g;
}
export function animPerson(g, t, talking, camPos) {
  const u = g.userData, T = t + u.ph, r = u.role; u.body.position.y = Math.sin(T * 1.6) * 0.008; u.body.rotation.z = Math.sin(T * 0.6) * 0.018; u.la.rotation.z = -0.09; u.ra.rotation.z = 0.09;
  if (talking) { const a = Math.atan2(camPos.x - g.position.x, camPos.z - g.position.z); let d = a - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); g.rotation.y += d * 0.07; u.ra.rotation.x = -0.7 + Math.sin(T * 2.3) * 0.28; u.rb.rotation.x = -0.9 + Math.sin(T * 2.9) * 0.3; u.head.rotation.set(Math.sin(T * 2) * 0.05, 0, Math.sin(T * 1.3) * 0.05); return; }
  u.head.rotation.y = Math.sin(T * 0.45) * 0.45; u.head.rotation.x = r === 'scholar' ? 0.25 + Math.sin(T * 0.7) * 0.08 : 0.04;
  if (r === 'scholar') { u.la.rotation.x = -0.55; u.lb.rotation.x = -1.05; u.ra.rotation.x = -0.6; u.rb.rotation.x = -1.1 + Math.sin(T * 5) * 0.06; u.ra.rotation.z = -0.3; }
  else if (r === 'volunteer') { u.ra.rotation.x = -1.25; u.rb.rotation.x = -0.35; u.ra.rotation.z = Math.sin(T * 2.4) * 0.55; u.la.rotation.x = Math.sin(T) * 0.06; }
  else if (r === 'engineer') { u.ra.rotation.x = -0.75; u.rb.rotation.x = -1; u.la.rotation.x = -0.6 - Math.max(0, Math.sin(T * 0.5)) * 0.7; u.lb.rotation.x = -0.5; }
  else { u.la.rotation.x = Math.sin(T * 0.9) * 0.08; u.lb.rotation.x = -0.15; u.ra.rotation.x = -0.1; u.rb.rotation.x = -0.35; }
}

/* ---------- 車輛（車頭朝 +z） ---------- */
export function vehicle(kind, color) {
  const g = new THREE.Group(), wheels = [], wheel = (x, z, r, w = 0.22) => { const m = mesh(merge([part(Cyl(r, r, w, 16), '#1c1d1f', { r: [0, 0, 1.5708] }), part(Cyl(r * 0.6, r * 0.6, w + 0.02, 8), '#9aa1a6', { r: [0, 0, 1.5708] })])); m.position.set(x, r, z); wheels.push(m); g.add(m); };
  const shell = (pts, w, c) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), e = new THREE.ExtrudeGeometry(s, { depth: w - 0.16, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.08, bevelSegments: 2 }); e.translate(0, 0, -(w - 0.16) / 2); e.rotateY(-Math.PI / 2); return part(e, c); };
  let hy = 0.68, hx = 0.62, hz = 2.02, tz = -2.02;
  if (kind === 'car') {
    g.add(mesh(merge([shell([[-2, 0.36], [-2, 0.86], [-1.5, 0.94], [0.85, 0.92], [1.9, 0.76], [2, 0.36]], 1.72, color)]), M.gloss), mesh(merge([shell([[-1.75, 0.92], [-1.25, 1.42], [0.2, 1.45], [0.95, 0.92]], 1.5, '#1b2830')]), M.gloss), mesh(merge([shell([[-1.2, 1.41], [-1.1, 1.48], [0.1, 1.5], [0.24, 1.42]], 1.42, color)]), M.gloss));
    for (const x of [-0.78, 0.78]) for (const z of [-1.25, 1.28]) wheel(x, z, 0.33);
  } else if (kind === 'truck') {
    g.add(mesh(merge([part(Box(1.8, 1.35, 1.5), color, { p: [0, 1.25, 1.75] }), part(Box(1.64, 0.55, 0.06), '#1b2830', { p: [0, 1.55, 2.51] }), part(Box(1.84, 0.45, 0.8), '#1b2830', { p: [0, 1.55, 1.75] }), part(Box(1.95, 0.12, 3.5), '#4c5358', { p: [0, 0.85, -0.8] }), part(Box(0.06, 0.55, 3.5), '#5d7a86', { p: [0.95, 1.15, -0.8] }), part(Box(0.06, 0.55, 3.5), '#5d7a86', { p: [-0.95, 1.15, -0.8] }), part(Box(1.95, 0.55, 0.06), '#5d7a86', { p: [0, 1.15, -2.52] }), part(Box(1.5, 0.5, 2.4), '#8a7a5c', { p: [0, 1.1, -0.9] })]), M.paint));
    for (const x of [-0.8, 0.8]) for (const z of [-1.6, 1.7]) wheel(x, z, 0.42, 0.28); hz = 2.55; tz = -2.56; hy = 0.85;
  } else {
    g.add(mesh(merge([part(Box(0.34, 0.3, 0.95), color, { p: [0, 0.62, -0.35] }), part(Box(0.3, 0.1, 0.72), '#222', { p: [0, 0.82, -0.32] }), part(Box(0.34, 0.08, 0.5), '#555', { p: [0, 0.38, 0.25] }), rod([0, 0.35, 0.65], [0, 1.05, 0.45], 0.05, 0.05, color), part(Box(0.4, 0.42, 0.1), color, { p: [0, 0.72, 0.6], r: [-0.25, 0, 0] }), rod([-0.32, 1.05, 0.42], [0.32, 1.05, 0.42], 0.022, 0.022, '#222'), part(new THREE.CapsuleGeometry(0.17, 0.38, 4, 8), '#4a6a86', { p: [0, 1.18, -0.2], r: [0.12, 0, 0] }), part(Ball(0.16, 14, 10), '#e8e4da', { p: [0, 1.66, -0.12] }), part(Box(0.2, 0.08, 0.05), '#1a2228', { p: [0, 1.66, 0.03] }), rod([-0.17, 1.35, -0.15], [-0.3, 1.07, 0.38], 0.05, 0.04, '#4a6a86'), rod([0.17, 1.35, -0.15], [0.3, 1.07, 0.38], 0.05, 0.04, '#4a6a86'), rod([-0.12, 0.92, -0.2], [-0.16, 0.42, 0.25], 0.08, 0.06, '#333'), rod([0.12, 0.92, -0.2], [0.16, 0.42, 0.25], 0.08, 0.06, '#333')]), M.paint)); wheel(0, -0.62, 0.25, 0.12); wheel(0, 0.72, 0.25, 0.12); hx = 0; hz = 0.72; tz = -0.86; hy = 0.85;
  }
  const lamps = new THREE.Group(); for (const x of hx ? [-hx, hx] : [0]) { const a = new THREE.Mesh(Ball(0.1, 8, 6), M.lampW), b = new THREE.Mesh(Box(0.2, 0.09, 0.05), M.lampR); a.position.set(x, hy, hz); b.position.set(x, hy, tz); lamps.add(a, b); const s = glow('#ffe9b8', 1.5, 0.75); s.position.set(x, hy, hz + 0.1); lamps.add(s); }
  const cone = new THREE.Mesh(new THREE.ConeGeometry(3.2, 15, 20, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float k;void main(){k=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float k;void main(){gl_FragColor=vec4(vec3(1.,.88,.62)*pow(k,2.6)*.035,1.);}' })); cone.rotation.x = -Math.PI / 2; cone.scale.set(1, 1, 0.42); cone.position.set(0, hy - 0.1, hz + 7.6); lamps.add(cone); g.add(lamps); g.userData = { wheels, lamps, len: kind === 'truck' ? 5.4 : kind === 'car' ? 4.2 : 1.8, kind }; return g;
}

/* ---------- 施工機具 ---------- */
export function excavator(breaker = false) {
  const g = new THREE.Group(), Y = '#e2a11f', D = '#33383c'; const tr = [];
  for (const x of [-0.95, 0.95]) { tr.push(part(Box(0.5, 0.62, 3), D, { p: [x, 0.45, 0] }), part(Cyl(0.36, 0.36, 0.52, 14), '#222', { p: [x, 0.45, 1.5], r: [0, 0, 1.57] }), part(Cyl(0.36, 0.36, 0.52, 14), '#222', { p: [x, 0.45, -1.5], r: [0, 0, 1.57] })); for (let i = -6; i <= 6; i++) tr.push(part(Box(0.54, 0.06, 0.1), '#4a5055', { p: [x, 0.78, i * 0.25] })); } g.add(mesh(merge(tr), M.paint));
  const top = new THREE.Group(); top.position.y = 0.95; top.add(mesh(merge([part(Cyl(0.6, 0.6, 0.2, 18), D), part(Box(2.1, 0.75, 2.5), Y, { p: [0, 0.5, -0.5] }), part(Box(2.1, 0.8, 0.5), D, { p: [0, 0.52, -1.75] }), part(Box(0.85, 1.15, 1.2), Y, { p: [-0.6, 1.35, 0.3] }), part(Box(0.88, 0.7, 1), '#20323c', { p: [-0.6, 1.5, 0.32] }), part(Box(0.7, 0.75, 0.05), '#20323c', { p: [-0.6, 1.45, 0.91] }), part(Cyl(0.06, 0.06, 0.6), '#444', { p: [0.7, 1.1, -1.1] })]), M.paint));
  const boom = new THREE.Group(); boom.position.set(0.35, 0.7, 0.75); boom.add(mesh(merge([part(Box(0.28, 0.42, 2.2), Y, { p: [0, 0.75, 0.85], r: [-0.75, 0, 0] }), part(Box(0.26, 0.38, 1.8), Y, { p: [0, 1.4, 2.35], r: [0.12, 0, 0] }), rod([0, 0.1, 0.4], [0, 1.2, 1.6], 0.07, 0.05, '#c9ced2')]), M.paint));
  const stick = new THREE.Group(); stick.position.set(0, 1.3, 3.15); stick.add(mesh(merge([part(Box(0.22, 0.3, 2.1), Y, { p: [0, -0.95, 0.1], r: [1.5, 0, 0] })]), M.paint));
  const tool = new THREE.Group(); tool.position.set(0, -2, 0.18); tool.add(mesh(breaker ? merge([part(Box(0.34, 0.8, 0.34), D, { p: [0, -0.35, 0] }), part(new THREE.ConeGeometry(0.09, 0.9, 8), '#8f979c', { p: [0, -1.1, 0], r: [Math.PI, 0, 0] })]) : merge([part(Box(0.95, 0.1, 0.7), D, { p: [0, -0.62, -0.2] }), part(Box(0.95, 0.75, 0.1), D, { p: [0, -0.3, 0.16] }), part(Box(0.07, 0.7, 0.7), D, { p: [0.46, -0.32, -0.18] }), part(Box(0.07, 0.7, 0.7), D, { p: [-0.46, -0.32, -0.18] }), ...[-0.35, -0.12, 0.12, 0.35].map(x => part(Box(0.08, 0.08, 0.25), '#aab0b4', { p: [x, -0.64, -0.62] }))]), M.paint));
  stick.add(tool); boom.add(stick); top.add(boom); g.add(top); const b = glow('#ffb020', 2.2, 0.9); b.position.set(-0.6, 2.1, 0.2); top.add(b); g.userData = { top, boom, stick, tool, beacon: b, breaker, t: 0 }; return g;
}
export function animExcavator(g, dt) {
  const u = g.userData; u.t += dt; const t = u.t; u.beacon.material.opacity = 0.35 + 0.6 * Math.max(0, Math.sin(t * 6));
  if (u.breaker) { u.top.rotation.y = Math.sin(t * 0.22) * 0.5; u.boom.rotation.x = 0.22 + Math.sin(t * 0.5) * 0.08; u.stick.rotation.x = 0.1; u.tool.position.y = -2 + (Math.sin(t * 0.5) > -0.2 ? Math.sin(t * 34) * 0.05 : 0); return; }
  const k = (t * 0.13) % 1, w = (a, b) => { const s = Math.min(1, Math.max(0, (k - a) / (b - a))); return s * s * (3 - 2 * s); }; const swing = w(0.36, 0.55) - w(0.78, 0.97), dig = w(0.05, 0.3) - w(0.62, 0.78), low = 1 - w(0.26, 0.4) + w(0.86, 1);
  u.top.rotation.y = swing * 1.7; u.boom.rotation.x = -0.12 + low * 0.42; u.stick.rotation.x = -0.35 + dig * 0.75; u.tool.rotation.x = -0.6 + dig * 1.25;
}

/* ---------- 小物件 ---------- */
export const cone = () => mesh(merge([part(Box(0.42, 0.05, 0.42), '#2b2b2b', { p: [0, 0.025, 0] }), part(Cyl(0.045, 0.17, 0.72, 16), '#ff5a1a', { p: [0, 0.41, 0] }), part(Cyl(0.105, 0.132, 0.14, 16), '#fbfbf6', { p: [0, 0.42, 0] }), part(Cyl(0.07, 0.09, 0.09, 16), '#fbfbf6', { p: [0, 0.6, 0] })]), M.paint);
export function barrier(text) {
  const g = new THREE.Group(); g.add(mesh(merge([part(Box(0.08, 1.1, 0.5), '#d9d9d2', { p: [-1.5, 0.55, 0] }), part(Box(0.08, 1.1, 0.5), '#d9d9d2', { p: [1.5, 0.55, 0] })]), M.paint)); const t = canvasTex(512, 160, x => { x.fillStyle = '#f7f3e6'; x.fillRect(0, 0, 512, 160); x.fillStyle = '#e2452d'; for (let i = -2; i < 14; i++) { x.beginPath(); x.moveTo(i * 60, 160); x.lineTo(i * 60 + 28, 160); x.lineTo(i * 60 + 58, 128); x.lineTo(i * 60 + 30, 128); x.fill(); } x.fillStyle = '#1d2a30'; x.font = '700 74px "Noto Sans TC","Microsoft JhengHei",sans-serif'; x.textAlign = 'center'; x.fillText(text, 256, 92); });
  const b = new THREE.Mesh(Box(3.1, 0.95, 0.06), new THREE.MeshStandardMaterial({ map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: 0.25 })); b.position.y = 1.05; b.castShadow = true; g.add(b); return g;
}
export function trapCam() {
  const g = new THREE.Group(); g.add(mesh(merge([rod([0, -0.3, 0], [0, 1.5, 0], 0.06, 0.05, '#6b5a45', 8), part(Box(0.3, 0.38, 0.2), '#4f5a3d', { p: [0, 1.35, 0.1] }), part(Box(0.3, 0.06, 0.24), '#39422d', { p: [0, 1.56, 0.12] }), part(Cyl(0.06, 0.06, 0.06, 14), '#0e1214', { p: [0, 1.38, 0.21], r: [1.57, 0, 0] }), part(Box(0.2, 0.09, 0.02), '#181c1e', { p: [0, 1.25, 0.205] })]), M.matte));
  const s = glow('#ff4030', 0.5, 0.9); s.position.set(0.1, 1.48, 0.24); g.add(s); const hit = new THREE.Mesh(Ball(1), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 1.2; g.add(hit); g.userData = { led: s, hit }; return g;
}
export function board(w = 4.6, h = 2.7) {
  const g = new THREE.Group(), c = document.createElement('canvas'); c.width = 768; c.height = Math.round((768 * h) / w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); s.position.set(0, 1.3 + h / 2, 0.09);
  g.add(mesh(merge([part(Box(w + 0.2, h + 0.2, 0.14), '#2a3438', { p: [0, 1.3 + h / 2, 0] }), rod([-w * 0.36, -0.5, -0.05], [-w * 0.36, 1.5, -0.05], 0.09, 0.09, '#59646a', 8), rod([w * 0.36, -0.5, -0.05], [w * 0.36, 1.5, -0.05], 0.09, 0.09, '#59646a', 8), part(Box(w + 0.5, 0.08, 0.7), '#3b4b50', { p: [0, 1.5 + h, 0.1] })]), M.paint), s); g.userData = { c, t }; return g;
}
export function sign(lines, { w = 2.4, h = 1.2, bg = '#5a4028', fg = '#f7ecd0', post = '#6f5338' } = {}) {
  const g = new THREE.Group(), t = canvasTex(512, Math.round((512 * h) / w), (x, W, H) => { x.fillStyle = bg; x.fillRect(0, 0, W, H); x.strokeStyle = fg; x.lineWidth = 6; x.strokeRect(12, 12, W - 24, H - 24); x.fillStyle = fg; x.textAlign = 'center'; const n = lines.length; lines.forEach((l, i) => { x.font = `700 ${Math.min((H * 0.62) / n, (W * 0.86) / l.length)}px "LXGW Kai","Noto Sans TC","Microsoft JhengHei",sans-serif`; x.fillText(l, W / 2, (H * (i + 0.72)) / n - (n > 1 ? H * 0.04 * (i ? 1 : -0.6) : 0)); }); });
  const b = new THREE.Mesh(Box(w, h, 0.1), [0, 0, 0, 0, 1, 1].map(k => new THREE.MeshStandardMaterial(k ? { map: t, roughness: 0.8 } : { color: bg }))); b.position.y = 1.3 + h / 2; b.castShadow = true; g.add(b, mesh(merge([rod([-w * 0.38, -0.5, 0], [-w * 0.38, 1.4, 0], 0.07, 0.07, post, 7), rod([w * 0.38, -0.5, 0], [w * 0.38, 1.4, 0], 0.07, 0.07, post, 7)]))); return g;
}
export function house(seed, { w = 8, d = 7, floors = 1 } = {}) {
  const r = rng(seed), wall = ['#d9d2c0', '#c8cfcb', '#cbb9a2', '#dfdcd2'][(r() * 4) | 0], roof = ['#8e3d33', '#45606c', '#7a4a3c'][(r() * 3) | 0], h = 3.1 * floors, P = [part(Box(w, h + 1, d), wall, { p: [0, h / 2 - 0.5, 0] })], win = [];
  if (floors > 1) P.push(part(Box(w + 0.3, 0.25, d + 0.3), '#a9a79c', { p: [0, h + 0.1, 0] }), part(Box(1.6, 1.3, 1.6), '#b9bfc0', { p: [w * 0.25, h + 0.9, -d * 0.2] })); else { const s = new THREE.Shape([new THREE.Vector2(-d / 2 - 0.5, 0), new THREE.Vector2(0, 1.7), new THREE.Vector2(d / 2 + 0.5, 0)]), e = new THREE.ExtrudeGeometry(s, { depth: w + 0.8, bevelEnabled: false }); e.translate(0, 0, -(w + 0.8) / 2); e.rotateY(Math.PI / 2); P.push(part(e, roof, { p: [0, h, 0] })); }
  for (let f = 0; f < floors; f++) for (let i = 0; i < 3; i++) { const x = (i - 1) * w * 0.3, y = f * 3.1 + 1.6, door = f === 0 && i === 1; (door ? P : win).push(part(Box(door ? 1.2 : 1.3, door ? 2.2 : 1.1, 0.08), door ? '#5a4636' : '#ffffff', { p: [x, door ? 1.1 : y, d / 2 + 0.03] })); if (!door) win.push(part(Box(1.3, 1.1, 0.08), '#ffffff', { p: [x, y, -d / 2 - 0.03] })); }
  const g = new THREE.Group(); g.add(mesh(merge(P))); const wm = new THREE.MeshStandardMaterial({ color: '#54707c', emissive: '#ffc873', emissiveIntensity: 0, roughness: 0.25 }); g.add(new THREE.Mesh(merge(win), wm)); g.userData.win = wm; return g;
}
export function lampPost() { const g = new THREE.Group(); g.add(mesh(merge([rod([0, -0.3, 0], [0, 6.2, 0], 0.1, 0.06, '#7d878c', 8), rod([0, 6.1, 0], [1.5, 6.5, 0], 0.05, 0.05, '#7d878c'), part(Box(0.7, 0.12, 0.26), '#59646a', { p: [1.6, 6.5, 0] })]), M.paint)); const s = glow('#ffd79a', 4, 0.8); s.position.set(1.6, 6.35, 0); g.add(s); g.userData.lamp = s; return g; }
export function boat() { const s = new THREE.Shape(); s.moveTo(-3, 0); s.lineTo(2, 0); s.quadraticCurveTo(3.4, 0.3, 4, 1.2); s.lineTo(-3, 1); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.25, bevelSegments: 2 }); e.translate(0, 0, -0.75); return mesh(merge([part(e, '#e8ebe6'), part(Box(4.6, 0.14, 1.9), '#2f7f8d', { p: [-0.6, 1.02, 0] }), part(Box(1.3, 1.2, 1.3), '#dfe5e2', { p: [-0.9, 1.6, 0] }), part(Box(1.32, 0.45, 1.32), '#23343c', { p: [-0.9, 1.75, 0] })]), M.paint); }

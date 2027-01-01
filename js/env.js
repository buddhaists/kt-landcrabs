/*! © 2026 David Kao｜CC BY-NC-ND 4.0｜https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hant */
/**
 * env.js — 農曆、月相、潮汐、日夜光源與天空
 * 潮汐與釋幼指數是教學用簡化模型：滿月、新月大潮，半日潮週期 12.42 小時；並非潮汐表預報。
 */
import * as THREE from 'three';
import { clamp, lerp, smooth } from './util.js';

const TAU = Math.PI * 2, SYN = 29.53;
export const MONTHS = [5, 6, 7, 8, 9];
export const PHASES = ['新月（朔）', '眉月', '上弦月', '盈凸月', '滿月（望）', '虧凸月', '下弦月', '殘月'];
export const phaseOf = d => ((d - 1) / SYN) * TAU;               // 0 新月、π 滿月
export const phaseName = d => PHASES[Math.round(((d - 1) / SYN) * 8) % 8];
export const moonLit = d => (1 - Math.cos(phaseOf(d))) / 2;       // 受光比例
export const springNeap = d => 0.5 + 0.5 * Math.cos(2 * phaseOf(d)); // 1 大潮、0 小潮
export const highTide = d => (((19.9 + (d - 15.76) * 0.8127) % 12.42) + 12.42) % 12.42;
/** 潮位（公尺，相對平均海面） */
export const tideAt = (d, h) => lerp(0.38, 0.95, springNeap(d)) * Math.cos(((h - highTide(d)) / 12.42) * TAU);
const MF = { 5: 0.5, 6: 0.8, 7: 1, 8: 0.92, 9: 0.6 };
export const dayPeak = (m, d) => { const f = Math.exp(-(((d - 16) / 2.6) ** 2)), n = 0.38 * Math.exp(-((Math.min(Math.abs(d - 1), Math.abs(d - 30.5)) / 2) ** 2)); return clamp((0.06 + Math.max(f, n) * 0.94) * MF[m]); };
export const releaseIndex = (m, d, h) => { const hh = h < 12 ? h + 24 : h, w = smooth(17.9, 19, hh) * smooth(23.2, 21.2, hh), t = smooth(-0.5, 0.45, tideAt(d, h)); return clamp(dayPeak(m, d) * w * (0.45 + 0.55 * t)); };

const KEY = [ // 太陽高度 → 天頂、地平線、環境光
  { s: -0.32, top: '#071326', hor: '#16304a', amb: '#5f86b8', gnd: '#32474c', k: 1.25 },
  { s: -0.1, top: '#182c52', hor: '#6a5a78', amb: '#7d86b4', gnd: '#3e4250', k: 1.15 },
  { s: 0.03, top: '#3c5f93', hor: '#f0a474', amb: '#c3a9b4', gnd: '#4d4540', k: 1.25 },
  { s: 0.25, top: '#3f86c6', hor: '#cfe2ea', amb: '#bcd6ea', gnd: '#6b6a55', k: 1.35 },
  { s: 1, top: '#2a78c2', hor: '#c4e0ee', amb: '#cfe4f2', gnd: '#77745c', k: 1.5 }
].map(k => ({ ...k, top: new THREE.Color(k.top), hor: new THREE.Color(k.hor), amb: new THREE.Color(k.amb), gnd: new THREE.Color(k.gnd) }));

export class Env {
  constructor(scene) {
    this.month = 7; this.day = 15; this.hour = 16.8; this.flow = false; this.storm = 0; this.flood = 0;
    this.sun = new THREE.Vector3(); this.moon = new THREE.Vector3(); this.L = new THREE.Vector3(0, 1, 0); this.lightColor = new THREE.Color(); this.top = new THREE.Color(); this.hor = new THREE.Color(); this.amb = new THREE.Color();
    this.key = new THREE.DirectionalLight('#fff', 2); this.key.shadow.bias = -0.0006; this.key.shadow.normalBias = 0.35; Object.assign(this.key.shadow.camera, { near: 10, far: 520 });
    this.hemi = new THREE.HemisphereLight('#fff', '#555', 1); this.fog = new THREE.FogExp2('#9bb', 0.002); scene.fog = this.fog;
    this.u = { uTop: { value: this.top }, uHor: { value: this.hor }, uSun: { value: this.sun }, uMoon: { value: this.moon }, uPhase: { value: 0 }, uNight: { value: 0 }, uTime: { value: 0 }, uLit: { value: 1 }, uStorm: { value: 0 } };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({
      uniforms: this.u, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
      fragmentShader: `varying vec3 d;uniform vec3 uTop,uHor,uSun,uMoon;uniform float uPhase,uNight,uTime,uLit,uStorm;
      float h(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i.xyy),h((i+vec2(1,0)).xyy),f.x),mix(h((i+vec2(0,1)).xyy),h((i+vec2(1,1)).xyy),f.x),f.y);}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(uHor,uTop,pow(y,.48));
        float s=max(dot(v,uSun),0.);float up=smoothstep(-.12,.05,uSun.y);c+=vec3(1.,.62,.32)*pow(s,9.)*.28*up;c+=vec3(1.,.93,.78)*(smoothstep(.9991,.9996,s)*6.+pow(s,420.)*.8)*up;
        vec2 q=v.xz/(v.y+.18)*1.7+uTime*.004;float cl=n2(q)*.55+n2(q*2.3+4.)*.3+n2(q*5.1)*.15;cl=smoothstep(mix(.56,.28,uStorm),.86,cl)*smoothstep(.03,.25,v.y);
        vec3 cc=mix(uHor*1.12+.05,uHor*.62,uNight*.5+uStorm*.5);c=mix(c,cc,cl*mix(.62,.9,uStorm));
        if(uNight>.02){vec3 sp=v*210.;vec3 g=floor(sp);float r=h(g);float st=smoothstep(.9965,1.,r)*smoothstep(.42,.05,length(fract(sp)-.5))*(.6+.4*sin(uTime*2.+r*900.));c+=vec3(.85,.92,1.)*st*uNight*(1.-cl)*smoothstep(.02,.3,v.y)*(1.-uLit*.45)*1.6;}
        float m=dot(v,uMoon);float R=.045;vec3 w=normalize(cross(vec3(0.,0.,1.),uMoon));vec3 t=cross(uMoon,w);vec2 p=vec2(dot(v,w),dot(v,t))/R;float rr=dot(p,p);
        float mv=smoothstep(-.05,.06,uMoon.y)*mix(.35,1.,uNight);
        c+=vec3(.55,.68,.85)*pow(max(m,0.),90.)*.34*uLit*uNight*mv;
        if(m>0.&&rr<1.){vec3 n=vec3(p,sqrt(1.-rr));vec3 l=vec3(sin(uPhase),0.,-cos(uPhase));float k=smoothstep(-.04,.12,dot(n,l));float cr=.78+.22*n2(p*2.4+3.)-.16*smoothstep(.45,.75,n2(p*1.7+9.));
          float e=smoothstep(1.,.9,rr);c=mix(c,vec3(1.,.95,.83)*cr*1.5*k+uTop*.5*(1.-k),e*mv*(1.-cl*.5));}
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
    }));
    this.sky.frustumCulled = false; this.sky.renderOrder = -10; scene.add(this.sky, this.key, this.key.target, this.hemi); this.scene = scene; this.fogK = 0.0016;
  }
  get tide() { return tideAt(this.day, this.hour); }
  get index() { return releaseIndex(this.month, this.day, this.hour); }
  get night() { return this.u.uNight.value; }
  update(dt, cam, focus, span) {
    if (this.flow) { this.hour += dt * 0.12; if (this.hour >= 24) { this.hour -= 24; this.day = this.day >= 30 ? 1 : this.day + 1; this.onDay?.(); } }
    const a = ((this.hour - 6) / 24) * TAU, ph = phaseOf(this.day), m = a - ph; this.sun.set(Math.cos(a), Math.sin(a) * 0.95, 0.3).normalize(); this.moon.set(Math.cos(m), Math.sin(m) * 0.9, 0.42).normalize();
    const s = this.sun.y; let i = 0; while (i < KEY.length - 2 && s > KEY[i + 1].s) i++; const A = KEY[i], B = KEY[i + 1], t = clamp((s - A.s) / (B.s - A.s));
    this.top.copy(A.top).lerp(B.top, t); this.hor.copy(A.hor).lerp(B.hor, t); this.amb.copy(A.amb).lerp(B.amb, t); this.hemi.groundColor.copy(A.gnd).lerp(B.gnd, t);
    const lit = moonLit(this.day), night = smooth(0.02, -0.24, s), mUp = smooth(-0.02, 0.18, this.moon.y) * lit; const day = smooth(-0.03, 0.16, s);
    if (this.storm > 0) { const g = new THREE.Color('#5f6d74').multiplyScalar(1 - night * 0.75); this.top.lerp(g, this.storm * 0.7); this.hor.lerp(g, this.storm * 0.7); }
    this.top.multiplyScalar(1 + night * mUp * 0.7); this.hor.multiplyScalar(1 + night * mUp * 0.55);
    this.hemi.color.copy(this.amb); this.hemi.intensity = lerp(A.k, B.k, t) * (1 + night * mUp * 0.5);
    const useSun = day > 0.02; this.L.copy(useSun ? this.sun : this.moon); if (!useSun && this.L.y < 0.25) { this.L.y = 0.25; this.L.normalize(); } if (useSun && this.L.y < 0.12) { this.L.y = 0.12; this.L.normalize(); }
    this.lightColor.set(useSun ? '#fff0d6' : '#a9c8f5'); if (useSun) this.lightColor.lerp(new THREE.Color('#ff9a55'), smooth(0.4, 0.02, s)); this.key.color.copy(this.lightColor); this.key.intensity = (useSun ? 3.1 * day : 2.3 * mUp * night) * (1 - this.storm * 0.7);
    this.u.uPhase.value = ph; this.u.uNight.value = night; this.u.uLit.value = lit; this.u.uTime.value += dt; this.u.uStorm.value = this.storm; this.exposure = lerp(1.0, 1.42, night);
    this.fog.color.copy(this.hor).lerp(this.top, 0.06); this.fog.density = this.fogK * (1 + this.storm * 1.2);
    this.sky.position.copy(cam.position); this.sky.scale.setScalar(cam.far * 0.9);
    // 陰影範圍跟著觀看焦點，並對齊網格避免閃爍
    const g = span / 40, f = this.key.target.position; f.set(Math.round(focus.x / g) * g, 0, Math.round(focus.z / g) * g); this.key.position.copy(f).addScaledVector(this.L, 240); const c = this.key.shadow.camera; if (c.right !== span) { c.left = c.bottom = -span; c.right = c.top = span; c.updateProjectionMatrix(); }
  }
}

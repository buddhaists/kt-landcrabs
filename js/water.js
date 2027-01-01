/*! © 2026 David Kao｜CC BY-NC-ND 4.0｜https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hant */
/** water.js — 海面與感潮河口：依地形高度貼圖計算水深、浪花與潮線 */
import * as THREE from 'three';
import { waterNormal } from './util.js';
let nrm;
export class Water {
  constructor(env, { size = 4000, scale = 1, shallow = '#4f9a90', deep = '#0d4763', absorb = 0.55, box = [0, 0, 1, 1], swash = 0.1, muddy = 0, foam = 1, calm = 0.0035 } = {}) {
    nrm ??= waterNormal(); this.env = env; this.uMud = { value: muddy };
    this.u = { uN: { value: nrm }, uH: { value: null }, uBox: { value: new THREE.Vector4(...box) }, uTime: { value: 0 }, uLevel: { value: 0 }, uFlood: { value: 0 }, uProt: { value: 0 }, uTop: { value: env.top }, uHor: { value: env.hor }, uFogC: { value: env.fog.color }, uFogD: { value: 0 }, uL: { value: env.L }, uLc: { value: new THREE.Color() }, uSh: { value: new THREE.Color(shallow) }, uDp: { value: new THREE.Color(deep) }, uAmb: { value: new THREE.Color() }, uAbs: { value: absorb }, uS: { value: scale }, uSw: { value: swash }, uMud: this.uMud, uFo: { value: foam }, uCa: { value: calm } };
    const g = new THREE.PlaneGeometry(size, size); g.rotateX(-Math.PI / 2);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false,
      vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec3 w;uniform sampler2D uN,uH;uniform vec4 uBox;uniform float uTime,uLevel,uFlood,uProt,uFogD,uAbs,uS,uSw,uMud,uFo,uCa;uniform vec3 uTop,uHor,uFogC,uL,uLc,uSh,uDp,uAmb;
      void main(){vec2 uv=(w.xz-uBox.xy)/uBox.zw;vec2 e=smoothstep(vec2(0.),vec2(.015),uv)*smoothstep(vec2(1.),vec2(.985),uv);float in1=e.x*e.y;vec4 T=texture2D(uH,clamp(uv,.001,.999));float h=mix(-9.*uS,T.r,in1);
        float sw=uSw*sin(uTime*.7+w.x*.06/uS+w.z*.045/uS)*(1.-smoothstep(1.*uS,5.*uS,uLevel-h));
        float d=uLevel-uFlood*T.g*uProt*in1+sw-h;if(d<0.)discard;d/=uS;
        vec2 q=w.xz/uS;vec2 n1=texture2D(uN,q*.031+uTime*vec2(.012,.007)).xy-.5,n2=texture2D(uN,q*.083-uTime*vec2(.017,-.013)).xy-.5,n3=texture2D(uN,q*.0061+uTime*.002).xy-.5;
        vec3 V=cameraPosition-w;float D=length(V);V/=D;float fl=1./(1.+D*uCa/uS);vec3 n=normalize(vec3((n1.x+n2.x*.8+n3.x)*.34*fl,1.,(n1.y+n2.y*.8+n3.y)*.34*fl));
        float F=.03+.97*pow(1.-max(dot(n,V),0.),5.);F=min(F,.82);vec3 R=reflect(-V,n);R.y=abs(R.y);vec3 sky=mix(uHor,uTop,pow(R.y,.48));
        vec3 body=mix(uSh,uDp,1.-exp(-d*uAbs));body=mix(body,vec3(.42,.31,.17),uMud*T.b*in1*.85);body*=uAmb;
        vec3 c=mix(body,sky,F);float s=max(dot(R,normalize(uL)),0.);c+=uLc*(pow(s,340.)*2.6+pow(s,60.)*.16);
        float nz=texture2D(uN,q*.11+uTime*.02).x;float band=sin(d*4.4-uTime*1.05+nz*5.);float foam=smoothstep(.3,0.,d)*.75*smoothstep(.3,.62,nz+.12)+smoothstep(.72,1.,band)*smoothstep(1.5,.15,d)*smoothstep(.42,.66,nz)*.65;
        foam*=uFo*mix(1.,.5,T.a*in1);c=mix(c,uAmb*.92+uLc*.08,clamp(foam,0.,.85));
        float a=mix(.42,.97,1.-exp(-d*1.25));a=max(a,F);a=max(a,foam);a*=smoothstep(0.,.05,d);
        float f=1.-exp(-uFogD*uFogD*D*D);c=mix(c,uFogC,f);gl_FragColor=vec4(c,mix(a,1.,f));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
    }));
    this.mesh.renderOrder = 2;
  }
  update(dt, level) {
    const e = this.env, u = this.u; u.uTime.value += dt; u.uLevel.value = level; this.mesh.position.y = level + 0.02; u.uFogD.value = e.fog.density;
    u.uLc.value.copy(e.lightColor).multiplyScalar(Math.min(1.4, e.key.intensity * 0.6)); u.uAmb.value.copy(e.hemi.color).multiplyScalar(e.hemi.intensity * 0.5).add(new THREE.Color().copy(e.lightColor).multiplyScalar(e.key.intensity * 0.12));
  }
}

// App carousel: real 3D tiles rendered off-screen, then pulled through a glass-stretch shader at both sides.
import * as THREE from 'three';
import { addView, pointer, reduced, renderer, studio, spring, paper } from './stage.js';

export function createApps(el, apps, onChange) {
  const inner = new THREE.Scene(); studio(inner, 1);
  const cam = new THREE.PerspectiveCamera(20, 1, .1, 50); cam.position.z = 9;
  const VH = 2 * Math.tan(10 * Math.PI / 180) * 9;
  const s = 1.7, r = .4, sh = new THREE.Shape(), a = s / 2;
  sh.moveTo(-a + r, -a); sh.lineTo(a - r, -a); sh.bezierCurveTo(a - r * .3, -a, a, -a + r * .3, a, -a + r); sh.lineTo(a, a - r); sh.bezierCurveTo(a, a - r * .3, a - r * .3, a, a - r, a); sh.lineTo(-a + r, a); sh.bezierCurveTo(-a + r * .3, a, -a, a - r * .3, -a, a - r); sh.lineTo(-a, -a + r); sh.bezierCurveTo(-a, -a + r * .3, -a + r * .3, -a, -a + r, -a);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: .16, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 5, curveSegments: 14 });
  { const U = geo.attributes.uv, P = geo.attributes.position, f = s + .07; for (let i = 0; i < U.count; i++) U.setXY(i, P.getX(i) / f + .5, P.getY(i) / f + .5); }
  const mats = apps.map(app => {
    const map = new THREE.TextureLoader().load(app.icon); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    return [new THREE.MeshPhysicalMaterial({ color: '#000', emissive: '#fff', emissiveMap: map, emissiveIntensity: .96, roughness: .5, clearcoat: .1, clearcoatRoughness: .3, specularIntensity: .35, envMapIntensity: .3 }), new THREE.MeshStandardMaterial({ color: app.edge, roughness: .4 })];
  });
  const SLOTS = 7, tiles = Array.from({ length: SLOTS }, () => { const m = new THREE.Mesh(geo, mats[0]); inner.add(m); return m; });

  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const mat = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { uT: { value: rt.texture }, uA: { value: 1 }, uX0: { value: .7 }, uP: { value: paper.now }, uV: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uT; uniform float uA,uX0,uV; uniform vec3 uP; varying vec2 vUv;
      vec3 tap(vec2 p){ vec2 u=vec2(p.x/uA+.5,p.y+.5); if(abs(u.x-.5)>.5||abs(u.y-.5)>.5) return uP; vec4 c=texture2D(uT,u); return c.rgb+uP*(1.-c.a); }
      void main(){
        vec2 p=vec2((vUv.x-.5)*uA,vUv.y-.5); float sx=sign(p.x), e=abs(p.x)-uX0; vec3 col;
        if(e<=0.) col=tap(p);
        else {
          float pinch=1.+.32*exp(-pow((e-.095)/.055,2.))*smoothstep(0.,.07,e)-.22*smoothstep(.1,.36,e);
          float amt=smoothstep(.01,.2,e); vec3 sum=vec3(0.), wt=vec3(0.);
          for(int i=0;i<22;i++){
            float t=float(i)/21.;
            float k=e*mix(1.,.36,smoothstep(.02,.24,e)) + (t-.5)*amt*(.085+abs(uV)*.05);
            float y=p.y*(pinch+(t-.5)*.10*amt);
            vec3 w=vec3(exp(-pow((t-.14)/.27,2.)),exp(-pow((t-.5)/.27,2.)),exp(-pow((t-.86)/.27,2.)));
            sum+=w*tap(vec2(sx*(uX0+k),y)); wt+=w;
          }
          col=sum/wt; col=mix(col,uP,smoothstep(.62,1.05,e)*.6);
        }
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  });
  const outer = new THREE.Scene(); const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; outer.add(quad);

  let index = 0, gap = 3; const pos = { x: 0, v: 0 };
  const mod = (n, m) => ((n % m) + m) % m;
  const set = i => { index = i; onChange(mod(i, apps.length)); };
  let start = null, dragX = 0;
  el.addEventListener('pointerdown', e => { start = e.clientX; dragX = 0; });
  addEventListener('pointermove', e => { if (start !== null) dragX = (e.clientX - start) / view.h * VH / gap; });
  const end = () => { if (start === null) return; start = null; if (Math.abs(dragX) > .12) { pos.x -= dragX; set(index - Math.sign(dragX) * Math.max(1, Math.round(Math.abs(dragX)))); } dragX = 0; };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);

  const view = addView({
    el, scene: outer, camera: new THREE.PerspectiveCamera(),
    onResize(w, h) {
      const A = w / h, pr = renderer.getPixelRatio(); cam.aspect = A; cam.updateProjectionMatrix();
      rt.setSize(Math.round(w * pr), Math.round(h * pr)); mat.uniforms.uA.value = A;
      gap = Math.max(1.95, Math.min(3.05, VH * A * .36));
      mat.uniforms.uX0.value = Math.min((gap + .12) / VH, A * .5 - .03);
    },
    update(dt, t, rc) {
      spring(pos, index, reduced.matches ? 400 : 88, reduced.matches ? 40 : 15, dt); mat.uniforms.uV.value = pos.v;
      const at = pos.x - dragX, base = Math.round(at);
      const px = pointer.seen ? (pointer.x - rc.left) / rc.width - .5 : 0, py = pointer.seen ? Math.max(-1, Math.min(1, (pointer.y - rc.top) / rc.height - .5)) : 0;
      tiles.forEach((m, i) => {
        const n = base + i - (SLOTS >> 1), d = n - at, c = Math.max(-1, Math.min(1, d));
        m.material = mats[mod(n, apps.length)]; m.position.set(d * gap, reduced.matches ? 0 : Math.sin(t * 1.1 + n) * .03, -Math.abs(c) * .9);
        m.rotation.set(py * .35 * (1 - Math.abs(c)), -c * .5 + px * .7 * (1 - Math.abs(c)), 0);
      });
      const oldA = renderer.getClearAlpha(); renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(inner, cam); renderer.setRenderTarget(null); renderer.setClearColor(0, oldA);
    }
  });
  return { next: () => set(index + 1), prev: () => set(index - 1), current: () => mod(index, apps.length) };
}

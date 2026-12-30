// How a thing becomes light, and two modelled by hand. Each has a part(k): what pulling it with two hands does, 0 to 1.
import * as THREE from 'three';

export const shared = { uTime: { value: 0 }, uPx: { value: 1 } };
const vert = `varying vec3 vN,vV; varying vec2 vUv; varying float vY,vR,vH; void main(){ vH=position.y; vec4 w=modelMatrix*vec4(position,1.); vY=w.y; vR=length(position.xy); vec4 m=viewMatrix*w; vV=-m.xyz; vN=normalMatrix*normal; vUv=uv; gl_Position=projectionMatrix*m; }`;
const show = `uniform float uTime,uGrip,uShow,uPx,uDim,uLo,uHi; varying float vH; float cut(float y){ if(vH<uLo||vH>=uHi) return -9.; return uShow>.999?99.:uShow*4.6-2.3-y; }`;
const gold = '#ffa833', ice = '#5c8fff';
// ink: how a texture turns into light. 'dark' = dark print glows, 'own' = it keeps its own colours
function surface(U, { map = null, ink = '', holes = false, side = THREE.FrontSide, body = gold, rim = ice, gain = 1, pleats = false, lit = false, plain = false, band = null, solid = false }) {
  const defines = { FINE: map ? '.25' : '.62' }; if (map) defines[ink === 'own' ? 'OWN' : 'DARK'] = 1; if (holes) defines.HOLES = 1; if (pleats) defines.PLEATS = 1; if (lit) defines.LIT = 1; if (plain) defines.PLAIN = 1; if (band) defines.BAND = 1; if (solid) defines.FULL = 1;
  return new THREE.ShaderMaterial({
    uniforms: { ...U, map: { value: map }, uB: { value: new THREE.Color(body) }, uR: { value: new THREE.Color(rim) }, uGain: { value: gain }, uBand: { value: band || [0, 1] } }, defines, side, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: vert,
    fragmentShader: `varying vec3 vN,vV; varying vec2 vUv; varying float vY,vR; uniform sampler2D map; uniform vec3 uB,uR; uniform float uGain; uniform vec2 uBand; ${show}
    void main(){ float c=cut(vY); if(c<0.)discard; vec3 v=normalize(vV), n=normalize(vN); n*=dot(n,v)<0.?-1.:1.; float f=1.-abs(dot(n,v)); vec3 r=reflect(-v,n);
      float key=pow(max(dot(r,normalize(vec3(-.45,.75,.6))),0.),10.), side=pow(max(dot(r,normalize(vec3(.8,.1,.55))),0.),7.), sky=smoothstep(-.3,1.,r.y), a=.74;
      #ifdef PLEATS
        float o=smoothstep(.2,.5,vR); vec3 col=uB*(.012+.10*o*o+.95*key*(.35+.65*o))+uR*side*.16+uR*pow(f,3.)*.7;
      #else
        vec3 col=uB*(.022+.05*sky+.34*key+.12*side)+uR*pow(f,2.4)*.75;
      #endif
      #if defined(DARK) || defined(OWN)
        vec4 t=texture2D(map,vUv);
        #ifdef HOLES
          if(t.a<.35)discard;
        #endif
        #ifdef BAND
          float lum=pow(dot(texture2D(map,vUv,2.5).rgb,vec3(.3,.59,.11)),.4545); if(lum<uBand.x||lum>=uBand.y)discard;
        #endif
        #ifdef LIT
          t.rgb*=.3+.95*max(dot(n,normalize(vec3(-.4,.7,.65))),0.);
        #endif
      #endif
      #ifdef DARK
        float ink=1.-smoothstep(.035,.105,dot(t.rgb,vec3(.33))); ink=mix(ink,1.-smoothstep(.30,.74,dot(t.rgb,vec3(.33))),step(1.5,uGain)); col=uR*(.022+.03*sky+.16*key)+vec3(1.,.74,.34)*ink*(.95+.3*uGrip)+uR*pow(f,2.4)*.6; a=.82;
      #endif
      #ifdef OWN
        
          #ifdef PLAIN
            col=uR*pow(f,3.)*.25+t.rgb*uGain; a=.94;
          #else
            col=col*.55+t.rgb*uGain*(1.+.2*uGrip); a=.86;
            #ifdef FULL
              a=1.;
            #endif
          #endif
      #endif
      float line_=.5+.5*sin(gl_FragCoord.y/uPx*1.9-uTime*4.); col*=mix(1.,.35+line_,FINE); col*=1.+.22*uGrip; col+=vec3(.6,.75,1.)*exp(-c*26.)*(1.-step(.995,uShow));
      gl_FragColor=vec4(col*uDim,a);
      #include <colorspace_fragment>
    }` });
}
const solid = (U, side) => new THREE.ShaderMaterial({ uniforms: U, side, colorWrite: false, vertexShader: vert, fragmentShader: `varying float vY; ${show} void main(){ if(cut(vY)<0.)discard; gl_FragColor=vec4(0.); }` }); // fills in depth first, so you never see the back through the front
const lines = (U, color) => new THREE.ShaderMaterial({ uniforms: { ...U, uC: { value: new THREE.Color(color) } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: 'varying float vY,vH; void main(){ vH=position.y; vec4 w=modelMatrix*vec4(position*1.002,1.); vY=w.y; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying float vY; uniform vec3 uC; ${show} void main(){ if(cut(vY)<-.10)discard; gl_FragColor=vec4(uC*(.62+.38*uGrip)*uDim,0.); }` });

// swap every material for light. look(material, mesh) -> surface options, plus edge: a colour for its outline
export function lightUp(model, U, look) {
  const done = new Map(), meshes = [], fill = {}, wires = {}; model.traverse(o => o.isMesh && meshes.push(o));
  for (const o of meshes) {
    const m = o.material, l = look(m, o), key = m.uuid + (l.id || ''); if (!done.has(key)) done.set(key, surface(U, { side: m.side, ...l })); o.material = done.get(key); o.renderOrder = 1;
    if (!l.holes) { const s = new THREE.Mesh(o.geometry, fill[m.side] ||= solid(U, m.side)); s.renderOrder = 0; o.add(s); }
    if (l.edge) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, l.deg || 24), wires[l.edge] ||= lines(U, l.edge)); e.renderOrder = 2; o.add(e); }
  }
}
export const own = () => ({ ...shared, uGrip: { value: 0 }, uShow: { value: 0 }, uDim: { value: 1 }, uLo: { value: -99 }, uHi: { value: 99 } });
export const wrap = (name, model, U, r, half, part, fit = 1) => { const g = new THREE.Group(), tilt = new THREE.Group(); g.add(tilt); tilt.add(model); return { name, g, U, r, half, fit, part: k => part(k, tilt) }; };

export const slab = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return s; };
export const sheet = (w, h, r) => { const g = new THREE.ShapeGeometry(slab(w, h, r), 10), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); return g; };
export const drawn = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const dot = c => drawn(4, 4, x => { x.fillStyle = c; x.fillRect(0, 0, 4, 4); });
const put = (to, geo, look, x = 0, y = 0, z = 0, side = THREE.FrontSide) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side })); m.userData.look = look; m.position.set(x, y, z); to.add(m); return m; };
const lightPut = (g, U) => lightUp(g, U, (m, o) => ({ id: o.uuid, ...o.userData.look }));
export function planet() {
  const U = own(), g = new THREE.Group(), T = THREE, lean = new T.Group(); lean.rotation.set(.32, 0, -.36); g.add(lean); let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  const clouds = drawn(1024, 512, (x, w, h) => { let y = 0; const c = ['#c77a2c', '#ffcf87', '#e39a45', '#ffe2b0', '#a85d25', '#f3b563', '#8a4a22']; for (let i = 0; y < h; i++) { const t = 10 + r() * 46; x.fillStyle = c[i % 7]; x.fillRect(0, y, w, t + 1); y += t; } for (let i = 0; i < 260; i++) { x.fillStyle = r() < .5 ? 'rgba(255,235,200,.16)' : 'rgba(110,50,15,.18)'; x.beginPath(); x.ellipse(r() * w, r() * h, 20 + r() * 90, 1 + r() * 4, 0, 0, 7); x.fill(); } });
  const ringTex = drawn(512, 4, (x, w) => { for (let i = 0; i < w; i++) { const t = i / w, gap = Math.abs(t - .62) < .035; x.fillStyle = `rgba(${230 - t * 60 | 0},${190 - t * 20 | 0},${140 + t * 100 | 0},${gap ? 0 : .55 + .45 * Math.sin(i * .9) * Math.sin(i * .23)})`; x.fillRect(i, 0, 1, 4); } });
  const R0 = .40, half = [], shell = (rad, look, cutLook) => { for (const q of [1, -1]) { const p = new T.Group(); lean.add(p); const a = put(p, new T.SphereGeometry(rad, 48, 40, q > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI), look, 0, 0, 0); a.renderOrder = 1; const c = put(p, new T.CircleGeometry(rad, 64), cutLook, 0, 0, 0, T.DoubleSide); c.rotation.y = q > 0 ? -Math.PI / 2 : Math.PI / 2; half.push([p, q, rad]); } };
  shell(R0, { map: clouds, ink: 'own', lit: true, gain: 1.1 }, { map: dot('#5c2c12'), ink: 'own', gain: .8 }); shell(.27, { map: dot('#e0602a'), ink: 'own', lit: true, gain: 1 }, { map: dot('#ff8a3c'), ink: 'own', gain: .7 }); put(lean, new T.SphereGeometry(.14, 40, 30), { map: dot('#fff0c0'), ink: 'own', gain: 1.1 });
  const rg = new T.RingGeometry(.50, .74, 128, 1), u = rg.attributes.uv, p = rg.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, (Math.hypot(p.getX(i), p.getY(i)) - .5) / .24, .5); const ring = put(lean, rg, { map: ringTex, ink: 'own', holes: true, gain: .8, plain: true }, 0, 0, 0, T.DoubleSide); ring.rotation.x = Math.PI / 2;
  lightPut(g, U); return { ...wrap('Planet', g, U, .62, .5, (k, tilt) => { tilt.rotation.set(k * .1, -k * .35, 0); for (const [q, d, rad] of half) q.position.x = d * k * (rad > .3 ? .46 : .19); ring.scale.setScalar(1 + k * .45); }, .74), about: 'Hot all the way down.' };
}
export function rocket() {
  const U = own(), g = new THREE.Group(), T = THREE, V = (...p) => p.map(([x, y]) => new T.Vector2(x, y)), parts = [], part = (dy) => { const p = new T.Group(); g.add(p); parts.push([p, dy]); return p; }, lathe = (...p) => new T.LatheGeometry(new T.SplineCurve(V(...p)).getPoints(24), 48), white = { map: dot('#b9c9ff'), ink: 'own', lit: true, gain: 1 }, gold = { map: dot('#ffad3d'), ink: 'own', lit: true, gain: 1.15 }, dark = { body: '#31509c', edge: '#8fb0ff' };
  const cap = (to, r, y) => { const c = put(to, new T.CircleGeometry(r, 48), dark, 0, y, 0, T.DoubleSide); c.rotation.x = Math.PI / 2; };
  const nose = part(.40); put(nose, lathe([.205, .30], [.165, .47], [.08, .62], [.001, .70]), gold); cap(nose, .205, .30);
  const cabin = part(.13); put(cabin, lathe([.238, -.02], [.232, .12], [.207, .29]), white); cap(cabin, .207, .29); cap(cabin, .238, -.02); const win = put(cabin, new T.TorusGeometry(.082, .02, 16, 40), gold, 0, .13, .226); win.rotation.x = -.12; const pane = put(cabin, new T.SphereGeometry(.076, 30, 20), { map: dot('#58c4ff'), ink: 'own', gain: .9 }, 0, .13, .212); pane.scale.z = .35;
  const tank = part(-.14); put(tank, lathe([.196, -.38], [.225, -.2], [.238, -.03]), white); cap(tank, .238, -.03); cap(tank, .196, -.38); const fin = new T.Shape(V([.0, .16], [.16, -.06], [.19, -.26], [.0, -.14]));
  const fins = [0, 1, 2].map(i => { const h = new T.Group(); h.rotation.y = i * Math.PI * 2 / 3 + Math.PI / 6; tank.add(h); const f = put(h, new T.ExtrudeGeometry(fin, { depth: .03, bevelEnabled: false }), { ...gold, edge: '#ffd58a' }, .2, -.26, -.015); return f; });
  const jet = part(-.42); put(jet, lathe([.15, -.50], [.11, -.44], [.10, -.39]), dark, 0, 0, 0, T.DoubleSide); const fire = put(jet, lathe([.001, -.80], [.075, -.66], [.105, -.56], [.07, -.49]), { map: dot('#ff8a2a'), ink: 'own', gain: 1.3 });
  lightPut(g, U); g.position.y = .05; g.scale.setScalar(.92); const hold = new T.Group(); hold.add(g);
  return { ...wrap('Rocket', hold, U, .62, .36, (k, tilt) => { tilt.rotation.set(k * .22, k * .6, -.22 + k * .1); for (const [p, d] of parts) p.position.y = d * k; for (const f of fins) f.position.x = .2 + k * .16; fire.scale.setScalar(1 + k * .1); }, .58), about: 'Three, two, one.' };
}

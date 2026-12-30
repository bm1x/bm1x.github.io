// Dark acetate glasses with blue gradient lenses. Modelled in face units (head height = 1), origin at the bridge.
import * as THREE from 'three';
import { theme } from './stage.js';

const K = .000527, px = pts => pts.map(([x, y]) => [x * K, (117 - y) * K]);
const RIM = px([[0, 85], [34, 86], [62, 91], [80, 97], [98, 90], [128, 73], [190, 53], [260, 45], [330, 45], [384, 51], [404, 57], [426, 51], [456, 58], [480, 78], [491, 104], [489, 132], [478, 160], [452, 182], [418, 232], [382, 296], [336, 342], [276, 366], [205, 371], [145, 355], [96, 314], [65, 246], [44, 190], [42, 158], [28, 142], [0, 135]]);
const LENS = px([[86, 168], [91, 128], [128, 99], [205, 84], [300, 81], [368, 90], [396, 114], [402, 165], [390, 226], [360, 290], [308, 331], [230, 344], [160, 327], [112, 279], [92, 222]]);
const curve = pts => new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'centripetal').getPoints(120).slice(0, -1).map(p => new THREE.Vector2(p.x, p.y));
const flip = pts => pts.map(p => new THREE.Vector2(-p.x, p.y)).reverse();
const n = new THREE.Vector3();
const wrap = geo => { const P = geo.attributes.position, N = geo.attributes.normal; for (let i = 0; i < P.count; i++) { // bend round the face, tilting the normals to match
  const x = P.getX(i); P.setZ(i, P.getZ(i) - .62 * x * x); n.fromBufferAttribute(N, i); n.x += 1.24 * x * n.z; n.normalize(); N.setXYZ(i, n.x, n.y, n.z); } return geo; };

export function makeGlasses() {
  const g = new THREE.Group();
  const outline = curve([...RIM, ...RIM.slice(1).reverse().map(([x, y]) => [-x, y])]);
  const front = new THREE.Shape(outline), right = curve(LENS), left = flip(right);
  front.holes.push(new THREE.Path(right), new THREE.Path(left));
  const acetate = new THREE.MeshPhysicalMaterial({ color: '#1c1f21', roughness: .66, clearcoat: .12, clearcoatRoughness: .5, envMapIntensity: .4, transparent: true });
  const geo = new THREE.ExtrudeGeometry(front, { depth: .016, bevelEnabled: true, bevelSize: .0022, bevelThickness: .004, bevelSegments: 4 });
  const front3 = new THREE.Mesh(wrap(geo), acetate); front3.renderOrder = 5; g.add(front3);
  // the polished edge that catches the light: along the lower inside of each lens, the bridge and the outer corners
  const edgeMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
  const edge = (pts, w, inset, light) => { const m = pts.length, P = [], C = [], I = []; for (let i = 0; i <= m; i++) { const p = pts[i % m], a = pts[(i + m - 2) % m], b = pts[(i + 2) % m], l = Math.hypot(b.x - a.x, b.y - a.y), nx = (b.y - a.y) / l, ny = (a.x - b.x) / l, k = light(nx, ny, p); for (const s of [0, 1]) { const x = p.x - nx * (inset - s * w), y = p.y - ny * (inset - s * w); P.push(x, y, .0212 - .62 * x * x); C.push(.80, .79, .77, k); } if (i < m) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); }
    const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); e.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); e.setIndex(I); edgeMat.side = THREE.DoubleSide; const o = new THREE.Mesh(e, edgeMat); o.renderOrder = 6; g.add(o); };
  const ss = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); }, area = pts => pts.reduce((q, p, i) => { const r = pts[(i + 1) % pts.length]; return q + p.x * r.y - r.x * p.y; }, 0), ccw = pts => area(pts) > 0 ? pts : [...pts].reverse();
  for (const o of [right, left]) edge(ccw(o), .0026, 0, (x, y) => .85 * ss(.15, .8, -y * .8 - x * .55) + .30 * ss(.5, .95, -y));
  edge(ccw(outline), .0024, .0030, (x, y, p) => { const q = Math.abs(p.x); return q > .205 ? .8 * ss(.35, .85, y * .8 + Math.abs(x) * .6) * ss(-.03, .0, p.y) : q < .05 && p.y > .008 ? .65 * ss(.25, .8, y) * ss(.012, .03, q) : q < .05 ? .55 * ss(.5, .95, Math.abs(x)) : .14 * ss(.6, 1, y); });

  // on the light page the tint is laid in behind the dots, so the eyes stay crisp; on black it washes over them
  const lensMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneMinusDstAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneMinusDstAlphaFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { uTurn: { value: 0 }, uDark: { value: 0 }, uFade: { value: 1 }, uOff: { value: 0 } },
    vertexShader: 'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */`uniform float uTurn,uDark,uFade,uOff; varying vec2 p;
      void main(){ float k=smoothstep(-.118,.020,p.y);
        vec3 c=mix(vec3(.90,.95,1.),vec3(.55,.72,.99),smoothstep(0.,.6,k)); c=mix(c,vec3(.25,.42,.80),smoothstep(.55,1.,k));
        c=mix(c,c*vec3(.55,.75,1.),uDark*(1.-k)); float a=mix(mix(.80,.95,k),mix(.10,.62,k),uDark); a=mix(a,mix(.28,.92,k),uOff*uDark);
        float s=p.x-sign(p.x)*.128+(p.y+.05)*.7-uTurn*.3; float glare=smoothstep(.014,.006,abs(s+.014))+.6*smoothstep(.005,.002,abs(s-.016));
        c=mix(c,vec3(1.),glare*.12*k); a*=uFade; gl_FragColor=vec4(c*a,a); }`
  });
  for (const o of [right, left]) { const m = new THREE.Mesh(wrap(new THREE.ShapeGeometry(new THREE.Shape(o))), lensMat); m.position.z = .008; m.renderOrder = 4; g.add(m); }

  const metal = new THREE.MeshStandardMaterial({ color: '#dfe3ea', metalness: 1, roughness: .22, transparent: true }), pin = new THREE.SphereGeometry(.0046, 14, 10);
  for (const s of [1, -1]) {
    for (const x of [.2375, .2478]) { const m = new THREE.Mesh(pin, metal); m.scale.set(.95, .95, .4); m.position.set(s * x, -.0026, .0205 - .62 * x * x); m.renderOrder = 6; g.add(m); }
    // hinge block: the square stub that shows either side, then the arm runs back over the ear
    const tab = new THREE.Mesh(new THREE.BoxGeometry(.062, .0275, .012), acetate); tab.position.set(s * .264, -.0062, -.036); tab.rotation.y = s * .22; tab.renderOrder = 4.5; g.add(tab);
    const a = new THREE.Vector3(s * .286, -.0062, -.044), b = new THREE.Vector3(s * .300, -.012, -.34), arm = new THREE.Mesh(new THREE.BoxGeometry(.012, .0255, a.distanceTo(b)), acetate);
    arm.position.copy(a).add(b).multiplyScalar(.5); arm.lookAt(b); arm.renderOrder = 4.4; g.add(arm);
  }

  // blurred copy of the front, used as the shadow it casts on the face
  const c = document.createElement('canvas'); c.width = 640; c.height = 320; const x = c.getContext('2d');
  const trace = pts => { pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](320 + p.x * 860, 130 - p.y * 860)); x.closePath(); };
  x.filter = 'blur(11px)'; x.beginPath(); trace(outline); trace(right); trace(left); x.fill('evenodd');
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(640 / 860, 320 / 860), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendDst: THREE.OneFactor, blendDstAlpha: THREE.OneFactor }));
  const dark = new THREE.Color('#2b2e32'), black = new THREE.Color('#1c1f21');
  return { group: g, shadow, tint(turn, off, fade) { lensMat.uniforms.uOff.value = off; lensMat.uniforms.uFade.value = acetate.opacity = metal.opacity = edgeMat.opacity = fade; const over = theme.value > .5; shadow.renderOrder = over ? 2 : 4.2; shadow.material.blending = over ? THREE.NormalBlending : THREE.CustomBlending; shadow.material.blendSrc = shadow.material.blendSrcAlpha = THREE.OneMinusDstAlphaFactor; lensMat.blendSrc = lensMat.blendSrcAlpha = over ? THREE.OneFactor : THREE.OneMinusDstAlphaFactor; lensMat.blendDst = lensMat.blendDstAlpha = over ? THREE.OneMinusSrcAlphaFactor : THREE.OneFactor; lensMat.uniforms.uTurn.value = turn; lensMat.uniforms.uDark.value = theme.value; acetate.color.lerpColors(black, dark, theme.value); acetate.envMapIntensity = .4 + theme.value * .2; } };
}

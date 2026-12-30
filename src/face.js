// The portrait: a photograph redrawn as ~100k fine dots, each with depth, wearing glasses that lift off on scroll.
import * as THREE from 'three';
import { addView, pointer, theme, reduced, smooth, spring, studio } from './stage.js';
import { makeGlasses } from './glasses.js';
const FIT = .94; // glasses size on the face

const common = /* glsl */`
  uniform vec2 uMouse; uniform float uLens;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }`;

// Scatter the photograph into dots with serpentine error diffusion: one set of ink dots
// for the light page, one set of light dots for the dark page. Depth comes from the relief map.
function stipple(photo, depth, info) {
  const read = (img, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
  const W = info.x1 - info.x0, H = info.top - info.bottom, ny = info.rows, nx = Math.round(ny * W / H), src = read(photo, nx, ny), dw = depth.width, dh = depth.height, dep = read(depth, dw, dh);
  let seed = 7; const rnd = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
  const diffuse = tone => {
    const a = new Float32Array(nx * ny), on = new Uint8Array(nx * ny);
    for (let i = 0; i < a.length; i++) { const al = src[i * 4 + 3] / 255; a[i] = al < .04 ? 0 : tone(src[i * 4] / 255) * al; }
    for (let j = 0; j < ny; j++) for (let q = 0, s = j % 2 ? -1 : 1; q < nx; q++) {
      const i = s > 0 ? q : nx - 1 - q, k = j * nx + i, v = a[k]; if (src[k * 4 + 3] < 10) continue;
      on[k] = v > .5 + (rnd() - .5) * .5 ? 1 : 0; const e = v - on[k];
      if (i + s >= 0 && i + s < nx) { a[k + s] += e * .4375; if (j + 1 < ny) a[k + nx + s] += e * .0625; }
      if (j + 1 < ny) { a[k + nx] += e * .3125; if (i - s >= 0 && i - s < nx) a[k + nx - s] += e * .1875; }
    }
    return on;
  };
  const ink = diffuse(t => { const s = Math.min(1, Math.max(0, (t - .04) / .80)); return Math.pow(Math.max(0, 1 - s * s * (3 - 2 * s) * .55 - s * .45), 1.25); }), lit = diffuse(t => Math.min(1, Math.pow(t, 1.5) * .98 + .015));
  const relief = (u, v) => { // bilinear
    const x = Math.min(dw - 1.001, Math.max(0, u * dw - .5)), y = Math.min(dh - 1.001, Math.max(0, v * dh - .5)), a = x | 0, b = y | 0, fx = x - a, fy = y - b, g = (i, j) => dep[(j * dw + i) * 4];
    return ((g(a, b) * (1 - fx) + g(a + 1, b) * fx) * (1 - fy) + (g(a, b + 1) * (1 - fx) + g(a + 1, b + 1) * fx) * fy) / 255 * info.dScale + info.dOff;
  };
  const list = []; for (let k = 0; k < ink.length; k++) if (ink[k] || lit[k]) list.push(k);
  const pos = new Float32Array(list.length * 3), flag = new Float32Array(list.length);
  list.forEach((k, n) => {
    const u = (k % nx + .5 + (rnd() - .5) * .7) / nx, v = ((k / nx | 0) + .5 + (rnd() - .5) * .7) / ny;
    pos[n * 3] = info.x0 + u * W; pos[n * 3 + 1] = info.top - v * H; pos[n * 3 + 2] = relief(u, v); flag[n] = ink[k] + lit[k] * 2;
  });
  return { pos, flag, relief };
}

export async function createFace(stageEl, progress) {
  const load = u => new THREE.TextureLoader().loadAsync(u);
  const [info, photo, depth] = await Promise.all([fetch('assets/face/face.json').then(r => { if (!r.ok) throw new Error('face data ' + r.status); return r.json(); }), load('assets/face/face.webp'), load('assets/face/face-depth.png')]);
  const { pos, flag, relief } = (info.rows = Math.round(Math.min(500, Math.max(320, innerHeight * .5 * Math.min(devicePixelRatio, 2) * .86))), stipple)(photo.image, depth.image, info);

  const uniforms = {
    uMouse: { value: new THREE.Vector2(9, 9) }, uLens: { value: 0 }, uTheme: { value: 0 }, uForm: { value: 0 },
    uGone: { value: 0 }, uCrisp: { value: 0 }, uTime: { value: 0 }, uSize: { value: 2 }, uMap: { value: photo }, uInk: { value: new THREE.Color() }
  };
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('flag', new THREE.BufferAttribute(flag, 1));

  const dots = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: common + /* glsl */`
      attribute float flag; uniform float uTheme,uForm,uGone,uTime,uSize; varying float vA; varying float vBlue;
      void main(){
        float ink=mod(flag,2.); float lit=step(2.,flag);
        float on=mix(ink,lit,uTheme);
        vec3 p=position; float h=hash(p.xy), h2=hash(p.yx+3.);
        float d=distance(p.xy,uMouse); vec2 dir=(p.xy-uMouse)/max(d,1e-4);
        float ring=uLens<.004?0.:exp(-pow((d-uLens)/.013,2.));
        float inside=uLens<.004?0.:1.-smoothstep(uLens-.02,uLens-.004,d);
        p.xy+=dir*ring*(.006+.016*h); p.z+=ring*.05*h2;
        // arrive: dots settle out of a cloud, top to bottom
        float f=smoothstep(0.,1.,clamp(uForm*1.9-h*.5-(.5-p.y)*.4,0.,1.));
        vec3 cloud=vec3(p.x*2.6+(h-.5)*1.4,p.y*1.5+(h2-.5)*.9,p.z+(h-.5)*2.);
        p=mix(cloud,p,f);
        // leave: dots lift off and drift
        float o=smoothstep(0.,1.,clamp(uGone*1.7-h*.45-(p.y+.5)*.25,0.,1.));
        p+=vec3(sin(p.y*9.+h*6.+uTime*.4)*.22*o,o*(.25+h2*.75),(h-.5)*1.1*o);
        vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
        vBlue=ring*.8; vA=on*(1.-inside)*(1.-o)*mix(.0,1.,f);
        gl_PointSize=vA<.01?0.:uSize*(1.+ring*.35)*(3.2/-mv.z);
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uInk; varying float vA; varying float vBlue;
      void main(){ float r=length(gl_PointCoord-.5); float a=(1.-smoothstep(.36,.5,r))*vA; if(a<.02)discard;
        gl_FragColor=vec4(mix(uInk,vec3(.12,.27,1.),clamp(vBlue*1.4,0.,1.)),a); }`
  }));

  // continuous-tone photo on the same relief. It hides the far side of the face as the head turns, and shows inside the lens
  const w = info.x1 - info.x0, h = info.top - info.bottom, pg = new THREE.PlaneGeometry(w, h, 130, 160);
  { const P = pg.attributes.position, U = pg.attributes.uv; for (let i = 0; i < P.count; i++) P.setZ(i, relief(U.getX(i), 1 - U.getY(i))); }
  pg.translate((info.x0 + info.x1) / 2, (info.top + info.bottom) / 2, 0);
  const solid = new THREE.Mesh(pg, new THREE.ShaderMaterial({
    uniforms, colorWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position-vec3(0.,0.,.014),1.); }',
    fragmentShader: 'uniform sampler2D uMap; varying vec2 vUv; void main(){ if(texture2D(uMap,vUv).a<.5)discard; gl_FragColor=vec4(0.); }'
  }));
  solid.renderOrder = -1;
  const plate = new THREE.Mesh(pg, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `varying vec2 vUv; varying vec2 vP; void main(){ vUv=uv; vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: common + `uniform sampler2D uMap; uniform float uGone,uForm,uTheme,uCrisp; uniform vec3 uInk; varying vec2 vUv; varying vec2 vP;
      void main(){ float d=distance(vP,uMouse); float a=uLens<.004?0.:1.-smoothstep(uLens-.014,uLens,d);
        vec4 t=texture2D(uMap,vUv); float here=t.a*(1.-smoothstep(0.,.35,uGone))*smoothstep(.8,1.,uForm);
        // a soft wash of the photo sits under the dots; inside the lens it shows in full
        float wash=mix(pow(1.-t.r,1.5)*.46,pow(t.r,1.35)*.60,uTheme)*(1.-a)*(1.-uCrisp*.8);
        float k=a+wash; if(k*here<.004)discard; gl_FragColor=vec4((t.rgb*a+uInk*wash)/k,k*here); }`
  }));
  plate.renderOrder = 0; dots.renderOrder = 1;

  const head = new THREE.Group(); head.add(solid, plate, dots);
  const specs = makeGlasses(), wear = new THREE.Vector3(info.bridge[0], info.eyeL[1] + .036, info.bridgeZ + .030); specs.group.scale.setScalar(FIT); head.add(specs.group, specs.shadow);
  const scene = new THREE.Scene(); studio(scene); scene.add(head);
  const camera = new THREE.PerspectiveCamera(24, 1, .1, 30); camera.position.z = 3.2;
  const viewH = 2 * Math.tan(12 * Math.PI / 180) * 3.2;
  const yaw = { x: 0, v: 0 }, pitch = { x: 0, v: 0 };
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(), n = new THREE.Vector3(), hit = new THREE.Vector3(), ndc = new THREE.Vector2();
  const off = { x: 0, v: 0 }, away = { x: 0, v: 0 }; let size = 1, baseY = 0, born = 0, moved = 0, px = 0, py = 0, taps = 0;

  return addView({
    el: stageEl, scene, camera,
    onResize(w, h) {
      const narrow = w < 700;
      // face height as a share of the stage; it sits under the headline
      const share = narrow ? Math.min(.38, w * .84 / h) : .43;
      size = viewH * share; baseY = narrow ? -.08 : -.155;
      uniforms.uSize.value = Math.min(devicePixelRatio, narrow ? 2 : 1.75) * h * share / info.rows * (info.top - info.bottom) * 1.42;
    },
    update(dt, t, r) {
      const p = progress(), calm = reduced.matches;
      born += dt; uniforms.uForm.value = calm ? 1 : Math.min(1, born / 1.9);
      uniforms.uTime.value = t; uniforms.uTheme.value = theme.value;
      uniforms.uInk.value.setRGB(.07, .08, .09).lerp(new THREE.Color(.95, .96, .94), theme.value);
      const gone = smooth(.72, 1, p);
      uniforms.uGone.value = calm ? 0 : gone;
      head.scale.setScalar(size); head.position.y = viewH * baseY;
      const cx = r.left + r.width / 2, cy = r.top + r.height * (.5 - head.position.y / viewH);
      const tx = pointer.seen ? Math.max(-1, Math.min(1, (pointer.x - cx) / (r.width * .45))) : Math.sin(t * .5) * .35;
      const ty = pointer.seen ? Math.max(-1, Math.min(1, (pointer.y - cy) / (r.height * .6))) : 0;
      spring(yaw, calm ? 0 : tx * .12, 46, 11, dt); spring(pitch, calm ? 0 : ty * .07, 46, 11, dt);
      head.rotation.set(pitch.x, yaw.x, 0); head.updateMatrixWorld();
      // glasses drop on once the face has formed. Scrolling pops them straight up off the face; they hover, tilted, over the hair, then drift away
      const on = calm ? 1 : Math.min(1, Math.max(0, (born - 1.5) / .75)), land = 1 - Math.pow(1 - on, 3) * Math.cos(on * 5.2);
      spring(off, !calm && p > .085 ? 1 : 0, 58, 11.5, dt); spring(away, !calm && p > .27 ? 1 : 0, 40, 12.5, dt);
      const o = off.x, arc = Math.sin(Math.min(1, Math.max(0, o)) * Math.PI), up = o * .70 + away.x * .30 + (1 - land) * .5, fade = Math.min(1, on * 3) * Math.min(1, Math.max(0, 1 - away.x * 1.15));
      specs.group.position.set(wear.x, wear.y + up + Math.sin(t * 1.5) * .007 * o, wear.z + arc * .07 + o * .02); specs.group.rotation.set(arc * -.22, -yaw.x * .3 * o, -.105 * o + (1 - land) * .12);
      specs.group.visible = fade > .01; specs.tint(yaw.x, Math.min(1, Math.max(0, o)), fade); uniforms.uCrisp.value = Math.min(1, Math.max(0, o));
      // shadow: tight on the face, wide and faint once they float
      const lifted = Math.min(1, Math.max(0, up / .16)); specs.shadow.position.set(wear.x + yaw.x * .02, wear.y - .014 - lifted * .03 + up, wear.z - .012); specs.shadow.rotation.z = specs.group.rotation.z; specs.shadow.scale.setScalar(FIT * (1 + lifted * .12)); specs.shadow.material.opacity = fade * (.36 - theme.value * .1) * (1 - lifted * .72); specs.shadow.visible = specs.group.visible;
      solid.visible = uniforms.uForm.value > .97 && uniforms.uGone.value === 0;
      // lens follows the cursor in face space
      ndc.set((pointer.x - r.left) / r.width * 2 - 1, -((pointer.y - r.top) / r.height * 2 - 1));
      ray.setFromCamera(ndc, camera);
      n.set(0, 0, 1).transformDirection(head.matrixWorld);
      plane.setFromNormalAndCoplanarPoint(n, hit.set(0, 0, .1).applyMatrix4(head.matrixWorld));
      let over = false;
      if (pointer.seen && ray.ray.intersectPlane(plane, hit)) {
        head.worldToLocal(hit);
        over = (hit.x / .38) ** 2 + (hit.y / .5) ** 2 < 1 && p < .7;
        const m = uniforms.uMouse.value, k = uniforms.uLens.value < .01 ? 1 : 1 - Math.exp(-dt * 10);
        m.x += (hit.x - m.x) * k; m.y += (hit.y - m.y) * k;
      }
      if (Math.hypot(pointer.x - px, pointer.y - py) > .5 || taps !== pointer.taps) moved = t; taps = pointer.taps; px = pointer.x; py = pointer.y;
      const want = over && !(pointer.touch && t - moved > 1.8) ? (t - moved < 1.4 ? .125 : .085) : 0;
      uniforms.uLens.value += (want - uniforms.uLens.value) * (1 - Math.exp(-dt * (over ? 7 : 5)));
    }
  });
}

// What a grab does to the object: one hand carries and turns it, two hands stretch it.
import * as THREE from 'three';
const Q = () => new THREE.Quaternion(), V = () => new THREE.Vector3(), Zed = new THREE.Vector3(0, 0, 1), tq = Q(), dq = Q(), tv = V();
export const SMALL = .5, BIG = 2.6; const TURN = 1.5; // wrists only turn so far, so the object turns a little further
const amplify = (q, k) => { if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const a = 2 * Math.acos(Math.min(1, q.w)), s = Math.sin(a / 2); if (s < 1e-4) return q.identity(); return q.setFromAxisAngle(tv.set(q.x / s, q.y / s, q.z / s), Math.min(3.1, a * k)); };

export class Grip {
  constructor(radius) { this.r = radius; this.pos = V(); this.q = Q(); this.scale = 1; this.vel = V(); this.spin = V(); this.idle = 0; this.held = []; this.toPos = V(); this.toQ = Q(); this.toScale = 1; this.last = V(); this.lastQ = Q(); this.was = new Set(); this.turned = 0; this.squash = 0; this.rest = V(); this.calm = Q(); this.size = 1; this.edge = { x: 2.4, y: 1.4 }; }
  over(p) { return Math.hypot(p.x - this.pos.x, p.y - this.pos.y) < Math.max(.36, this.r * this.scale * this.size) * 1.25; }
  // hands: [{ id, p: Vector3 on the object's plane, q, grab }]
  step(dt, hands) {
    const by = new Map(hands.map(h => [h.id, h])), before = this.held.length; let held = this.held.filter(id => by.get(id)?.grab);
    for (const h of hands) if (h.grab && !this.was.has(h.id) && !held.includes(h.id) && held.length < 2 && (h.on === this)) held.push(h.id);
    this.was = new Set(hands.filter(h => h.grab).map(h => h.id));
    const changed = held.length !== before || held.some((id, i) => id !== this.held[i]); this.held = held; const [a, b] = held.map(id => by.get(id));
    if (changed && a) { this.p0 = this.pos.clone(); this.q0 = this.q.clone(); this.s0 = this.scale; this.a0 = a.p.clone(); this.aq = a.q.clone().invert(); if (b) { this.b0 = b.p.clone(); this.gap = Math.max(.12, this.a0.distanceTo(this.b0)); } if (!before) { this.squash = 1; this.turned = 0; } }
    if (a) {
      this.idle = 0;
      if (b) {
        const dx = b.p.x - a.p.x, dy = b.p.y - a.p.y, k = Math.hypot(dx, dy) / this.gap; let s = this.s0 * k; if (s > BIG) s = BIG + (1 - Math.exp(-(s - BIG))) * .25; this.toScale = Math.max(SMALL, s);
        const turn = Math.atan2(dy, dx) - Math.atan2(this.b0.y - this.a0.y, this.b0.x - this.a0.x), g = this.toScale / this.s0, ox = this.p0.x - (this.a0.x + this.b0.x) / 2, oy = this.p0.y - (this.a0.y + this.b0.y) / 2, c = Math.cos(turn) * g, n = Math.sin(turn) * g;
        this.toPos.set((a.p.x + b.p.x) / 2 + ox * c - oy * n, (a.p.y + b.p.y) / 2 + ox * n + oy * c, 0); this.toQ.setFromAxisAngle(Zed, turn).multiply(this.q0);
      } else { this.toPos.copy(a.p).sub(this.a0).add(this.p0); tq.copy(a.q).multiply(this.aq); this.toQ.copy(amplify(tq, TURN)).multiply(this.q0); this.toScale = this.s0; }
      const k = 1 - Math.exp(-dt * 26), kq = 1 - Math.exp(-dt * 18); this.last.copy(this.pos); this.lastQ.copy(this.q); this.pos.lerp(this.toPos, k); this.q.slerp(this.toQ, kq); this.scale += (this.toScale - this.scale) * k;
      // remember how it was moving, so letting go throws it
      const m = 1 - Math.exp(-dt * 12); this.vel.lerp(tv.copy(this.pos).sub(this.last).divideScalar(dt), m);
      dq.copy(this.lastQ).invert().premultiply(this.q); if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w); const ang = 2 * Math.acos(Math.min(1, dq.w)); this.turned += ang; tv.set(dq.x, dq.y, dq.z); if (tv.lengthSq() > 1e-12) tv.normalize().multiplyScalar(ang / dt); this.spin.lerp(tv, m);
    } else {
      // small things drift straight back to their place; one you've pulled open waits in the air for a moment first
      this.idle += dt; const back = this.idle > 4.5, away = back || this.scale < 1.2 || Math.abs(this.pos.x) > this.edge.x || Math.abs(this.pos.y) > this.edge.y;
      if (away) this.vel.addScaledVector(tv.copy(this.pos).sub(this.rest), -9 * dt); this.vel.multiplyScalar(Math.exp(-dt * 3.4)); this.pos.addScaledVector(this.vel, dt);
      this.spin.multiplyScalar(Math.exp(-dt * .9)); if (this.spin.length() > 14) this.spin.setLength(14);
      const w = this.spin.length(); if (w > 1e-4) this.q.premultiply(dq.setFromAxisAngle(tv.copy(this.spin).divideScalar(w), w * dt)); this.q.normalize();
      if (this.scale > BIG) this.scale += (BIG - this.scale) * (1 - Math.exp(-dt * 10));
      if (back) { this.spin.multiplyScalar(Math.exp(-dt * 4)); this.q.slerp(this.calm, 1 - Math.exp(-dt * 2.6)); this.scale += (1 - this.scale) * (1 - Math.exp(-dt * 2.2)); }
    }
    this.squash *= Math.exp(-dt * 9); return this;
  }
  home() { this.idle = 9; this.held = []; this.was.clear(); }
}
// a closing hand takes the thing it's over; if it's over nothing, it joins the other hand
export function choose(grips, hands, shut) {
  for (const h of hands) {
    if (!h.grab) { shut.delete(h.id); continue; } if (shut.has(h.id)) { h.on = shut.get(h.id); continue; }
    let best = null, near = 1e9; for (const g of grips) if (g.over(h.p)) { const d = Math.hypot(h.p.x - g.pos.x, h.p.y - g.pos.y) / (g.r * g.scale * g.size); if (d < near) { near = d; best = g; } }
    h.on = best || grips.find(g => g.held.length === 1) || null; shut.set(h.id, h.on);
  }
  for (const id of shut.keys()) if (!hands.some(h => h.id === id)) shut.delete(id);
}

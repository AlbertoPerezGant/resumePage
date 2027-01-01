// 3D scenes of the portfolio. Two renderers: one draws the hero, the other draws every
// small scene in turn and copies the picture to that scene's own <canvas data-s="name">.
import './render.js?v=8'; // the canvases must exist first
import * as T from './vendor/three.module.min.js';

const C = { sand: 0xf4c566, coral: 0xff7152, mint: 0x86e3cd, ivory: 0xf7f4ec, teal: 0x1d6f6a, night: 0x12302f, violet: 0x8d7bff };
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const $ = (i) => document.getElementById(i), TAU = Math.PI * 2;
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); }, mod = (a, n) => ((a % n) + n) % n;
let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let run = !still, dirty = 3; const wake = () => { dirty = 3; };

// ---------- Shared pieces ----------
const roundBox = (r = 0.07, s = 5) => {
  const g = new T.BoxGeometry(1, 1, 1, s, s, s), p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3(), q = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); ['x', 'y', 'z'].forEach((c) => { if (Math.abs(Math.abs(v[c]) - 0.5 + 1 / s) < 1e-4) v[c] = Math.sign(v[c]) * (0.5 - r); }); q.copy(v).clampScalar(-(0.5 - r), 0.5 - r); v.sub(q).normalize();
    n.setXYZ(i, v.x, v.y, v.z); q.addScaledVector(v, r); p.setXYZ(i, q.x, q.y, q.z);
  }
  return g;
};
const BOX = roundBox(), BALL = new T.SphereGeometry(0.5, 20, 14), ROD = new T.CylinderGeometry(0.5, 0.5, 1, 10);
const mat = (o) => new T.MeshStandardMaterial({ roughness: 0.28, metalness: 0.05, ...o });
/** A soft studio: bright panels reflected on every piece, plus one key light. */
const studio = (renderer, scene) => {
  const e = new T.Scene(), add = (c, k, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
  e.background = new T.Color(0x39514e);
  add(0xffffff, 7, 0, 9, 2, 9, 6); add(0xffd9a0, 4, -9, 1, 3, 5, 8); add(0xa8fff0, 4, 9, 0, -2, 4, 9);
  const g = new T.PMREMGenerator(renderer); scene.environment = g.fromScene(e, 0.03).texture; scene.environmentIntensity = 0.85;
  const l = new T.DirectionalLight(0xffffff, 1.7); l.position.set(-3, 6, 5); scene.add(l);
};
const O = new T.Object3D(), K = new T.Color();
/** n copies of one shape, each moved with put(). */
const kit = (parent, geo, n, colour = C.ivory, m = mat()) => {
  const k = new T.InstancedMesh(geo, m, n); k.frustumCulled = false; parent.add(k);
  for (let i = 0; i < n; i++) k.setColorAt(i, K.set(typeof colour == 'function' ? colour(i) : colour));
  k.put = (i, x, y, z, sx, sy = sx, sz = sx, rz = 0, ry = 0, rx = 0) => { O.position.set(x, y, z); O.scale.set(sx, sy, sz); O.rotation.set(rx, ry, rz); O.updateMatrix(); k.setMatrixAt(i, O.matrix); k.instanceMatrix.needsUpdate = true; };
  k.tint = (i, a, b = a, f = 0) => { K.set(a); if (f) K.lerp(new T.Color(b), f); k.setColorAt(i, K); k.instanceColor.needsUpdate = true; };
  return k;
};
const UP = new T.Vector3(0, 1, 0), V = new T.Vector3(), W = new T.Vector3();
const rod = (parent, a, b, r, colour) => { const m = new T.Mesh(ROD, mat({ color: colour })); V.copy(b).sub(a); m.scale.set(r, V.length(), r); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, V.normalize()); parent.add(m); return m; };
const gearGeo = (teeth, r, d) => {
  const s = new T.Shape(), st = TAU / teeth, h = 0.17;
  for (let i = 0; i < teeth; i++) { const a = i * st; [[-0.3, r - h], [-0.17, r + h], [0.17, r + h], [0.3, r - h]].forEach(([o, q], j) => { const A = a + o * st; s[i + j ? 'lineTo' : 'moveTo'](Math.cos(A) * q, Math.sin(A) * q); }); }
  s.closePath(); const hole = new T.Path(); hole.absarc(0, 0, r * 0.3, 0, TAU, true); s.holes.push(hole);
  const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 24 }); g.translate(0, 0, -d / 2); return g;
};

// ---------- Hero: 147 pieces that become a data store, a machine and a network ----------
function hero() {
  const cv = $('field'), box = cv.parentElement, N = 147;
  const r = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true });
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 0.1, 60), g = new T.Group(); cam.position.z = 11; scene.add(g); studio(r, scene);
  const uR = { value: 0 }, m = mat({ roughness: 0.22 });
  // The same mesh goes from cube to ball: every vertex slides to the sphere around it.
  m.onBeforeCompile = (s) => {
    s.uniforms.uR = uR; s.vertexShader = 'uniform float uR;\n' + s.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(mix(normal,normalize(position),uR));')
      .replace('#include <begin_vertex>', 'vec3 transformed=mix(position,normalize(position)*.6,uR);');
  };
  const P = kit(g, roundBox(0.08, 7), N, C.ivory, m), pos = [], vel = [], siz = [], rot = [], jit = [];
  for (let i = 0; i < N; i++) { pos.push(new T.Vector3((R() - 0.5) * 14, (R() - 0.5) * 9, (R() - 0.5) * 6)); vel.push(new T.Vector3()); siz.push(new T.Vector3(0.01, 0.01, 0.01)); rot.push([0, 0]); jit.push(R()); }
  // Machine: three gears that mesh, 16, 10 and 10 teeth.
  const gears = [[-0.62, -0.05, [[16, 1.36, 0.25], [32, 1.1, 0.25], [24, 0.85, 0.24], [6, 0.3, 0.28]], 1, 0, C.coral, C.sand]];
  [[0.66, 5], [-0.52, 4]].forEach(([a, hub], i) => gears.push([-0.62 + Math.cos(a) * 2.17, -0.05 + Math.sin(a) * 2.17, [[10, 0.87, 0.25], [20, 0.62, 0.23], [hub, 0.25, 0.25]], -1.6, a * 2.6 + Math.PI + Math.PI / 10, i ? C.sand : C.mint, C.violet]));
  const cog = []; gears.forEach(([x, y, rings, sp, ph, c1, c2]) => rings.forEach(([n, q, s], ri) => { for (let k = 0; k < n; k++) cog.push({ x, y, a: (k / n) * TAU, q, s, sp, ph, c: ri == 0 || ri == 2 ? c1 : c2 }); }));
  // Network: a shell, an inner layer and a core.
  const net = [...Array(N)].map((_, i) => { if (!i) return { v: new T.Vector3(), s: 0.85, c: C.coral }; const o = i <= 36, n = o ? 36 : 110, k = o ? i - 1 : i - 37, y = 1 - (2 * (k + 0.5)) / n, q = Math.sqrt(1 - y * y), A = k * 2.39996; return { v: new T.Vector3(Math.cos(A) * q, y, Math.sin(A) * q).multiplyScalar(o ? 1.02 : 1.95), s: o ? 0.19 : 0.17, c: o ? C.sand : i % 3 ? C.mint : C.violet }; });
  const edges = []; for (let i = 1; i < N; i++) { const near = net.map((e, j) => [e.v.distanceTo(net[i].v), j]).filter((e) => e[1] != i).sort((a, b) => a[0] - b[0]); near.slice(0, 3).forEach((e) => i < e[1] && edges.push([i, e[1]])); if (i > 36 && i % 2) { const q = near.find((e) => e[1] > 0 && e[1] <= 36); if (q) edges.push([i, q[1]]); } else if (i <= 36) edges.push([0, i]); }
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(new Float32Array(edges.length * 6), 3));
  const lm = new T.LineBasicMaterial({ color: 0xa9efe0, transparent: true, opacity: 0 }), lines = new T.LineSegments(lg, lm); lines.frustumCulled = false; g.add(lines);

  const target = (i, mode, t, o) => {
    if (mode == 0) { const x = i % 7, z = ((i / 7) | 0) % 7, y = (i / 49) | 0; const w = Math.sin(x * 0.75 + z * 0.55 + t * 1.5); o.p.set((x - 3) * 0.5, (y - 1) * 0.86 + w * 0.13 * (y + 0.6), (z - 3) * 0.5); o.s.set(0.43, 0.34 + w * 0.05, 0.43); o.c = [C.violet, C.coral, C.sand][y]; o.rz = 0; }
    else if (mode == 1) { const c = cog[i], a = c.sp > 0 ? t * 0.45 : c.ph - t * 0.45 * 1.6, A = a + c.a; o.p.set(c.x + Math.cos(A) * c.q, c.y + Math.sin(A) * c.q, 0); o.s.set(c.s, c.s, 0.5); o.c = c.c; o.rz = A; }
    else { const e = net[i], w = Math.max(0, Math.sin(e.v.length() * 2.6 - t * 2.2 + e.v.y)); o.p.copy(e.v).multiplyScalar(1 + w * 0.03); const s = e.s * (1 + w * (i ? 0.55 : 0.08)); o.s.set(s, s, s); o.c = e.c; o.rz = 0; }
  };
  const VIEW = [[0.42, 0.7], [0.12, -0.42], [0.15, 0]], look = { rx: 0.42, ry: 0.7, dx: 0, dy: 0, sx: 0, sy: 0 }, col = [...Array(N)].map(() => new T.Color(C.ivory));
  const TURN = 7; // seconds each hero mode stays on screen
  let mode = 0, t = 0, hold = 0, wide = true, press = null, unit = 1; const mouse = new T.Vector2(9, 9), ray = new T.Raycaster(), inv = new T.Matrix4(), o = { p: new T.Vector3(), s: new T.Vector3() };
  const btns = [...$('modes').children], pick = (i) => { mode = i; hold = 0; btns.forEach((b, k) => b.setAttribute('aria-pressed', k == i)); wake(); if (!run) for (let k = 0; k < 220; k++) step(0.016, true); };
  btns.forEach((b, i) => (b.onclick = () => pick(i)));
  const size = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w) return; r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); wide = w > 900; const H = 2 * 11 * Math.tan((16 * Math.PI) / 180), Wd = H * cam.aspect; unit = wide ? Math.min(1, Wd / 11.7) : Math.min(0.72, Wd / 4.9); g.position.set(wide ? Wd * 0.268 : 0, wide ? 0.05 : H * 0.235, 0); g.scale.setScalar(unit); wake(); };
  const aim = (e) => { const b = cv.getBoundingClientRect(); mouse.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2); };
  const over = () => Math.hypot((mouse.x - g.position.clone().project(cam).x) * cam.aspect, mouse.y - g.position.clone().project(cam).y) < 0.95;
  box.addEventListener('pointermove', (e) => { aim(e); if (press) { look.dx += (e.clientX - press.x) * 0.008; look.dy += (e.clientY - press.y) * 0.006; press.far += Math.abs(e.clientX - press.x) + Math.abs(e.clientY - press.y); press.x = e.clientX; press.y = e.clientY; hold = 0; } wake(); });
  box.addEventListener('pointerleave', () => { mouse.set(9, 9); wake(); });
  cv.addEventListener('pointerdown', (e) => { aim(e); if (!over()) return; press = { x: e.clientX, y: e.clientY, far: 0 }; cv.classList.add('grab'); });
  addEventListener('pointerup', (e) => { if (press && press.far < 6) { boom(); hold = 0; } press = null; cv.classList.remove('grab'); if (e.pointerType == 'touch') mouse.set(9, 9); });
  addEventListener('pointercancel', () => { press = null; mouse.set(9, 9); cv.classList.remove('grab'); });
  const boom = () => { if (!run) return; for (let i = 0; i < N; i++) vel[i].add(V.copy(pos[i]).normalize().multiplyScalar(5 + 9 * R()).add(W.set(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(7))); };
  const step = (dt, quiet) => {
    if (!quiet) { t += dt; if (!press) hold += dt; if (hold > TURN) pick((mode + 1) % 3); btns[mode].style.setProperty('--p', hold / TURN); }
    const f = Math.min(1, dt * 5); uR.value = lerp(uR.value, mode == 2 ? 1 : 0, Math.min(1, dt * 3)); lm.opacity = lerp(lm.opacity, mode == 2 ? 0.34 : 0, Math.min(1, dt * (mode == 2 ? 1.4 : 7)));
    look.sx = lerp(look.sx, mouse.x > 5 ? 0 : mouse.x * 0.28, f * 0.5); look.sy = lerp(look.sy, mouse.y > 5 ? 0 : -mouse.y * 0.18, f * 0.5);
    if (!press) { look.dx = lerp(look.dx, Math.round(look.dx / TAU) * TAU, dt * 0.7); look.dy = lerp(look.dy, 0, dt * 0.9); }
    look.rx = lerp(look.rx, VIEW[mode][0], f * 0.6); look.ry = lerp(look.ry, VIEW[mode][1] + (mode == 2 ? Math.sin(t * 0.25) * 0.9 : Math.sin(t * 0.4) * 0.14), f * 0.5);
    g.rotation.set(look.rx + look.sy + clamp(look.dy, -1.2, 1.2), look.ry + look.sx + look.dx, 0); g.updateMatrixWorld(true);
    ray.setFromCamera(mouse, cam); ray.ray.applyMatrix4(inv.copy(g.matrixWorld).invert()); ray.ray.direction.normalize(); const push = !quiet && mouse.x < 5 && !press;
    for (let i = 0; i < N; i++) {
      target(i, mode, t, o); const p = pos[i], v = vel[i], k = 26 + jit[i] * 30;
      v.addScaledVector(W.copy(o.p).sub(p), k * dt); v.multiplyScalar(Math.exp(-dt * (6 + jit[i] * 2)));
      if (push) { ray.ray.closestPointToPoint(p, V); W.copy(p).sub(V); const d = W.length(); if (d < 0.95) v.addScaledVector(W.divideScalar(d + 0.001), (0.95 - d) * 95 * dt); }
      p.addScaledVector(v, dt); siz[i].lerp(o.s, Math.min(1, dt * 4)); col[i].lerp(K.set(o.c), Math.min(1, dt * 3.5));
      const q = rot[i]; q[0] += Math.atan2(Math.sin(o.rz - q[0]), Math.cos(o.rz - q[0])) * Math.min(1, dt * 14); const sp = clamp(v.length() * 0.07, 0, 1.2);
      P.put(i, p.x, p.y, p.z, siz[i].x, siz[i].y, siz[i].z, q[0] + sp * (jit[i] - 0.5) * 2, sp * jit[i], sp * (0.5 - jit[i]));
      P.setColorAt(i, col[i]);
    }
    P.instanceColor.needsUpdate = true;
    if (lm.opacity > 0.01) { const a = lg.attributes.position; edges.forEach(([i, j], e) => { const A = pos[i], B = pos[j]; a.setXYZ(e * 2, A.x, A.y, A.z); a.setXYZ(e * 2 + 1, B.x, B.y, B.z); }); a.needsUpdate = true; } lines.visible = lm.opacity > 0.01;
  };
  new ResizeObserver(size).observe(cv); size(); if (!run) for (let k = 0; k < 220; k++) step(0.016, true);
  return { el: cv, step, draw: () => r.render(scene, cam) };
}

// ---------- Small scenes: each returns frame(t, energy, pointerX, pointerY, dt) ----------
const S = {
  // Expertise
  data(g) {
    const cyl = new T.CylinderGeometry(1, 1, 0.5, 48), d = [C.ivory, C.coral, C.ivory, C.teal].map((c) => { const m = new T.Mesh(cyl, mat({ color: c })); g.add(m); return m; }), b = kit(g, BALL, 14, (i) => (i % 3 ? C.ivory : C.teal));
    return (t, e) => { d.forEach((m, i) => { m.position.y = (i - 1.5) * (0.56 + e * 0.2) - 0.25 + Math.sin(t * 1.6 + i * 0.8) * 0.05; m.scale.setScalar(1.25); m.scale.y = 1; }); for (let i = 0; i < 14; i++) { const p = mod(t * 0.28 + i / 14, 1), a = i * 2.4 + t * 0.4; b.put(i, Math.cos(a) * 1.05 * (1 - p * 0.75), 2.6 - p * 1.75 + e * 0.3, Math.sin(a) * 1.05 * (1 - p * 0.75), 0.2 * Math.min(1, p * 6, (1 - p) * 7)); } };
  },
  gears(g) {
    const a = new T.Mesh(gearGeo(16, 1.28, 0.42), mat({ color: C.ivory })), b = new T.Mesh(gearGeo(10, 0.8, 0.42), mat({ color: C.night })), c = new T.Mesh(gearGeo(10, 0.8, 0.42), mat({ color: C.sand })); g.add(a, b, c);
    const A = [0.62, -0.72]; a.position.set(-0.7, 0, 0); [b, c].forEach((m, i) => m.position.set(-0.7 + Math.cos(A[i]) * 2.1, Math.sin(A[i]) * 2.1, 0)); g.userData.tilt = [-0.25, 0.35];
    return (t) => { const r = t * 0.5; a.rotation.z = r; [b, c].forEach((m, i) => (m.rotation.z = A[i] + Math.PI + Math.PI / 10 - (r - A[i]) * 1.6)); };
  },
  brain(g) {
    const ico = new T.IcosahedronGeometry(1.55, 0).attributes.position, v = []; for (let i = 0; i < ico.count; i++) { const p = new T.Vector3().fromBufferAttribute(ico, i); if (!v.some((q) => q.distanceTo(p) < 0.01)) v.push(p); }
    const pairs = []; v.forEach((a, i) => { v.forEach((b, j) => j > i && a.distanceTo(b) < 1.7 && pairs.push([a, b])); pairs.push([a, new T.Vector3()]); }); pairs.forEach(([a, b]) => rod(g, a, b, 0.045, C.night));
    const n = kit(g, BALL, 13, (i) => (i == 12 ? C.coral : i % 2 ? C.night : C.ivory)), s = kit(g, BALL, 16, C.sand);
    return (t, e) => { g.children[0].parent.userData.spin = t * 0.35; v.forEach((p, i) => n.put(i, p.x, p.y, p.z, 0.46 + 0.12 * Math.sin(t * 2.4 + i * 1.9))); n.put(12, 0, 0, 0, 0.95 + 0.07 * Math.sin(t * 3)); for (let i = 0; i < 16; i++) { const q = pairs[(i * 5 + Math.floor(t * 0.7 + i * 0.13)) % pairs.length], f = mod(t * 0.7 + i * 0.13, 1); V.copy(q[0]).lerp(q[1], f); s.put(i, V.x, V.y, V.z, 0.15 + e * 0.08); } };
  },
  // Projects
  twin(g, s) {
    // Below, the plant. Above, its replica in light. Both run on the same clock; data climbs between them.
    const w = new T.Group(); g.add(w); g.userData.tilt = [0.3, 0.42];
    const plant = (y, holo) => {
      const p = new T.Group(); p.position.y = y; w.add(p);
      const M = (c) => holo ? new T.MeshBasicMaterial({ color: holo, wireframe: true, transparent: true, opacity: 0.5 }) : mat({ color: c });
      const add = (geo, c, x, Y, z, sx = 1, sy = sx, sz = sx, to = p) => { const m = new T.Mesh(geo, M(c)); m.position.set(x, Y, z); m.scale.set(sx, sy, sz); to.add(m); return m; };
      const cyl = new T.CylinderGeometry(0.5, 0.5, 1, 18), cube = new T.BoxGeometry(1, 1, 1, 1, 1, 1), dome = new T.SphereGeometry(0.5, 14, 8);
      const floor = new T.Mesh(cube, holo ? new T.MeshBasicMaterial({ color: holo, transparent: true, opacity: 0.13, depthWrite: false }) : mat({ color: 0x3a2f8f })); floor.scale.set(8.2, 0.12, 3.1); p.add(floor);
      if (holo) { const e = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(8.2, 0.12, 3.1)), new T.LineBasicMaterial({ color: holo })); p.add(e); }
      [-3.35, -2.3].forEach((x, i) => { add(cyl, i ? C.sand : C.ivory, x, 0.6, -0.65, 0.85, 1.05, 0.85); add(dome, i ? C.sand : C.ivory, x, 1.12, -0.65, 0.85, 0.4, 0.85); });
      add(cube, C.ivory, -0.7, 0.32, 0.6, 4.3, 0.16, 0.66); [-2.5, -0.7, 1.1].forEach((x) => add(cube, C.violet, x, 0.15, 0.6, 0.14, 0.24, 0.5));
      add(cube, C.mint, 3.3, 0.62, -0.85, 0.75, 1.1, 0.6);
      add(cyl, C.violet, 0, 0.2, -0.6, 0.62, 0.3, 0.62); const base = new T.Group(); base.position.set(0, 0.35, -0.6); p.add(base); const a1 = new T.Group(); base.add(a1); add(cube, C.coral, 0, 0.42, 0, 0.2, 0.9, 0.24, a1); const a2 = new T.Group(); a2.position.y = 0.86; a1.add(a2); add(dome, C.ivory, 0, 0, 0, 0.32, 0.32, 0.32, a2); add(cube, C.coral, 0, 0.4, 0, 0.16, 0.8, 0.18, a2); add(cube, C.ivory, 0, 0.84, 0, 0.34, 0.1, 0.2, a2);
      const crates = [...Array(5)].map(() => add(cube, C.coral, 0, 0.58, 0.6, 0.36)); const man = new T.Group(); p.add(man); add(new T.CapsuleGeometry(0.17, 0.42, 4, 12), C.sand, 0, 0.46, 0, 1, 1, 1, man); add(dome, C.ivory, 0, 0.98, 0, 0.3, 0.3, 0.3, man);
      const legs = [-1, 1].map((k) => add(cube, C.sand, k * 0.08, 0.18, 0, 0.1, 0.24, 0.1, man));
      return (t) => { crates.forEach((c, i) => { const q = mod(t * 0.13 + i / 5, 1); c.position.x = -2.75 + q * 4.1; c.scale.setScalar(0.36 * Math.min(1, q * 12, (1 - q) * 12) + 0.001); }); base.rotation.y = Math.sin(t * 0.8) * 1.1; a1.rotation.z = 0.25 + Math.sin(t * 1.1) * 0.22; a2.rotation.z = 1.15 + Math.sin(t * 1.1 + 1) * 0.4; const x = 2.35 + Math.sin(t * 0.45) * 1.15; man.position.set(x, Math.abs(Math.sin(t * 5)) * 0.03, 0.85); man.rotation.y = Math.cos(t * 0.45) > 0 ? 1.57 : -1.57; legs.forEach((l, i) => (l.position.z = Math.sin(t * 5 + i * Math.PI) * 0.1)); return man.position; };
    };
    const real = plant(-1.75), twin = plant(0.5, C.mint), cage = (y) => { const c = new T.Group(); c.position.y = y; w.add(c); const h = 1.3, a = 0.42, z = 0.34; [-1, 1].forEach((i) => [-1, 1].forEach((k) => { rod(c, new T.Vector3(i * a, 0, k * z), new T.Vector3(i * a, h, k * z), 0.045, C.coral); rod(c, new T.Vector3(-a, i > 0 ? h : 0, k * z), new T.Vector3(a, i > 0 ? h : 0, k * z), 0.045, C.coral); rod(c, new T.Vector3(k * a, i > 0 ? h : 0, -z), new T.Vector3(k * a, i > 0 ? h : 0, z), 0.045, C.coral); })); return c; };
    const cages = [cage(-1.66), cage(0.59)], src = [[-2.85, -0.65, C.sand], [0, -0.6, C.coral], [3.3, -0.85, C.violet]], n = 9, d = kit(w, BALL, n * 3, (i) => src[(i / n) | 0][2], new T.MeshBasicMaterial());
    return (t, e) => { w.scale.setScalar(s.asp < 1.6 ? 0.66 : 0.82); w.position.y = 0.12; const p = real(t); twin(t); cages.forEach((c) => { c.position.x = p.x; c.position.z = p.z; c.scale.setScalar(1 + Math.sin(t * 4) * 0.025); }); for (let i = 0; i < n * 3; i++) { const S = src[(i / n) | 0], q = mod(t * 0.32 + (i % n) / n, 1), a = i * 2.4 + t; d.put(i, S[0] + Math.cos(a) * 0.16, -0.7 + q * 1.3, S[1] + Math.sin(a) * 0.16, (0.13 + e * 0.05) * Math.min(1, q * 6, (1 - q) * 6)); } };
  },
  lake(g) {
    const n = 72, k = kit(g, BOX, n), s = [...Array(n)].map(() => [R(), R(), R()]); g.userData.tilt = [0.38, 0.5];
    return (t, e) => { for (let i = 0; i < n; i++) { const p = mod(t * 0.09 + i / n, 1), f = ease((p - 0.08) / 0.4), y = i % 3, x = ((i / 3) | 0) % 6, z = (i / 18) | 0, q = s[i]; k.put(i, lerp(-3.6 + q[0] * 1.6, 0.1 + x * 0.44, f), lerp((q[1] - 0.5) * 3.6, (y - 1) * 0.82, f) + Math.sin(f * Math.PI) * 0.9, lerp((q[2] - 0.5) * 3, (z - 1.5) * 0.44, f), 0.37 * Math.min(1, p * 12, (1 - p) * 12) * (1 + e * 0.08), undefined, undefined, (1 - f) * q[0] * 6, (1 - f) * q[1] * 6); k.tint(i, 0x6fa39b, [C.coral, C.ivory, C.sand][y], f || 0.001); } };
  },
  tick(g) {
    const n = 64, k = kit(g, BALL, n), c = [C.night, C.coral, C.ivory, C.teal], tray = kit(g, BOX, 4, (i) => c[i]), s = [...Array(n)].map(() => [R(), R()]); g.userData.tilt = [0.42, 0.3];
    return (t) => { for (let i = 0; i < 4; i++) tray.put(i, 2.25, -0.55, (i - 1.5) * 1.12, 1.5, 0.16, 0.86); for (let i = 0; i < n; i++) { const p = mod(t * 0.13 + i / n, 1), f = ease((p - 0.3) / 0.35), cl = (i * 7) % 4; k.put(i, -3.6 + p * 6.4, 0.05 + Math.abs(Math.sin(p * 15 + s[i][0] * 6)) * 0.75 * (1 - p), lerp((s[i][0] - 0.5) * 1.5, (cl - 1.5) * 1.12 + (s[i][1] - 0.5) * 0.4, f), 0.34 * Math.min(1, p * 14, (1 - p) * 14)); k.tint(i, 0xb58a3c, c[cl], f || 0.001); } };
  },
  leaf(g) {
    rod(g, new T.Vector3(0, -1.8, 0), new T.Vector3(0, 1.3, 0), 0.13, C.teal); const L = [...Array(9)].map((_, i) => { const h = new T.Group(), m = new T.Mesh(BALL, mat({ color: i == 5 ? C.coral : i % 2 ? C.teal : C.night })); m.scale.set(1.5, 0.13, 0.66); m.position.x = 0.78; h.add(m); h.position.y = -1.25 + i * 0.3; h.rotation.y = i * 2.4; g.add(h); return h; });
    const f = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1.75, 0.75, 1.2)), new T.LineBasicMaterial({ color: 0x12302f })); const bars = new T.Group(); g.add(bars); [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([y, z]) => rod(bars, new T.Vector3(-0.9, y * 0.4, z * 0.6), new T.Vector3(0.9, y * 0.4, z * 0.6), 0.06, C.coral)); [-1, 1].forEach((x) => { [-1, 1].forEach((y) => rod(bars, new T.Vector3(x * 0.9, y * 0.4, -0.6), new T.Vector3(x * 0.9, y * 0.4, 0.6), 0.06, C.coral)); [-1, 1].forEach((z) => rod(bars, new T.Vector3(x * 0.9, -0.4, z * 0.6), new T.Vector3(x * 0.9, 0.4, z * 0.6), 0.06, C.coral)); });
    return (t, e) => { g.userData.spin = t * 0.3; L.forEach((h, i) => (h.rotation.z = 0.32 + Math.sin(t * 1.5 + i) * (0.07 + e * 0.08))); const j = [2, 7, 5, 5][Math.floor(t * 0.5) % 4], h = L[j], f = Math.min(1, 0.1 + mod(t * 0.5, 1) * 0.3); const a = h.rotation.y; V.set(Math.cos(a) * 0.76, h.position.y + 0.26, -Math.sin(a) * 0.76); bars.position.lerp(V, f); bars.rotation.y += Math.atan2(Math.sin(a - bars.rotation.y), Math.cos(a - bars.rotation.y)) * f; bars.rotation.z = 0.32; };
  },
  stock(g) {
    const n = 11, k = kit(g, BOX, n), ball = kit(g, BALL, 1, C.mint); g.userData.tilt = [0.3, 0.42];
    return (t) => { let top = 0; for (let i = 0; i < n; i++) { const u = i + Math.floor(t * 1.2), fr = mod(t * 1.2, 1), h = 0.35 + (1 - mod(u, 5) / 5) * 2.3, x = (i - n / 2 + 0.5 - fr) * 0.58, s = i == 0 ? 1 - fr : i == n - 1 ? fr : 1; k.put(i, x, -1.4 + (h * s) / 2, 0, 0.46, h * s, 0.9); k.tint(i, mod(u, 5) == 4 ? C.coral : mod(u, 5) == 0 ? C.mint : C.sand); if (i == 5) top = lerp(h, 0.35 + (1 - mod(u + 1, 5) / 5) * 2.3, ease(fr)); } ball.put(0, 0, -1.4 + top + 0.3 + Math.abs(Math.sin(t * 1.2 * Math.PI)) * 0.55, 0, 0.5); };
  },
  fifo(g) {
    const n = 36, k = kit(g, BOX, n), belt = kit(g, BOX, 4, C.teal); g.userData.tilt = [0.42, 0.45];
    return (t, e) => { for (let r = 0; r < 4; r++) belt.put(r, -0.5, -0.42, (r - 1.5) * 0.95, 5.6, 0.14, 0.7); for (let i = 0; i < n; i++) { const r = i % 4, p = mod(((i / 4) | 0) / 9 + t * (0.05 + r * 0.012), 1), x = -3.3 + p * 7, d = Math.max(0, x - 2.35); k.put(i, x - d * 0.35, -d * d * 1.9, (r - 1.5) * 0.95, 0.5 * Math.min(1, p * 14, (1 - p) * 14), undefined, undefined, -d * 1.6); k.tint(i, C.ivory, C.coral, ease((x - 1.2) / 0.9) || 0.001); } };
  },
  wave(g) {
    const a = 25, b = 11, k = kit(g, BALL, a * b); g.userData.tilt = [0.55, 0.2];
    return (t, e, px) => { const s = mod(t * 0.35, 1.5) * 6 - 4; for (let i = 0; i < a * b; i++) { const x = (i % a) - 12, z = ((i / a) | 0) - 5, X = x * 0.27, Z = z * 0.33, w = Math.sin(X * 2.4 + t * 2) * 0.16 + Math.sin(X * 5 - t * 1.4 + Z) * 0.06, q = Math.exp(-((X - s) ** 2) * 9 - Z * Z * 1.6); k.put(i, X, w + q * 1.35 * Math.cos((X - s) * 9), Z, 0.19 + q * 0.13); k.tint(i, C.night, C.coral, clamp(q * 2) || 0.001); } };
  },
  iot(g) {
    const n = 8, dev = kit(g, BOX, n, (i) => (i % 2 ? C.night : C.ivory)), s = kit(g, BALL, 32, C.coral), hub = kit(g, BALL, 5, C.ivory); g.userData.tilt = [0.5, 0.2];
    const cl = [[0, 0.95, 0, 1.15], [-0.62, 0.8, 0.05, 0.8], [0.62, 0.8, 0, 0.85], [0.25, 0.8, 0.4, 0.75], [-0.25, 0.8, -0.35, 0.8]];
    return (t, e) => { g.userData.spin = t * 0.22; cl.forEach((c, i) => hub.put(i, c[0], c[1] + 0.35 + Math.sin(t * 1.4) * 0.07, c[2], c[3])); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; dev.put(i, Math.cos(a) * 2.25, -0.95 + Math.max(0, Math.sin(t * 2 + i * 2.1)) * 0.12, Math.sin(a) * 2.25, 0.62, 0.3, 0.62, 0, -a); for (let j = 0; j < 4; j++) { const p = mod(t * 0.4 + j / 4 + i * 0.17, 1), q = 1 - p; s.put(i * 4 + j, Math.cos(a) * 2.25 * q, -0.75 + p * 1.7 + Math.sin(p * Math.PI) * 0.5, Math.sin(a) * 2.25 * q, 0.16 * Math.min(1, p * 8, q * 5)); } } };
  },
  qual(g) {
    const a = 9, b = 7, k = kit(g, BOX, a * b); g.userData.tilt = [0.62, 0.5];
    return (t) => { for (let i = 0; i < a * b; i++) { const x = (i % a) - 4, z = ((i / a) | 0) - 3, h = mod(Math.sin(i * 12.9898) * 43758.5, 1), bad = h > 0.82, p = mod(t * 0.22 + h * 7, 1), up = bad ? Math.sin(clamp((p - 0.35) / 0.4) * Math.PI) : 0, fix = bad ? 1 - clamp((p - 0.5) * 6) + clamp((p - 0.96) * 25) : 0; k.put(i, x * 0.54, up * 1.1 + Math.sin(t * 1.5 + x * 0.6 + z * 0.5) * 0.06, z * 0.54, 0.45, 0.45, 0.45, 0, up * Math.PI); k.tint(i, C.teal, C.coral, fix || 0.001); } };
  },
  rlhf(g) {
    const n = 70, k = kit(g, BALL, n), core = kit(g, BALL, 1, C.coral), rings = [2.3, 1.55, 0.85].map((r, i) => { const m = new T.Mesh(new T.TorusGeometry(r, 0.055, 10, 64), mat({ color: C.teal })); m.rotation.x = Math.PI / 2; m.position.y = 0.85 - i * 0.75; g.add(m); return m; }); g.userData.tilt = [0.45, 0];
    return (t) => { for (let i = 0; i < n; i++) { const p = mod(t * 0.07 + i / n, 1), q = 2.3 * (1 - p) + 0.12, a = p * 19 + (i % 3) * 2.1, w = Math.sin(i * 91.7) * 0.28 * (1 - p); k.put(i, Math.cos(a) * (q + w), 0.95 - p * 2.2 + w * 0.7, Math.sin(a) * (q + w), 0.2 * Math.min(1, p * 12)); k.tint(i, C.ivory, C.sand, p || 0.001); } core.put(0, 0, -1.4, 0, 0.75 + Math.sin(t * 4) * 0.05); };
  },
  // Contact: a pile of pieces to toss around
  pit(g, s) {
    const n = 44, k = kit(g, BALL, n, (i) => [C.violet, C.sand, C.mint, C.ivory][i % 4]), q = kit(g, BOX, n, (i) => [C.violet, C.sand, C.mint, C.ivory][i % 4]);
    const b = [...Array(n)].map((_, i) => ({ x: (R() - 0.5) * 3, y: 3 + i * 0.32, u: 0, v: 0, a: R() * 6, w: 0, r: 0.24 + R() * 0.24, z: (R() - 0.5) * 0.5 })); s.flat = true; let last = [0, 0];
    return (t, e, px, py, dt) => { const H = (s.vh / 2) * 0.93, Wd = (s.vh / 2) * s.asp * 0.93, X = px * Wd, Y = py * H, mx = clamp((X - last[0]) / (dt || 0.016), -14, 14), my = clamp((Y - last[1]) / (dt || 0.016), -14, 14); last = [X, Y];
      for (let it = 0, N = dt ? 2 : 0; it < N; it++) { const h = Math.min(dt, 0.033) / N; b.forEach((o) => { o.v -= 11 * h; if (e > 0.05) { const dx = o.x - X, dy = o.y - Y, d = Math.hypot(dx, dy); if (d < o.r + 0.75) { const f = (o.r + 0.75 - d) * 60 * h; o.u += (dx / (d + 0.01)) * f + mx * 0.12; o.v += (dy / (d + 0.01)) * f + my * 0.12; } } if (s.kick > 0.95) { o.v += 5 + 4 * R(); o.u += (R() - 0.5) * 7; } o.x += o.u * h; o.y += o.v * h; o.a += o.w * h; });
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const A = b[i], B = b[j], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 0.01, m = A.r + B.r; if (d < m) { const nx = dx / d, ny = dy / d, f = (m - d) / 2, rv = (B.u - A.u) * nx + (B.v - A.v) * ny; A.x -= nx * f; A.y -= ny * f; B.x += nx * f; B.y += ny * f; if (rv < 0) { A.u += nx * rv * 0.62; A.v += ny * rv * 0.62; B.u -= nx * rv * 0.62; B.v -= ny * rv * 0.62; } } }
        b.forEach((o) => { if (o.y < -H + o.r) { o.y = -H + o.r; if (o.v < 0) o.v *= -0.38; o.u *= 0.97; o.w = -o.u / o.r; } if (Math.abs(o.x) > Wd - o.r) { o.x = Math.sign(o.x) * (Wd - o.r); o.u *= -0.5; } if (o.y > H + 14) o.v = 0; }); }
      b.forEach((o, i) => { const d = o.r * 2, c = i % 3 == 0; k.put(i, o.x, o.y, o.z, c ? 0 : d); q.put(i, o.x, o.y, o.z, c ? d * 0.86 : 0, undefined, undefined, o.a); }); };
  },
};

function minis() {
  const r = new T.WebGLRenderer({ alpha: true, antialias: true }), src = r.domElement, env = new T.Scene(); r.setPixelRatio(1); r.setScissorTest(true); studio(r, env);
  let mw = 0, mh = 0; const list = [...document.querySelectorAll('canvas[data-s]')].map((el, i) => {
    const scene = new T.Scene(), g = new T.Group(), cam = new T.PerspectiveCamera(30, 1, 0.1, 50), s = { el, g, scene, cam, t: 3 + i * 1.7, e: 0, on: 0, px: 0, py: 0, sx: 0, sy: 0, kick: 0, i, asp: 1, vh: 5 };
    scene.environment = env.environment; scene.environmentIntensity = 0.85; const l = new T.DirectionalLight(0xffffff, 1.7); l.position.set(-3, 6, 5); scene.add(l, g);
    s.frame = S[el.dataset.s](g, s); s.far = +(el.dataset.far || 11.5); const T0 = g.userData.tilt || [0.3, 0.4];
    s.size = () => { const w = el.clientWidth, h = el.clientHeight; if (!w) return; const q = Math.min(devicePixelRatio || 1, 2); el.width = Math.round(w * q); el.height = Math.round(h * q); s.asp = w / h; cam.aspect = s.asp; const fit = s.flat ? 12 : s.far * Math.max(1, 1.28 / s.asp); cam.position.z = fit; cam.updateProjectionMatrix(); s.vh = 2 * fit * Math.tan((15 * Math.PI) / 180); if (el.width > mw || el.height > mh) { mw = Math.max(mw, el.width); mh = Math.max(mh, el.height); r.setSize(mw, mh, false); } wake(); };
    const area = el.closest('.live') || el, at = (e) => { const b = el.getBoundingClientRect(); s.px = clamp(((e.clientX - b.left) / b.width) * 2 - 1, -1.5, 1.5); s.py = clamp(1 - ((e.clientY - b.top) / b.height) * 2, -1.5, 1.5); wake(); };
    area.addEventListener('pointermove', (e) => { at(e); s.on = 1; }); area.addEventListener('pointerleave', () => { s.on = 0; if (!s.flat) s.px = s.py = 0; wake(); }); el.addEventListener('pointerdown', (e) => { at(e); s.on = 1; s.kick = 1; }); area.addEventListener('pointercancel', () => (s.on = 0));
    s.step = (dt) => { s.e = lerp(s.e, s.on, Math.min(1, dt * 5)); s.t += dt * (s.flat ? 1 : 1 + s.e * 0.9 + s.kick * 5); s.sx = lerp(s.sx, s.px, dt ? Math.min(1, dt * 6) : 1); s.sy = lerp(s.sy, s.py, dt ? Math.min(1, dt * 6) : 1); s.frame(s.t, s.e, s.px, s.py, dt); s.kick *= Math.exp(-dt * 2.4); if (s.kick < 0.96 && s.flat) s.kick = Math.min(s.kick, 0.9);
      if (!s.flat) { g.rotation.set(T0[0] - s.sy * 0.35, T0[1] + (g.userData.spin || 0) + s.sx * 0.6, 0); g.scale.setScalar(1 + s.e * 0.05 + s.kick * 0.06); } };
    s.draw = () => { const w = el.width, h = el.height, c = (s.c ||= el.getContext('2d')); r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.render(scene, cam); c.clearRect(0, 0, w, h); c.drawImage(src, 0, mh - h, w, h, 0, 0, w, h); };
    new ResizeObserver(s.size).observe(el); s.size(); return s;
  }); return list;
}

// ---------- One clock for everything ----------
try {
  const all = [hero(), ...minis()], io = new IntersectionObserver((es) => { es.forEach((e) => (all.find((s) => s.el == e.target).seen = e.isIntersecting)); wake(); }, { rootMargin: '60px' });
  all.forEach((s) => { s.acc = 0; io.observe(s.el); }); document.documentElement.classList.add('gl');
  let last = 0, n = 0;
  const loop = (now) => {
    requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; n++;
    if (!run && dirty <= 0) return; dirty--;
    all.forEach((s, i) => { if (!s.seen) return; s.acc += dt; const every = i && !s.flat ? 2 : 1; if (run && (n + i) % every) return; s.step(run ? Math.min(0.05, s.acc) : 0, !run); s.acc = 0; s.draw(); });
  };
  requestAnimationFrame(loop);
  const icon = () => { $('pause').classList.toggle('off', !run); $('pause').setAttribute('aria-label', run ? 'Pause motion' : 'Play motion'); document.documentElement.classList.toggle('calm', !run); }; icon();
  $('pause').onclick = () => { run = !run; icon(); wake(); };
} catch (e) { console.error(e); document.documentElement.classList.add('nogl'); }

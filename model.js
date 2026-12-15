"use strict";
const T = THREE,
  $ = (id) => document.getElementById(id),
  V = (...a) => new T.Vector3(...a),
  pi = Math.PI,
  { sin, cos, atan2 } = Math;
let renderer;
try {
  renderer = new T.WebGLRenderer({ canvas: $("sea"), antialias: true });
} catch (e) {
  $("err").textContent =
    "WebGL unavailable. Enable graphics acceleration and restart Chrome or Edge.";
  throw e;
}
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(46, 1, 0.04, 380);
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.35));
  renderer.setSize(innerWidth, innerHeight);
}
onresize = resize;
resize();
scene.background = new T.Color(0x167f99);
scene.fog = new T.FogExp2(0x117d96, 0.042);
scene.add(new T.HemisphereLight(0xe8ffff, 0x96b6ce, 2));
let sun = new T.DirectionalLight(0xffffef, 2.4);
sun.position.set(7, 14, 6);
scene.add(sun);
function put(p, m, x = 0, y = 0, z = 0) {
  p.add(m);
  m.position.set(x, y, z);
  return m;
}
const group = (p, ...a) => put(p, new T.Group(), ...a),
  mat = (color, metalness = 0.12, roughness = 0.43) =>
    new T.MeshStandardMaterial({ color, metalness, roughness }),
  lit = (color) => new T.MeshBasicMaterial({ color }),
  mesh = (p, g, m, ...a) => put(p, new T.Mesh(g, m), ...a);
const sphere = new T.SphereGeometry(1, 24, 14),
  cube = new T.BoxGeometry(),
  cyl = new T.CylinderGeometry(1, 1, 1, 36);
function shape(g) {
  return (p, m, x, y, z, a, b, c) => {
    let o = mesh(p, g, m, x, y, z);
    o.scale.set(a, b, c);
    return o;
  };
}
const egg = shape(sphere),
  box = shape(cube),
  disk = shape(cyl),
  white = mat(0xf6f6f0),
  steel = mat(0x8195a5, 0.55),
  black = mat(0x152635),
  blue = mat(0x102857, 0.3),
  orange = mat(0xff8422),
  led = lit(0x52ffeb);
function label(p, str, x, y, z, w, h, angle = 0) {
  let c = document.createElement("canvas");
  c.width = 768;
  c.height = 128;
  let ctx = c.getContext("2d");
  ctx.fillStyle = "#082434";
  ctx.font = "900 90px Arial";
  ctx.textAlign = "center";
  ctx.fillText(str, 384, 98, 740);
  mesh(
    p,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true }),
    x,
    y,
    z,
  ).rotation.y = angle;
}
// Longitudinal axis +Z. Each hinge has its own local origin.
const root = group(scene),
  body = group(root),
  head = group(body, 0, 0.03, 1.45),
  fins = [];
egg(body, steel, 0, -0.22, 0, 1.49, 0.69, 1.78);
egg(body, white, 0, 0, 0, 1.58, 0.72, 1.92);
egg(body, orange, 0, 0.12, 0, 1.59, 0.51, 1.93);
egg(body, white, 0, 0.22, 0, 1.59, 0.51, 1.94);
egg(body, blue, 0, 0.28, 0, 1.46, 0.93, 1.76);
// Project solar-cell edges onto the dome.
function dome(x, z) {
  return V(
    x,
    0.28 + 0.94 * Math.sqrt(Math.max(0, 1 - (x / 1.46) ** 2 - (z / 1.76) ** 2)),
    z,
  );
}
const lines = [];
for (let i = -4; i <= 4; i++)
  for (let j = -4; j <= 4; j++) {
    let x = i * 0.45,
      z = (j + (i % 2) * 0.5) * 0.52;
    for (let k = 0; k < 6; k++)
      for (let n = 0; n < 6; n++) {
        let a = (k * pi) / 3,
          b = a + pi / 3,
          point = (t) =>
            dome(
              x + 0.3 * (cos(a) * (1 - t) + cos(b) * t),
              z + 0.3 * (sin(a) * (1 - t) + sin(b) * t),
            );
        let u = point(n / 6),
          v = point((n + 1) / 6);
        if (Math.min(u.y, v.y) > 0.58) lines.push(u, v);
      }
  }
body.add(
  new T.LineSegments(
    new T.BufferGeometry().setFromPoints(lines),
    new T.LineBasicMaterial({ color: 0x99bdda }),
  ),
);
for (let j = 0; j < 2; j++) {
  let ring = mesh(
    body,
    new T.TorusGeometry(1, 0.018, 8, 96),
    j ? steel : white,
    0,
    0.59 + j * 0.025,
    0,
  );
  ring.rotation.x = pi / 2;
  ring.scale.set(1.39, 1.68, 1);
}
egg(head, black, 0, 0, 0.27, 0.45, 0.39, 0.68);
egg(head, white, 0, 0.12, 0.77, 0.59, 0.52, 0.67);
egg(head, steel, 0, -0.05, 1.12, 0.44, 0.26, 0.4);
egg(head, black, 0, -0.18, 1.1, 0.4, 0.075, 0.36);
box(body, white, 0, -0.36, 1.65, 1.12, 0.48, 0.43);
box(body, black, 0, -0.41, 1.88, 1, 0.3, 0.04);
for (let i = -5; i <= 5; i++)
  box(body, steel, i * 0.088, -0.41, 1.91, 0.017, 0.29, 0.02);
box(body, steel, 0, -0.41, 1.91, 1, 0.02, 0.02);
label(body, "INTAKE & FILTRATION", 0, -0.194, 1.88, 0.84, 0.12);
for (let s of [-1, 1]) {
  label(body, "KURA TITAN", 1.605 * s, 0.24, 0, 1.16, 0.2, (s * pi) / 2);
  box(body, led, 1.594 * s, 0.13, 0, 0.025, 0.04, 0.66);
  let eye = group(head, 0.355 * s, 0.21, 1.18);
  eye.rotation.y = s * 0.56;
  for (let [m, r, z] of [
    [black, 0.201, 0],
    [steel, 0.154, 0.086],
    [led, 0.122, 0.14],
    [black, 0.068, 0.18],
    [led, 0.031, 0.212],
  ])
    egg(eye, m, 0, 0, z, r, r, r * 0.61);
  for (let front of [true, false]) {
    let joint = group(
      body,
      s * (front ? 1.23 : 0.97),
      -0.17,
      front ? 0.91 : -1.21,
    );
    let pivot = group(joint);
    fins.push({ pivot, front, s });
    for (let [m, x, r, h] of [
      [black, 0, 0.34, 0.41],
      [steel, 0.23, 0.31, 0.18],
      [led, 0.33, 0.274, 0.032],
      [black, 0.4, 0.25, 0.13],
    ])
      disk(joint, m, s * x, 0, 0, r, h, r).rotation.z = pi / 2;
    let blade = group(pivot, s * 0.38);
    blade.rotation.y = s * (front ? -0.38 : 0.78);
    blade.scale.set(s * (front ? 1 : 0.65), 1, front ? 1 : 0.73);
    // Airfoil sections taper towards the outer tip.
    let pts = [],
      faces = [];
    for (let i = 0; i <= 24; i++) {
      let t = i / 24,
        r = Math.pow(sin(pi * (0.09 + 0.909 * t)), 0.72);
      for (let k = 0; k < 20; k++) {
        let a = (k * pi) / 10;
        pts.push(
          t * 2.13,
          -0.14 * t * t + 0.145 * r * cos(a),
          0.43 * r * sin(a) + 0.34 * t * t,
        );
        let l = i * 20 + k,
          n = i * 20 + ((k + 1) % 20);
        if (i < 24) faces.push(l, n, l + 20, n, n + 20, l + 20);
      }
    }
    let geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
    geo.setIndex(faces);
    geo.computeVertexNormals();
    mesh(blade, geo, white);
    egg(blade, orange, 1.68, 0.015, 0.21, 0.25, 0.02, 0.06);
    for (let t of [0.24, 0.69]) {
      let r = Math.pow(sin(pi * (0.09 + 0.909 * t)), 0.72);
      let rim = mesh(
        blade,
        new T.TorusGeometry(1, 0.034, 8, 36),
        steel,
        2.13 * t,
        -0.14 * t * t,
        0.34 * t * t,
      );
      rim.rotation.y = pi / 2;
      rim.scale.set(0.436 * r, 0.15 * r, 0.3);
    }
    egg(blade, steel, 0.12, 0, 0, 0.19, 0.155, 0.26);
    box(blade, led, 0.85, 0, 0.455, 0.49, 0.04, 0.04);
  }
}

let started = false,
  ctx,
  gain,
  surf,
  muted = false,
  lastPing = -2;
function sound() {
  if (ctx) {
    ctx.resume();
    return;
  }
  if (!window.AudioContext) {
    $("audio").textContent = "No audio";
    return;
  }
  ctx = new AudioContext();
  ctx.resume();
  gain = ctx.createGain();
  gain.gain.value = 0.6;
  gain.connect(ctx.destination);
  surf = ctx.createBiquadFilter();
  surf.type = "lowpass";
  surf.connect(gain);
  for (let i = 0; i < 3; i++) {
    let src = ctx.createBufferSource(),
      buf = ctx.createBuffer(1, ctx.sampleRate * 9, ctx.sampleRate),
      data = buf.getChannelData(0);
    for (let j = 0; j < data.length; j++) data[j] = Math.random() * 2 - 1;
    src.buffer = buf;
    src.loop = true;
    let f = ctx.createBiquadFilter(),
      amp = ctx.createGain(),
      pan = ctx.createStereoPanner(),
      lfo = ctx.createOscillator(),
      depth = ctx.createGain();
    f.type = "lowpass";
    f.frequency.value = [310, 1200, 5100][i];
    pan.pan.value = (i - 1) * 0.55;
    amp.gain.value = [0.81, 0.21, 0.069][i];
    depth.gain.value = amp.gain.value * 0.82;
    lfo.frequency.value = [0.11, 0.17, 0.24][i];
    lfo.connect(depth).connect(amp.gain);
    lfo.start();
    src.connect(f).connect(amp).connect(pan).connect(surf);
    src.start();
  }
  chirp(620);
}
function mixAudio() {
  if (!ctx) return;
  let now = ctx.currentTime;
  gain.gain.setTargetAtTime(muted ? 0 : paused ? 0.17 : 0.65, now, 0.15);
  surf.frequency.setTargetAtTime(camera.position.y < 0 ? 850 : 7000, now, 0.3);
}
function chirp(freq) {
  if (!ctx || muted || ctx.currentTime - lastPing < 0.22) return;
  const a = ctx.createOscillator(),
    v = ctx.createGain(),
    now = (lastPing = ctx.currentTime);
  a.frequency.value = freq;
  a.frequency.exponentialRampToValueAtTime(freq * 1.42, now + 0.08);
  v.gain.setValueAtTime(0, now);
  v.gain.linearRampToValueAtTime(0.105, now + 0.012);
  v.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
  a.connect(v).connect(gain);
  a.start();
  a.stop(now + 0.26);
}
function radar() {
  let c = $("map").getContext("2d");
  c.clearRect(0, 0, 360, 360);
  c.save();
  c.translate(180, 180);
  c.lineWidth = 1.8;
  c.strokeStyle = "#66dace50";
  for (let radius of [54, 106, 161]) {
    c.beginPath();
    c.arc(0, 0, radius, 0, pi * 2);
    c.stroke();
  }
  for (let i = 0; i < 60; i++) {
    c.rotate(pi / 30);
    c.fillStyle = i % 5 ? "#5ca49e" : "#bdfff4";
    c.fillRect(-1, -171, 2, i % 5 ? 4 : 9);
  }
  let a = t * 0.7;
  c.beginPath();
  c.moveTo(0, 0);
  c.arc(0, 0, 157, a - 0.48, a);
  c.fillStyle = "#54ffbe18";
  c.fill();
  c.fillStyle = "white";
  c.font = "bold 18px Arial";
  c.fillText("N", 174 - 180, -135);
  c.fillStyle = "#a9cad9";
  c.fillRect(-50, -92, 100, 9);
  function dot(p, color, w) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(p.x * 3.55, (p.z - 2) * 3.55, w, 0, pi * 2);
    c.fill();
  }
  items
    .filter((o) => o.where === "Sea")
    .forEach((o) => dot(o.g.position, "#ffbe51", 3.8));
  boats.forEach((b) => dot(b.g.position, "#fff", 8));
  fleet.forEach((r) => {
    if (r !== unit()) dot(r.p, r.signal ? "#ff7452" : "#65baff", 6);
  });
  let r = unit();
  c.translate(r.p.x * 3.55, (r.p.z - 2) * 3.55);
  c.rotate(-r.yaw);
  c.fillStyle = r.signal ? "#ff7751" : "#75ffcf";
  c.beginPath();
  c.moveTo(0, 15);
  c.lineTo(-10, -10);
  c.lineTo(0, -6);
  c.lineTo(10, -10);
  c.fill();
  c.restore();
}
// Branches, fans and flexible leaves share a small set of instanced geometries.
const reefClock = { value: 0 };
function garden() {
  let s = 451,
    R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let batch = [[], [], []],
    colors = [0xff5459, 0xff9742, 0xf43892, 0xec68df, 0xffce6e];
  function twig(a, b, w, col, k = 0) {
    let o = new T.Object3D(),
      d = b.clone().sub(a);
    o.position.copy(a).lerp(b, 0.5);
    o.scale.set(w, d.length(), w);
    o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    o.updateMatrix();
    batch[k].push([o.matrix, new T.Color(col)]);
  }
  for (let i = 0; i < 176; i++) {
    let a = R() * 2 * pi,
      x = i < 58 ? 22 * sin(a) : R() * 78 - 39,
      z = i < 58 ? 14 + 16 * cos(a) : R() * 42 - 4,
      y = -9.92;
    let c = colors[i % 5];
    if (i % 2) {
      for (let j = 0; j < 7; j++) {
        let p = V(x, y, z),
          u = V((R() - 0.5) * 1.6, 0.7 + R() * 0.92, (R() - 0.5) * 1.25);
        let end = p.clone().add(u);
        twig(p, end, 0.09, c);
        for (let n = 0; n < 4; n++) {
          let q = p.clone().lerp(end, 0.33 + 0.2 * n),
            h = q
              .clone()
              .add(V((R() - 0.5) * 0.64, 0.25 + R() * 0.24, (R() - 0.5) * 0.5));
          twig(q, h, 0.053, c);
          twig(h, h.clone().add(V(0.02, 0.09, 0)), 0.052, 0xffdf98);
        }
      }
    } else
      for (let j = 0; j < 10; j++) {
        let p = V(x + R() * 1.5, y + R() * 0.8, z + R() * 0.8);
        twig(p, p.clone().add(V(0.04, 0.13, 0.04)), 0.22 + R() * 0.51, c, 2);
      }
    for (let j = 0; j < 28; j++) {
      let p = V(x - 2 + R() * 2.1, -10, z + R() * 2);
      twig(
        p,
        p.clone().add(V(R() - 0.5, 0.45 + R() * 1.65, R() - 0.5)),
        0.034 + R() * 0.039,
        j % 2 ? 0x4bc777 : 0x199d86,
        1,
      );
    }
  }
  batch.forEach((arr, k) => {
    let m = new T.MeshLambertMaterial();
    if (k === 1)
      m.onBeforeCompile = (shader) => {
        shader.uniforms.wave = reefClock;
        shader.vertexShader =
          "uniform float wave;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\ntransformed.x+=3.8*pow(position.y+.5,2.)*sin(wave+instanceMatrix[3].z*.7+position.y);",
          );
      };
    let inst = new T.InstancedMesh(
      new T.CylinderGeometry(k === 1 ? 0.06 : 0.7, 1, 1, 6, k === 1 ? 4 : 1),
      m,
      arr.length,
    );
    arr.forEach(([matrix, color], i) => {
      inst.setMatrixAt(i, matrix);
      inst.setColorAt(i, color);
    });
    deep.add(inst);
  });
}
garden();
// Moving shafts of surface light
const shafts = mesh(
  deep,
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { clock: reefClock },
    vertexShader:
      "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `varying vec2 v;uniform float clock;void main(){float x=v.x-.26*v.y;float f=.48+.19*sin(x*32.+clock*.43)+.13*sin(x*57.-clock*.28)+.085*sin(110.*x)+.07*sin(x*141.+clock*.4);gl_FragColor=vec4(.34,.92,1.,f*pow(v.y,2.)*.37);}`,
  }),
);
shafts.frustumCulled = false;
shafts.renderOrder = 20;
function introFrame(time) {
  let a = 0.72 + 0.18 * sin(time * 0.24),
    portrait = camera.aspect < 1,
    d = portrait ? 8.9 / camera.aspect : Math.max(9.6, 14.4 / camera.aspect);
  camera.position.set(0, -2.15, 14 + d);
  camera.lookAt(0, -4.8, 14);
  root.position.set(
    portrait ? 0 : d * 0.17 * camera.aspect,
    -4.75 + 0.19 * sin(time),
    14,
  );
  if (portrait) {
    root.position.y += Math.min(2.8, d * 0.13);
    camera.lookAt(0, -5.8, 14);
  }
  root.rotation.y = -a;
  root.rotation.x = 0.15;
  root.rotation.z = 0.065 * sin(time * 0.9);
  fins.forEach(
    ({ pivot, s, front }) =>
      (pivot.rotation.z = s * (front ? 0.36 : 0.17) * sin(time * 1.57)),
  );
  head.rotation.y = 0.14 * sin(time * 0.68);
  seaLife.forEach((f, i) => {
    let a = time * 0.14 + i * 0.67;
    f.position.set(16 * sin(a), -5.3 + 2 * sin(i), 4 + 5 * cos(a));
    f.rotation.y = a + pi / 2;
  });
  dust.position.y = 0.6 * sin(time * 0.5);
  reefClock.value = time;
  water.material.uniforms.t.value = time;
  ripples.material.uniforms.t.value = time;
  renderer.render(scene, camera);
  if ($("launch").disabled) {
    $("launch").disabled = false;
    $("launch").textContent = "Activate Fleet    →";
  }
}
function setupWelcome() {
  $("exitReef").onclick = () => setView(0);
  sky.visible = false;
  shore.visible = false;
  scene.background.set(0x025776);
  scene.fog.color.copy(scene.background);
  scene.fog.density = 0.037;
  scene.add(root);
  function visibility(v) {
    fleet.forEach((r) => {
      r.g.visible = v;
      r.ring.visible = false;
    });
    items.forEach((o) => (o.g.visible = v));
    boats.forEach((b) => {
      b.g.visible = v;
      b.boom.visible = false;
      b.rope.visible = false;
    });
  }
  visibility(false);
  function begin(tour) {
    started = true;
    $("spawn").checked = $("initialSpawn").checked;
    document.body.classList.remove("pending");
    $("welcome").hidden = true;
    root.removeFromParent();
    shore.visible = true;
    visibility(true);
    setView(tour ? 11 : 0);
    sound();
  }
  $("launch").onclick = () => begin(false);
  $("tour").onclick = () => begin(true);
  $("audio").onclick = () => {
    muted = !muted;
    $("audio").textContent = muted ? "Sound off" : "Sound on";
    if (!muted) sound();
  };
  let resume = false;
  function guide() {
    resume = started && !paused;
    if (resume) pause(true);
    $("info").showModal();
  }
  $("help").onclick = $("guide").onclick = guide;
  $("back").onclick = () => $("info").close();
  $("info").onclose = () => {
    if (resume) pause(false);
  };
}

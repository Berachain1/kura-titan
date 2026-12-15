const views = [
  "Orbit",
  "Follow",
  "Robot POV",
  "Drone",
  "Sonar",
  "Vessel",
  "Deck",
  "Port",
  "Free",
  "Cinematic",
  "Underwater",
  "Explore Reef",
];
let view = 0,
  az = 0.72,
  el = 0.34,
  zoom = 9,
  free = V(0, 8, 25),
  lastUI = -1,
  params = new URLSearchParams(location.search);
const unit = () => fleet[selected],
  vessel = () => boats[ship],
  click = (id, f) => ($(id).onclick = f);
function option(s, i) {
  return '<option value="' + i + '">' + s + "</option>";
}
$("cam").innerHTML = views.map(option).join("");
function refresh() {
  $("unit").innerHTML = fleet.map((r, i) => option(r.id, i)).join("");
  $("unit").value = selected;
  $("vessel").innerHTML = boats.map((b, i) => option(b.id, i)).join("");
  $("vessel").value = ship;
}
function slider(id, name, min, max, step, env = false) {
  cfg[id] = clamp(Number(params.get(id) ?? cfg[id]) || min, min, max);
  let l = document.createElement("label");
  l.innerHTML =
    name +
    ' <input type=range min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    step +
    '" value="' +
    cfg[id] +
    '"><b>' +
    cfg[id] +
    "</b>";
  $(env ? "env" : "research").append(l);
  l.children[0].oninput = (e) => {
    let v = +e.target.value;
    l.lastChild.textContent = v;
    if (env) cfg[id] = v;
    params.set(id, v);
  };
}
slider("current", "Current m/s", 0, 1, 0.05, true);
slider("visibility", "Visibility m", 10, 60, 1, true);
slider("interval", "Spawn interval s", 2, 60, 1, true);
slider("robots", "Robot", 1, 8, 1);
slider("ships", "Vessel", 1, 2, 1);
slider("cap", "Slot / robot", 1, 20, 1);
slider("speed", "Swim m/s", 1, 6, 0.5);
slider("battery", "Battery Wh", 40, 200, 5);
slider("range", "Sensor m", 6, 30, 1);
slider("boatSpeed", "Vessel m/s", 2, 12, 1);
slider("exchange", "Swap time s", 3, 20, 1);
click("start", () => (location.search = params.toString()));
click("reset", () => (location.href = location.href.split("?")[0]));
function plus() {
  if (fleet.length >= 8) return;
  let r = robot(fleet.length);
  if (fleet.some((a) => Math.hypot(a.p.x - r.p.x, a.p.z - r.p.z) < 7)) {
    let freeSpot = false;
    for (let j = 0; j < 100; j++) {
      r.p.set(rand() * 72 - 36, -3, 8 + rand() * 19);
      if (fleet.every((a) => Math.hypot(a.p.x - r.p.x, a.p.z - r.p.z) > 7)) {
        freeSpot = true;
        break;
      }
    }
    if (!freeSpot) {
      r.g.removeFromParent();
      r.ring.removeFromParent();
      return recordEvent("No safe launch point");
    }
  }
  fleet.push(r);
  seedLane(r);
  refresh();
}
for (let i = 0; i < cfg.ships; i++) boats.push(newShip(i));
for (let i = 0; i < cfg.robots; i++) plus();
next = cfg.interval;
click("more", plus);
click("less", () => {
  let r = fleet.at(-1);
  if (
    fleet.length <= 1 ||
    r.bag.length ||
    r.hand ||
    r.returning ||
    r.busy ||
    r.signal
  )
    return recordEvent("Last unit must be idle with empty cargo");
  fleet.pop();
  r.g.removeFromParent();
  r.ring.removeFromParent();
  selected = 0;
  refresh();
});
function setView(i) {
  view = i;
  document.body.classList.toggle("touring", i === 11);
  $("cam").value = i;
  demo = i === 9;
  if (i === 11) {
    $("panel").hidden = true;
    lookX = lookY = 0;
  }
  if (i === 8) {
    free.copy(camera.position);
    az = pi;
    el = 0.15;
  }
}
$("cam").onchange = (e) => setView(+e.target.value);
$("unit").onchange = (e) => {
  selected = +e.target.value;
  setView(0);
};
$("vessel").onchange = (e) => {
  ship = +e.target.value;
  setView(5);
};
function pause(p) {
  paused = p;
  $("stop").textContent = p ? "▶ Resume" : "Ⅱ Pause";
}
click("stop", () => pause(!paused));
click("menu", () => ($("panel").hidden = !$("panel").hidden));
click("close", () => ($("panel").hidden = true));
function clean() {
  document.body.classList.toggle("clean");
}
click("hide", clean);
click("restore", clean);
function control(f) {
  let r = unit();
  if (r.busy || r.signal || r.hand || r.bag.length >= cfg.cap)
    return recordEvent("Wait for transfer to finish");
  r.target = null;
  r.home = r.returning = false;
  r.manual = true;
  r.charging = false;
  f(r);
}
click("manual", () => {
  if (unit().manual) unit().manual = false;
  else control(() => setView(1));
});
click("call", () => {
  let r = unit();
  if (!r.bag.length) return recordEvent("Container is empty");
  request(r);
});
click("recall", () =>
  fleet.forEach((r) => {
    r.home = true;
    request(r);
  }),
);
click("deploy", () =>
  fleet.forEach((r) => {
    r.home = false;
    r.manual = false;
    if (!r.signal && !r.busy) r.returning = false;
  }),
);
click("scan", () => {
  let r = unit();
  r.scan = t + 6;
  setView(4);
  recordEvent(
    "Objects in range · " +
      items.filter(
        (o) => o.where === "Sea" && o.g.position.distanceTo(r.p) < cfg.range,
      ).length,
  );
});
click("solar", () =>
  control((r) => {
    r.charging = true;
    r.manual = false;
  }),
);
click("home", () => {
  unit().home = true;
  request(unit());
});
click("grab", () => {
  let r = unit();
  if (
    !take(
      r,
      items.find(
        (o) => o.where === "Sea" && o.g.position.distanceTo(r.p) < 2.6,
      ),
    )
  )
    recordEvent("Move within 2.6 m of debris");
});
click("diag", () => ($("health").hidden = !$("health").hidden));
$("health").hidden = true;
click("add", () => drop(unit()));
click("dispatch", () => {
  if (queue(vessel()).length) vessel().dispatch = true;
  else recordEvent("No pending requests");
});
click("swap", () => {
  if (vessel().state === "Ready to swap") vessel().exchange = true;
  else recordEvent("Vessel has not arrived yet");
});
click("port", () => {
  let b = vessel();
  if (!b.transfer && !b.offload) {
    b.r = null;
    b.back = true;
  }
});
click("unload", () => {
  if (vessel().state === "Ready to unload") vessel().unload = true;
  else recordEvent("Vessel not ready to unload");
});
for (let [id, k] of [
  ["dive", "q"],
  ["up", "e"],
])
  click(id, () => control((r) => (r.level = k === "q" ? -7 : -0.3)));
function key(k, n) {
  if (n && (!started || $("info").open)) return;
  keys[k] = n;
  if (
    n &&
    view !== 8 &&
    "wasdqe".includes(k) &&
    k.length === 1 &&
    !unit().manual
  )
    control(() => setView(1));
}
const arrows = {
  arrowup: "w",
  arrowdown: "s",
  arrowleft: "a",
  arrowright: "d",
};
onkeydown = (e) => {
  let k = arrows[e.key.toLowerCase()] || e.key.toLowerCase();
  if (k !== e.key.toLowerCase()) e.preventDefault();
  if (started && !$("info").open && k === "h" && !e.repeat) clean();
  else key(k, 1);
};
onkeyup = (e) => key(arrows[e.key.toLowerCase()] || e.key.toLowerCase(), 0);
onblur = () => Object.keys(keys).forEach((k) => (keys[k] = 0));
for (let [k, s] of Object.entries({
  q: "↓",
  w: "▲",
  e: "↑",
  a: "◀",
  s: "▼",
  d: "▶",
})) {
  let btn = document.createElement("button");
  btn.style.width = "37px";
  btn.textContent = s;
  $("touch").append(btn);
  btn.onpointerdown = (e) => {
    btn.setPointerCapture(e.pointerId);
    key(k, 1);
  };
  btn.onlostpointercapture = () => key(k, 0);
}
let canvas = $("sea");
canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId);
canvas.onpointermove = (e) => {
  if (canvas.hasPointerCapture(e.pointerId)) {
    if (view === 11) {
      lookX -= e.movementX * 0.008;
      lookY = clamp(lookY - e.movementY * 0.008, -1.35, 1.35);
      return;
    }
    if (view !== 8) setView(0);
    az -= e.movementX * 0.01;
    el = clamp(el + e.movementY * 0.01, -0.8, 1.5);
  }
};
canvas.onwheel = (e) => (zoom = clamp(zoom + e.deltaY * 0.01, 5, 32));
function brightness() {
  return (
    [0.99, 0.64, 0.2, 0.61 + 0.39 * cos(t * 0.05)][$("day").selectedIndex] *
    (1 - 0.15 * $("weather").selectedIndex)
  );
}
function update(dt) {
  let r = unit(),
    b = vessel(),
    v = view;
  if (demo) {
    b = boats.find((a) => a.offload || a.transfer || a.r) || b;
    r =
      b.r ||
      fleet.find((a) => a.hand) ||
      fleet.find((a) => a.signal) ||
      fleet[Math.floor(t / 9) % fleet.length];
    v =
      t < 5
        ? 3
        : t < 10
          ? 7
          : b.offload
            ? 7
            : b.transfer
              ? 5
              : r.hand
                ? 0
                : b.r
                  ? 6
                  : b.back
                    ? 5
                    : t % 24 < 8
                      ? 1
                      : 0;
  }
  let p = r.p,
    a = v === 1 ? r.yaw + pi : r.yaw + (demo ? t * 0.28 : az),
    h = v === 1 ? 0.21 : el,
    d = zoom * Math.max(1, 1.14 / camera.aspect);
  camera.position
    .copy(p)
    .add(V(sin(a) * cos(h), sin(h), cos(a) * cos(h)).multiplyScalar(d));
  camera.position.y = clamp(camera.position.y, -9.2, p.y < -1 ? -0.14 : 25);
  if (!camSmooth) camSmooth = camera.position.clone();
  camSmooth.lerp(camera.position, Math.min(1, dt * 6));
  if (v === 0 || v === 1 || v === 10) camera.position.copy(camSmooth);
  else camSmooth.copy(camera.position);
  if (v === 2) {
    camera.position.copy(p).add(V(2.36 * sin(r.yaw), 0.21, 2.36 * cos(r.yaw)));
    p = camera.position.clone().add(V(sin(r.yaw), -0.14, cos(r.yaw)));
  }
  if (v === 3) {
    camera.position.set(9, 55, 65);
    p = V(0, 0, 1);
  }
  if (v === 4) {
    camera.position.copy(p).add(V(0, 23, 0.01));
  }
  if (v === 5 || v === 6) {
    camera.position
      .copy(b.g.position)
      .add(v === 5 ? V(11, 8, 12) : V(0, 3.6, -0.1));
    p = b.g.position.clone().add(V(0, 1, 4));
  }
  if (v === 7) {
    camera.position.set(15, 8, -4);
    p = V(0, 1, -24);
  }
  if (v === 8) {
    let f = V(-sin(az), 0, -cos(az)),
      s = V(cos(az), 0, -sin(az));
    free
      .addScaledVector(f, dt * 10 * ((keys.w || 0) - (keys.s || 0)))
      .addScaledVector(s, dt * 10 * ((keys.d || 0) - (keys.a || 0)));
    free.y = clamp(free.y + dt * 9 * ((keys.e || 0) - (keys.q || 0)), -9, 45);
    camera.position.copy(free);
    p = free.clone().add(f);
    p.y -= Math.tan(el);
  }
  if (v === 10) {
    camera.position.copy(p).add(V(5, -1, 6));
    camera.position.y = Math.max(-9, camera.position.y);
  }
  if (v === 11) {
    let a = t * 0.065;
    camera.position.set(
      18 * sin(a),
      -6.85 + 0.56 * sin(a * 3),
      14 + 12 * cos(a),
    );
    let yaw = a + 0.54 + lookX;
    p = camera.position
      .clone()
      .add(
        V(sin(yaw) * cos(lookY), sin(lookY), cos(yaw) * cos(lookY))
          .multiplyScalar(20),
      );
  }
  for (let item of items)
    if (item.where === "Sea") {
      let clear = camera.position.distanceTo(item.g.position) > 2;
      item.g.visible = clear;
      item.ring.visible = v !== 11 && !fleet.some((r) => r.hand === item);
    }
  camera.lookAt(p);
  let under = camera.position.y < 0,
    L = brightness();
  sky.visible = !under;
  deep.visible = under || v === 4;
  water.visible = v !== 4;
  scene.background
    .set(
      under ? 0x087991 : L < 0.36 ? 0x15264c : L < 0.67 ? 0xffae80 : 0x93dcff,
    )
    .multiplyScalar(0.42 + 0.58 * L);
  scene.fog.color.copy(scene.background);
  scene.fog.density = under ? 1.3 / cfg.visibility : 0.006;
  water.material.uniforms.light.value = L;
  water.material.uniforms.t.value = t;
  sun.intensity = L * 2.3;
  scene.children[0].intensity = 0.78 + L;
  rain.visible = $("weather").selectedIndex === 2;
  rain.position.y = -((t * 14) % 18);
  dust.position.y = sin(t) * 0.4;
  coral.position.x = 0.12 * sin(t);
  seaLife.forEach((f, i) => {
    let a = t * 0.18 + i * 0.38;
    f.position.set(
      sin(a) * (8 + (i % 11)) + (i % 3) * 12 - 15,
      -3 + sin(i) * 2.1,
      cos(a) * 9 + 14,
    );
    f.rotation.y = a + pi / 2 + 0.18 * sin(t * 7 + i);
  });
  reefClock.value = t;
  ambient();
  renderer.render(scene, camera);
}
function metrics() {
  let sea = weight(items.filter((o) => o.where === "Sea")),
    land = weight(items.filter((o) => o.where === "Port")),
    kg = weight(items),
    bot = sum("used"),
    distance = sum("meters");
  return {
    "Time (s)": t,
    "Total (kg)": kg,
    "Sea (kg)": sea,
    "Robot (kg)": fleet.reduce((a, r) => a + weight(r.bag), 0),
    "Vessel (kg)": boats.reduce(
      (a, b) => a + weight(b.boxes.flatMap((o) => o.list)),
      0,
    ),
    "Port (kg)": land,
    "kg/h": t ? (land * 3600) / t : 0,
    "Robot energy (Wh)": bot,
    "Wh/kg delivered": land ? bot / land : 0,
    "Distance (m)": distance,
    "Total wait (s)": sum("wait"),
    "Area coverage (%)": (coverage.size * 100) / 96,
    "Avoidance maneuvers": evasions,
    "Clearance violations": collisions,
  };
}
function row(a, b) {
  return "<div class=row>" + a + "<b>" + b + "</b></div>";
}
function ui() {
  let m = metrics(),
    r = unit(),
    b = vessel();
  radar();
  $("stats").innerHTML =
    "<small>" +
    r.id +
    " / " +
    Math.floor(t) +
    " s</small>" +
    row("Battery", Math.round((100 * r.energy) / cfg.battery) + "%") +
    row("Cargo", r.bag.length + " / " + cfg.cap) +
    row("Depth", (-r.p.y).toFixed(1) + " m") +
    row("Port", m["Port (kg)"].toFixed(3) + " kg");
  $("note").textContent = paused
    ? "Simulation paused"
    : t < until
      ? notice
      : demo
        ? "DEMO  /  " + vessel().state
        : r.id + "  ·  " + r.state;
  $("touch").hidden = !(r.manual || view === 8);
  $("manual").textContent = r.manual ? "Auto" : "Manual";
  if ($("panel").hidden) return;
  $("rows").innerHTML = fleet
    .map(
      (a) =>
        '<button data-id="' +
        a.i +
        '" class="' +
        (r === a ? "on" : "") +
        '">' +
        a.id +
        "  ·  " +
        a.state +
        "  /  " +
        a.bag.length +
        "  /  " +
        Math.round((a.energy / cfg.battery) * 100) +
        "%</button>",
    )
    .join("");
  $("health").textContent =
    r.meters.toFixed(1) +
    " m · " +
    r.used.toFixed(1) +
    " Wh · Wait " +
    r.wait.toFixed(1) +
    " s · " +
    weight(r.bag).toFixed(3) +
    " kg";
  $("manifest").innerHTML =
    row(b.id, b.state) +
    row(
      "Queue",
      queue(b)
        .map((a) => a.id)
        .join(" ") || "—",
    ) +
    row(
      "Container",
      b.boxes.length +
        "/2 · " +
        weight(b.boxes.flatMap((o) => o.list)).toFixed(3) +
        " kg",
    );
  $("report").innerHTML = Object.entries(m)
    .map(([a, v]) => row(a, v.toFixed(3)))
    .join("");
}
$("rows").onclick = (e) => {
  if (e.target.dataset.id != null) {
    selected = +e.target.dataset.id;
    refresh();
    setView(0);
  }
};
click("csv", () => {
  let rows = [
    ["Parameter", "Value"],
    ...Object.entries(cfg),
    ...Object.entries(metrics()),
    ["Unit", "Meter", "Wh", "Wait_s", "Cargo_kg", "Items_collected"],
    ...fleet.map((r) => [
      r.id,
      r.meters,
      r.used,
      r.wait,
      weight(r.bag),
      r.collected || 0,
    ]),
    ["ID", "Type", "kg", "Location"],
    ...items.map((o) => [o.id, source[o.k], o.kg, o.where]),
    ["Seconds", "Event"],
    ...log,
  ];
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([rows.map((r) => r.join(",")).join("\r\n")], { type: "text/csv" }),
  );
  a.download = "Titan-" + Math.floor(t) + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
});
let last = performance.now(),
  camSmooth = null,
  lookX = 0,
  lookY = 0;
function frame(now) {
  let dt = Math.max(0, Math.min(0.2, (now - last) / 1000));
  last = now;
  if (!paused && started) {
    let left = dt * +$("rate").value;
    while (left > 0) {
      let d = Math.min(0.05, left);
      tick(d);
      left -= d;
    }
  }
  if (started) update(dt);
  else introFrame(now * 0.001);
  mixAudio();
  if (started && now - lastUI > 140) {
    ui();
    lastUI = now;
  }
  requestAnimationFrame(frame);
}
setupWelcome();
ui();
requestAnimationFrame(frame);

// Simulation units include metres, seconds, kg and Wh.
const cfg = {
  robots: 5,
  ships: 1,
  cap: 15,
  battery: 95,
  speed: 3,
  range: 15,
  current: 0.25,
  visibility: 34,
  interval: 3,
  boatSpeed: 6,
  exchange: 6,
};
const fleet = [],
  boats = [],
  items = [],
  log = [],
  coverage = new Set(),
  keys = {};
let t = 0,
  next = 0,
  serial = 0,
  collisions = 0,
  selected = 0,
  ship = 0,
  paused = false,
  demo = false,
  notice = "",
  until = 0;
const source = ["PET bottle", "Can", "Plastic", "Foam"],
  mass = [0.05, 0.12, 0.025, 0.04];
const weight = (a) => a.reduce((n, o) => n + o.kg, 0),
  sum = (k) => fleet.reduce((n, r) => n + r[k], 0);
function recordEvent(s) {
  notice = s;
  until = t + 3;
  log.push([t.toFixed(2), s]);
  $("msg").textContent = s;
}
function move(o, p, d) {
  let dist = o.distanceTo(p);
  if (dist <= d) {
    o.copy(p);
    return true;
  }
  o.lerp(p, d / dist);
  return false;
}
const glass = new T.MeshStandardMaterial({
  color: 0x68ecff,
  transparent: true,
  opacity: 0.33,
  depthWrite: false,
});
function container() {
  let g = group(scene);
  box(g, glass, 0, 0, 0, 1.86, 0.78, 1.65);
  for (let y of [-0.41, 0.41]) box(g, steel, 0, y, 0, 1.94, 0.08, 1.72);
  for (let s of [-1, 1])
    for (let z of [-0.8, 0.8])
      box(g, yellow, 0.92 * s, 0, z, 0.066, 0.84, 0.066);
  return g;
}
function pack(o, g, i) {
  g.add(o.g);
  o.g.position.set(((i % 4) - 1.5) * 0.41, 0, (Math.floor(i / 4) - 0.5) * 0.66);
  o.g.rotation.set(0, 0, 0);
  o.g.scale.setScalar(0.52);
  o.ring.visible = false;
}
root.removeFromParent();
function robot(i) {
  let g = root.clone(),
    p = g.position,
    x = [-44, -22, 0, 22, 44, -33, 33, 11][i];
  scene.add(g);
  g.scale.setScalar(0.86);
  p.set(x, i % 5 >= 3 ? -0.4 : -3.5, 7 + (i % 3) * 6);
  let b = g.children[0],
    joints = fins.map(
      (f) => b.children[body.children.indexOf(f.pivot.parent)].children[0],
    );
  let color = new T.MeshBasicMaterial({
    color: new T.Color().setHSL(i * 0.119 + 0.49, 0.93, 0.58),
  });
  let beacon = egg(b, color, 0, 1.25, 0, 0.19, 0.1, 0.19),
    arms = [];
  for (let s of [-1, 1]) {
    let a = group(b, s * 0.53, -0.61, 1.35);
    arms.push(a);
    box(a, steel, 0, 0, 0.61, 0.12, 0.12, 1.22);
    box(a, orange, -s * 0.1, 0, 1.2, 0.26, 0.18, 0.24);
  }
  let cargo = container();
  b.add(cargo);
  cargo.position.set(0, -1, 0);
  let ring = mesh(scene, new T.TorusGeometry(1, 0.012, 5, 70), led);
  ring.rotation.x = pi / 2;
  label(b, "KT–0" + (i + 1), 0, 0.39, -1.88, 1, 0.23, pi);
  return {
    i,
    id: "KT-0" + (i + 1),
    x,
    p,
    g,
    b,
    joints,
    arms,
    cargo,
    beacon,
    color,
    ring,
    bag: [],
    state: "Patrol",
    energy: cfg.battery,
    used: 0,
    meters: 0,
    wait: 0,
    yaw: 0,
    pass: 1,
    manual: false,
    home: false,
    signal: false,
    charging: false,
    returning: false,
    scan: 0,
  };
}
function drop(r, type, z) {
  if (!r || items.filter((o) => o.where === "Sea").length >= 64) return;
  let g = group(scene),
    k = type ?? (r.i % 5 >= 3 ? [0, 3][Math.floor(rand() * 2)] : [1, 2][Math.floor(rand() * 2)]);
  if (k === 0) {
    disk(g, white, 0, 0, 0, 0.18, 0.78, 0.18);
    disk(g, orange, 0, 0, 0, 0.2, 0.27, 0.2);
    disk(g, blue, 0, 0.45, 0, 0.1, 0.17, 0.1);
  }
  if (k === 1) {
    disk(g, steel, 0, 0, 0, 0.23, 0.62, 0.23);
    disk(g, red, 0, 0, 0, 0.24, 0.46, 0.24);
  }
  if (k === 2) {
    box(g, aqua, 0, 0, 0, 0.53, 0.55, 0.14);
    for (let s of [-1, 1])
      mesh(g, new T.TorusGeometry(0.12, 0.03, 6, 14), aqua, s * 0.14, 0.3, 0);
  }
  if (k === 3) box(g, white, 0, 0, 0, 0.68, 0.21, 0.48);
  let ring = mesh(g, new T.TorusGeometry(0.6, 0.02, 5, 30), lit(0xffd16e));
  ring.rotation.x = pi / 2;
  let base = r.x + (rand() - 0.5) * 18,
    level = [-0.23, -4.6, -3.6, -0.08][k];
  g.position.set(base, level, z ?? 6 + rand() * 30);
  items.push({
    id: ++serial,
    k,
    g,
    ring,
    kg: mass[k],
    lane: r.i,
    base,
    level,
    where: "Sea",
  });
}
function seedLane(r) {
  for (let j = 0; j < cfg.cap + 1; j++)
    drop(r, (r.i % 5 >= 3 ? [0, 3] : [1, 2])[j % 2], 6 + rand() * 30);
}
function request(r) {
  if (r.hand || r.busy) return;
  r.returning = true;
  r.manual = false;
  r.charging = false;
  r.target = null;
}
function stepRobot(r, dt) {
  let { p, i, x } = r,
    old = p.clone(),
    goal = null,
    state = "Patrol",
    power = r.energy / cfg.battery;
  let available = items.filter(
    (o) =>
      o.where === "Sea" &&
      (r.manual || Math.abs(o.g.position.x - x) < 11) &&
      (r.manual || (i % 5 >= 3 ? o.k === 0 || o.k === 3 : o.k === 1 || o.k === 2)) &&
      !fleet.some(
        (a) =>
          a.hand === o ||
          (a !== r && a.target === o && !a.returning && !a.manual),
      ),
  );
  if (r.hand) {
    state = "Gripping";
    let o = r.hand;
    r.timer += dt;
    let point = r.g.localToWorld(V(0, -0.7, 2.65));
    if (r.timer > 0.6) point = r.g.localToWorld(V(0, -1, 0.1));
    o.g.position.lerp(point, Math.min(1, dt * 7));
    o.g.scale.setScalar(1 - r.timer * 0.25);
    if (r.timer >= 1.34) {
      o.where = r.id;
      r.bag.push(o);
      r.lastTaken = t;
      r.collected = (r.collected || 0) + 1;
      pack(o, r.cargo, r.bag.length - 1);
      r.hand = null;
      r.target = null;
      recordEvent(r.id + " · " + source[o.k] + " collected");
    }
  } else if (r.busy) state = "Swapping container";
  else if (r.signal) {
    state = "Awaiting pickup";
    r.wait += dt;
  } else if (
    r.returning ||
    r.home ||
    r.bag.length >= cfg.cap ||
    (!r.manual &&
      r.bag.length &&
      !available.length &&
      (!$("spawn").checked || t - r.lastTaken > 16))
  ) {
    r.returning = true;
    state = "Surfacing for pickup";
    goal = V(x, -0.38, 1);
    if (p.distanceTo(goal) < 0.06) {
      if (r.bag.length) {
        r.signal = true;
        r.since = t;
        recordEvent(r.id + " · Pickup requested");
      } else if (r.home) state = "Standby";
      else r.returning = false;
    }
  } else if (power < 0.18 || r.charging) {
    r.charging = true;
    state = "Solar charging";
    goal = V(p.x, -0.3, p.z);
    if (p.y > -0.4) {
      r.energy = Math.min(
        cfg.battery,
        r.energy + cfg.battery * dt * (0.03 + 0.09 * brightness()),
      );
      if (r.energy >= cfg.battery) r.charging = false;
    }
  } else if (r.manual) {
    state = "Manual";
    r.yaw += ((keys.a || 0) - (keys.d || 0)) * dt * 1.9;
    if (r.level != null) {
      p.y += clamp(r.level - p.y, -2 * dt, 2 * dt);
      if (Math.abs(p.y - r.level) < 0.01) r.level = null;
    }
    let d = ((keys.w || 0) - (keys.s || 0)) * dt * cfg.speed;
    p.add(
      V(
        d * sin(r.yaw),
        ((keys.e || 0) - (keys.q || 0)) * dt * 2,
        d * cos(r.yaw),
      ),
    );
  } else {
    if (r.target && t - (r.sinceTarget || 0) > 8) {
      r.skip = r.target;
      r.skipUntil = t + 20;
      r.target = null;
    }
    if (!available.includes(r.target)) {
      r.target = available
        .filter(
          (o) =>
            o !== r.skip || t > (r.skipUntil || 0),
        )
        .filter(
          (o) =>
            p.distanceTo(o.g.position) < Math.min(cfg.visibility, cfg.range),
        )
        .sort(
          (a, b) => p.distanceTo(a.g.position) - p.distanceTo(b.g.position),
        )[0];
      r.sinceTarget = t;
    }
    if (r.target) {
      goal = r.target.g.position;
      state = "Approaching " + source[r.target.k];
    } else {
      if (available.length) {
        let waypoint = available.reduce((a, b) =>
          p.distanceTo(a.g.position) < p.distanceTo(b.g.position) ? a : b,
        );
        goal = V(waypoint.g.position.x, -3.5, waypoint.g.position.z);
        state = "Radar survey";
      } else goal = V(r.pass > 0 ? -x : x, -3.5, r.pass > 0 ? 27 : 9);
      if (p.distanceTo(goal) < 0.2) r.pass *= -1;
    }
  }
  if (goal) {
    let d = goal.clone().sub(p),
      a = atan(d);
    if (Math.hypot(d.x, d.z) > 0.05)
      r.yaw += clamp(
        Math.atan2(sin(a - r.yaw), cos(a - r.yaw)),
        -dt * 3,
        dt * 3,
      );
    if (
      r.target &&
      goal === r.target.g.position &&
      d.length() < 1.98 &&
      Math.abs(d.y) < 0.84
    )
      take(r, r.target);
    else
      move(
        p,
        goal,
        (dt * cfg.speed * (1 - 0.04 * r.bag.length)) / (1 + 0.28 * cfg.current),
      );
  }
  p.x = clamp(p.x, -55, 55);
  p.y = clamp(p.y, -7.25, -0.23);
  p.z = clamp(p.z, 1, 40);
  if (!r.signal && !r.busy && !r.hand && avoidTraffic(r, old, dt))
    state = "Avoiding traffic";
  let dist = p.distanceTo(old);
  r.meters += dist;
  coverage.add(Math.floor((p.x + 40) / 5) + "-" + Math.floor(p.z / 5));
  let used = Math.min(r.energy, dist * 0.28 * (1 + cfg.current) + 0.013 * dt);
  if (!r.charging) {
    r.energy -= used;
    r.used += used;
  }
  r.state = state;
  r.g.rotation.y = r.yaw;
  r.b.position.y = 0.03 * sin(1.6 * t + i);
  r.b.children[0].rotation.y = 0.14 * sin(t + i);
  r.joints.forEach(
    (j, n) =>
      (j.rotation.z = fins[n].s * (n % 2 ? 0.16 : 0.34) * sin(t * 1.9 + i)),
  );
  r.arms.forEach((a, n) => {
    a.rotation.x = r.hand ? 0.15 : 3.05;
    a.rotation.y = (n ? 1 : -1) * (r.hand ? 0.29 : 0.05);
  });
  const flash = !r.signal || sin(t * 5) > 0;
  if (r.signal && flash && !r.beacon.visible) chirp(r === unit() ? 810 : 560);
  r.beacon.visible = flash;
  r.color.color.setHSL(r.signal ? 0.13 : i * 0.119 + 0.49, 0.94, 0.55);
  r.ring.visible = r.scan > t || (view === 4 && selected === i);
  r.ring.position.copy(p);
  r.ring.scale.setScalar(0.2 + (cfg.range * (t % 2)) / 2);
}
function atan(v) {
  return Math.atan2(v.x, v.z);
}
function take(r, o) {
  if (
    o &&
    !fleet.some((a) => a.hand === o) &&
    !r.hand &&
    !r.busy &&
    r.bag.length < cfg.cap &&
    r.p.distanceTo(o.g.position) < 2.6
  ) {
    r.hand = o;
    r.timer = 0;
    o.ring.visible = false;
    return true;
  }
}
function newShip(i) {
  let b = makeBoat(i);
  b.i = i;
  b.id = "MV-0" + (i + 1);
  b.base = V(i ? 6 : -6, 0, -16);
  b.g.position.copy(b.base);
  b.boxes = [];
  b.state = "Docked";
  b.empty = container();
  b.g.add(b.empty);
  b.empty.position.set(0, 1.65, 0);
  return b;
}
function queue(b) {
  return fleet
    .filter(
      (r) =>
        r.signal &&
        !r.busy &&
        !boats.some((v) => v.r === r) &&
        (boats.length === 1 || +(r.x > 0) === b.i),
    )
    .sort((a, c) => a.since - c.since);
}
function rope(b, p) {
  let top = V(p.x, 5.4, p.z);
  b.boom.visible = true;
  let origin = b.g.localToWorld(V(0, 5.35, 2)),
    offset = top.clone().sub(origin);
  b.boom.position.copy(origin).lerp(top, 0.5);
  b.boom.scale.z = offset.length();
  (b.boom.quaternion.setFromUnitVectors(V(0, 0, 1), offset.normalize()),
    (v = p.clone().sub(top)));
  b.rope.visible = true;
  b.rope.position.copy(top).lerp(p, 0.5);
  b.rope.scale.y = v.length();
  b.rope.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize());
}
function arc(o, a, b, k, h) {
  o.position.copy(a).lerp(b, k);
  o.position.y += sin(pi * k) * h;
}
function stepBoat(b, dt) {
  let p = b.g.position;
  b.rope.visible = b.boom.visible = false;
  b.fixed.visible = !(b.transfer || b.offload);
  b.g.position.y = 0;
  const auto = $("pickup").checked;
  function sail(x, z) {
    return move(p, V(x, 0, z), dt * cfg.boatSpeed);
  }
  if (b.offload) {
    b.state = "Unload";
    let box = b.boxes[0],
      k = Math.min(1, (b.clock += dt) / 3);
    arc(box.g, b.from, V(b.base.x, 2, -22.3), k, 5);
    rope(b, box.g.position);
    if (k === 1) {
      for (let o of box.list) {
        o.where = "Port";
        shore.add(o.g);
        o.g.position.set(
          (Math.min(o.k, 2) - 1) * 3 + rand() * 2 - 1,
          3 + rand() * 0.4,
          -25 + rand() * 2 - 1,
        );
        o.g.visible = o.id > serial - 70;
      }
      box.g.removeFromParent();
      b.boxes.shift();
      recordEvent(
        b.id + " · " + weight(box.list).toFixed(3) + " kg delivered to port",
      );
      b.offload = false;
      if (!b.boxes.length) b.back = false;
    }
  } else if (b.transfer) {
    let r = b.r,
      k = Math.min(1, (b.clock += dt) / cfg.exchange);
    b.state = "Swapping container";
    let slot = V(b.boxes.length ? 1 : -1, 1.67, 0.25),
      end = b.g.localToWorld(slot.clone());
    arc(r.cargo, b.from, end, Math.min(1, k * 2), 3.6);
    if (k < 0.5) rope(b, r.cargo.position);
    else {
      arc(b.empty, b.start, b.from, 2 * k - 1, 3.6);
      rope(b, b.empty.position);
    }
    if (k >= 1) {
      let list = r.bag;
      list.forEach((o) => (o.where = b.id));
      b.boxes.push({ g: r.cargo, list });
      b.g.attach(r.cargo);
      r.cargo.position.copy(slot);
      r.cargo.rotation.set(0, 0, 0);
      r.cargo = b.empty;
      r.b.add(r.cargo);
      r.cargo.position.set(0, -1, 0);
      r.cargo.scale.setScalar(1);
      r.bag = [];
      r.signal = r.returning = r.busy = false;
      b.empty = container();
      b.g.add(b.empty);
      b.empty.position.set(0, 1.62, -0.5);
      b.empty.visible = false;
      b.r = null;
      b.transfer = false;
      b.back = b.boxes.length >= 2 || !queue(b).length;
      recordEvent(b.id + " · Container " + r.id + " received");
    }
  } else if (b.r) {
    let r = b.r;
    b.state = "Picking up " + r.id;
    if (sail(r.x, -5)) {
      b.state = "Ready to swap";
      if (auto || b.exchange) {
        r.busy = true;
        b.transfer = true;
        b.clock = 0;
        b.exchange = false;
        scene.attach(r.cargo);
        b.from = r.cargo.position.clone();
        scene.attach(b.empty);
        b.empty.visible = true;
        b.start = b.empty.position.clone();
      }
    }
  } else if (b.back) {
    b.state = "Return to port";
    if (sail(b.base.x, -16)) {
      b.state = "Ready to unload";
      if (!b.boxes.length) b.back = false;
      else if (auto || b.unload) {
        b.offload = true;
        b.clock = 0;
        scene.attach(b.boxes[0].g);
        b.from = b.boxes[0].g.position.clone();
        b.unload = false;
      }
    }
  } else {
    b.state = "Docked";
    if (auto || b.dispatch) {
      b.r = queue(b)[0];
      b.dispatch = false;
      if (!b.r && b.boxes.length) b.back = true;
    }
  }
  p.y = 0.062 * sin(t * 2 + b.i);
}
function tick(dt) {
  t += dt;
  if (t >= next) {
    if ($("spawn").checked) drop(fleet[Math.floor(rand() * fleet.length)]);
    next = t + cfg.interval;
  }
  for (let o of items)
    if (o.where === "Sea" && !fleet.some((a) => a.hand === o)) {
      o.g.position.y = o.level + 0.08 * sin(t * 2 + o.id);
      o.g.position.x = o.base + cfg.current * 0.43 * sin(t * 0.42 + o.id);
      o.g.rotation.z = 1 + 0.3 * sin(t + o.id);
    }
  fleet.forEach((r) => {
    let { x, z } = r.p;
    stepRobot(r, dt);
    r.vx = (r.p.x - x) / dt;
    r.vz = (r.p.z - z) / dt;
  });
  boats.forEach((b) => stepBoat(b, dt));
  for (let r of fleet)
    for (let other of fleet)
      if (other.i > r.i && other.p.distanceTo(r.p) < 6.6) collisions++;
}

// Predict closest approach. Yield right, then enforce a hard hull clearance.
let evasions = 0;
function avoidTraffic(r, old, dt) {
  const p = r.p,
    step = p.clone().sub(old),
    len = step.length();
  if (len < 1e-8) return false;
  const near = fleet.filter(
    (a) => a !== r && Math.hypot(a.p.x - old.x, a.p.z - old.z) < 13,
  );
  if (!near.length) return false;
  let best = -Infinity,
    result = old,
    idx = 0;
  for (let j = 0; j <= 32; j++) {
    let a = ((j % 2 ? 1 : -1) * Math.ceil(j / 2) * pi) / 16;
    let v = step.clone().applyAxisAngle(V(0, 1, 0), a);
    if (Math.abs(v.x) + Math.abs(v.z) < 0.00001 && j > 0) break;
    let q = old.clone().add(v);
    if (q.z < 1 || q.z > 40 || Math.abs(q.x) > 55) continue;
    let score = cos(a) - 0.04 * sin(a),
      ok = true;
    for (let o of near) {
      let x = old.x - o.p.x,
        z = old.z - o.p.z;
      if (Math.hypot(q.x - o.p.x, q.z - o.p.z) < 9) {
        ok = false;
        break;
      }
      let dx = v.x / dt - (o.vx || 0),
        dz = v.z / dt - (o.vz || 0),
        h = clamp(-(x * dx + z * dz) / (dx * dx + dz * dz + 0.0001), 0, 1.55);
      let miss = Math.hypot(x + h * dx, z + h * dz);
      score -= Math.max(0, 7.35 - miss) * 2.3;
    }
    if (ok && score > best) {
      result = q;
      best = score;
      idx = j;
    }
    if (!j && score > 0.999 && ok) break;
  }
  p.copy(result);
  if (idx || result === old) {
    if (!r.evading) evasions++;
    r.evading = true;
    if (p.distanceTo(old) > 0.001 && !r.manual)
      r.yaw = Math.atan2(p.x - old.x, p.z - old.z);
    return true;
  }
  r.evading = false;
  return false;
}

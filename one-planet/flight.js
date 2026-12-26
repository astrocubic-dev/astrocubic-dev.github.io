let task = 0,
  pendingFlight;
const effect = () => actions()[task][ko ? 3 : 4];
const instructions = () =>
  tr(
    "원하는 방향으로 밀어 조종하세요. 손을 떼면 멈춰요. 붉은 폭풍을 피해 1~5번을 순서대로 통과하고 중앙으로 귀환하세요.",
    "Drag to steer, release to stop. Dodge red storms, collect 1–5 in order and return to the center.",
  );
function briefing() {
  return `<section class="brief"><select id="task" aria-label="${tr("임무", "Mission")}">${actions()
    .map(
      ([id], i) =>
        `<option value="${i}" ${task === i ? "selected" : ""}>${actionName(id)} · ${"◆".repeat(1 + Math.floor(i / 3))}</option>`,
    )
    .join("")}</select>
<div id="effect">${effect()}</div>
<div class="row">${button("launch", tr("궤도 출격", "Launch"), "primary")}${button("practice", tr("무료 연습", "Free flight"))}</div>
<small>${tr("직접 조종해 신호 5개를 연결하세요. 성공 시에만 행동력 1 사용", "Pilot through 5 beacons. Only a successful launch costs 1 energy.")}</small></section>`;
}
// Units are thousandths of the viewport. Server replays the same 100 ms samples.
function polar(a, r) {
  return [500 + Math.round(r * Math.cos(a)), 500 + Math.round(r * Math.sin(a))];
}
function beacon(seed, i) {
  return i === 5
    ? [500, 500]
    : polar(-Math.PI / 2 + ((seed % 19) - 9) * 0.055 + i * Math.PI * 0.8, 300);
}
function storms(seed, t, difficulty) {
  return Array.from({ length: 2 + difficulty }, (_, i) =>
    polar(
      seed * 0.23 + i * 2.4 + t * (i % 2 ? -0.047 : 0.065),
      [155, 268, 205, 345][i],
    ),
  );
}
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function flightStep(f, target) {
  let [x, y] = f.pos,
    d = distance(f.pos, target),
    k = Math.min(1, 32 / (d || 1));
  const next = [
    x + Math.round((target[0] - x) * k),
    y + Math.round((target[1] - y) * k),
  ];
  const radius = distance(next, [500, 500]);
  if (radius > 420)
    for (let i = 0; i < 2; i++)
      next[i] = 500 + Math.round(((next[i] - 500) * 419) / radius);
  if (distance(next, f.pos) <= 33) {
    f.fuel -= Math.ceil(distance(next, f.pos));
    if (d > 1) f.heading = Math.atan2(next[1] - y, next[0] - x);
    f.pos = next;
  }
  const t = f.path.push(f.pos);
  if (
    t >= f.shield &&
    storms(f.seed, t, f.level).some((p) => distance(p, f.pos) <= 64)
  ) {
    f.hp--;
    f.shield = t + 12;
  }
  if (!f.hp) return "damage";
  if (f.fuel < 0) return "fuel";
  if (distance(f.pos, beacon(f.seed, f.gates)) <= 54 && ++f.gates === 6)
    return "win";
  if (t >= 220) return "time";
}
async function fly(free) {
  const action = actions()[task][0];
  if (!free && (data.offline || data.paused || !data.energy))
    return note(
      tr(
        "온라인 연결과 행동력이 필요합니다. 무료 연습은 가능합니다.",
        "Online and energy required. Try free flight.",
      ),
    );
  busy = true;
  const ticket = free ? null : await api("launch", { action, region });
  const f = {
    arrived: [],
    pos: [500, 500],
    seed: ticket?.seed ?? data.seed + region * 53 + task * 17,
    level: Math.floor(task / 3),
    hp: 3,
    shield: 0,
    gates: 0,
    path: [],
    fuel: 3800,
    heading:
      -Math.PI / 2 +
      ((ticket?.seed ?? data.seed + region * 53 + task * 17) % 19) * 0.055 -
      0.495,
  };
  screen = "mission";
  zoom = 1;
  angle = (region * Math.PI) / 3;
  footprints.fill(0);
  camera = null;
  const globe = $("#globe");
  globe.style.pointerEvents = "";
  root.innerHTML = `<div class="flightTitle">${names()[region]} · ${actionName(action)}</div>
<section class="instruments"><div class="row"><b id="clock"></b><b id="count"></b><b id="hp"></b></div><progress max="3800" value="3800"></progress><small id="fuel"></small></section>
<div class="orbit"><canvas id="course" width="900" height="900"></canvas></div>
<section class="instruments" id="briefing"><div id="signal"></div><small>${instructions()}</small><small>${free ? tr("연습 · 행성 변화 없음", "Practice · No world changes") : effect() + tr(" · 성공 시 −1 ⚡ · 5분 내 귀환", " · −1 ⚡ on success · Land within 5 min")}${ticket?.ghost ? " · " + tr("보라색 유령 ", "Violet ghost ") + ticket.ghost.length / 10 + "s" : ""}</small>${button("home", tr("철수", "Abort"))}</section>`;
  $(".orbit").prepend(globe);
  document.documentElement.scrollTop = 0;
  const c = $("#course"),
    ctx = c.getContext("2d");
  let pointer,
    start,
    held,
    keys = new Set();
  function point(e) {
    const r = c.getBoundingClientRect(),
      x = ((e.clientX - r.left) / r.width) * 1000,
      y = ((e.clientY - r.top) / r.height) * 1000;
    if (e.type === "pointerdown") f.origin = [x, y];
    const dx = x - f.origin[0],
      dy = y - f.origin[1],
      k = Math.min(1, 68 / (Math.hypot(dx, dy) || 1));
    pointer = [dx * k, dy * k];
    f.stick = [f.origin[0] + pointer[0], f.origin[1] + pointer[1]];
    if (Math.hypot(dx, dy) > 6) start ??= performance.now();
  }
  c.onpointerdown = (e) => {
    if (held != null) return;
    held = e.pointerId;
    c.setPointerCapture(held);
    point(e);
  };
  c.onpointermove = (e) => {
    if (held === e.pointerId) point(e);
  };
  c.onlostpointercapture =
    c.onpointercancel =
    c.onpointerup =
      (e) => {
        if (held === e.pointerId) {
          pointer = null;
          held = null;
        }
      };
  const ctl = new AbortController();
  for (const type of ["keydown", "keyup"])
    window.addEventListener(
      type,
      (e) => {
        if (
          !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)
        )
          return;
        e.preventDefault();
        if (type === "keydown") {
          keys.add(e.key);
          start ??= performance.now();
        } else keys.delete(e.key);
      },
      { signal: ctl.signal },
    );
  function hud() {
    const t = f.path.length;
    $("#clock").textContent = ((220 - t) / 10).toFixed(1) + " s";
    $("#count").textContent = Math.min(5, f.gates) + " / 5";
    $("#hp").textContent = "♥".repeat(f.hp) + "♡".repeat(3 - f.hp);
    $("progress").value = Math.max(0, f.fuel);
    $("#fuel").textContent =
      tr("연료 ", "Fuel ") + Math.ceil(Math.max(0, f.fuel) / 38) + "%";
    const hit = t < f.shield;
    $("#signal").className = hit ? "warn" : "";
    $("#signal").textContent = hit
      ? tr("충돌 · 잠시 보호 중", "Hit · Shield active")
      : !start
        ? tr("금색 화살표 방향으로 밀어 출발", "Drag toward the gold arrow")
        : f.gates === 5
          ? tr("중앙으로 귀환", "Return to center")
          : tr("다음 신호 ", "Next beacon ") + (f.gates + 1);
  }
  hud();
  function frame(now) {
    if (!c.isConnected || screen !== "mission") {
      ctl.abort();
      return;
    }
    while (start && f.path.length < Math.floor((now - start) / 100)) {
      const k = (s) => +keys.has("Arrow" + s);
      let prev = f.gates,
        hp = f.hp;
      const end = flightStep(
        f,
        pointer
          ? f.pos.map((v, i) => v + pointer[i] * 0.5)
          : [
              f.pos[0] + 32 * (k("Right") - k("Left")),
              f.pos[1] + 32 * (k("Down") - k("Up")),
            ],
      );
      if (prev !== f.gates) f.arrived[prev] = now;
      if (prev !== f.gates || hp !== f.hp) blip(1);
      if (end) {
        ctl.abort();
        hud();
        paint(ctx, f, now, null, ticket?.ghost);
        c.style.pointerEvents = "none";
        globe.style.pointerEvents = "none";
        screen = "result";
        const win = end === "win",
          key = "orbit." + f.seed + "." + region + "." + task;
        if (win) {
          blip(2);
          store[key] = Math.min(+store[key] || 221, f.path.length);
        }
        const msg = {
          damage: tr("기체 파손", "Hull lost"),
          fuel: tr("연료 부족", "Out of fuel"),
          time: tr("시간 초과", "Time expired"),
          win: tr("귀환 성공", "Docked"),
        }[end];
        $("#briefing").innerHTML =
          `<b>${msg} · ${f.path.length / 10}s</b><small>${store[key] ? tr("개인 최고 ", "Personal best ") + store[key] / 10 + "s · " : ""}${win && ticket ? tr("착륙 확인 중…", "Verifying…") : tr("행동력 소모 없음", "No energy used")}</small><div class="row">${button(free ? "practice" : "launch", tr("재도전", "Retry"), "primary")}${button("home", tr("행성으로", "Planet"))}</div>`;
        if (win && ticket) {
          pendingFlight = { id: ticket.id, path: f.path };
          land();
        }
        return;
      }
      hud();
    }
    paint(ctx, f, now, pointer, ticket?.ghost);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
async function land() {
  busy = true;
  try {
    data = await api("land", pendingFlight);
    $("#briefing small").textContent = effect() + " · ⚡ " + data.energy + "/6";
  } catch {
    $("#briefing small").innerHTML =
      tr("결과 미확인", "Result unconfirmed") +
      button("sync", tr("다시 확인", "Check again"));
  } finally {
    busy = false;
  }
}

let camera = null,
  footprints = new Float32Array(15);
function surface(x, y) {
  return Math.sqrt(1800 ** 2 - (x - 500) ** 2 - (y - 500) ** 2);
}
function project([x, y], alt = 0) {
  if (!camera) return [x, y, 1];
  const dy = y - 500 - camera[1],
    dz = surface(x, y) + alt - camera[2];
  const scale = 570 / Math.max(1, -0.8660254 * dy - 0.5 * dz);
  return [
    500 + (x - 500 - camera[0]) * scale,
    285 + (0.5 * dy - 0.8660254 * dz) * scale,
    scale,
  ];
}
function paint(g, f, now, pointer, ghost) {
  const t = f.path.length,
    phase = now * 0.004;
  const dt = Math.min(1, (now - (f.last || now - 20)) / 65);
  f.last = now;
  const pos = (f.draw ??= [500, 500]);
  for (let i = 0; i < 2; i++) pos[i] += (f.pos[i] - pos[i]) * dt;
  if ($("#globe").dataset.depth)
    camera = [pos[0] - 500, pos[1] - 250, 290 + surface(...pos)];
  g.setTransform(0.9, 0, 0, 0.9, 0, 0);
  g.clearRect(0, 0, 1000, 1000);
  const mint = "#72ffde",
    red = "#ff584f",
    gold = "#ffe395",
    violet = "#be99ff";
  function disk(p, r, color, line = 0) {
    g.beginPath();
    g.arc(p[0], p[1], r, 0, 7);
    if (line) {
      g.strokeStyle = color;
      g.lineWidth = line;
      g.stroke();
    } else {
      g.fillStyle = color;
      g.fill();
    }
  }
  function stroke(a, b, color, w = 3) {
    g.beginPath();
    g.moveTo(...a.slice(0, 2));
    g.lineTo(...b.slice(0, 2));
    g.strokeStyle = color;
    g.lineWidth = w;
    g.stroke();
  }
  function label(p, s, color, size = 36) {
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "bold " + size + "px system-ui";
    g.fillStyle = color;
    g.fillText(s, p[0], p[1]);
  }
  const target = beacon(f.seed, Math.min(5, f.gates));
  const ship = project(pos, 37);
  for (let i = 0; i < 6; i++) {
    const q = beacon(f.seed, i),
      p = project(q),
      active = i === Math.min(f.gates, 5),
      done = i < f.gates;
    if (i < 5)
      footprints.set(
        [q[0] - 500, 500 - q[1], done ? [1, 2, 2, 3, 3, 4, 4, 3][task] : 0],
        3 * i,
      );
    if (p[1] > 1150 || p[0] < -160 || p[0] > 1160) continue;
    let color = done ? mint : active ? gold : "#abc8ec";
    const r = 54 * p[2];
    g.save();
    g.translate(p[0], p[1]);
    g.scale(1, camera ? 0.56 : 1);
    disk([0, 0], r, color + "34");
    disk([0, 0], r, color, active ? 7 : 3);
    if (active) disk([0, 0], r * (1.15 + 0.13 * Math.sin(phase)), gold, 3);
    g.restore();
    if (done && i < 5) {
      const age = (now - f.arrived[i]) / 1000;
      const tint = [
        "#7aeeff",
        "#55ff9c",
        "#e6ff82",
        "#c8d8ff",
        "#eeffff",
        "#ffbc4b",
        "#ff6933",
        "#98adff",
      ][task];
      if (age < 1.5) {
        g.globalAlpha = 1 - age / 1.5;
        disk(p, r * (1 + age * 1.6), tint, 5);
        g.globalAlpha = 1;
      }
      for (let j = 0; j < 22; j++) {
        const a = j * 2.4,
          l = 12 + 2 * j;
        const base = [q[0] + l * Math.cos(a), q[1] + l * Math.sin(a)];
        const h = Math.min(1, age * 2) * (16 + ((j * 13) % 37));
        const foot = project(base),
          tip = project(base, h);
        if (task === 3 || task === 7) {
          stroke(foot, tip, "#16305c", 8 * p[2]);
          stroke(foot, tip, tint, 3 * p[2]);
          disk(tip, 2 * p[2], gold);
        } else if (task === 1 || task === 2) {
          stroke(foot, tip, "#104633", 5 * p[2]);
          disk(tip, 7 * p[2], j % 2 ? tint : "#20b373");
        } else {
          const u = (age + j * 0.16) % 1;
          disk(
            project(base, task === 0 ? 4 + h * 4 * u * (1 - u) : h * u * 2),
            3 * p[2],
            tint,
          );
        }
      }
      continue;
    }
    const top = project(q, active ? 78 : 40);
    if (camera) {
      stroke(p, top, color + "66", active ? 25 : 8);
      stroke(p, top, color, 3);
    }
    disk(top, active ? 31 : 21, active ? gold : "#05182cdb");
    label(
      top,
      done ? "✓" : i === 5 ? "⌂" : i + 1,
      active ? "#142542" : color,
      active ? 39 : 28,
    );
  }
  const hazards = storms(f.seed, t, f.level);
  hazards.forEach((q, i) => {
    const p = project(q, 24),
      r = p[2] * 64;
    if (p[1] > 1300 || p[0] < -300 || p[0] > 1300) return;
    const glow = g.createRadialGradient(
      ...p.slice(0, 2),
      0,
      ...p.slice(0, 2),
      r,
    );
    glow.addColorStop(0, "#fff1b5");
    glow.addColorStop(0.25, "#ff5035");
    glow.addColorStop(1, "#ee124122");
    disk(p, r, glow);
    disk(p, r, red, 4);
    for (let a = 0; a < 25; a++) {
      let b = a * 0.47 + phase + i,
        j = (r * a) / 28;
      disk(
        [p[0] + Math.cos(b) * j, p[1] + Math.sin(b) * j * 0.7],
        r * 0.08,
        "#ffb68b99",
      );
    }
  });
  if (ghost?.[t]) disk(project(ghost[t], 37), 23, violet);
  for (let i = Math.max(1, t - 12); i < t; i++)
    stroke(
      project(f.path[i - 1], 32),
      project(f.path[i], 32),
      mint + "80",
      i - t + 13,
    );
  const dir = Math.atan2(target[1] - pos[1], target[0] - pos[0]);
  if (f.gates < 6) {
    g.save();
    g.translate(...ship.slice(0, 2));
    g.rotate(dir);
    for (let i = 0; i < 2; i++) {
      const x = 126 + i * 20;
      stroke([x - 14, -16], [x, 0], gold, 7);
      stroke([x, 0], [x - 14, 16], gold, 7);
    }
    g.restore();
  }
  // Project a banked delta wing in the same world coordinates as the terrain.
  const turn = Math.atan2(
    Math.sin(f.heading - (f.yaw ?? f.heading)),
    Math.cos(f.heading - (f.yaw ?? f.heading)),
  );
  f.yaw = (f.yaw ?? f.heading) + turn * dt;
  const a = f.yaw,
    b = Math.sin(turn) * 0.42;
  function vertex([x, y, z]) {
    return project(
      [
        pos[0] + x * Math.cos(a) - y * Math.sin(a),
        pos[1] + x * Math.sin(a) + y * Math.cos(a),
      ],
      37 + z + y * b,
    );
  }
  const nose = [42, 0, 0],
    tail = [-21, 0, 3],
    glass = [3, 0, 17];
  function face(col, ...pts) {
    g.beginPath();
    for (const v of pts) g.lineTo(...vertex(v).slice(0, 2));
    g.closePath();
    g.fillStyle = col;
    g.fill();
    g.strokeStyle = "#12233d";
    g.lineWidth = 2;
    g.stroke();
  }
  disk(project(pos), 28, "#06132955");
  for (const s of [-1, 1]) {
    const wing = [-28, 34 * s, 0],
      engine = [-24, 10 * s, 1];
    stroke(
      vertex(engine),
      vertex([-42 - 6 * Math.sin(phase * 5), s * 10, 0]),
      mint,
      9,
    );
    face(s > 0 ? "#85a3c6" : "#f1f8ff", nose, wing, engine);
    face("#ff9939", wing, [0, 16 * s, 1], [-24, s * 22, 2]);
    face("#244770", nose, engine, glass);
    face("#9cfaff", glass, engine, tail);
  }
  if (f.shield > t) disk(ship, 70, "#9aeaffbb", 5);
  // North-up radar keeps threats behind the camera visible.
  if (camera) {
    const radar = ([x, y]) => [144 + (x - 500) * 0.26, 144 + (y - 500) * 0.26];
    disk([144, 144], 122, "#021126cb");
    disk([144, 144], 110, "#82caff88", 3);
    for (let i = 0; i < 6; i++)
      disk(
        radar(beacon(f.seed, i)),
        8,
        i === f.gates ? gold : i < f.gates ? mint : "#839ac1",
      );
    for (const q of hazards) disk(radar(q), 16, red + "cc");
    disk(radar(target), 15, gold, 4);
    disk(radar(pos), 10, "white");
  }
  if (pointer) {
    disk(f.origin, 68, "#ffffff75", 4);
    disk(f.stick, 29, mint + "bb");
  }
}

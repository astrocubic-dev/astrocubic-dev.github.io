const $ = (q) => document.querySelector(q),
  main = $("main"),
  modal = $("dialog"),
  game = document.body.className,
  index = games.indexOf(game),
  train = index === 1,
  hush = index === 2,
  sky = index === 3;
const base = "https://dcphmqytvwtqxktprjcy.supabase.co",
  key = "sb_publishable_l08alVxv8qv75Z4tldYynQ_VxRRD_DD";
const btn = (id, s, cl = "") =>
    '<button class="' + cl + '" data-id="' + id + '">' + s + "</button>",
  row = (s) => '<div class="row">' + s + "</div>";
const storage = game + ":best:",
  day = () => new Date().toISOString().slice(0, 10);
let rpcClient;
let a,
  session,
  auth,
  country = "ZZ",
  socket,
  ticket,
  ghost,
  inputs,
  queue,
  paused,
  active,
  clock,
  sound,
  muted = false,
  side = 0,
  mode,
  serial = 0,
  retries,
  room,
  code;
const flag = (c) =>
  c === "ZZ"
    ? "--"
    : String.fromCodePoint(...[...c].map((ch) => 127397 + ch.charCodeAt(0)));
const film = window.FilmSound;
function spatialAudio() {
  if (!muted && active && !paused && !document.hidden) {
    film?.start(sound, game);
    if (sky && film?.cinema()) film.sky(a, side);
  } else film?.stop();
}
function beep(hz, d = 0.08) {
  if (film?.cinema()) return;
  if (muted || !sound) return;
  const o = sound.createOscillator(),
    v = sound.createGain();
  o.type = hush ? "sine" : "triangle";
  o.frequency.value = hz;
  v.gain.value = 0.09;
  v.gain.exponentialRampToValueAtTime(0.001, sound.currentTime + d);
  o.connect(v).connect(sound.destination);
  o.start();
  o.stop(sound.currentTime + d);
}
async function login() {
  if (!auth)
    auth = (async () => {
      const { createClient } =
        await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm");
      const client = (rpcClient = createClient(base, key, {
        auth: { storageKey: "ascii-drop-auth-v1", detectSessionInUrl: false },
      }));
      let result = await client.auth.getSession();
      if (!result.data.session) result = await client.auth.signInAnonymously();
      if (!result.data.session) throw Error("session");
      client.auth.onAuthStateChange((_, s) => (session = s));
      session = result.data.session;
    })().catch((e) => {
      auth = null;
      throw e;
    });
  return auth;
}
async function rpc(name, args) {
  await login();
  const { data, error } = await rpcClient.rpc(name, args);
  if (error) throw error;
  return data;
}
async function api(action, data = {}) {
  await login();
  const r = await fetch(base + "/functions/v1/arcade", {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: "Bearer " + session.access_token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ game, action, country, version: 2, ...data }),
    signal: AbortSignal.timeout(12000),
  });
  if (!r.ok) throw Error("server");
  return r.json();
}
const topbar =
  '<header><a href="../arcade/">[ AC ] ASTROCUBIC</a><span>ARCADE / 0' +
  (index + 1) +
  "</span></header>";
function home() {
  film?.stop();
  if (active && index > 0) Growth.stage("exit");
  cancelGesture();
  serial++;
  active = false;
  paused = false;
  socket?.close();
  socket = null;
  modal.close();
  document.body.classList.remove("live");
  if (index < 0) {
    main.innerHTML =
      "<header><span>ASTROCUBIC</span><span>VOL. 01 / 04 GAMES</span></header>" +
      title("ASCII ARCADE") +
      '<small>SELECT YOUR GAME</small><div class="stack">' +
      games
        .map(
          (g, i) =>
            '<a class="card" style="--c:' +
            colors[i] +
            '" href="../' +
            g +
            '/"><pre>' +
            mini[i] +
            "</pre><div>0" +
            (i + 1) +
            " / " +
            names[i] +
            "<small>" +
            tag[i] +
            "</small></div></a>",
        )
        .join("") +
      "</div><footer>ASTROCUBIC.COM <span>DAILY RESET · 00 UTC</span></footer>";
    Display.mount(main.querySelector("header"));
    return;
  }
  if (train && window.RailUI?.on()) return RailUI.menu();
  main.innerHTML =
    topbar +
    title(names[index]) +
    "<small>" +
    tag[index] +
    '</small><pre aria-hidden="true" class="art">' +
    artwork(index, 0) +
    "</pre><b>" +
    graphicsText(lessons[game][0][korean ? 0 : 1]) +
    '</b><div class="stack">' +
    (sky
      ? btn("match", "▶ WORLD MATCH", "primary") +
        btn("friend", "+ FRIEND ROOM") +
        row(
          '<select aria-label="AI level"><option value="1">EASY</option><option value="2" selected>NORMAL</option><option value="3">HARD</option></select>' +
            btn("practice", "VS AI"),
        )
      : btn("daily", "▶ DAILY RUN", "primary") + btn("practice", "PRACTICE")) +
    (train
      ? btn(
          "journey",
          korean ? "차고지 · 구조 운행" : "DEPOT · RESCUE",
          "primary",
        )
      : "") +
    row(btn("board", "RANKING") + btn("help", "HOW TO PLAY")) +
    '</div><footer><a href="../arcade/">← ALL GAMES</a><span>' +
    day() +
    " UTC</span></footer>";
  Display.mount(main.querySelector("header"));
  Growth.controls(main);
  main.querySelector("b").dataset.goal = "";
}

window.addEventListener("displaychange", () => {
  const goal = main.querySelector("[data-goal]");
  if (
    train &&
    window.RailUI &&
    (goal || $(".night-service:not(.report)")) &&
    RailUI.on() !== !!$(".night-service")
  ) {
    home();
    return;
  }
  if (goal) goal.textContent = graphicsText(lessons[game][0][korean ? 0 : 1]);
});
function preview(next) {
  serial++;
  showLesson(game, next, home);
}
function guide(ko) {
  if (window.CinemaGuide?.on()) {
    const level = $("select")?.value;
    preview(() => start(false, level));
    $(".lesson").dataset.practice = sky ? "ai" : "solo";
    CinemaGuide.practice($(".lesson"), korean);
    return;
  }
  const en = [
    "",
    "Tap anywhere or swipe sideways to change tracks. Swipe up to toggle skipping the next depot, down to brake. Avoid the red X. A broken rail ends the run instantly. Follow the arrow. Collect numbers, then reach A to bank passengers. SKIP the depot for a multiplier. B brakes for 1.5s, K toggles skip. Avoid your tail. The blue-white dots trace a recorded rival.",
    "Drag anywhere to walk, changing direction without lifting. Tap for sonar, hold for a wider pulse. Hold near X to phase through it once for 2.4 seconds. Every sixth step alerts X. It speeds up after each key. Find two keys k and the exit E. After one key, an echo e repeats your actions eight seconds later. Escape fastest with fewer pulses.",
    "Swipe anywhere to steer, even without lifting. Tap the left or right half to turn 90 degrees. Leave your territory, loop back and close the line. Cross an enemy trail to cut it. Stars * add 8, gravity stars O add 15 and attract nearby stars. A supernova worth 60 appears with 10s left. Only world matches affect rating.",
  ];
  const kr = [
    "",
    "화면 어디서든 탭하거나 좌우로 밀면 선로가 바뀝니다. 위로 밀면 안전역 통과 예약을 켜거나 끄고, 아래로 밀면 제동합니다. 빨간 X는 끊긴 선로입니다. 탭으로 방향을 바꾸지 않으면 즉시 탈선합니다. 숫자 역에서 승객을 태우고 A에서 점수를 확정하세요. SKIP으로 안전역을 통과하면 배율이 오릅니다. 꼬리와 충돌하면 미확정 점수를 잃습니다. B는 1.5초 제동, K는 통과 예약입니다. 점선은 실제 기록입니다.",
    "어디서든 손가락을 밀어 이동합니다. 손을 떼지 않고 방향을 바꿀 수 있습니다. 탭은 짧은 음파, 길게 누르면 넓은 음파가 퍼집니다. 소리를 들은 X가 접근합니다. X와 가까울 때 한 번 길게 누르면 2.4초 동안 통과할 수 있습니다. 여섯 걸음마다 발소리가 들리고 열쇠를 얻을수록 X가 빨라집니다. 열쇠 k 두 개를 모아 E로 탈출하세요. 첫 열쇠를 얻으면 8초 전의 행동을 반복하는 잔상 e가 나타납니다. 시간이 같으면 음파를 적게 쓴 쪽이 이깁니다.",
    "화면 어디서든 손을 떼지 않고 원하는 방향으로 미세요. 화면 왼쪽이나 오른쪽을 탭하면 90도 회전합니다. 자기 영토로 돌아와 선을 닫으세요. 상대의 선을 가로지르면 끊을 수 있습니다. 별 *은 8점, 중력별 O는 15점과 별을 끌어당기는 효과가 있습니다. 종료 10초 전 중앙에 60점짜리 초신성이 나타납니다. 세계 대전만 레이팅에 반영됩니다.",
  ];
  main.innerHTML =
    topbar +
    title("GUIDE") +
    "<article>" +
    (ko ? kr : en)[index] +
    '</article><div class="stack">' +
    btn(ko ? "help" : "ko", ko ? "ENGLISH" : "한국어") +
    btn("home", "BACK") +
    "</div>";
}
const score = (v) =>
  hush
    ? (1801 - Math.floor(v / 10000)) / 10 + "s · " + (9999 - (v % 10000))
    : v;
async function board() {
  const n = ++serial;
  main.innerHTML =
    topbar +
    title("RANKING") +
    "<section>CONNECTING...</section>" +
    btn("home", "BACK");
  try {
    const b = await api("board");
    if (n !== serial) return;
    $("section").innerHTML =
      "<h3>" +
      (sky ? "MONTHLY RATING" : "DAILY BEST") +
      "</h3><table>" +
      (b.rows || [])
        .map(
          (r, i) =>
            "<tr><td>#" +
            (r.pos || i + 1) +
            "</td><td>" +
            flag(r.country) +
            " " +
            (r.mine ? "YOU" : r.tag) +
            "</td><td>" +
            score(r.score) +
            "</td></tr>",
        )
        .join("") +
      "</table>" +
      (!b.rows ? "NO RECORDS YET" : "") +
      "<h3>COUNTRIES / MONTH</h3>" +
      (b.countries || [])
        .map((r) => flag(r.country) + " " + r.country + " " + r.points)
        .join(" · ") +
      "<p></p>";
  } catch {
    if (n === serial)
      $("section").textContent = "OFFLINE · RANKING UNAVAILABLE";
  }
}
function message(s) {
  main.innerHTML =
    topbar +
    "<p>" +
    s +
    '</p><div class="stack">' +
    btn("home", "BACK") +
    btn("practice", sky ? "VS AI" : "PRACTICE") +
    "</div>";
}
function field() {
  spatialAudio();
  cancelGesture();
  burst = pulse = null;
  document.body.classList.add("live");
  main.innerHTML =
    "<header>" +
    btn("home", "EXIT") +
    '<b id="time"></b>' +
    btn("audio", muted ? "OFF" : "SFX") +
    (mode === "live" ? "" : btn("pause", "II")) +
    '</header><div class="status" id="stats"></div><pre class="field"></pre><div class="status" id="hint"></div>' +
    '<div class="gestures">' +
    (train
      ? "TAP switch · ↑ skip · ↓ brake"
      : hush
        ? korean
          ? "밝은 길로 밀기 · 탭 탐색 · 길게 스캔"
          : "DRAG path · TAP pulse · HOLD scan"
        : korean && window.CinemaGuide?.on()
          ? "밀어서 조종 · 좌우 탭으로 90° 회전"
          : "SWIPE steer · TAP left / right to turn") +
    "</div>";
  render();
}
let burst = null,
  pulse = null;
function flash(i, a, burst) {
  if (!burst) return "";
  const dx = (i % 25) - burst.x,
    dy = Math.floor(i / 25) - burst.y,
    r = a.t - burst.t;
  if (r < 0 || r > 9 || Math.abs(Math.hypot(dx, dy * 1.55) - r * 1.1) > 0.78)
    return "";
  return "+*:.".charAt((i + r) % 4);
}
function render() {
  paintRun(a, ghost, pulse, burst, document);
}
function paintRun(a, ghost, pulse, burst, root) {
  const $ = (q) => root.querySelector(q);
  const replay = root !== document;

  if (!replay && sky && film?.cinema()) film.sky(a, side);
  const tiles = [],
    cells = [],
    wrap = (v, c) => (c ? "<" + c + ">" + v + "</" + c + ">" : v);
  $("#time").textContent =
    (mode === "rescue"
      ? "RESCUE"
      : mode === "trial"
        ? "TRIAL"
        : mode === "daily"
          ? "DAILY"
          : mode === "live"
            ? "LIVE"
            : sky
              ? "AI " + a.ai
              : "PRACTICE") +
    " / " +
    Math.ceil((a.limit - a.t) / 10) +
    "s";
  if (train) {
    const [j, dirs, blocked] = a.choices();
    const danger = dirs[a.turn] === blocked;
    for (let i = 0; i < 625; i++) {
      let c = a.track[i],
        cl = "i";
      if (a.stops[i] >= 0) {
        c = a.stops[i] || "A";
        cl = "strong";
      }
      const x = i % 25,
        y = Math.floor(i / 25);
      if (!y || y === 24) {
        c = "---/--=---->"[(x + Math.floor(a.t / 2)) % 12];
        cl = "ins";
      }
      if ((x === 0 || x === 24) && y > 0 && y < 24) {
        c = ":.|:  "[(y + a.t) % 6];
        cl = "ins";
      }
      if (c === " " && flash(i, a, burst)) {
        c = flash(i, a, burst);
        cl = "strong";
      }
      if (c === "+" && a.stops[i] < 0) {
        c = "·";
        cl = "i";
      }
      if (ghost?.body.includes(i) && a.stops[i] === undefined) {
        c = ":";
        cl = "del";
      }
      if (a.body.includes(i)) {
        c = i === a.body[0] ? "@" : a.body.indexOf(i) % 2 ? "#" : "=";
        cl = i === a.body[0] ? "q" : "";
      }
      if (blocked >= 0 && i === j + Arcade.D[blocked]) {
        c = "X";
        cl = "s";
      }
      if (j === i && j !== a.body[0]) {
        c = "^>v<"[dirs[a.turn]];
        cl = danger ? "s" : "u";
      }
      if (Display.enabled) tiles.push([c, cl]);
      else cells.push(wrap(c, cl));
    }
    if (
      window.TrainView &&
      document.documentElement.dataset.graphics === "cinema" &&
      window.ArcadeCinema?.ready
    )
      TrainView.stats($("#stats"), a);
    else
      $("#stats").textContent =
        "PTS " + a.score + "  /  ON BOARD " + a.load + "  ×" + a.multi;
    $("#hint").classList.toggle("warning", danger);
    $("#hint").textContent =
      (danger ? "X TAP " : "OK ") +
      "^>v<"[
        document.documentElement.dataset.graphics === "cinema" &&
        window.ArcadeCinema?.ready
          ? (dirs[a.turn] - a.dir + 4) % 4
          : dirs[a.turn]
      ] +
      " " +
      (a.skip ? "SKIP" : "BANK") +
      " · BRAKE " +
      a.brakes +
      (ghost
        ? " · " +
          (ticket.ghost.mine ? "BEST" : "GHOST") +
          " Δ" +
          (a.score - ghost.score)
        : "");
    if (a.auto > a.t) {
      $("#hint").classList.remove("warning");
      $("#hint").textContent =
        (korean ? "자동 운전 " : "AUTO ") +
        ((a.auto - a.t) / 10).toFixed(1) +
        "s" +
        (a.t >= 35 ? (korean ? " · 곧 직접 운전" : " · TAKE OVER") : "");
    } else if (
      danger &&
      a.kit?.levels[5] > 1 &&
      Arcade.near(a.body[0], j) < a.kit.levels[5]
    ) {
      $("#hint").textContent =
        "⚠ " + (korean ? "선로 끊김 · 탭" : "DANGER · TAP");
      if (a.alertAt !== j) {
        if (!replay) {
          if (film?.cinema()) film.hit("latch", 0.42, 0.68);
          else beep(620, 0.12);
        }
        a.alertAt = j;
      }
    } else if (
      a.kit?.levels[5] > 1 &&
      !danger &&
      Arcade.near(a.body[0], j) < a.kit.levels[5]
    ) {
      const look = Object.assign(Object.create(Arcade.Run.prototype), a, {
        body: a.body.slice(),
        stops: { ...a.stops },
        rand: () => 0,
      });
      for (
        let ticks = 0;
        ticks < 32 && !look.done && look.crossed === a.crossed;
        ticks++
      )
        look.step();
      if (!look.done) {
        const [, options, bad] = look.choices();
        if (options[look.turn] === bad)
          $("#hint").textContent += korean ? " · 다음 분기 ⚠" : " · NEXT ⚠";
      }
    }
  } else if (hush) {
    // Only shade already-visible cells. Keep the simulation's visibility and timing.
    const reach = pulse?.r ?? 6;
    for (let i = 0; i < 625; i++) {
      const dist = Arcade.near(a.p, i),
        seen = a.seen[i] - a.t;
      let c = seen >= 0 || dist < 2 ? a.map[i] : " ",
        cl = seen < 17 ? "i" : "";
      if (seen >= 0 || dist < 2) {
        if (a.keys.includes(i)) {
          c = "k";
          cl = "strong";
        }
        if (a.exit === i) {
          c = "E";
          cl = "strong";
        }
        if (seen >= 20 && dist === 32 - seen && c === " ") c = ":";
      }
      if (c === " " && seen < 0) {
        const x = i % 25,
          y = Math.floor(i / 25);
        if (x === 0 || x === 24 || y === 0 || y === 24) {
          c = x === 0 || x === 24 ? "|" : "-";
          cl = "ins";
        } else if ((i * 71 + Math.floor(a.t / 7)) % 53 === 0) {
          c = ".";
          cl = "ins";
        }
        if (a.seen[i] >= 0 && a.map[i] === "#") {
          c = "·";
          cl = "ins";
        }
      }
      if (pulse && c !== "k" && c !== "E") {
        const d = Math.hypot(
          (i % 25) - pulse.x,
          1.6 * (Math.floor(i / 25) - pulse.y),
        );
        const z = Math.round((a.t - pulse.t) * 1.2 - d);
        if (d <= pulse.r + 6 && z >= 0 && z < 6) {
          if (c !== "#") c = "*+::.."[z];
          cl = z < 2 ? "strong" : c === "#" ? "" : "ins";
        }
      }
      if (i === a.echo) {
        c = "e";
        cl = "strong";
      }
      if (i === a.hunter && (dist <= 4 || seen >= 0)) {
        c = "X";
        cl = "em";
      }
      if (i === a.p) {
        c = "@";
        cl = "strong";
      }
      if (
        a.danger < 6 &&
        (i % 25 === 0 || i % 25 === 24) &&
        (i + Math.floor(a.t / 6)) % 4 === 0
      ) {
        c = "!";
        cl = "em";
      }
      const distance = Math.hypot(
        (i % 25) - (a.p % 25),
        Math.floor(i / 25) - Math.floor(a.p / 25),
      );
      const u = Math.min(1, Math.max(0, (distance - 1) / (reach - 1)));
      const falloff = 1 - 0.81 * u * u * (3 - 2 * u);
      const fade = seen >= 0 && dist > 1 ? Math.min(1, (seen + 3) / 12) : 1;
      const alpha =
        c === "!"
          ? 1
          : Math.max("kEXe".includes(c) ? 0.46 : 0.09, falloff * fade);
      const terrain =
        seen >= 0 || dist < 2 ? (a.map[i] === "#" ? "wall" : "floor") : null;
      if (!Display.enabled && c === " " && terrain === "floor") {
        c = "·";
        cl = "strong";
      }
      if (!Display.enabled && c === "·" && !terrain) c = "#";
      if (Display.enabled) tiles.push([c, cl, alpha, terrain]);
      else if (c === " " || alpha === 1) cells.push(wrap(c, cl));
      else
        cells.push(
          '<b style="font-weight:inherit;opacity:' +
            alpha.toFixed(2) +
            '">' +
            wrap(c, cl) +
            "</b>",
        );
    }
    $("#stats").textContent =
      "KEY " +
      (2 - a.keys.length) +
      "/2 · STEP " +
      (a.steps % 6) +
      "/6 · PULSE " +
      a.pulses;
    if (a.steps % 6 === 5) {
      $("#stats").textContent =
        "KEY " +
        (2 - a.keys.length) +
        "/2 · " +
        (korean ? "다음 걸음에 소리가 납니다" : "NEXT STEP MAKES NOISE");
    }
    $("#stats").classList.toggle("warning", a.steps % 6 === 5);
    const target = a.keys[0] ?? a.exit,
      dx = (target % 25) - (a.p % 25),
      dy = Math.floor(target / 25) - Math.floor(a.p / 25);
    const heading =
      Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "E" : "W") : dy > 0 ? "S" : "N";
    const trace = Array.from(
      { length: 15 },
      (_, i) =>
        "._-=+#"[
          Math.round(
            (Math.sin(i * 3 + a.t * 0.7) + 1) * (a.danger < 7 ? 2.5 : 1.5),
          )
        ],
    ).join("");
    $("#hint").innerHTML =
      a.phase > a.t
        ? "PHASE " + ((a.phase - a.t) / 10).toFixed(1)
        : a.danger < 6
          ? "<em>" +
            (a.shield
              ? korean
                ? "위험 · 길게 눌러 보호막"
                : "HOLD TO PHASE"
              : korean
                ? "위험 · 추적자 접근"
                : "DANGER · HUNTER NEAR") +
            "</em>"
          : (window.CinemaGuide?.on() ? (korean ? "목표" : "Target") : trace) +
            " / " +
            (a.target != null
              ? korean
                ? "추적 중"
                : "HUNTING"
              : korean && window.CinemaGuide?.on()
                ? (a.keys.length ? "열쇠 " : "출구 ") +
                  { N: "북쪽", E: "동쪽", S: "남쪽", W: "서쪽" }[heading]
                : (a.keys.length ? "KEY " : "EXIT ") + heading);
  } else {
    const me = a.players[side],
      other = a.players[1 - side];
    for (let i = 0; i < 625; i++) {
      let c =
          a.land[i] === side + 1
            ? "#"
            : a.land[i]
              ? "%"
              : (i * 37) % 29 === 0
                ? "·"
                : " ",
        cl = a.land[i] === side + 1 ? "span" : a.land[i] ? "mark" : "i";
      if (a.land[i])
        c = (a.land[i] === side + 1 ? "#=+#" : "%:+%")[
          (i + Math.floor(a.t / 4)) % 4
        ];
      if (flash(i, a, burst)) {
        c = flash(i, a, burst);
        cl = "strong";
      }
      if (a.stars[i]) {
        c = a.stars[i] === 60 ? "X" : a.stars[i] === 15 ? "O" : "*";
        cl = (i + Math.floor(a.t / 4)) % 4 ? "strong" : "s";
      }
      if (me.line.includes(i)) {
        c = "+";
        cl = "";
      }
      if (other.line.includes(i)) {
        c = "+";
        cl = "em";
      }
      if (i === other.p) {
        c = "&";
        cl = "em";
      }
      if (i === me.p) {
        c = "@";
        cl = "u";
      }
      if (Display.enabled) tiles.push([c, cl]);
      else cells.push(wrap(c, cl));
    }
    $("#stats").innerHTML =
      "YOU " + a.scores[side] + " / <em>" + a.scores[1 - side] + " RIVAL</em>";
    $("#hint").textContent =
      me.gravity > a.t
        ? "<<< GRAVITY >>>"
        : a.t >= 500
          ? "SUPERNOVA +60"
          : "@ YOU  /  & RIVAL";
  }
  if (sky && window.CinemaGuide?.on()) {
    const left = a.scores[side],
      right = a.scores[1 - side];
    $("#stats").innerHTML =
      (korean ? "나  " : "YOU  ") +
      left +
      '<i aria-hidden="true"></i>' +
      "<em>" +
      right +
      (korean ? "  상대" : "  RIVAL") +
      "</em>";
    $("#stats").style.setProperty(
      "--share",
      (left + right ? (100 * left) / (left + right) : 50) + "%",
    );
    const me = a.players[side];
    $("#hint").textContent =
      me.gravity > a.t
        ? korean
          ? "중력장 활성화"
          : "Gravity active"
        : a.t >= 500 && a.stars[312] === 60
          ? korean
            ? "중앙 초신성 +60"
            : "Supernova in the center   +60"
          : me.line.length
            ? korean
              ? "내 영역으로 돌아와 선을 닫으세요"
              : "Return to your territory to claim the stars"
            : korean
              ? "별을 감싸고 상대의 선을 끊으세요"
              : "Surround stars and cut the rival trail";
  }
  if (Display.enabled) {
    const el = $(".field");
    if (!el.querySelector("canvas"))
      el.textContent = Array(25).fill(" ").join("\n");
    if (train)
      for (const i of a.body.slice(1))
        if (tiles[i][0] === "=") tiles[i][1] = "car";
    Display.grid(el, game, tiles, 25, 25, a, side, a.t, hush ? pulse : burst);
    if (sky)
      $("#hint").textContent = $("#hint").textContent.replace(
        "@ YOU  /  & RIVAL",
        "CYAN YOU  /  PINK RIVAL",
      );
    return;
  }
  $(".field").innerHTML = Array.from({ length: 25 }, (_, i) =>
    cells.slice(i * 25, i * 25 + 25).join(""),
  ).join("\n");
}
async function start(daily, level, plan) {
  const n = ++serial,
    ai = Number(level || a?.ai || 2);
  mode = daily ? "daily" : "practice";
  side = 0;
  ticket = null;
  ghost = null;
  queue = [];
  inputs = [];
  if (plan) {
    mode = plan.trial ? "trial" : "rescue";
    if (!plan.trial) {
      main.innerHTML = topbar + "<p>DISPATCH…</p>";
      try {
        ticket = await Depot.dispatch(plan);
        if (n !== serial) return;
      } catch {
        if (n === serial)
          message(
            korean
              ? "출발 실패 · 차고지에서 잔액을 확인하세요"
              : "Check your balance or network",
          );
        return;
      }
    }
  }
  if (daily) {
    message("SYNCING DAILY MAP...");
    try {
      const r = await api("start");
      if (n !== serial) return;
      ticket = r;
    } catch {
      if (n === serial) message("OFFLINE · DAILY UNAVAILABLE");
      return;
    }
  }
  a = new Arcade.Run(game, ticket?.seed || day(), ai);
  if (plan) a.equip(plan.kit || ticket.kit);
  if (ticket?.ghost && train) {
    ghost = new Arcade.Run(game, ticket.seed);
    ghost.keys = new Map(ticket.ghost.inputs);
  }
  if (ticket?.kit?.pilot) {
    const trip = ticket.id;
    try {
      await Depot.activate(trip).catch(() => Depot.activate(trip));
    } catch {
      if (n === serial)
        message(
          korean ? "자동 운전 연결 실패 · 차고지 확인" : "Pilot unavailable",
        );
      return;
    }
    if (n !== serial) return;
  }
  Growth.send("start");
  active = true;
  paused = false;
  field();
  clock = performance.now() + 850;
  modal.innerHTML = title("READY");
  modal.showModal();
  Display.refresh();
  setTimeout(() => {
    if (n === serial && !paused) modal.close();
  }, 820);
}
function replayRun(final, record, live) {
  const moves = new Map(record || []);
  watchRun(
    final.t,
    (root) => {
      root.innerHTML =
        '<div id="time" hidden></div><div id="stats" class="status"></div><pre class="field"></pre><div class="status" id="hint"></div>';
      let run, rival, scan, fx;
      return (tick) => {
        if (!run || tick < run.t) {
          run = new Arcade.Run(game, final.seed, final.ai);
          if (train && final.kit) run.equip(final.kit);
          if (train && ticket?.ghost) rival = new Arcade.Run(game, final.seed);
          scan = fx = null;
        }
        while (run.t < tick && !run.done) {
          const k = moves.get(run.t + 1),
            score = run.score,
            load = run.load;
          if (live) run.step(live[2 * run.t + 2], live[2 * run.t + 3]);
          else run.step(k);
          if (rival && !rival.done) rival.step(ghost.keys.get(rival.t + 1));
          if (hush && (k === "P" || k === "F" || run.t === 1))
            scan = {
              x: run.p % 25,
              y: Math.floor(run.p / 25),
              t: run.t,
              r: k === "F" ? 13 : 7,
            };
          if (run.score !== score || run.load !== load) {
            const pos = train ? run.body[0] : sky ? run.players[side].p : run.p;
            fx = { x: pos % 25, y: Math.floor(pos / 25), t: run.t };
          }
        }
        paintRun(run, rival, scan, fx, root);
      };
    },
    korean,
  );
}
function finish(liveMoves) {
  Growth.send("finish");
  cancelGesture();
  active = false;
  document.body.classList.remove("live");
  const n = serial,
    v = a.score,
    key = storage + a.seed + ":" + mode;
  if (!sky && v > Number(localStorage.getItem(key) || 0))
    localStorage.setItem(key, v);
  if (film?.cinema())
    film.finish(
      hush ? a.won : sky ? a.scores[side] > a.scores[1 - side] : !a.reason,
    );
  else if (!hush) beep(160, 0.5);
  main.innerHTML =
    topbar +
    title(
      sky
        ? a.scores[side] === a.scores[1 - side]
          ? "DRAW"
          : a.scores[side] > a.scores[1 - side]
            ? "YOU WIN"
            : "DEFEAT"
        : hush && a.won
          ? "ESCAPED"
          : "GAME OVER",
    ) +
    "<h2>" +
    (sky
      ? a.scores[side] + " : " + a.scores[1 - side]
      : hush && !v
        ? "NO ESCAPE"
        : score(v)) +
    '</h2><p id="result">' +
    (ticket
      ? "VERIFYING..."
      : mode === "live"
        ? "MATCH COMPLETE"
        : mode === "trial"
          ? "TRIAL · NO RP"
          : "PRACTICE") +
    '</p><div class="stack">' +
    (mode === "live" ? "" : btn("retry", "▶ RETRY", "primary")) +
    btn("home", "MENU") +
    btn("board", "RANKING") +
    btn("share", "COPY CHALLENGE") +
    (train
      ? btn(
          "journey",
          korean ? "차고지 · 구조 운행" : "DEPOT · RESCUE",
          "primary",
        )
      : "") +
    "</div>";
  Display.refresh();
  if (train && mode !== "trial") Journey.complete(a, rpc);
  if (train)
    $('[data-id="journey"]').textContent = korean
      ? "차고지 · 구조 운행"
      : "DEPOT · RESCUE";
  if (hush) {
    const trail = [26, ...a.trail.map((t) => t[0]), a.p]
      .filter((p, i, arr) => !i || p !== arr[i - 1])
      .slice(-8);
    const path = trail
      .map((p, i) => (i ? "↑→↓←"[Arcade.D.indexOf(p - trail[i - 1])] : ""))
      .join("");
    const reason = a.won
      ? korean
        ? "탈출 성공"
        : "Escaped"
      : a.danger === 0
        ? korean
          ? "추적자에게 붙잡혔어요"
          : "Caught by the hunter"
        : korean
          ? "시간이 다 됐어요"
          : "Time expired";
    $("#result").insertAdjacentHTML(
      "afterend",
      "<p>" +
        reason +
        " · " +
        (2 - a.keys.length) +
        "/2 " +
        (korean ? "열쇠" : "keys") +
        "</p>" +
        (path
          ? "<small>" +
            (korean ? "마지막 발걸음 " : "Last steps ") +
            path +
            "</small>"
          : ""),
    );
  }
  if (sky && a.scores[side] < a.scores[1 - side])
    $("#result").insertAdjacentHTML(
      "afterend",
      "<p>" +
        (korean
          ? "영역 점수가 부족해요. 별을 감싸고 내 땅으로 돌아오세요."
          : "Behind on territory. Loop around stars and return home.") +
        "</p>",
    );
  if (train && a.reason)
    $("#result").insertAdjacentHTML(
      "afterend",
      "<p>" +
        (a.reason === "BROKEN RAIL"
          ? korean
            ? "빨간 선로로 진입했어요. 갈림길 전에 탭하세요."
            : "Tap before the red switch to take a safe rail."
          : korean
            ? "객차와 충돌했어요. 아래 노선도의 꼬리를 피하세요."
            : "Avoid your tail on the route map.") +
        "</p>",
    );
  if (train && a.reason)
    $("#result").insertAdjacentHTML(
      "beforebegin",
      "<em>" + a.reason + " · " + a.crossed + " SWITCHES</em>",
    );
  if (!sky && localStorage.getItem(key))
    $("#result").insertAdjacentHTML(
      "afterend",
      "<small>PERSONAL BEST · " +
        score(+localStorage.getItem(key)) +
        "</small>",
    );
  if (train && window.RailUI?.on()) {
    RailUI.report(
      a,
      +localStorage.getItem(key) || 0,
      mode,
      main.querySelector(".stack > small"),
    );
  }
  if (a.t > 0) {
    const button = document.createElement("button");
    button.textContent = korean ? "다시보기" : "REPLAY";
    button.className = "replay-open";
    button.type = "button";
    const final = a,
      record = inputs;
    button.onclick = () => replayRun(final, record, liveMoves);
    main.querySelector(".rail-actions,.stack").append(button);
  }
  if (ticket)
    api(mode === "rescue" ? "rescue" : "finish", { id: ticket.id, inputs })
      .then((b) => {
        if (serial !== n || !$("#result")) return;
        if (train && b.wallet) Depot.accept(b);
        if (train && b.wallet && $(".report #result")) {
          RailUI.reward(b);
          return;
        }
        $("#result").textContent =
          (b.wallet ? "+" + b.earned + " RP · " + b.wallet.rp + " RP · " : "") +
          (mode === "rescue"
            ? "RESCUE"
            : "VERIFIED · " +
              (b.rows?.find((r) => r.mine)?.pos
                ? "BEST #" + b.rows.find((r) => r.mine).pos
                : "NO RANK"));
        if (hush && b.ghost) {
          const rival = new Arcade.Run(game, ticket.seed),
            moves = new Map(b.ghost.inputs);
          while (!rival.done) rival.step(moves.get(rival.t + 1));
          const path = new Set(a.trail.map((v) => v[0])),
            best = new Set(rival.trail.map((v) => v[0]));
          main.insertAdjacentHTML(
            "beforeend",
            'YOU + / RIVAL x / BOTH *<pre class="art">' +
              a.map
                .map(
                  (c, i) =>
                    (path.has(i)
                      ? best.has(i)
                        ? "*"
                        : "+"
                      : best.has(i)
                        ? "x"
                        : c) + (i % 25 === 24 ? "\n" : ""),
                )
                .join("") +
              "</pre>",
          );
        }
      })
      .catch(() => {
        if (n === serial && $("#result"))
          $("#result").textContent =
            train && korean
              ? "기록 확인 실패 · 기기 저장"
              : "UNVERIFIED · LOCAL ONLY";
      });
}
setInterval(() => {
  if (!active || paused || mode === "live") return;
  let changed = false;
  while (performance.now() >= clock && !a.done) {
    const k = queue.shift();
    if (k) inputs.push([a.t + 1, k]);
    const prev = a.load,
      old = a.score;
    const prior = hush
      ? { p: a.p, keys: a.keys.length, danger: a.danger, hunter: a.hunter }
      : train
        ? {
            pos: a.body[0],
            load: prev,
            saved: a.saved,
            crossed: a.crossed,
            brakes: a.brakes,
          }
        : null;
    a.step(k);
    if (film?.cinema()) {
      if (train) film.train(a, prior, k);
      if (hush) film.hush(a, prior, k);
    } else if (train && a.kit && !muted) {
      if (a.auto && a.t === a.auto) beep(880, 0.17);
      const hz = [176, 207, 247, 294, 130][a.kit.engine];
      if (a.t === 1) {
        beep(hz, 0.65);
        beep(hz * 1.5, 0.54);
      }
      if (a.next === a.t + 1) beep(hz * 0.44, 0.055);
    }
    if (hush && !muted && !film?.cinema()) HushMotion.audio(sound, a, prior, k);
    ghost?.step(ghost.keys.get(ghost.t + 1));
    if (hush && (k === "P" || k === "F" || a.t === 1))
      pulse = {
        x: a.p % 25,
        y: Math.floor(a.p / 25),
        t: a.t,
        r: k === "F" ? 13 : 7,
      };
    if (prev !== a.load || old !== a.score) {
      const cp = train ? a.body[0] : sky ? a.players[side].p : a.p;
      burst = { x: cp % 25, y: Math.floor(cp / 25), t: a.t };
      beep(660, 0.13);
    }
    if (train && a.next === a.t + 1) beep(108, 0.04);

    if (ticket && mode !== "rescue" && a.t % 200 === 0 && !a.done)
      api("ping", { id: ticket.id }).catch(() => {});
    clock += 100;
    changed = true;
  }
  if (changed) render();
  if (a.done) {
    if (
      hush &&
      !a.won &&
      a.danger === 0 &&
      document.documentElement.dataset.graphics === "cinema" &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      active = false;
      const n = serial;
      setTimeout(() => {
        if (serial === n) finish();
      }, 465);
    } else finish();
  }
}, 32);
async function match(invite = "", retry = false) {
  const n = ++serial;
  if (!retry) {
    code = invite;
    retries = 0;
    room = null;
    mode = "live";
    ticket = null;
    message(
      invite
        ? 'FRIEND ROOM · SHARE LINK<input readonly aria-label="Invite" value="' +
            location.origin +
            location.pathname +
            "?room=" +
            code +
            '">' +
            btn("copy", "COPY LINK")
        : "FINDING A RIVAL...",
    );
  }
  try {
    await login();
  } catch {
    if (serial === n) message("SIGN IN UNAVAILABLE");
    return;
  }
  if (serial !== n) return;
  const s = (socket = new WebSocket(
    base.replace("https", "wss") + "/functions/v1/arcade",
  ));
  let ended = false,
    previous = {},
    stamp = 0;
  s.onopen = () =>
    s.send(JSON.stringify({ token: session.access_token, country, code }));
  s.onmessage = (e) => {
    if (n !== serial) return;
    const m = JSON.parse(e.data);
    if (m.state === "void" || (room && room !== m.id)) {
      ended = true;
      home();
      message("MATCH VOID · NO RATING CHANGE");
      return;
    }
    room = m.id;
    if (m.state === "waiting") return;
    side = m.side;
    if (
      !active ||
      Object.keys(m.moves).some(
        (k) => previous[k] !== m.moves[k] && +k < 2 * (a.t + 1),
      )
    ) {
      if (!active) Growth.send("start");
      a = new Arcade.Run(game, m.id);
      active = true;
      paused = false;
      field();
    }
    previous = m.moves;
    stamp = m.tick >= 0 ? performance.now() : 0;
    const prev = a.scores[side];
    while (a.t < m.tick && !a.done)
      a.step(previous[2 * a.t + 2], previous[2 * a.t + 3]);
    render();
    if (prev !== a.scores[side])
      burst = {
        x: a.players[side].p % 25,
        y: Math.floor(a.players[side].p / 25),
        t: a.t,
      };
    if (m.tick < 0)
      $("#hint").textContent = "READY · " + Math.ceil(-m.tick / 10);
    if (m.state === "done") {
      ended = true;
      finish(previous);
    }
  };
  const timer = setInterval(() => {
    if (n !== serial || ended || s.readyState > 1) {
      clearInterval(timer);
      return;
    }
    if (
      active &&
      stamp &&
      performance.now() - stamp > 100 &&
      !a.done &&
      performance.now() - stamp < 300
    ) {
      a.step(previous[2 * a.t + 2], previous[2 * a.t + 3]);
      render();
    }
  }, 100);
  s.onclose = () => {
    if (ended || serial !== n) return;
    if (retries++ < 6)
      setTimeout(() => {
        if (serial === n) match(code, true);
      }, 950);
    else {
      home();
      message("CONNECTION LOST");
    }
  };
}
function move(k) {
  if (!active || paused || modal.open || a.t < a.auto) return;
  if (mode === "live") {
    if (socket?.readyState === 1) {
      socket.send(k);
      $("#hint").textContent = "TURN " + k + " · SYNC";
    }
  } else if (queue.length < 5) queue.push(k);
  if (!hush) beep(290, 0.06);
}
function pause() {
  cancelGesture();
  if (!active || mode === "live") return;
  paused = !paused;
  spatialAudio();
  if (paused) {
    modal.innerHTML = title("PAUSED") + btn("pause", "RESUME");
    modal.showModal();
    Display.refresh();
  } else {
    modal.close();
    clock = performance.now() + 100;
  }
}
modal.oncancel = (e) => {
  e.preventDefault();
  if (paused) pause();
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden && !paused) pause();
  if (document.hidden || mode === "live") spatialAudio();
});
document.addEventListener("click", (e) => {
  const id = e.target.closest("button")?.dataset.id;
  if (!id) return;
  if (!sound && window.AudioContext) sound = new AudioContext();
  sound?.resume();
  if (!muted) film?.prepare(sound);
  if (id === "practice" && socket) home();
  const actions = {
    home,
    journey: () => train && Depot.open(),
    classic: () => train && Journey.open(main, topbar, rpc),
    share: async () => {
      const text =
        names[index] +
        " · " +
        (sky
          ? a.scores[side] + " : " + a.scores[1 - side]
          : hush && !a.won
            ? "NO ESCAPE"
            : score(a.score)) +
        " · " +
        (a.t / 10).toFixed(1) +
        "s · " +
        (mode === "practice"
          ? "Practice"
          : mode === "daily"
            ? a.seed
            : mode === "rescue"
              ? "Rescue"
              : mode === "trial"
                ? "Trial"
                : "Live") +
        "\n" +
        location.origin +
        location.pathname +
        "?utm_campaign=challenge";
      try {
        await navigator.clipboard.writeText(text);
        Growth.send("copy");
        e.target.closest("button").textContent = korean
          ? "복사 완료"
          : "COPIED";
      } catch {
        prompt("Copy challenge", text);
      }
    },
    retry: () =>
      ["rescue", "trial"].includes(mode)
        ? Depot.open()
        : start(mode === "daily"),
    practice: () => {
      const level = $("select")?.value;
      preview(() => start(false, level));
    },
    daily: () => preview(() => start(true)),
    board,
    help: () => (train && window.RailUI?.on() ? RailUI.guide() : guide(false)),
    railLang: () => {
      korean = !korean;
      RailUI.guide();
    },
    ko: () => guide(true),
    pause,
    match: () => preview(() => match()),
    friend: () => preview(() => match(crypto.randomUUID())),
    copy: async () => {
      await navigator.clipboard.writeText($("input").value);
      e.target.textContent = "COPIED";
    },
    audio: () => {
      muted = !muted;
      spatialAudio();
      e.target.textContent = muted ? "OFF" : "SFX";
    },
  };
  actions[id]?.();
  if (["help", "ko", "board"].includes(id)) Display.refresh();
});
// Capture on a stable element. The board replaces its glyph nodes every tick.
let gesture;
function cancelGesture() {
  clearTimeout(gesture?.timer);
  gesture = null;
}
function steer(e) {
  const g = gesture;
  if (!g || e.pointerId !== g.id || g.used) return;
  const dx = e.clientX - g.x,
    dy = e.clientY - g.y;
  const distance = Math.max(Math.abs(dx), Math.abs(dy));
  const threshold = g.dragged ? (hush ? 23 : 16) : train ? 24 : 14;
  if (distance < threshold) return;
  clearTimeout(g.timer);
  const dir =
    Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "R" : "L") : dy > 0 ? "D" : "U";
  if (train) {
    move(dir === "U" ? "K" : dir === "D" ? "B" : "S");
    g.used = true;
    return;
  }
  // The train and sky move automatically. Hush takes one step per drag segment.
  if (hush || g.dir !== dir) move(dir);
  g.dir = dir;
  g.dragged = true;
  g.x = e.clientX;
  g.y = e.clientY;
}
document.addEventListener("pointerdown", (e) => {
  if (
    !active ||
    paused ||
    modal.open ||
    !e.isPrimary ||
    e.button !== 0 ||
    e.target.closest("button,dialog")
  )
    return;
  cancelGesture();
  main.setPointerCapture(e.pointerId);
  const g = (gesture = { id: e.pointerId, x: e.clientX, y: e.clientY });
  if (hush)
    g.timer = setTimeout(() => {
      if (gesture !== g || g.dragged) return;
      g.used = true;
      move("F");
    }, 430);
});
document.addEventListener("pointermove", steer);
document.addEventListener("pointerup", (e) => {
  const g = gesture;
  if (!g || e.pointerId !== g.id) return;
  if (!g.dragged) steer(e);
  cancelGesture();
  if (g.used || g.dragged) return;
  if (train) move("S");
  else if (hush) move("P");
  else if (sky)
    move("URDL"[(a.players[side].d + (g.x < innerWidth / 2 ? 3 : 1)) % 4]);
});
for (const event of ["pointercancel", "lostpointercapture"]) {
  document.addEventListener(event, (e) => {
    if (gesture?.id === e.pointerId) cancelGesture();
  });
}
window.addEventListener("blur", cancelGesture);
document.onkeydown = (e) => {
  if (!active) return;
  let k = e.key.toUpperCase();
  if (k === "P" || k === "ESCAPE") {
    if (!e.repeat) pause();
    return;
  }
  if (paused) return;
  k = train
    ? { B: "B", K: "K", " ": "S", ARROWRIGHT: "S", ARROWLEFT: "S" }[k]
    : {
        ARROWUP: "U",
        ARROWDOWN: "D",
        ARROWLEFT: "L",
        ARROWRIGHT: "R",
        " ": hush ? "P" : null,
        F: hush ? "F" : null,
      }[k];
  if (k) {
    e.preventDefault();
    move(k);
  }
};
if (index > 0) Growth.init(rpc);
if (train) Journey.init(rpc);
home();
if (index > 0)
  fetch("https://www.cloudflare.com/cdn-cgi/trace")
    .then((r) => r.text())
    .then((t) => (country = t.match(/^loc=([A-Z]{2})/m)?.[1] || "ZZ"))
    .catch(() => {});
const invite = new URLSearchParams(location.search).get("room");
if (sky && /^[a-f0-9-]{36}$/.test(invite)) preview(() => match(invite));
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js").catch(() => {});

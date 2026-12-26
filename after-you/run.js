let run,
  timer,
  key = "",
  touch,
  freezeNext = false,
  historyFrames = [],
  saved,
  practice,
  cut = 0;
const closeGate = (p, s) =>
  [3, 6, 9].includes(Math.floor(p / 9)) &&
  p % 9 !== 1 + ((s + Math.floor(p / 9) * 3 + Math.floor(p / 27)) % 7);
function initial(seed, echoes = []) {
  return {
    seed,
    echoes,
    at: 112,
    t: 0,
    stamp: 0,
    core: false,
    debt: 0,
    frozen: 0,
    hit: new Set(),
    moves: "",
    help: 0,
  };
}
function advance(r, k) {
  const i = ++r.t;
  r.moves += k;
  if (k === "F" && !r.frozen) r.frozen = i;
  const b = r.at + ({ L: -1, R: 1, U: -9, D: 9 }[k] || 0);
  if (
    b >= 0 &&
    b < 117 &&
    Math.abs((b % 9) - (r.at % 9)) <= 1 &&
    !closeGate(b, r.seed)
  )
    r.at = b;
  if (r.at === 63 + ((r.seed * 5) % 9)) r.core = true;
  r.stamp = i - (r.frozen ? Math.min(i - r.frozen + 1, 10) : 0);
  const ghosts = r.echoes.map((g) => g.path[r.stamp - 1]);
  if (!r.frozen || i >= r.frozen + 10) {
    ghosts.forEach((p, n) => {
      if (p === r.at && i > 5 && !r.hit.has(n)) {
        r.debt += 10;
        r.hit.add(n);
      }
    });
    if (laser(r, r.at)) {
      if (ghosts.some(plate)) r.help++;
      else r.debt += 3;
    }
  }
  r.win = r.at === 4 && r.core && i + r.debt <= 150;
  r.done = r.win || i + r.debt >= 150;
}
const laser = (r, p) =>
  [2, 5, 8].includes(Math.floor(p / 9)) &&
  ((p % 9) + Math.floor(r.stamp / 3) + r.seed) % 5 === 0;
const plate = (p) => [4, 7, 10].includes(Math.floor(p / 9));
function stationHome() {
  clearInterval(timer);
  run = null;
  root.innerHTML =
    tabs() +
    '<h1>AFTER YOU</h1><div class="tag">ORBITAL STATION　/　30 SEC</div><div id="hero"><canvas width="840" height="408"></canvas><h2>' +
    tr(
      "내가 지나간 길이 누군가의 탈출로가 된다",
      "Your footsteps can save the next pilot",
    ) +
    "</h2><p>" +
    tr(
      "금빛 코어를 들고 위쪽 탈출선으로 이동하세요.",
      "Take the gold core to the escape pod above.",
    ) +
    '</p></div><div id="best"></div>' +
    button(
      "start",
      data.offline || data.paused
        ? tr("연습 출발", "Practice")
        : tr("탈출 시작", "Start escape"),
      "primary",
    ) +
    '<div class="row">' +
    button("guide", tr("조작 안내", "Guide")) +
    button("rank", tr("오늘의 순위", "Daily ranks")) +
    button("practice", tr("혼자 연습", "Solo")) +
    "</div>" +
    go("one-planet", "ONE PLANET");
  updateBest();
  const c = $("canvas").getContext("2d");
  function hero(t) {
    if (!c.canvas.isConnected) return;
    c.clearRect(0, 0, 840, 408);
    for (let n = 9; n >= 0; n--) {
      let q = ((n + t / 1600) % 10) / 10,
        z = q * q;
      c.strokeStyle = "rgba(126,221,255," + (0.16 + z * 0.5) + ")";
      c.lineWidth = 1 + z * 6;
      c.beginPath();
      for (let j = 0; j < 8; j++) {
        let a = ((j + 0.5) * Math.PI) / 4;
        c.lineTo(420 + Math.cos(a) * 660 * z, 184 + Math.sin(a) * 430 * z);
      }
      c.closePath();
      c.stroke();
    }
    for (let i = -3; i <= 3; i++)
      person(
        c,
        420 + i * 93,
        308 - Math.abs(i) * 36 + Math.sin(t / 300 + i) * 6,
        90 - Math.abs(i) * 12,
        i !== 0,
      );
    requestAnimationFrame(hero);
  }
  requestAnimationFrame(hero);
}
function updateBest() {
  if ($("#best"))
    $("#best").innerHTML =
      "<small>" +
      status() +
      " · " +
      tr(
        ["일반", "생태", "첨단", "긴급 구조"][data.boost || 0],
        ["BASE", "BIO", "TECH", "SOS"][data.boost || 0],
      ) +
      " · " +
      tr("오늘 최고", "BEST") +
      " " +
      (data.best ? data.best / 5 + "s" : "—") +
      " · " +
      tr("구조 기여", "ASSISTS") +
      " " +
      (data.helped || 0) +
      "</small>";
}
function person(c, x, y, s, echo) {
  c.save();
  c.translate(x, y);
  c.scale(s / 100, s / 100);
  const col = echo ? "#68d8ff" : "#ecfff4";
  c.globalAlpha = echo ? 0.5 : 1;
  c.shadowBlur = echo ? 15 : 8;
  c.shadowColor = col;
  if (mode === "ascii") {
    c.fillStyle = col;
    c.font = "bold 76px monospace";
    c.textAlign = "center";
    c.fillText(echo ? "&" : "@", 0, 20);
    c.restore();
    return;
  }
  const g = c.createLinearGradient(-34, 0, 33, 0);
  g.addColorStop(0, "#30516b");
  g.addColorStop(0.4, col);
  g.addColorStop(1, "#527897");
  c.fillStyle = g;
  for (const [a, b, w, h] of [
    [-24, 14, 18, 28],
    [6, 14, 18, 28],
    [-37, -10, 74, 27],
    [-26, -19, 52, 45],
    [-27, -50, 54, 43],
  ]) {
    c.beginPath();
    c.roundRect(a, b, w, h, mode === "pixel" ? 1 : Math.min(w, h) * 0.36);
    c.fill();
  }
  c.fillStyle = "#08192f";
  c.beginPath();
  c.roundRect(-22, -42, 44, 23, 9);
  c.fill();
  c.fillStyle = echo ? "#85fff8" : "#ffbe68";
  c.fillRect(-17, -38, 32, 6);
  c.fillRect(-12, 2, 24, 8);
  c.restore();
}
function paint(r) {
  const c = $("#deck").getContext("2d"),
    s = 80,
    xy = (p) => [((p % 9) + 0.5) * s, (Math.floor(p / 9) + 0.5) * s];
  c.clearRect(0, 0, 720, 1040);
  const deck = c.createLinearGradient(0, 0, 720, 1040);
  deck.addColorStop(0, "#1a364be0");
  deck.addColorStop(0.4, "#060f1ae0");
  deck.addColorStop(1, "#132f49ed");
  c.fillStyle = deck;
  c.fillRect(0, 0, 720, 1040);
  if (r.debt + r.t >= 110) {
    c.fillStyle =
      "rgba(244,41,32," + (0.08 + 0.05 * Math.sin(r.t * 0.45)) + ")";
    c.fillRect(0, 0, 720, 1040);
  }
  for (let i = 0; i < 35; i++) {
    c.fillStyle = "#ffc99188";
    c.fillRect(
      (i * 135.6 + r.t * 4) % 720,
      (i * 91.2 + r.t * 5) % 1040,
      2 + (i % 4),
      3,
    );
  }
  const pts = r.echoes.map((g) => g.path[r.stamp - 1]).filter(Number.isFinite),
    safe = pts.some(plate),
    frozen = r.frozen && r.t < r.frozen + 10;
  for (let p = 0; p < 117; p++) {
    const [x, y] = xy(p),
      wall = closeGate(p, r.seed),
      hot = laser(r, p),
      core = !r.core && p === 63 + ((r.seed * 5) % 9),
      exit = p === 4;
    c.fillStyle = wall ? "#172037" : plate(p) ? "#16405299" : "#152b4866";
    c.fillRect(x - 39, y - 39, 78, 78);
    if (!wall && mode === "cinema") {
      c.strokeStyle = "#9cdfff26";
      c.lineWidth = 2;
      c.strokeRect(x - 34, y - 35, 68, 68);
      c.fillStyle = "#9edaff26";
      c.fillRect(x - 25, y + 29, 20, 2);
      if (p % 9 === 0 || p % 9 === 8) {
        c.fillStyle = "#ffbe6b";
        c.fillRect(x + (p % 9 === 0 ? -38 : 33), y - 19, 5, 38);
      }
    }
    if (wall) {
      c.fillStyle = "#677e98";
      c.fillRect(x - 39, y - 33, 78, 8);
      c.fillStyle = "#040b17";
      c.fillRect(x - 39, y + 13, 78, 26);
    }
    const col = hot
      ? safe || frozen
        ? "#6dccec"
        : "#ff4759"
      : exit
        ? "#85ffca"
        : core
          ? "#ffce6a"
          : "#63acc8";
    c.fillStyle = col;
    c.textAlign = "center";
    c.font = "bold 43px monospace";
    if (mode === "ascii") {
      c.fillText(
        exit ? "E" : core ? "*" : wall ? "#" : hot ? "!" : plate(p) ? "=" : ".",
        x,
        y + 14,
      );
      continue;
    }
    if (exit || core || hot) {
      c.shadowBlur = 21;
      c.shadowColor = col;
      if (hot) c.fillRect(x - 37, y - 5, 74, 10);
      else if (core) {
        c.save();
        c.translate(x, y);
        c.rotate(Math.PI / 4);
        c.fillRect(-17, -17, 34, 34);
        c.fillStyle = "#fff6ca";
        c.fillRect(-9, -9, 18, 18);
        c.restore();
      } else c.fillText("⇧", x, y + 13);
      c.shadowBlur = 0;
    } else if (!wall) {
      c.fillRect(x - 35, y - 35, plate(p) ? 22 : 4, 3);
      c.fillRect(x + 31, y + 31, 4, 3);
    }
  }
  if (mode === "cinema") {
    for (const g of r.echoes) {
      const points = g.path.slice(Math.max(0, r.stamp - 6), r.stamp);
      c.strokeStyle = "#69dfff66";
      c.lineWidth = 7;
      c.beginPath();
      for (const p of points) c.lineTo(...xy(p));
      c.stroke();
    }
  }
  for (const p of pts) person(c, ...xy(p), 65, true);
  person(c, ...xy(r.at), 80, false);
  if (frozen) {
    c.strokeStyle = "#93eaff";
    c.lineWidth = 6;
    c.strokeRect(3, 3, 714, 1034);
  }
  $("#clock").textContent =
    (Math.max(0, 150 - r.t - r.debt) / 5).toFixed(1) + "s";
  $("#clock").className = r.t + r.debt > 110 ? "hot" : "";
  $("#cargo").textContent = r.core
    ? tr("◆ 탈출선으로", "◆ Reach exit")
    : tr("◇ 코어 찾기", "◇ Find core");
  $("#hint").textContent = frozen
    ? tr("시간 정지", "Frozen")
    : safe
      ? tr("잔상이 레이저를 껐습니다", "Echo disabled lasers")
      : tr("잔상 ", "Echoes ") +
        pts.length +
        " · −" +
        (r.debt / 5).toFixed(1) +
        "s";
}
function board() {
  return '<div class="row"><b id="cargo"></b><output id="clock"></output></div><canvas id="deck" width="720" height="1040"></canvas><p id="hint"></p>';
}
function snapshot() {
  historyFrames.push({ ...run, hit: null, moves: null });
  paint(run);
}
function step() {
  if (screen !== "run") return;
  const prev = run.debt,
    core = run.core;
  advance(run, freezeNext ? "F" : key || ".");
  freezeNext = false;
  if (prev !== run.debt || core !== run.core) blip(2);
  snapshot();
  if (run.done) endRun();
}
function startRun() {
  screen = "run";
  document.documentElement.scrollTop = 0;
  historyFrames = [];
  key = "";
  touch = null;
  freezeNext = false;
  run = initial(data.seed, practice ? [] : data.echoes || []);
  root.innerHTML =
    board() +
    "<small>" +
    tr(
      "밀어서 이동 · 손을 떼면 정지 · 길게 눌러 시간 정지",
      "Drag to move · Release to stop · Hold to freeze",
    ) +
    '</small><div class="row">' +
    button("quit", tr("나가기", "Exit")) +
    button("freeze", tr("정지 2초", "Freeze 2s")) +
    "</div>";
  const el = $("#deck");
  el.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    el.setPointerCapture(e.pointerId);
    touch = [e.clientX, e.clientY];
    cut = setTimeout(() => {
      if (touch && !key) freeze();
    }, 430);
  };
  el.onpointermove = (e) => {
    if (!touch || !e.isPrimary) return;
    const x = e.clientX - touch[0],
      y = e.clientY - touch[1];
    if (Math.max(Math.abs(x), Math.abs(y)) < 10) return;
    clearTimeout(cut);
    key = Math.abs(x) > Math.abs(y) ? (x > 0 ? "R" : "L") : y > 0 ? "D" : "U";
    touch = [e.clientX, e.clientY];
  };
  el.onpointerup =
    el.onpointercancel =
    el.onlostpointercapture =
      () => {
        clearTimeout(cut);
        touch = null;
        key = "";
      };
  snapshot();
  const zero = performance.now();
  timer = setInterval(() => {
    const due = Math.floor((performance.now() - zero) / 200);
    while (screen === "run" && !run.done && run.t < due) step();
  }, 40);
}
function freeze() {
  if (screen === "run" && !run.frozen) {
    freezeNext = true;
    $("[data-do=freeze]").disabled = true;
  }
}
onkeydown = (e) => {
  if (screen !== "run") return;
  const k = { ArrowUp: "U", ArrowDown: "D", ArrowRight: "R", ArrowLeft: "L" }[
    e.key
  ];
  if (k || e.code === "Space") {
    e.preventDefault();
    if (k) key = k;
    else freeze();
  }
};
onkeyup = () => (key = "");
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    key = "";
    touch = null;
  }
});
async function endRun() {
  clearInterval(timer);
  screen = "end";
  busy = true;
  saved = null;
  root.innerHTML =
    "<h1>AFTER YOU</h1><p>" +
    tr("비행 기록 확인 중…", "Checking flight…") +
    "</p>";
  if (!practice && run.win)
    try {
      saved = await api("finish", { ticket: data.ticket, moves: run.moves });
      data = saved;
    } catch {}
  busy = false;
  results();
}
function results() {
  screen = "end";
  const text = !run.win
    ? tr("시간 초과", "Time expired")
    : practice
      ? tr("연습 성공 · 정착 기록 없음", "Practice complete")
      : !saved
        ? tr("탈출 성공 · 서버 미확인", "Escaped · Not verified")
        : saved.settled
          ? tr("새 정착민이 도착했습니다", "A settler has arrived")
          : tr(
              "오늘의 정착 완료 · 기록 갱신 가능",
              "Today’s settler is already home",
            );
  root.innerHTML =
    '<h1>AFTER YOU</h1><div class="panel" id="summary"><h2>' +
    text +
    '</h2><output id="clock">' +
    (Math.min(150, run.t + run.debt) / 5).toFixed(1) +
    "s</output><p>" +
    tr("잔상 충돌 ", "Echo collisions ") +
    run.hit.size +
    " · " +
    tr("레이저 방어 ", "Laser saves ") +
    run.help +
    "</p></div>" +
    go("one-planet", tr("정착민 확인", "Visit planet")) +
    button(
      practice ? "practice" : "start",
      tr("다시 도전", "Retry"),
      "primary",
    ) +
    '<div class="row">' +
    button("watch", tr("다시보기", "Replay")) +
    button("share", tr("공유", "Share")) +
    button("home", tr("메뉴", "Menu")) +
    "</div>";
}
async function stationAction(id) {
  if (id === "guide")
    dialog(
      tr("탈출 안내", "Escape guide"),
      '<div class="drill"><i>◆</i><b>⇧</b><span>●</span></div>' +
        tr(
          "<section>① 흰 우주비행사가 나입니다. 화면을 밀면 그 방향으로 계속 이동하고, 손을 떼면 멈춰요. 가로벽의 틈을 찾으세요.</section><section>② 금빛 코어 ◆를 챙겨 위쪽 초록 출구로 이동하세요. 30초 안에 도착해야 합니다.</section><section>③ 움직이는 빨간 레이저는 0.6초, 파란 잔상과의 첫 충돌은 2초를 잃습니다. 1초간 출발 보호가 적용됩니다. 길게 눌러 한 번만 2초간 시간을 멈추세요. 내 제한 시간은 계속 흐릅니다.</section><section>④ 다른 사람의 잔상이 청록색 바닥을 밟으면 레이저가 꺼집니다. 오늘 첫 탈출은 정착민 1명, 이후엔 기록과 구조 기여도를 겨룹니다. 매일 UTC 0시 초기화.</section>",
          "<section>Drag to keep moving. Release to stop. Use gaps in bulkheads. Keys work too.</section><section>Collect ◆ and reach the green exit in 30 seconds. Lasers cost 0.6s. Each echo costs 2s on first contact after a 1s grace period.</section><section>Hold or press Space once to freeze echoes and lasers for 2s. Your clock keeps running. Echoes on teal plates disable lasers.</section><section>First daily escape sends one settler. Improve your time and help others until midnight UTC.</section>",
        ),
    );
  if (id === "rank")
    dialog(
      tr("오늘의 탈출", "Daily escapes"),
      (data.leaders || [])
        .map(
          (v, i) =>
            "<section>#" +
            (i + 1) +
            "　" +
            (v.mine ? tr("나", "You") : v.pilot) +
            "　" +
            v.ticks / 5 +
            "s　✦ " +
            v.assists +
            "</section>",
        )
        .join("") || tr("첫 탈출에 도전하세요", "Be the first to escape"),
    );
  if (id === "freeze") freeze();
  if (id === "quit") {
    clearInterval(timer);
    home();
  }
  if (id === "practice" || id === "start") {
    practice = id === "practice" || data.offline || data.paused;
    if (!practice) {
      busy = true;
      note(tr("잔상 동기화 중…", "Syncing echoes…"));
      data = await api("start");
      $("#notice").textContent = "";
    }
    startRun();
  }
  if (id === "watch") {
    screen = "watch";
    root.innerHTML =
      board() +
      '<input aria-label="Replay" type="range" min="0" max="' +
      (historyFrames.length - 1) +
      '" value="0">' +
      button("back", tr("결과로", "Results"), "primary");
    const el = $("input");
    el.oninput = () => {
      clearInterval(timer);
      paint(historyFrames[+el.value]);
    };
    paint(historyFrames[0]);
    timer = setInterval(() => {
      if (+el.value === historyFrames.length - 1) return clearInterval(timer);
      el.value++;
      paint(historyFrames[+el.value]);
    }, 200);
  }
  if (id === "back") {
    clearInterval(timer);
    results();
  }
}
boot();

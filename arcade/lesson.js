// Short, untimed examples. No match, ticket or input recording until Start.
let korean = navigator.language.toLowerCase().startsWith("ko");
const lessons = {
  "last-train": [
    ["승객을 태워 A역에 내려 주세요", "Bring passengers to station A"],
    [
      "탭 · 선로 바꾸기",
      "열차 @는 자동으로 달려요. 빨간 X를 향하면 아무 곳이나 탭해 화살표를 바꾸세요.",
      "TAP · SWITCH",
      "Your train @ moves on its own. Tap anywhere to point the arrow away from the broken rail X.",
    ],
    [
      "숫자 역 · 승객 태우기",
      "5를 지나면 다섯 명이 타고 열차가 길어져요. 자기 꼬리와 부딪히면 끝입니다.",
      "PICK UP · 5",
      "Pass 5 to take five passengers aboard. Your train grows. Don't hit your tail.",
    ],
    [
      "A역 · 점수 확정",
      "A에 도착하면 승객이 내리고 점수가 올라요. 아래로 밀면 제동, 위로 밀면 다음 A를 건너뜁니다.",
      "DELIVER · A",
      "Reach A to unload and score. Swipe down to brake or up to skip the next depot for a multiplier.",
    ],
  ],
  hush: [
    ["열쇠 k 두 개를 모아 E로 탈출하세요", "Find both keys k and escape at E"],
    [
      "탭 · 어둠 밝히기",
      "내 위치는 @입니다. 화면을 톡 누르면 벽 #과 길이 잠깐 보여요. 길게 누르면 더 멀리 보입니다.",
      "TAP · SONAR",
      "You are @. Tap to reveal the walls # and paths for a moment. Hold to see farther.",
    ],
    [
      "드래그 · 열쇠 모으기",
      "빈 길을 따라 손가락을 밀어 두 개의 k를 지나세요. 손을 떼지 않고도 방향을 바꿀 수 있어요.",
      "DRAG · COLLECT",
      "Drag through the gaps to collect both keys k. Change direction without lifting your finger.",
    ],
    [
      "X를 피해 E로",
      "음파와 여섯 걸음마다 나는 발소리가 X를 불러요. 붙잡히기 전에 출구 E에 도착하세요.",
      "ESCAPE · E",
      "Pulses and every sixth step attract X. Get to exit E before it catches you.",
    ],
  ],
  "cut-the-sky": [
    [
      "60초 안에 상대보다 높은 점수를 얻으세요",
      "Outscore your rival in 60 seconds",
    ],
    [
      "밀기 · 내 땅에서 출발",
      "@가 나, #이 내 땅입니다. 오른쪽으로 밀면 자동으로 움직이며 지나간 자리에 +가 남아요.",
      "SWIPE · LEAVE BASE",
      "You are @ on your land #. Swipe right to move automatically and leave a trail of + marks.",
    ],
    [
      "방향 전환 · 별 감싸기",
      "아래로, 다시 왼쪽으로 밀어 별을 감싸세요. 화면 좌우를 탭해도 90도씩 돌아요.",
      "TURN · SURROUND",
      "Swipe down, then left around the stars. You can also tap either side to turn 90 degrees.",
    ],
    [
      "내 땅으로 돌아와 점령",
      "다시 #에 닿으면 안쪽 땅과 별이 내 점수가 됩니다. 선을 닫기 전에 상대 &가 선을 끊으면 실패해요.",
      "CLOSE · CLAIM",
      "Return to # to claim the area and stars. If your rival & cuts the open line, you lose that attempt.",
    ],
  ],
};
function graphicsText(text) {
  if (!Display.enabled) return text;
  return text
    .replace("벽 #과 길이", "어두운 벽과 밝은 돌길이")
    .replace("the walls # and paths", "dark walls and pale paths")
    .replace("열차 @는", "열차는")
    .replace("train @", "train")
    .replace("열쇠 k", "열쇠")
    .replace("keys k", "keys")
    .replace("두 개의 k", "두 개의 열쇠")
    .replace("내 위치는 @입니다.", "초록색 탐색자가 나입니다.")
    .replace("벽 #", "벽")
    .replace("You are @.", "You are the green explorer.")
    .replace("walls #", "walls")
    .replace("X를 피해 E로", "추적자를 피해 출구로")
    .replace("X를 불러요", "추적자를 불러요")
    .replace("출구 E에", "출구에")
    .replace("attract X.", "attract the pink hunter.")
    .replace("exit E", "green door")
    .replace("ESCAPE · E", "ESCAPE")
    .replace("E로 탈출", "출구로 탈출")
    .replace("escape at E", "reach the exit")
    .replace("@가 나, #이 내 땅입니다.", "하늘색 우주선과 땅이 내 것입니다.")
    .replace("자리에 +가", "자리에 선이")
    .replace("You are @ on your land #.", "You fly the cyan ship.")
    .replace("a trail of + marks", "a light trail")
    .replace("다시 #에", "다시 내 땅에")
    .replace("상대 &가", "상대가")
    .replace("Return to #", "Return to your land")
    .replace("rival &", "rival");
}
function scene(game, step, t) {
  const grid = Array.from({ length: 9 }, () => Array(27).fill(" "));
  const put = (x, y, s) => {
    for (const c of s) grid[y][x++] = c;
  };
  const n = Math.min(1, Math.max(0, (t - 3) / 19));
  let motion = "";
  // The moving (o) is the fingertip, not a second game character.
  const tap = ["o", "(o)", "((o))", "( o )", "(o)"][
    Math.min(4, Math.floor(t / 3))
  ];
  function swipe(progress, left = false) {
    const distance = Math.min(10, Math.floor(progress * 10));
    const trail = "-".repeat(distance),
      rest = " ".repeat(10 - distance);
    return left ? rest + "< (o)" + trail : trail + "(o) >" + rest;
  }
  if (game === "last-train") {
    put(1, 2, "==========+===X==========");
    for (let y = 3; y < 7; y++) put(11, y, "|");
    put(2, 7, "=========+====5======A==");
    const p =
      step === 0
        ? Math.floor(n * 11)
        : step === 1
          ? 11 + Math.floor(n * 6)
          : 17 + Math.floor(n * 7);
    const pos = (i) =>
      i <= 7 ? [4 + i, 2] : i < 12 ? [11, i - 5] : [i - 1, 7];
    const length = p >= 24 ? 1 : p >= 17 ? 5 : 2;
    for (let i = length; i >= 0; i--) {
      const [x, y] = pos(p - i);
      put(x, y, i ? "#" : "@");
    }
    if (p !== 7) put(11, 2, p < 4 ? ">" : "v");
    put(14, 4, p === 24 ? "  +50 PTS" : p >= 17 ? "  5 ONBOARD" : "");
    if (step === 0) motion = tap;
    else motion = step === 1 ? "   @ --> 5   " : "   @ --> A   ";
  } else if (game === "hush") {
    const path = [
      "###########################",
      "#       #       #         #",
      "#       #       #         #",
      "#       #       #         #",
      "####### ######### ####### #",
      "#                         #",
      "### ############# #########",
      "#               #         #",
      "###########################",
    ];
    const p =
      step === 0 ? 0 : step === 1 ? Math.floor(n * 17) : 17 + Math.floor(n * 9);
    const x = p < 4 ? 3 + p : p < 7 ? 7 : p < 17 ? p : p < 19 ? 17 : p - 2,
      y = p < 4 ? 2 : p < 7 ? p - 2 : p < 17 ? 5 : p < 19 ? 22 - p : 3;
    for (let j = 0; j < 9; j++)
      for (let i = 0; i < 27; i++) {
        const d = Math.hypot(i - 3, (j - 2) * 1.5);
        if (step || d <= 2 + n * 24)
          put(i, j, !step && Math.abs(d - 2 - n * 24) < 0.7 ? ":" : path[j][i]);
      }
    if (p < 4) put(7, 2, "k");
    if (p < 17 && (step || n > 0.6)) put(17, 5, "k");
    if (step || n > 0.8) put(24, 3, "E");
    if (step === 2) put(8 + Math.floor(n * 8), 5, "X");
    put(x, y, "@");
    motion =
      step === 0
        ? tap
        : step === 1
          ? p < 4
            ? swipe(p / 4)
            : p < 7
              ? "(o) v"
              : swipe((p - 7) / 10)
          : p < 19
            ? "(o) ^"
            : swipe((p - 19) / 7);
  } else {
    const p =
      step === 0
        ? Math.floor(n * 10)
        : step === 1
          ? 10 + Math.floor(n * 11)
          : 21 + Math.floor(n * 4);
    for (let j = 0; j < 9; j++) {
      put(0, j, "#####");
      put(23, j, "%%%%");
      if (p === 25 && j >= 2 && j <= 7) put(5, j, "##########");
    }
    put(8, 4, "*");
    put(12, 5, "*");
    put(22 - Math.floor(p / 4), 3, "&");
    const pos = (i) =>
      i <= 10 ? [4 + i, 2] : i <= 15 ? [14, i - 8] : [29 - i, 7];
    if (p < 25) for (let i = 1; i < p; i++) put(...pos(i), "+");
    else if (!window.CinemaGuide?.on()) put(8, 0, "+ CLAIMED +");
    put(...pos(p), "@");
    motion =
      step === 0
        ? swipe(n)
        : step === 1 && p < 15
          ? "(o) v"
          : swipe((p - 15) / 10, true);
  }
  return (
    grid
      .map((line) => line.join(""))
      .join("\n")
      .replace(/[&X%]+|[@kEA*5]|[>v]/g, (c) =>
        /^[&X%]/.test(c) ? "<em>" + c + "</em>" : "<strong>" + c + "</strong>",
      ) +
    "\n\n" +
    (window.CinemaGuide?.on() ? "" : motion.replaceAll("<", "&lt;"))
  );
}
let stopLesson = () => {};
function showLesson(game, begin, back) {
  stopLesson();
  const copy = lessons[game],
    reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let step = 0,
    t = 0,
    auto = !reduced;
  main.innerHTML =
    '<section class="lesson"><header><button id="back">←</button><b>' +
    names[index] +
    '</b><button id="language"></button></header><h2></h2><pre aria-hidden="true"></pre><div class="steps"></div><h3></h3><p></p><div class="row"><button id="cycle"></button><button class="primary" id="begin"></button></div></section>';
  const el = $(".lesson");
  // The animated example doubles as an untimed gesture rehearsal.
  const stage = el.querySelector("pre");
  const cue = document.createElement("div");
  cue.style.cssText =
    "color:var(--c);font:600 13px/1.7 system-ui;min-height:24px";
  cue.setAttribute("role", "status");
  stage.after(cue);
  stage.style.touchAction = "none";
  stage.style.cursor = "pointer";
  if (game === "last-train" && window.RailUI?.on() && window.TrainLesson)
    return TrainLesson(el, begin, back);
  const drills = {
    "last-train": [
      ["T", "탭 · 분기 바꾸기", "Tap to switch"],
      ["D", "↓ 밀어 제동", "Swipe ↓ to brake"],
      ["U", "↑ 밀어 건너뛰기", "Swipe ↑ to skip"],
    ],
    hush: [
      ["T", "탭 · 길 밝히기", "Tap to reveal"],
      ["R", "→ 밀어 걷기", "Swipe → to walk"],
      ["F", "길게 눌러 탐색", "Hold to scan"],
    ],
    "cut-the-sky": [
      ["R", "→ 밀어 출발", "Swipe → to fly"],
      ["D", "↓ 밀어 방향 전환", "Swipe ↓ to turn"],
      ["L", "← 밀어 점령", "Swipe ← to claim"],
    ],
  }[game];
  let finger,
    attempt = 0,
    manual = false;
  function hint() {
    if (window.CinemaGuide?.on()) {
      stage.dataset.gesture = drills[attempt]?.[0] || "done";
      stage.toggleAttribute("data-paused", !auto);
    }
    cue.textContent =
      attempt === 3
        ? korean
          ? "✓ 연습 완료 · 게임을 시작하세요"
          : "✓ Ready to play"
        : (korean ? "화면에서 연습 · " : "Try here · ") +
          drills[attempt][korean ? 1 : 2];
  }
  stage.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    stage.setPointerCapture(e.pointerId);
    finger = [e.clientX, e.clientY, e.timeStamp];
  };
  stage.onpointercancel = () => (finger = null);
  stage.onpointerup = (e) => {
    if (!finger || !e.isPrimary) return;
    const dx = e.clientX - finger[0],
      dy = e.clientY - finger[1],
      dt = e.timeStamp - finger[2];
    finger = null;
    if (attempt === 3) attempt = 0;
    const action =
      Math.max(Math.abs(dx), Math.abs(dy)) < 17
        ? dt >= 430 && game === "hush"
          ? "F"
          : "T"
        : Math.abs(dx) > Math.abs(dy)
          ? dx > 0
            ? "R"
            : "L"
          : dy > 0
            ? "D"
            : "U";
    if (action !== drills[attempt][0]) {
      hint();
      cue.textContent = "↻ " + cue.textContent;
      return;
    }
    auto = false;
    manual = true;
    step = attempt++;
    t = reduced ? 22 : 0;
    draw();
    if (attempt === 3) Growth.stage("trained");
  };
  function draw() {
    if (window.CinemaGuide?.on() && auto) attempt = step;
    hint();
    el.lang = korean ? "ko" : "en";
    $("#language").textContent = korean ? "ENGLISH" : "한국어";
    $("#back").textContent = korean ? "← 메뉴" : "← MENU";
    $("#cycle").textContent = korean
      ? auto
        ? "Ⅱ 멈춤"
        : "▶ 재생"
      : auto
        ? "Ⅱ PAUSE"
        : "▶ PLAY";
    $("#begin").textContent = korean ? "게임 시작 ▶" : "START ▶";
    el.querySelector("h2").textContent = graphicsText(copy[0][korean ? 0 : 1]);
    el.querySelector("h3").textContent = graphicsText(
      copy[step + 1][korean ? 0 : 2],
    );
    el.querySelector("p").textContent = graphicsText(
      copy[step + 1][korean ? 1 : 3],
    );
    el.querySelector("pre").innerHTML = scene(
      game,
      step,
      manual && game === "hush" && step === 2 ? 22 : reduced && !auto ? 24 : t,
    );
    if (game === "hush" && window.CinemaGuide?.on())
      stage.style.setProperty(
        "--reveal",
        step || reduced ? "160%" : Math.min(150, 15 + t * 6) + "%",
      );
    Display.lesson(el.querySelector("pre"), game);
    if (manual && game === "hush" && step === 2) {
      el.querySelector("h3").textContent = korean
        ? "긴 탐색 성공"
        : "Long scan ready";
      el.querySelector("p").textContent = korean
        ? "멀리 보이지만 추적자도 소리를 듣습니다. 위급할 때는 한 번의 보호막이 발동합니다."
        : "A long scan alerts the hunter. When it is close, your first emergency scan shields you.";
    }
    if (manual && game === "last-train" && step > 0)
      el.querySelector("p").textContent =
        step === 1
          ? korean
            ? "제동 연습 성공 · 실제 운행에서 분기 선택 시간이 늘어납니다."
            : "Brake ready · Gain time to switch in a run."
          : korean
            ? "건너뛰기 연습 성공 · 다음 A역을 지나면 배수가 늘어납니다."
            : "Skip ready · Pass the next A to raise your multiplier.";
    if (window.CinemaGuide?.on()) CinemaGuide.lesson(el, game, korean);
    el.querySelectorAll(".steps button").forEach((b, i) => {
      b.setAttribute("aria-pressed", String(i === step));
      if (game === "last-train" && window.RailUI?.on()) {
        const text =
          "0" +
          (i + 1) +
          "  " +
          (korean
            ? ["분기", "승차", "하차"]
            : ["Switch", "Pick up", "Drop off"])[i];
        if (b.textContent !== text) b.textContent = text;
      }
    });
  }
  for (let i = 0; i < 3; i++) {
    const b = document.createElement("button");
    b.textContent = "0" + (i + 1);
    b.onclick = () => {
      manual = false;
      if (window.CinemaGuide?.on()) {
        attempt = i;
        auto = false;
      }
      step = i;
      t = window.CinemaGuide?.on() ? 22 : 0;
      draw();
    };
    $(".steps").append(b);
  }
  $("#language").onclick = () => {
    korean = !korean;
    draw();
  };
  $("#cycle").onclick = () => {
    manual = false;
    auto = !auto;
    draw();
  };
  $("#back").onclick = () => {
    stopLesson();
    back();
  };
  $("#begin").onclick = () => {
    stopLesson();
    begin();
  };
  const timer = setInterval(() => {
    if (document.hidden) return;
    if (manual) {
      if (t < 22) {
        t = Math.min(t + 2, 22);
        draw();
      }
      return;
    }
    if (!auto) return;
    if (++t >= (window.CinemaGuide?.on() ? 52 : 32)) {
      t = 0;
      step = (step + 1) % 3;
      draw();
    } else {
      el.querySelector("pre").innerHTML = scene(game, step, t);
      if (game === "hush" && window.CinemaGuide?.on())
        stage.style.setProperty(
          "--reveal",
          step || reduced ? "160%" : Math.min(150, 15 + t * 6) + "%",
        );
      Display.lesson(el.querySelector("pre"), game);
    }
  }, 100);
  stopLesson = () => clearInterval(timer);
  draw();
  window.scrollTo(0, 0);
}

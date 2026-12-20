// A self-contained, untimed miniature of the three train gestures.
window.TrainLesson = function (el, begin, back) {
  const pad = el.querySelector("pre"),
    canvas = document.createElement("canvas");
  pad.classList.add("train-demo");
  pad.replaceChildren(canvas);
  const c = canvas.getContext("2d"),
    reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const engine = new Image(),
    coach = new Image();
  engine.src = "./engines.webp";
  coach.src = "../arcade/cinema/rolling-stock.webp";
  const cue = el.querySelector("[role=status]");
  const text = (ko, en) => (korean ? ko : en);
  const mint = "#83ffe0",
    gold = "#ffda90",
    red = "#ff7165";
  const clamp = (x) => Math.min(1, Math.max(0, x)),
    ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
  let step = 0,
    playing = !reduced,
    elapsed = reduced ? 3.55 : 0,
    last = 0,
    frame,
    gesture,
    success = false,
    error = false,
    complete = false;
  const learned = new Set();
  const tabs = [0, 1, 2].map((i) => {
    const b = document.createElement("button");
    b.onclick = () => select(i);
    el.querySelector(".steps").append(b);
    return b;
  });
  function select(i) {
    step = i;
    elapsed = !playing ? 3.55 : 0;
    success = error = false;
    last = 0;
    labels();
    paint();
  }
  function labels() {
    el.lang = korean ? "ko" : "en";
    $("#language").textContent = text("ENGLISH", "한국어");
    $("#back").textContent = text("← 메뉴", "← Menu");
    $("#cycle").textContent = playing
      ? text("Ⅱ 멈춤", "Ⅱ Pause")
      : text("▶ 재생", "▶ Play");
    $("#begin").textContent = text("운행 시작 ▶", "Start ▶");
    el.querySelector("h2").textContent = text(
      "승객을 태워 A역에 내려 주세요",
      "Bring passengers to station A",
    );
    const copy = [
      [
        text("갈림길 전에 탭하세요", "Tap before the junction"),
        text(
          "열차는 자동으로 달립니다. 화면을 탭해 빨간 X를 피해 가세요.",
          "The train moves on its own. Tap to switch away from the red X.",
        ),
      ],
      [
        text(
          "숫자 역에서 승객을 태우세요",
          "Pick up passengers at numbered stops",
        ),
        text(
          "5가 표시된 역을 지나면 5명이 탑니다. 아래로 밀면 제동을 걸어 시간을 벌 수 있어요.",
          "Pass a stop marked 5 to pick up five people. Swipe down to brake and gain time.",
        ),
      ],
      [
        text("A역에 도착하면 구출 성공", "Drop off at A to score"),
        text(
          "그대로 가면 승객이 내립니다. 위로 밀면 승객을 태운 채 다음 A역까지 가고 점수 배수가 올라요.",
          "Stay on course to unload. Swipe up to skip A, keep your passengers and raise the multiplier.",
        ),
      ],
    ][step];
    el.querySelector("h3").textContent = copy[0];
    el.querySelector("p").textContent = copy[1];
    tabs.forEach((b, i) => {
      b.textContent =
        (learned.has(i) ? "✓ " : "0" + (i + 1) + " ") +
        text(["분기", "승차", "하차"], ["Switch", "Pick up", "Drop off"])[i];
      b.setAttribute("aria-pressed", i === step);
    });
    const prompt = text(
      ["탭해서 선로 변경", "아래로 밀어 제동", "위로 밀어 A역 통과"],
      ["Tap to switch", "Swipe down to brake", "Swipe up to skip A"],
    )[step];
    cue.textContent = success
      ? "✓ " +
        (complete
          ? text("연습 완료 · 출발하세요", "Ready to play")
          : text(
              ["분기 전환 성공", "제동 성공", "역 통과 성공"],
              ["Track switched", "Brake applied", "Stop skipped"],
            )[step])
      : error
        ? text("다시 시도 · ", "Try again · ") + prompt
        : text(
            [
              "시연 화면을 직접 탭해 보세요",
              "제동을 걸어 열차를 잠시 멈춰 보세요",
              "이번에는 하차 대신 통과해 보세요",
            ],
            [
              "Tap the scene to try it",
              "Try stopping the train briefly",
              "Try skipping this stop instead",
            ],
          )[step];
  }
  function path(points, color, width) {
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke();
  }
  function pill(x, y, w, h, fill, edge, r = 6) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = fill;
    c.fill();
    if (edge) {
      c.lineWidth = 1;
      c.strokeStyle = edge;
      c.stroke();
    }
  }
  function glow(x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + "00");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function label(str, x, y, color, size = 14) {
    c.fillStyle = color;
    c.font = "bold " + size + "px system-ui";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(str, x, y);
  }
  // Both bogies and the switch indicator follow this one curved branch.
  function track(x, bend) {
    const u = clamp((x - 130) / 118);
    return [
      x,
      (step ? 100 : 73) + (bend ? 78 * ease(u) : 0),
      bend ? Math.atan((78 * 6 * u * (1 - u)) / 118) : 0,
    ];
  }
  function rails(bend) {
    const a = bend ? 130 : -10,
      points = [];
    for (let x = a; x <= 380; x += 3) points.push(track(x, bend));
    path(points, "#02080fbb", 36);
    path(points, "#5c493b", 30);
    path(points, "#241f20", 26);
    for (let x = a; x < 380; x += 7) {
      const [u, v, ang] = track(x, bend);
      c.save();
      c.translate(u, v);
      c.rotate(ang);
      c.fillStyle = x % 2 ? "#815b3e" : "#654734";
      c.fillRect(-2, -12, 4, 24);
      c.restore();
    }
    for (const k of [-8, 8]) {
      const rail = points.map(([x, y, r]) => [
        x - k * Math.sin(r),
        y + k * Math.cos(r),
      ]);
      path(rail, "#131720", 4);
      path(rail, "#dbb37e", 1.7);
    }
  }
  function vehicle(x, bend, head) {
    const [u, v, angle] = track(x, bend);
    c.save();
    c.translate(u, v);
    c.rotate(angle);
    if (head) {
      glow(46, 0, 48, "#ffca6188");
      glow(43, 0, 14, "#fff6d4");
    }
    c.rotate(Math.PI / 2);
    c.shadowBlur = 6;
    c.shadowColor = "#000";
    if (head && engine.naturalWidth) {
      c.beginPath();
      c.roundRect(-14, -44, 28, 88, 6);
      c.clip();
      c.drawImage(engine, 48, 0, 212, 1024, -14, -44, 28, 88);
    } else if (!head && coach.naturalWidth)
      c.drawImage(coach, 507, 0, 438, 960, -13, -36, 26, 72);
    else pill(-12, -33, 24, 66, head ? "#25232a" : "#724627", gold);
    c.restore();
  }
  function people(x, y, scale) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    c.fillStyle = "#050810";
    c.fillRect(-4, 4, 3, 6);
    c.fillRect(1, 4, 3, 6);
    pill(-5, -4, 10, 11, "#b47937", "#ffdb98", 3);
    path(
      [
        [-6, -1],
        [-7, 4],
      ],
      gold,
      2,
    );
    path(
      [
        [6, -1],
        [7, 4],
      ],
      gold,
      2,
    );
    c.beginPath();
    c.arc(0, -8, 3.7, 0, 7);
    c.fillStyle = "#ffe1ac";
    c.fill();
    c.restore();
  }
  function hand(t) {
    const y = 205 + (step ? (step === 1 ? 1 : -1) * (t - 0.5) * 18 : 0);
    c.save();
    c.translate(40, y);
    if (step) {
      const d = step === 1 ? 1 : -1;
      path(
        [
          [21, -12 * d],
          [21, 12 * d],
        ],
        mint,
        2,
      );
      path(
        [
          [16, 7 * d],
          [21, 12 * d],
          [26, 7 * d],
        ],
        mint,
        2,
      );
    } else {
      c.globalAlpha = 1 - t * 0.85;
      c.strokeStyle = mint;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(0, -9, 5 + 11 * t, 0, 7);
      c.stroke();
      c.globalAlpha = 1;
    }
    const finger = new Path2D(
      "M-6 12L-13 2Q-14 -3 -9 0L-5 3V-11Q-2 -16 1 -11V-3L10 0Q15 1 12 11L9 16H-3Z",
    );
    c.fillStyle = "#ffebc9";
    c.fill(finger);
    c.strokeStyle = "#382919";
    c.lineWidth = 1;
    c.stroke(finger);
    c.restore();
  }
  function paint() {
    const d = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * d),
      h = Math.round(canvas.clientHeight * d);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    c.setTransform(w / 360, 0, 0, h / 240, 0, 0);
    c.clearRect(0, 0, 360, 240);
    const t = elapsed;
    const switched = success || t > 1.32,
      skip = step === 2 && success;
    const transit =
      step === 1
        ? ease((t - (success ? 2.97 : 2.12)) / 1.05)
        : skip
          ? 0
          : ease((t - 2) / 1.08);
    const count =
      step === 1 ? Math.floor(5 * transit) : 5 - Math.floor(5 * transit);
    const brakeTime =
      success && step === 1 ? Math.min(t, 1.25) + Math.max(0, t - 2.1) : t;
    const head =
      step === 0
        ? 18 + 315 * ease((t - 0.28) / 3.65)
        : skip
          ? 24 + 377 * ease(t / 3.8)
          : 24 +
            203 * ease(brakeTime / 2.16) +
            112 * ease((brakeTime - 3.3) / 1);
    rails(false);
    if (!step) {
      rails(true);
      const active = switched ? mint : red;
      const dots = [];
      for (let i = 133; i <= 320; i += 3) dots.push(track(i, switched));
      c.setLineDash([6, 5]);
      path(dots, active, 3);
      c.setLineDash([]);
      glow(278, 73, 36, "#ff403cbb");
      pill(263, 58, 30, 30, "#440f16", red);
      path(
        [
          [271, 66],
          [285, 80],
        ],
        red,
        4,
      );
      path(
        [
          [271, 80],
          [285, 66],
        ],
        red,
        4,
      );
      pill(140, 15, 80, 31, "#031321df", active);
      label(
        text(switched ? "안전" : "위험", switched ? "Clear" : "Danger"),
        180,
        30,
        active,
      );
      const [ax, ay, angle] = track(236, switched);
      c.save();
      c.translate(ax, ay);
      c.rotate(angle);
      path(
        [
          [-8, -8],
          [0, 0],
          [-8, 8],
        ],
        active,
        4,
      );
      c.restore();
    } else {
      const color = step === 1 ? gold : mint;
      pill(84, 32, 200, 52, "#09121bf7", "#90754a");
      for (let u = 96; u < 278; u += 12)
        path(
          [
            [u, 79],
            [u + 7, 79],
          ],
          gold,
          2,
        );
      glow(106, 55, 28, color + "62");
      pill(92, 40, 29, 30, "#0c1a24", color);
      label(step === 1 ? "5" : "A", 106, 55, color, 19);
      for (let i = 0; i < 5; i++) {
        const m = clamp(transit * 5 - i);
        const aboard = step === 1 ? m : 1 - m;
        if (aboard < 1)
          people(
            143 + i * 28 + (157 - 143 - i * 28) * aboard,
            56 + 39 * aboard,
            1 - 0.25 * aboard,
          );
      }
      for (const x of [84, 284]) glow(x, 77, 23, "#ffac4cac");
      for (let j = 0; j < Math.ceil(count / 2); j++)
        vehicle(head - 86 - j * 75, false);
      pill(80, 137, 200, 32, "#050f1df2", color);
      label(
        text("탑승 " + count + "명", count + " aboard") +
          "   ·   " +
          (step === 1
            ? text("승차", "Pick up")
            : skip
              ? head > 220
                ? "×2"
                : text("통과 예약", "Skip A")
              : text("구출 " + (5 - count) + "명", 5 - count + " saved")),
        180,
        153,
        color,
      );
    }
    vehicle(head, !step && switched, true);
    pill(12, 180, 336, 53, "#050f1ced", "#947446", 11);
    hand(reduced ? 0.65 : (t % 1.35) / 1.35);
    label(
      text(
        ["탭", "아래로 밀기", "위로 밀기"],
        ["Tap", "Swipe down", "Swipe up"],
      )[step],
      147,
      207,
      "#ffe3ae",
      15,
    );
    path(
      [
        [218, 191],
        [218, 222],
      ],
      "#836e51",
      1,
    );
    label(
      text(["선로 전환", "제동", "역 통과"], ["Switch", "Brake", "Skip stop"])[
        step
      ],
      280,
      207,
      mint,
      15,
    );
  }
  pad.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    pad.setPointerCapture(e.pointerId);
    gesture = [e.clientX, e.clientY];
  };
  pad.onpointercancel = () => (gesture = null);
  pad.onpointerup = (e) => {
    if (!gesture || !e.isPrimary) return;
    const x = e.clientX - gesture[0],
      y = e.clientY - gesture[1];
    gesture = null;
    const action =
      Math.max(Math.abs(x), Math.abs(y)) < 17
        ? 0
        : Math.abs(y) > Math.abs(x)
          ? y > 0
            ? 1
            : 2
          : -1;
    if (success && action === (step + 1) % 3) step = action;
    error = action !== step;
    if (!error) {
      learned.add(step);
      if (!complete && learned.size === 3) {
        Growth.stage("trained");
        complete = true;
      }
      success = true;
      elapsed = !playing ? 3.6 : step === 1 ? 1.25 : 0.75;
    } else {
      success = false;
    }
    labels();
    paint();
  };
  $("#language").onclick = () => {
    korean = !korean;
    labels();
    paint();
  };
  $("#cycle").onclick = () => {
    playing = !playing;
    last = 0;
    labels();
  };
  $("#back").onclick = () => {
    stopLesson();
    back();
  };
  $("#begin").onclick = () => {
    stopLesson();
    begin();
  };
  function tick(now) {
    if (!el.isConnected) return;
    if (playing && !gesture && !document.hidden) {
      elapsed += last ? Math.min(0.08, (now - last) / 1000) : 0;
      if (elapsed >= 4.45) select((step + 1) % 3);
      else paint();
    }
    last = now;
    frame = requestAnimationFrame(tick);
  }
  const observer = new ResizeObserver(paint);
  observer.observe(pad);
  engine.onload = coach.onload = paint;
  stopLesson = () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    engine.onload = coach.onload = null;
  };
  labels();
  paint();
  frame = requestAnimationFrame(tick);
  window.scrollTo(0, 0);
};

// Playback owns its clock and DOM. It never enters gameplay or submits a result.
window.watchRun = (ticks, setup, ko = false) => {
  const d = document.createElement("dialog");
  d.className = "review";
  d.setAttribute("aria-label", ko ? "다시보기" : "Replay");
  d.innerHTML =
    "<header><b>" +
    (ko ? "다시보기" : "REPLAY") +
    '</b><output></output><button type="button">' +
    (ko ? "닫기" : "Close") +
    '</button></header><section></section><input type=range min=0 max="' +
    ticks +
    '" value=0 aria-label="' +
    (ko ? "재생 위치" : "Playback position") +
    '"><footer><button type="button"></button><button type="button">1×</button></footer>';
  document.body.append(d);
  d.showModal();
  const [close, play, speed] = d.querySelectorAll("button"),
    bar = d.querySelector("input"),
    time = d.querySelector("output"),
    paint = setup(d.querySelector("section"));
  let frame = 0,
    running = true,
    rate = 1,
    last = performance.now(),
    carry = 0;
  function show(target) {
    frame = Math.min(ticks, target);
    if (frame >= ticks) running = false;
    bar.value = frame;
    time.textContent =
      (frame / 10).toFixed(1) + " / " + (ticks / 10).toFixed(1) + " s";
    paint(frame);
    label();
  }
  function label() {
    play.textContent = running
      ? ko
        ? "일시정지"
        : "Pause"
      : frame === ticks
        ? ko
          ? "처음부터"
          : "Restart"
        : ko
          ? "계속"
          : "Play";
  }
  close.onclick = () => d.close();
  play.onclick = () => {
    running = !running;
    last = performance.now();
    if (frame === ticks) show(0);
    label();
  };
  speed.onclick = () => {
    rate = rate === 1 ? 2 : rate === 2 ? 0.5 : 1;
    speed.textContent = rate + "×";
  };
  bar.oninput = () => {
    running = false;
    show(+bar.value);
  };
  d.onkeydown = (e) => e.stopPropagation();
  const timer = setInterval(() => {
    const now = performance.now();
    if (running && !document.hidden) carry += Math.min(300, now - last) * rate;
    last = now;
    if (carry >= 100) {
      show(frame + Math.floor(carry / 100));
      carry %= 100;
    }
  }, 32);
  d.onclose = () => {
    clearInterval(timer);
    d.remove();
  };
  show(0);
};

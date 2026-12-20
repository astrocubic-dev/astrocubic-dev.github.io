// Shared by the practice screen and the menu guide.
window.CinemaGuide = (() => {
  const on = () => document.documentElement.dataset.graphics === "cinema";
  const notes = {
    hush: [
      [
        "Sound & pursuit",
        "Every sixth step and every pulse alerts the hunter. It gets faster with each key. Hold near it to pass through it once for 2.4 seconds.",
      ],
      [
        "Your echo",
        "After the first key, a shadow repeats your moves eight seconds later. Escape as fast as possible. Fewer pulses break a tie.",
      ],
      [
        "소리와 추적",
        "음파를 쓰거나 여섯 걸음을 걸으면 추적자가 다가옵니다. 열쇠를 얻을수록 빨라져요. 가까이 왔을 때 길게 누르면 한 번만 2.4초 동안 통과할 수 있습니다.",
      ],
      [
        "나의 잔상",
        "첫 열쇠를 얻으면 8초 전의 내 행동을 따라 하는 잔상이 나타납니다. 탈출 시간이 같으면 음파를 적게 쓴 사람이 이겨요.",
      ],
    ],
    "cut-the-sky": [
      [
        "Cut a trail",
        "Cross an opponent’s open trail to break it. Protect yours by returning to your territory. Only world matches affect your rating.",
      ],
      [
        "Star values",
        "Stars give 8 points. Gravity stars give 15 and pull nearby stars toward you. A 60-point supernova appears in the center with 10 seconds left.",
      ],
      [
        "상대의 선 끊기",
        "상대가 돌아가기 전에 선을 가로질러 끊으세요. 내 영역에 돌아오면 내 선을 지킬 수 있습니다. 세계 대전만 등급에 반영됩니다.",
      ],
      [
        "별의 점수",
        "일반 별은 8점입니다. 중력별은 15점이며 주변 별을 끌어당깁니다. 종료 10초 전에는 중앙에 60점짜리 초신성이 나타납니다.",
      ],
    ],
  };
  function practice(el, ko) {
    if (el.dataset.practice)
      el.querySelector("#begin").textContent =
        el.dataset.practice === "ai"
          ? ko
            ? "AI 대전 시작"
            : "PLAY VS AI"
          : ko
            ? "연습 시작"
            : "PRACTICE";
  }
  function lesson(el, game, ko) {
    practice(el, ko);
    const hush = game === "hush";
    const labels = hush
      ? ko
        ? ["탐색", "열쇠", "탈출"]
        : ["Reveal", "Keys", "Escape"]
      : ko
        ? ["출발", "회전", "점령"]
        : ["Launch", "Turn", "Claim"];
    for (const [i, b] of el.querySelectorAll(".steps button").entries()) {
      const label = "0" + (i + 1) + " " + labels[i];
      if (b.textContent !== label) b.textContent = label;
    }
    const old = el.querySelector("details");
    if (old?.lang === el.lang) return;
    const details = document.createElement("details");
    details.lang = el.lang;
    details.open = !!old?.open;
    details.innerHTML =
      "<summary>" +
      (ko ? "세부 규칙과 점수" : "Rules and scoring") +
      "</summary>" +
      notes[game]
        .slice(ko ? 2 : 0, ko ? 4 : 2)
        .map(([title, text]) => "<h4>" + title + "</h4><div>" + text + "</div>")
        .join("");
    if (old) old.replaceWith(details);
    else el.append(details);
  }
  function drop(pad, grid, step, ko) {
    pad.innerHTML = grid
      .flat()
      .map(
        (ch) =>
          '<i class="' +
          (ch === "◆" ? "gem" : ch === "▪" ? "base" : "") +
          '"></i>',
      )
      .join("");
    pad.setAttribute(
      "aria-label",
      (ko
        ? ["오른쪽으로 밀기", "위로 밀기", "아래로 밀기", "한 줄 완성"]
        : ["Swipe right", "Swipe up", "Swipe down", "Row cleared"])[step],
    );
    pad.dataset.step = step;
  }
  return { on, lesson, drop, practice };
})();

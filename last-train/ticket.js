// Last Train's cinematic menus keep the shared action and replay handlers.
window.RailUI = (() => {
  const on = () => document.documentElement.dataset.graphics === "cinema";
  const t = (ko, en) => (korean ? ko : en);
  const paths = {
    journey:
      "M4 15V6Q4 3 8 3H16Q20 3 20 6V15Q20 18 16 18H8Q4 18 4 15ZM4 11H20M12 3V11M8 18L5 22M16 18L19 22M8 14H9M15 14H16",
    daily: "M5 21V3M5 4Q9 1 13 4T21 4V14Q17 17 13 14T5 14",
    practice: "M7 4L20 12L7 20Z",
    board: "M3 20V11H9V20M9 20V4H15V20M15 20V14H21V20H3",
    help: "M5 3H16L20 7V21H5ZM9 9H15M9 13H16M9 17H14",
    home: "M2 11L12 3L22 11M5 9V21H19V9M10 21V14H14V21",
    retry: "M5 10A8 8 0 1 1 6 17M5 4V10H11",
    share: "M12 15V2M7 7L12 2L17 7M5 11H3V21H21V11H19",
  };
  function button(id, title, subtitle = "", primary = false) {
    return (
      '<button data-id="' +
      id +
      '" class="rail-key ' +
      (primary ? "depart" : "") +
      '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
      paths[id] +
      '"/></svg><span>' +
      title +
      (subtitle ? "<small>" + subtitle + "</small>" : "") +
      "</span>" +
      (primary ? '<i aria-hidden="true">›</i>' : "") +
      "</button>"
    );
  }
  const rule = (s) => '<div class="gold-rule">' + s + "</div>";
  function menu() {
    const hero =
      '<section class="night-service"><div class="photo">' +
      rule("NIGHT EXPRESS") +
      "<h1>LAST TRAIN</h1><p>" +
      t(
        "숫자 역에서 승객을 태우고 A역에 내려 주세요.",
        "Pick up passengers at numbered stops. Bring them to A.",
      ) +
      '</p></div><div class="rail-actions">' +
      button(
        "journey",
        t("차고지 · 구조 운행", "Depot & Rescue"),
        t(
          "열차 선택 · RP 적립 · 부품 강화",
          "Choose a train, earn RP and upgrade",
        ),
        true,
      ) +
      button(
        "daily",
        t("일일 대회", "Daily Run"),
        t("유령 열차와 경쟁", "Race a ghost"),
      ) +
      button(
        "practice",
        t("연습 운행", "Practice"),
        t("오프라인 가능 · 보상 없음", "Offline · No RP"),
      ) +
      button("board", t("순위", "Ranking")) +
      button("help", t("운전 안내", "How to play")) +
      "</div></section>";
    main.innerHTML =
      topbar +
      hero +
      '<footer><a href="../arcade/">← ' +
      t("모든 게임", "All games") +
      "</a><span>" +
      day() +
      " UTC</span></footer>";
    Display.mount(main.querySelector("header"));
    Growth.controls(main);
  }
  function report(run, best, kind, progress) {
    const broken = run.reason === "BROKEN RAIL",
      crash = !!run.reason;
    const service = {
      practice: t("연습 운행", "Practice"),
      trial: t("시승", "Test drive"),
      daily: t("일일 대회", "Daily run"),
      rescue: t("구조 운행", "Rescue"),
    }[kind];
    const reason = broken
      ? t("끊어진 선로에 진입했습니다", "Broken rail")
      : crash
        ? t("뒤따르던 객차와 충돌했습니다", "Tail collision")
        : t("운행 시간이 끝났습니다", "Time is up");
    const advice = broken
      ? t(
          "갈림길에 닿기 전에 화면을 탭해 화살표를 빨간 X에서 돌리세요.",
          "Tap before the junction to turn the arrow away from the red X.",
        )
      : crash
        ? t(
            "노선도에서 객차 위치를 확인하고 빈 선로로 바꾸세요.",
            "Check your tail on the route map and switch to a clear track.",
          )
        : t(
            "A역에 내린 승객만 구출 기록에 포함됩니다.",
            "Only passengers dropped off at A count as rescued.",
          );
    const returnDepot = kind === "rescue" || kind === "trial";
    const stat = (label, val) =>
      "<div><small>" + label + "</small><b>" + val + "</b></div>";
    const metrics =
      stat(t("구출", "Rescued"), run.saved) +
      stat(t("분기 통과", "Switches"), run.crossed) +
      stat(t("개인 최고", "Best score"), best);
    main.innerHTML =
      topbar +
      '<section class="night-service report"><div class="photo">' +
      rule(service + " · " + t("운행 기록", "Run report")) +
      "<h1>" +
      run.score +
      "</h1><small>" +
      t("이번 운행 점수", "FINAL SCORE") +
      '</small></div><div class="manifest">' +
      metrics +
      '</div><div class="incident"><b>' +
      reason +
      "</b><p>" +
      advice +
      '</p></div><div id="result" role="status">' +
      (ticket
        ? t("기록 확인 중…", "Verifying…")
        : service + " · " + t("RP 미지급", "No RP")) +
      '</div><div class="rail-actions">' +
      (returnDepot
        ? button("journey", t("차고지로 돌아가기", "Return to depot"), "", true)
        : button("retry", t("다시 운행", "Retry"), "", true) +
          button("journey", t("차고지 · 구조 운행", "Depot & Rescue"))) +
      button("home", t("메인 메뉴", "Menu")) +
      button("board", t("순위", "Ranking")) +
      button("share", t("도전장 복사", "Copy challenge")) +
      "</div></section>";
    const photo = $(".report .photo");
    photo.style.backgroundPosition =
      "center " + (run.kit?.engine ?? Depot.selected) * 25 + "%";
    photo.style.backgroundSize = "100% 100%,100% 500%";
    if (progress) {
      progress.className = "stamp";
      progress.textContent = progress.textContent
        .split(" · ")
        .slice(1)
        .join(" · ");
      $("#result").after(progress);
    }
    window.scrollTo(0, 0);
  }
  function reward(b) {
    const rank = b.rows?.find((r) => r.mine)?.pos;
    const el = $("#result");
    el.replaceChildren();
    for (const [label, val] of [
      [t("획득", "Earned"), "+" + b.earned + " RP"],
      [t("잔액", "Balance"), b.wallet.rp + " RP"],
      ...(rank ? [[t("최고 순위", "Best rank"), "#" + rank]] : []),
    ]) {
      const cell = document.createElement("span");
      cell.textContent = label + " ";
      const value = document.createElement("b");
      value.textContent = val;
      cell.append(value);
      el.append(cell);
    }
  }
  function guide() {
    const rows = [
      [
        "01",
        t("탭 · 분기 전환", "Tap · Switch"),
        t(
          "열차는 자동으로 달립니다. 빨간 X로 향하면 갈림길 전에 화면을 탭하세요.",
          "The train moves automatically. Tap anywhere before the junction to steer away from a red X.",
        ),
      ],
      [
        "5",
        t("숫자 역 · 승차", "Numbered stop · Pick up"),
        t(
          "5번 표지를 지나면 5명이 탑니다. 길어진 객차와 부딪히지 않게 노선도를 확인하세요.",
          "A stop marked 5 adds five passengers. Watch the map to avoid running into your own coaches.",
        ),
      ],
      [
        "A",
        t("안전역 · 구출", "Station A · Rescue"),
        t(
          "A역에서 승객을 내리면 점수가 쌓입니다. 위로 밀면 다음 A역을 통과하고 배수가 올라갑니다.",
          "Drop passengers off at A to score. Swipe up to skip the next A and raise your multiplier.",
        ),
      ],
      [
        "↓",
        t("아래로 밀기 · 제동", "Swipe down · Brake"),
        t(
          "제동을 한 번 사용해 분기를 고를 시간을 벌 수 있습니다.",
          "Spend a brake to gain time before the next switch.",
        ),
      ],
    ];
    main.innerHTML =
      topbar +
      '<section class="night-service manual">' +
      rule("LAST TRAIN") +
      "<h2>" +
      t("운전 안내", "How to play") +
      "</h2>" +
      rows
        .map(
          ([icon, title, text]) =>
            '<div class="instruction"><i>' +
            icon +
            "</i><div><b>" +
            title +
            "</b><p>" +
            text +
            "</p></div></div>",
        )
        .join("") +
      '<div class="rail-actions">' +
      button("practice", t("연습 운행", "Practice"), "", true) +
      button("home", t("메인 메뉴", "Menu")) +
      '<button class="rail-key" data-id="railLang">' +
      t("English", "한국어") +
      "</button></div></section>";
  }
  return { on, menu, report, reward, guide };
})();

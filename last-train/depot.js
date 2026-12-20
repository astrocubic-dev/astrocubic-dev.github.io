window.Depot = (() => {
  const t = (ko, en) => (korean ? ko : en);
  const names = [
    "Mika 129",
    "Pasi 23",
    "Flying Scotsman",
    "Mallard 4468",
    "Big Boy 4014",
  ];
  const name = (i) =>
    korean && i < 2 ? ["미카 129호", "파시 23호"][i] : names[i];
  const price = [0, 1500, 5000, 12000, 20000],
    cost = [0, 200, 500, 1000, 2000];
  const traits = () => [
    t("제동 시간 +0.2초", "Brake duration +0.2 s"),
    t("객차당 승객 +1명", "One more seat per coach"),
    t("20명 구출마다 제동 1회 회복", "Restore one brake per 20 rescued"),
    t(
      "위험한 분기에서 0.5초 대기 · 3회",
      "Hold 0.5 s at a broken switch · 3 uses",
    ),
    t("객차당 +2명 · 꼬리 충돌 1회 보호", "Two extra seats · one tail shield"),
  ];
  const archive = () => [
    [
      "KR · 1940",
      t(
        "대전 국립현충원에 보존된 국가등록문화유산.",
        "A registered heritage locomotive preserved in Daejeon.",
      ),
      "https://heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=4412504150000&pageNo=1_1_1_1",
    ],
    [
      "KR · 23",
      t(
        "철도박물관에서 보존 처리를 마치고 2024년 다시 공개됐다.",
        "Returned to display in 2024 after conservation at the Korean Railroad Museum.",
      ),
      "https://www.kric.go.kr/jsp/board/portal/sub01/railNewsDetail.jsp?p_id1=M01060101&p_id2=583191",
    ],
    [
      "UK · 1934",
      t(
        "영국 공식 시험에서 시속 100마일을 기록했다.",
        "Clocked at 100 mph on a British test run in 1934.",
      ),
      "https://blog.railwaymuseum.org.uk/take-part-in-our-thankstoyou-competition-and-win-an-exclusive-tour-of-flying-scotsman-and-champagne-afternoon-tea/",
    ],
    [
      "UK · 1938",
      t(
        "유선형 차체로 시속 126마일의 증기기관차 기록을 세웠다.",
        "Set the steam speed record of 126 mph in 1938.",
      ),
      "https://blog.railwaymuseum.org.uk/mallard-streamlined-for-speed/",
    ],
    [
      "US · 4014",
      t(
        "곡선 선로를 통과하기 위해 차체가 꺾이는 대형 기관차.",
        "The articulated frame allows this massive engine to round curves.",
      ),
      "https://www.up.com/about-us/history/steam/big-boy-4014",
    ],
  ];
  let wallet,
    online = false,
    engine = 0,
    tab = 0,
    pilot = false,
    busy = false,
    notice = "",
    generation = 0;
  const blank = () => ({
    active: 0,
    rp: 0,
    fleet: { 0: [1, 1, 1, 1, 1, 1] },
    today: 0,
    week: 0,
    streak: 0,
  });
  try {
    const preview = JSON.parse(localStorage.getItem("rail.preview"));
    if (preview?.fleet?.[preview.active]) wallet = preview;
  } catch {}
  function accept(r) {
    wallet = r.wallet;
    online = true;
    try {
      localStorage.setItem("rail.preview", JSON.stringify(wallet));
    } catch {}
    return r;
  }
  function request(op, params = {}) {
    return api("depot", { op, req: crypto.randomUUID(), ...params }).then(
      accept,
    );
  }
  async function open() {
    const token = ++generation;
    window.scrollTo(0, 0);
    pilot = false;
    notice = "";
    tab = 0;
    online = false;
    wallet = blank();
    try {
      const saved = JSON.parse(localStorage.getItem("rail.preview"));
      if (saved?.fleet?.[0]) wallet = saved;
    } catch {}
    engine = wallet.active;
    main.innerHTML = topbar + '<section id="depot"></section>';
    const box = $("#depot");
    busy = true;
    render();
    try {
      await request("view");
      engine = wallet.active;
    } catch {
      notice = t("오프라인 · 시승만 가능", "Offline · test drives only");
    }
    if (token !== generation || !box.isConnected) return;
    busy = false;
    render();
  }
  function action(id, label, disable = false, style = "") {
    return (
      '<button data-do="' +
      id +
      '" class="' +
      style +
      '" ' +
      (disable || busy ? "disabled" : "") +
      ">" +
      label +
      "</button>"
    );
  }
  function render() {
    const box = $("#depot");
    if (!box) return;
    const kit = wallet.fleet[engine],
      rp = wallet.rp;
    const tabs = korean
      ? ["차고지", "정비소", "도감", "마을", "임무"]
      : ["Depot", "Shop", "Museum", "Town", "Tasks"];
    const [country, story, url] = archive()[engine];
    const levels = [0, 25, 100, 300, 1000, 5000],
      lv = levels.filter((n) => n <= Journey.saved).length - 1;
    let html =
      '<div class="depot-top"><button data-id="home">← ' +
      t("메뉴", "MENU") +
      "</button><strong>DEPOT</strong><b>" +
      (busy ? "…" : rp.toLocaleString()) +
      " RP</b></div><nav>" +
      tabs
        .map((s, i) => action("tab" + i, s, false, i === tab ? "on" : ""))
        .join("") +
      "</nav>";
    if (tab < 3) {
      html +=
        '<div class="hangar" style="--pos:' +
        engine * 25 +
        "%;--lamp:" +
        [71.5, 75.6, 76, 74, 78][engine] +
        "%;--height:" +
        (engine === 4 ? 27 : -5) +
        '%"><i></i><i></i><i></i><u></u></div><div class="identity">' +
        action("prev", "‹") +
        "<div><small>" +
        country +
        " · " +
        (korean
          ? ["일반", "희귀", "영웅", "전설", "전설"]
          : ["COMMON", "RARE", "EPIC", "LEGEND", "LEGEND"])[engine] +
        " · 0" +
        (engine + 1) +
        " / 05</small><h2>" +
        name(engine) +
        "</h2></div>" +
        action("next", "›") +
        '</div><p class="perk">' +
        traits()[engine] +
        "</p>";
    }
    if (tab === 0) {
      if (!kit)
        html +=
          '<progress max="' +
          price[engine] +
          '" value="' +
          rp +
          '"></progress>' +
          action(
            "buy",
            t("구매", "BUY") + " · " + price[engine] + " RP",
            !online || rp < price[engine],
            "launch",
          ) +
          (rp < price[engine]
            ? "<p>" +
              t("부족한 금액 ", "Need ") +
              (price[engine] - rp) +
              " RP</p>"
            : "");
      else {
        const fee = wallet.pass ? 0 : 30;
        html +=
          '<div class="gear">' +
          action(
            "select",
            wallet.active === engine
              ? t("✓ 선택됨", "✓ ACTIVE")
              : t("선택", "USE"),
            !online || wallet.active === engine,
          ) +
          action("tab1", t("부품 강화", "WORKSHOP")) +
          "</div>";
        html +=
          action(
            "pilot",
            (pilot ? "✓ " : "＋ ") +
              t("자동 운전 5초", "Autopilot 5s") +
              " · " +
              (fee ? "30 RP" : t("보유권", "PASS")),
            !online || rp < fee,
            pilot ? "on" : "",
          ) +
          "<small>" +
          t(
            "출발 후 5초간 자동 분기 · 운행마다 1장 사용",
            "Safe switches for the first 5s · one pass per run",
          ) +
          "</small>";
        html += action(
          "start",
          t("구조 운행", "RESCUE") + " ▶" + (pilot && fee ? "  −30 RP" : ""),
          !online,
          "launch",
        );
      }
      html +=
        action("test", t("무료 시승 · 보상 없음", "FREE TRIAL · NO RP")) +
        "<small>" +
        t(
          "일일 대회는 모두 동일 성능 · 아이템 제외",
          "Daily runs use standard equipment without items.",
        ) +
        "</small>";
    } else if (tab === 1) {
      if (!kit)
        html += action("tab0", t("구매 후 정비 가능", "BUY TO UPGRADE"));
      else {
        const parts = korean
          ? [
              "제동 횟수",
              "와이퍼 주기",
              "유리 얼룩 지속",
              "전조등 범위",
              "객차당 좌석",
              "경보 거리",
            ]
          : [
              "Brakes",
              "Wipe interval",
              "Smear time",
              "Headlights",
              "Seats / car",
              "Alert range",
            ];
        const info = (i, l) =>
          [
            3 + Math.floor((l - 1) / 2) + "×",
            "−" + Math.round((l - 1) * 8.75) + "%",
            "−" + (l - 1) * 10 + "%",
            "+" + (l - 1) * 15 + "%",
            2 +
              Math.floor((l - 1) / 2) +
              (engine === 1 ? 1 : engine === 4 ? 2 : 0),
            l - 1 + "×",
          ][i];
        html +=
          kit
            .map(
              (l, i) =>
                '<div class="part"><span>' +
                parts[i] +
                " · Lv." +
                l +
                "<small>" +
                info(i, l) +
                (l < 5 ? " → " + info(i, l + 1) : "") +
                "</small></span>" +
                action(
                  "part" + i,
                  l === 5 ? "MAX" : cost[l] + " RP",
                  l === 5 || !online || rp < cost[l],
                ) +
                "</div>",
            )
            .join("") +
          "<small>" +
          t(
            "제동·객차는 Lv.3과 5에서 증가 · 위험 경보는 분기 전 경고 거리",
            "Brakes and seats increase at levels 3 and 5. Alert range in tiles.",
          ) +
          "</small>";
      }
    } else if (tab === 2) {
      html +=
        '<div class="blueprint" style="--pos:' +
        engine * 25 +
        '%"></div><p>' +
        story +
        '</p><a target="_blank" rel="noopener" href="' +
        url +
        '">' +
        t("역사 자료", "ARCHIVE") +
        " ↗</a><p>" +
        t(
          "운전실과 특수 능력은 게임용 재해석입니다.",
          "Cab interiors and abilities are game interpretations.",
        ) +
        '</p><div class="cab-preview"><i class="' +
        (engine ? "" : "mika") +
        '" style="--cx:' +
        ((engine - 1) % 2) * 100 +
        "%;--cy:" +
        (engine > 2 ? 88.45 : 0) +
        '%"></i></div>' +
        action("test", t("시승", "TEST DRIVE"));
    } else if (tab === 3) {
      html +=
        '<div class="town" style="background-position:' +
        (lv % 2) * 100 +
        "% " +
        Math.floor(lv / 2) * 50 +
        '%"></div><h2>' +
        (korean
          ? [
              "폐역",
              "임시 승강장",
              "소형 역",
              "정비 기지",
              "철도 마을",
              "중앙역",
            ]
          : [
              "Abandoned",
              "Platform",
              "Station",
              "Workshop",
              "Rail town",
              "Grand central",
            ])[lv] +
        '</h2><progress max="' +
        (levels[lv + 1] || 5000) +
        '" value="' +
        Journey.saved +
        '"></progress><p>' +
        t("구출 ", "Saved ") +
        Journey.saved +
        " / " +
        (levels[lv + 1] || 5000) +
        "</p><p>" +
        [
          t(
            "폐역에 불을 밝히려면 승객을 A역으로 데려오세요.",
            "Bring passengers to A to light the abandoned station.",
          ),
          t(
            "역무원이 승강장을 열고 첫 우편을 받았습니다.",
            "The station keeper opens the platform for the first mail.",
          ),
          t(
            "정원사가 역사 앞에 꽃을 심었습니다.",
            "The gardener plants flowers by the station.",
          ),
          t(
            "기술자가 정비 기지의 신호등을 켰습니다.",
            "The engineer restores signals in the shed.",
          ),
          t(
            "제빵사가 첫차에 맞춰 빵집을 열었습니다.",
            "The baker opens for the first departure.",
          ),
          t(
            "중앙역에서 다시 모든 노선이 만납니다.",
            "All lines meet at Grand Central again.",
          ),
        ][lv] +
        "</p>";
    } else {
      html +=
        "<p>" +
        t(
          "구출 1명 +5 RP · 분기 통과 +2 RP",
          "5 RP per rescue · 2 RP per switch",
        ) +
        "</p>";
      for (const [title, n, max, v] of [
        [t("오늘 첫 운행", "First run"), wallet.day === day() ? 1 : 0, 1, 50],
        [t("오늘 구조", "Today"), wallet.today, 30, 100],
        [t("이번 주 구조", "This week"), wallet.week, 200, 500],
        [
          t("연속 운행", "Day streak"),
          wallet.streak ? ((wallet.streak - 1) % 7) + 1 : 0,
          7,
          500,
        ],
      ])
        html +=
          "<p>" +
          title +
          " · " +
          n +
          " / " +
          max +
          "　+" +
          v +
          ' RP</p><progress max="' +
          max +
          '" value="' +
          n +
          '"></progress>';
      html +=
        "<small>UTC · " +
        t("월요일 주간 초기화", "Weeks begin Monday") +
        "</small>";
    }
    box.innerHTML =
      html +
      '<output role="status">' +
      notice +
      '</output><button data-id="classic">' +
      t("여행 수첩 · 클래식 열차와 노선", "JOURNAL · CLASSIC TRAINS & ROUTES") +
      "</button>";
    let down;
    const hangar = box.querySelector(".hangar");
    if (hangar) {
      hangar.onpointerdown = (e) => {
        down = e.clientX;
        hangar.setPointerCapture(e.pointerId);
      };
      hangar.onpointerup = (e) => {
        if (!busy && Math.abs(e.clientX - down) > 32)
          change(e.clientX < down ? 1 : -1);
      };
    }
    box.onclick = async (ev) => {
      const id = ev.target.closest("[data-do]")?.dataset.do;
      if (!id || busy) return;
      notice = "";
      if (id.startsWith("tab")) tab = +id.slice(3);
      else if (id === "prev" || id === "next")
        return change(id === "next" ? 1 : -1);
      else if (id === "pilot") pilot = !pilot;
      else if (id === "test")
        return preview(() =>
          start(false, 0, {
            trial: true,
            kit: { engine, levels: kit || [1, 1, 1, 1, 1, 1] },
          }),
        );
      else if (id === "start") {
        const plan = { engine, pilot };
        return preview(() => start(false, 0, plan));
      } else {
        const slot = +id.slice(4);
        const op = id.startsWith("part") ? "upgrade" : id;
        if (
          op !== "select" &&
          !confirm(
            name(engine) +
              " · " +
              (op === "buy" ? price[engine] : cost[kit[slot]]) +
              " RP " +
              t("사용할까요?", "Confirm?"),
          )
        )
          return;
        busy = true;
        render();
        try {
          await request(op, {
            e: engine,
            ...(op === "upgrade" ? { slot, lvl: kit[slot] } : {}),
          });
          notice = t("완료 · ", "Done · ") + name(engine);
          if (op === "buy" && engine === 4) {
            box.classList.add("unveil");
            setTimeout(() => box.classList.remove("unveil"), 2200);
            beep(130, 1);
            beep(195, 0.8);
          }
        } catch {
          notice = t(
            "처리 확인 실패 · 차고지를 다시 열어 주세요",
            "Reopen the depot to check your balance.",
          );
        }
        busy = false;
      }
      render();
    };
  }
  function change(n) {
    engine = (engine + n + 5) % 5;
    notice = "";
    pilot = false;
    render();
  }
  async function dispatch(plan) {
    return request("dispatch", { e: plan.engine, pilot: plan.pilot });
  }
  return {
    open,
    dispatch,
    accept,
    activate: (id) => request("activate", { req: id }),
    get selected() {
      return wallet?.active || 0;
    },
  };
})();

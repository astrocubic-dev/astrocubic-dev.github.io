// A cosmetic logbook. Never mutate a run, its input stream, or its score.
window.Journey = (() => {
  const key = "last-train:journal:1",
    utc = () => new Date().toISOString().slice(0, 10);
  const fleet = [
    "Midnight",
    "Copper",
    "Mariner",
    "Juniper",
    "Rose",
    "Polar",
    "Orchid",
    "Cinder",
    "Solar",
    "Eclipse",
  ];
  const colors = [
    "#ffca77",
    "#ff884d",
    "#75baff",
    "#6bffc0",
    "#ff859c",
    "#c9f8ff",
    "#ce9eff",
    "#ff5546",
    "#fff269",
    "#9fbbec",
  ];
  const fares = [0, 2, 5, 9, 15, 23, 34, 48, 65, 90];
  const tr = (ko, en) => (korean ? ko : en);
  const routes = () => [
    tr("별빛 협곡", "Star Pass"),
    tr("오로라 만", "Aurora Bay"),
    tr("황혼의 탑", "Dusk Spires"),
  ];
  const faces = () => [
    tr(
      "역무원 · 멈춘 시계를 다시 감았다.",
      "Keeper · Wound the station clock.",
    ),
    tr(
      "우편배달부 · 첫 편지가 도착했다.",
      "Courier · The first letter arrived.",
    ),
    tr("정원사 · 승강장에 꽃이 피었다.", "Gardener · Flowers on platform one."),
    tr("기술자 · 꺼졌던 신호등이 켜졌다.", "Engineer · The signal came alive."),
    tr(
      "제빵사 · 새벽 열차엔 따뜻한 빵이 있다.",
      "Baker · Warm bread on the early train.",
    ),
    tr(
      "악사 · 마지막 기차를 위한 곡을 썼다.",
      "Fiddler · A song for the last train.",
    ),
  ];
  let state = { rescued: 0, switches: 0, days: [], engine: 0, region: 0 },
    synced = false;
  try {
    Object.assign(state, JSON.parse(localStorage.getItem(key)));
  } catch {}
  state.stamps ||= [];
  const level = () => [2, 10, 30, 60].filter((n) => state.rescued >= n).length;
  function apply() {
    const i = state.engine;
    document.body.style.setProperty("--c", colors[i]);
    document.body.dataset.route = state.region;
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {}
  }
  async function sync(rpc, played) {
    try {
      const r = await rpc("rail_sync_v1", {
        saved: state.rescued,
        best: state.switches,
        played,
      });
      state.rescued = Math.max(r.rescued, state.rescued);
      state.switches = Math.max(r.switches, state.switches);
      state.days = [...new Set([...r.days, ...state.days])]
        .sort()
        .reverse()
        .slice(0, 90);
      synced = true;
      apply();
    } catch {
      synced = false;
    }
    const info = document.querySelector("#rail-sync");
    if (info) info.textContent = syncText();
  }
  function syncText() {
    return synced
      ? tr("클라우드 동기화", "Cloud synced")
      : tr("기기 저장", "On device");
  }
  function init(rpc) {
    apply();
    const restore = () => sync(rpc, state.days.includes(utc()));
    restore();
    addEventListener("online", restore);
  }
  function label() {
    return (
      tr("여행 수첩", "JOURNAL") +
      "  ·  " +
      tr("구출 ", "SAVED ") +
      state.rescued
    );
  }
  function complete(run, rpc) {
    const before = level(),
      d = utc();
    state.rescued += run.saved;
    state.switches = Math.max(state.switches, run.crossed);
    if (!state.days.includes(d)) state.days.unshift(d);
    state.days.length = Math.min(90, state.days.length);
    if (state.missionDay !== d) {
      state.missionDay = d;
      state.daily = 0;
    }
    state.daily += run.crossed;
    if (state.daily >= 3 && !state.stamps.includes(d)) state.stamps.unshift(d);
    apply();
    sync(rpc, true);
    const btn = document.querySelector("[data-id=journey]");
    btn.textContent = label();
    const note = document.createElement("small");
    note.textContent =
      tr("구출 ", "Rescued ") +
      "+" +
      run.saved +
      " · " +
      (level() > before
        ? tr("역 복구 완료!", "Restored!")
        : tr("오늘 분기 ", "Switches ") + Math.min(state.daily, 3) + "/3");
    btn.before(note);
  }
  function station(lv) {
    // Rebuild a section of the silhouette with each restoration.
    return `<svg width="100%" viewBox="0 0 310 65" aria-hidden="true" fill="#112131" stroke="#dbb682" stroke-width="1.3">
    <path d="M1 58h308M1 62h308M98 57V34l35-14 35 14v23Z"/>
    <path d="M104 35h58M125 57V41h14v16"/>
    ${lv > 0 ? '<path d="M146 57V16l14-13 14 13v41Z"/><circle cx="160" cy="23" r="8" fill="#ffe29a"/><path stroke="#422d19" d="M160 17v6l4 2"/>' : ""}
    ${lv > 1 ? '<path d="M28 57V36h69v21M20 36l8-6h70v6ZM45 36v21M80 36v21"/><path stroke="#93bdcf" d="M49 52h23m-19 0v5m15-5v5"/>' : ""}
    ${lv > 2 ? '<path d="M207 58V15m-6-2h12v24h-12Z"/><circle cx="207" cy="21" r="3" fill="#93ffba"/><path d="M228 57V40h47v17m-51-17 25-12 30 12Z"/>' : ""}
    ${lv > 3 ? '<path stroke="#fff0ad" stroke-width="6" stroke-dasharray="6 5" d="M107 44h14m35 1h10m67 2h38"/><path fill="none" d="M28 31Q85 45 146 15M174 14q43 43 100 22"/><path stroke="#ffe593" stroke-width="4" stroke-dasharray="3 9" fill="none" d="M28 32Q85 46 146 16M174 15q43 43 100 22"/>' : ""}
    </svg>`;
  }
  async function open(root, header, rpc) {
    const lv = level(),
      today = utc();
    if (!synced) sync(rpc, state.days.includes(today));
    let streak = 0;
    for (
      let t = Date.now() - (state.days.includes(today) ? 0 : 86400000);
      state.days.includes(new Date(t).toISOString().slice(0, 10));
      t -= 86400000
    )
      streak++;
    const unlocked = fares.filter((n) => state.rescued >= n).length;
    const residents = [2, 5, 10, 20, 35, 60];
    root.innerHTML =
      header +
      '<section id="rail-book"><div class="row"><b>' +
      tr("여행 수첩", "TRAVEL LOG") +
      '</b><button data-id="home">← ' +
      tr("메뉴", "MENU") +
      "</button></div>" +
      '<div class="station"><small>STATION 0' +
      (lv + 1) +
      " / 05</small><h2>" +
      [
        tr("폐역", "Abandoned"),
        tr("시계탑", "Clock tower"),
        tr("승강장", "Platform"),
        tr("신호소", "Signal house"),
        tr("빛의 종착역", "Terminus"),
      ][lv] +
      "</h2>" +
      station(lv) +
      '<progress max="60" value="' +
      state.rescued +
      '"></progress><p>' +
      tr(
        "A역에 승객을 내려 역을 복구하세요.",
        "Drop passengers at A to restore the station.",
      ) +
      "</p></div>" +
      '<div class="rail-stats">' +
      [tr("구출", "Saved"), tr("연속 출석", "Streak"), tr("오늘 분기", "Today")]
        .map(
          (x, i) =>
            "<div>" +
            x +
            "<strong>" +
            [
              state.rescued,
              streak,
              Math.min(3, state.missionDay === today ? state.daily : 0) + "/3",
            ][i] +
            "</strong></div>",
        )
        .join("") +
      "</div>" +
      "<p>" +
      tr(
        "한 판을 마치면 출석 · 분기 3회로 오늘의 도장 획득",
        "Finish to check in · 3 switches earn a daily stamp",
      ) +
      (state.missionDay === today && state.daily >= 3 ? " ✓" : "") +
      "</p><p>✦ " +
      tr("모은 도장 ", "Stamps ") +
      state.stamps.length +
      " · " +
      Array.from({ length: 7 }, (_, i) =>
        state.stamps.includes(
          new Date(Date.now() - (6 - i) * 86400000).toISOString().slice(0, 10),
        )
          ? "◆"
          : "◇",
      ).join(" ") +
      "</p>" +
      "<h3>" +
      tr("노선", "Routes") +
      ' · CINEMA</h3><div class="routes">' +
      routes()
        .map(
          (r, i) =>
            '<button data-region="' +
            i +
            '" aria-pressed="' +
            (state.region === i) +
            '">' +
            r +
            "</button>",
        )
        .join("") +
      "</div>" +
      "<h3>" +
      tr("보유 기관차", "Locomotives") +
      " · " +
      unlocked +
      '/10</h3><div class="fleet">' +
      fleet
        .map(
          (r, i) =>
            '<button style="--paint:' +
            colors[i] +
            (i
              ? ";--sprite:" +
                (-12 - 60 * ((i - 1) % 3)) +
                "px " +
                -60 * Math.floor((i - 1) / 3) +
                "px"
              : "") +
            '" data-engine="' +
            i +
            '" aria-pressed="' +
            (state.engine === i) +
            '" ' +
            (i >= unlocked ? "disabled" : "") +
            "><i></i>" +
            r +
            "<small>" +
            (i >= unlocked
              ? tr("구출 ", "Save ") + fares[i]
              : tr("보유", "Owned")) +
            "</small></button>",
        )
        .join("") +
      "</div>" +
      "<h3>" +
      tr("승객 도감", "Passengers") +
      "</h3>" +
      faces()
        .map(
          (f, i) =>
            "<p>" +
            (state.rescued >= residents[i]
              ? f
              : "◇ " + tr("구출 ", "Save ") + residents[i]) +
            "</p>",
        )
        .join("") +
      "<h3>" +
      today.slice(0, 7) +
      " · " +
      tr("시즌 순위", "Season") +
      "</h3><p>" +
      tr("검증된 일일 경기 누적 점수 · UTC", "Verified daily points · UTC") +
      '</p><div id="rail-month">…</div><p id="rail-sync">' +
      syncText() +
      '</p><button data-id="home">← ' +
      tr("메뉴", "MENU") +
      "</button></section>";
    scrollTo(0, 0);
    const book = root.querySelector("#rail-book"),
      board = book.querySelector("#rail-month");
    book.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b || b.disabled) return;
      for (const kind of ["engine", "region"])
        if (kind in b.dataset) {
          state[kind] = Number(b.dataset[kind]);
          apply();
          for (const v of b.parentElement.children)
            v.setAttribute("aria-pressed", String(v === b));
        }
    };
    try {
      const rows = await rpc("rail_month_v1", {});
      board.textContent = rows.length ? "" : tr("아직 기록 없음", "No records");
      for (const r of rows) {
        const p = document.createElement("p");
        p.textContent =
          "#" +
          r.pos +
          "  " +
          (r.mine ? "YOU" : r.tag) +
          "  " +
          r.points +
          " PT";
        board.append(p);
      }
    } catch {
      board.textContent = tr("오프라인 · 순위 연결 대기", "Offline");
    }
  }
  return {
    label,
    complete,
    open,
    init,
    get saved() {
      return state.rescued;
    },
    get engine() {
      return state.engine;
    },
  };
})();

// Only fixed event names and short campaign codes leave the browser.
window.Growth = (() => {
  const params = new URLSearchParams(location.search);
  const id = location.pathname.split("/").filter(Boolean).at(-1);
  const sid = crypto.randomUUID?.();
  const locked = !!(
    navigator.globalPrivacyControl || navigator.doNotTrack === "1"
  );
  let disabled = locked;
  try {
    disabled ||= localStorage.getItem("arcade:metrics") === "off";
  } catch {}
  function controls(root) {
    const note = document.createElement("details");
    const ko = navigator.language.startsWith("ko");
    note.style.cssText =
      "margin:16px auto;font:12px/1.6 system-ui;color:#a9bace;max-width:420px;text-align:center";
    note.innerHTML = ko
      ? "<summary>플레이 통계 설정</summary>익명 게임 ID로 첫 방문 경로, 플레이, 도전장 복사를 집계합니다. 순위와 게임 저장은 별도입니다.<br>"
      : "<summary>Play statistics</summary>We count campaigns, plays and challenge copies by anonymous game ID. Rankings and saves are separate.<br>";
    const button = document.createElement("button");
    button.disabled = locked;
    const label = () =>
      (button.textContent =
        (ko ? "플레이 통계 " : "Play stats ") + (disabled ? "OFF" : "ON"));
    button.onclick = () => {
      disabled = !disabled;
      try {
        localStorage.setItem("arcade:metrics", disabled ? "off" : "on");
      } catch {}
      label();
      if (!disabled) send("visit");
    };
    label();
    note.append(button);
    root.append(note);
  }
  let test = location.hostname !== "astrocubic.com" || navigator.webdriver;
  try {
    if (params.has("qa"))
      sessionStorage.setItem("arcade:qa", params.get("qa") === "1" ? "1" : "0");
    test ||= sessionStorage.getItem("arcade:qa") === "1";
  } catch {}
  const referrer = document.referrer ? new URL(document.referrer).hostname : "";
  const source = !referrer
    ? "direct"
    : referrer === location.hostname
      ? "arcade"
      : /(^|\.)threads\.(com|net)$/.test(referrer)
        ? "threads"
        : /(^|\.)instagram\.com$/.test(referrer)
          ? "instagram"
          : /(^|\.)youtube\.com$/.test(referrer)
            ? "youtube"
            : "referral";
  const src = params.get("utm_campaign") || params.get("utm_source") || source;
  const campaign = /^[a-z0-9_-]{1,40}$/.test(src) ? src : "direct";
  let invoke,
    queue = Promise.resolve(),
    sessionId = sid,
    last = Date.now();
  // Keep milestones separate from scored matches and the acquisition funnel.
  let attempt,
    timers = [];
  function stage(value) {
    if (!invoke || disabled || !sid) return;
    if (value === "start" || value === "trained") {
      attempt = crypto.randomUUID();
      if (value === "start") {
        timers.forEach(clearTimeout);
        timers = [10, 30, 60].map((s) =>
          setTimeout(() => stage(String(s)), s * 1000),
        );
      }
    }
    if (!attempt) return;
    const data = { g: id, internal: test, run_id: attempt, stage: value };
    queue = queue
      .then(() => invoke("arcade_first_event", data))
      .catch(() => {});
    if (["exit", "finish", "trained"].includes(value)) {
      timers.forEach(clearTimeout);
      attempt = null;
    }
  }
  function send(kind) {
    if (kind === "start" || kind === "finish") stage(kind);
    if (!invoke || disabled || !sid) return;
    if (Date.now() - last > 1800000) sessionId = crypto.randomUUID();
    last = Date.now();
    try {
      const key = "arcade:session:" + id + ":" + test;
      const prior = JSON.parse(sessionStorage.getItem(key));
      if (prior && last - prior.at < 1800000) sessionId = prior.sid;
      sessionStorage.setItem(key, JSON.stringify({ at: last, sid: sessionId }));
    } catch {}
    const data = {
      g: id,
      kind,
      campaign_id: campaign,
      sid: sessionId,
      internal: test,
    };
    queue = queue.then(() => invoke("arcade_event_v1", data)).catch(() => {});
  }
  function init(rpc) {
    if (!["last-train", "ascii-drop", "hush", "cut-the-sky"].includes(id))
      return;
    invoke = rpc;
    send("visit");
  }
  return { init, send, controls, stage };
})();

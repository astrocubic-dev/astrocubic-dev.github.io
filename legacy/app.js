const $ = (s) => document.querySelector(s),
  root = $("main"),
  planet = document.body.id === "planet";
const store = localStorage,
  modes = ["cinema", "ascii", "pixel", "led"];
let ko = (store.legacyLang || navigator.language).startsWith("ko"),
  mode =
    new URLSearchParams(location.search).get("view") ||
    store.legacyView ||
    "cinema",
  data,
  client,
  busy = false,
  guide = false,
  sound = true,
  audio,
  screen = "home",
  region = 0;
const tr = (a, b) => (ko ? a : b);
const names = () =>
  ko
    ? ["새벽해", "유리숲", "은빛만", "해오름", "푸른섬", "별고원"]
    : [
        "Dawn Sea",
        "Glasswood",
        "Silver Bay",
        "Solstice",
        "Azure Isle",
        "Star Mesa",
      ];
const button = (id, t, cls = "") =>
  `<button data-do="${id}" class="${cls}">${t}</button>`;
const go = (id, label) => `<a class="btn" href="../${id}/">${label} ↗</a>`;
const dateSeed = () =>
  Math.floor((Date.now() - Date.UTC(2026, 0, 1)) / 86400000);
function offline() {
  return {
    offline: true,
    seed: dateSeed(),
    world: {
      water: 36,
      tech: 8,
      forest: 23,
      heat: 22,
      risk: 0,
      turns: 0,
      citizens: 0,
      season: Math.floor((dateSeed() - 359) / 30),
    },
    energy: 3,
  };
}
async function api(cmd = "read", args = {}) {
  if (!client) {
    const { createClient } =
      await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm");
    client = createClient(
      "https://dcphmqytvwtqxktprjcy.supabase.co",
      "sb_publishable_l08alVxv8qv75Z4tldYynQ_VxRRD_DD",
      { auth: { storageKey: "ascii-drop-auth-v1", detectSessionInUrl: false } },
    );
  }
  if (
    !(await client.auth.getSession()).data.session &&
    !(await client.auth.signInAnonymously()).data.session
  )
    throw Error("login");
  const r = await client
    .rpc("legacy_v1", { cmd, args })
    .abortSignal(AbortSignal.timeout(10000));
  if (r.error) throw r.error;
  return r.data;
}
function note(t) {
  $("#notice").textContent = t;
  clearTimeout(note.timer);
  note.timer = setTimeout(() => ($("#notice").textContent = ""), 3500);
}
function dialog(title, body) {
  const d = $("dialog");
  d.innerHTML =
    "<header><b>" + title + "</b>" + button("close", "✕") + "</header>" + body;
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}
function header() {
  document.documentElement.lang = ko ? "ko" : "en";
  document.body.dataset.mode = mode;
  $("nav").innerHTML =
    '<a href="../arcade/">‹ ARCADE</a><span>LEGACY / 0' +
    (planet ? 2 : 1) +
    "</span>" +
    button("lang", ko ? "EN" : "한국어") +
    button("sound", sound ? "♪" : "×♪");
}
const tabs = () =>
  '<div class="tabs">' +
  modes
    .map((m) => button(m, m.toUpperCase(), mode === m ? "selected" : ""))
    .join("") +
  "</div>";
const status = () =>
  data.paused
    ? tr("점검 중", "MAINTENANCE")
    : data.offline
      ? tr("오프라인 · 연습 전용", "OFFLINE · PRACTICE ONLY")
      : tr("온라인", "ONLINE");
function home() {
  screen = "home";
  header();
  if (planet) planetHome();
  else stationHome();
  document.documentElement.scrollTop = 0;
}
function blip(type) {
  if (!audio || !sound) return;
  const n = audio.sampleRate * (type === 2 ? 0.6 : 0.14),
    b = audio.createBuffer(1, n, audio.sampleRate),
    v = b.getChannelData(0);
  let z = 0;
  for (let i = 0; i < n; i++) {
    z = 0.91 * z + 0.09 * (Math.random() * 2 - 1);
    v[i] = z * (1 - i / n) ** 3 * 0.9;
  }
  const src = audio.createBufferSource();
  src.buffer = b;
  src.connect(audio.destination);
  src.start();
}
async function refresh() {
  if (busy || screen !== "home" || document.hidden || $("dialog").open) return;
  const old = data;
  try {
    const r = await api();
    if (busy || screen !== "home" || old !== data) return;
    data = r;
    if (old.offline || old.seed !== r.seed) home();
    else if (planet) updateWorld();
    else updateBest();
  } catch {
    if (!busy && screen === "home" && !data.offline) {
      data = offline();
      home();
    }
  }
}
document.addEventListener("click", async (e) => {
  const id = e.target.closest("[data-do]")?.dataset.do;
  if (!id || busy) return;
  if (!audio && window.AudioContext) audio = new AudioContext();
  if (audio?.state === "suspended") audio.resume();
  if (id === "close") return $("dialog").close();
  if (id === "sound") {
    sound = !sound;
    header();
    return;
  }
  if (id === "lang" && screen !== "home") {
    note(tr("메뉴에서 언어를 변경하세요", "Change language in menu"));
    return;
  }
  if (id === "lang") {
    ko = !ko;
    store.legacyLang = ko ? "ko" : "en";
    header();
    if (screen === "home") home();
    return;
  }
  if (modes.includes(id)) {
    mode = store.legacyView = id;
    home();
    return;
  }
  if (id === "home") {
    home();
    refresh();
    return;
  }
  if (id === "share") {
    const link = location.origin + location.pathname;
    try {
      if (navigator.share)
        await navigator.share({
          title: document.title,
          text: $("#summary")?.innerText || document.title,
          url: link,
        });
      else {
        await navigator.clipboard.writeText(link);
        note(tr("링크 복사 완료", "Link copied"));
      }
    } catch {}
    return;
  }
  try {
    await (planet ? planetAction : stationAction)(id);
  } catch (e) {
    console.warn(e.message);
    note(tr("연결을 확인하고 다시 시도하세요", "Check connection and retry"));
  } finally {
    busy = false;
  }
});
function boot() {
  data = offline();
  home();
  refresh();
  setInterval(refresh, 15000);
  if ("serviceWorker" in navigator)
    navigator.serviceWorker.register("./sw.js").catch(() => {});
}

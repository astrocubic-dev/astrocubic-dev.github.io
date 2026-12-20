(() => {
  "use strict";

  const projectUrl = "https://dcphmqytvwtqxktprjcy.supabase.co";
  const publishableKey = "sb_publishable_l08alVxv8qv75Z4tldYynQ_VxRRD_DD";
  const queuePrefix = "ascii-drop-pending:";
  const status = document.querySelector("#record-status");
  const memoryQueue = new Map();
  let client;
  let syncing = false;
  let rejected = false;
  let retry;
  let country;
  let countryDetection;
  const visitId = crypto.randomUUID();
  let visitRequest;
  const results = document.querySelector("#country-results");
  const resultStatus = document.querySelector("#country-results-status");
  const regionNames = new Intl.DisplayNames(["en"], { type: "region", fallback: "code" });
  const refresh = document.querySelector("#country-results-refresh");
  const maxAiLevel = 999;
  const countryKey = "ascii-drop-country-v1";

  try {
    country = localStorage.getItem(countryKey);
  } catch {
    // Country detection still works without local storage.
  }

  async function detectCountry() {
    try {
      const response = await fetch("https://www.cloudflare.com/cdn-cgi/trace", {
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
        credentials: "omit",
        referrerPolicy: "no-referrer"
      });
      if (!response.ok) return;
      const code = (await response.text()).match(/^loc=([A-Z]{2})$/m)?.[1];
      if (code && code !== "XX" && code !== "T1") {
        country = code;
        renderSeason();
        localStorage.setItem(countryKey, code);
      }
    } catch {
      // Use the previously detected country when offline.
    }
  }

  async function duelSettings() {
    if (navigator.onLine) await (countryDetection ??= detectCountry());
    const matchCountry = /^[A-Z]{2}$/.test(country) && country !== "ZZ" ? country : null;
    let level = 1;
    if (!matchCountry) return { country: null, level };

    const key = "ascii-drop-ai-level-v3:" + matchCountry;
    try {
      const cached = Number(localStorage.getItem(key));
      if (Number.isInteger(cached) && cached >= 1 && cached <= maxAiLevel) level = cached;
    } catch {
      // Browser storage is optional.
    }
    if (navigator.onLine) {
      try {
        const response = await publicRpc("ascii_drop_public_results_v3", {}, 2500);
        const rows = await response.json();
        const latest = rows.find(row => row.country === matchCountry)?.ai_level ?? 1;
        if (Number.isInteger(latest) && latest >= 1 && latest <= maxAiLevel) {
          level = latest;
          localStorage.setItem(key, String(level));
        }
      } catch {
        // Keep the most recently confirmed level for this country.
      }
    }
    return { country: matchCountry, level };
  }

  window.asciiDropDuelSettings = duelSettings;

  async function publicRpc(name, data, timeout = 8000) {
    const response = await fetch(projectUrl + "/rest/v1/rpc/" + name, {
      signal: AbortSignal.timeout(timeout),
      headers: { apikey: publishableKey, "Content-Type": "application/json" },
      method: "POST",
      body: JSON.stringify(data)
    });
    if (!response.ok) throw new Error("Request failed");
    return response;
  }

  const browserKey = "ascii-drop-visitor";
  let browserId = crypto.randomUUID();
  try {
    browserId = localStorage.getItem(browserKey) || browserId;
    localStorage.setItem(browserKey,browserId);
  } catch {}
  function logVisit() {
    if (!navigator.onLine || visitRequest) return;
    visitRequest = (countryDetection ??= detectCountry()).then(() =>
      publicRpc("arena_visit", {browser_id: browserId, visit_id: visitId, country_code: country ?? null })
    ).catch(() => {
      visitRequest = undefined;
    });
  }

  async function showCountryResults() {
    if (!results.open || refresh.disabled) return;
    const table = results.querySelector("table");
    refresh.disabled = true;
    resultStatus.textContent = "LOADING RESULTS...";
    try {
      const response = await publicRpc("ascii_drop_public_results_v3", {});
      const rows = await response.json();
      table.querySelector("tbody").replaceChildren(...rows.map(row => {
        const entry = document.createElement("tr");
        const countryName = row.country === "ZZ" ? "Unknown" : regionNames.of(row.country);
        for (const value of [countryName, row.wins, row.losses, row.win_rate + "%", "Lv." + (row.ai_level ?? 1)]) {
          entry.insertCell().textContent = value;
        }
        return entry;
      }));
      table.hidden = rows.length === 0;
      resultStatus.textContent = rows.length ? "" : "NO AI MATCHES YET";
    } catch {
      resultStatus.textContent = table.hidden ? "RESULTS UNAVAILABLE" : "COULD NOT REFRESH RESULTS";
    } finally {
      refresh.disabled = false;
    }
  }

  results.addEventListener("toggle", showCountryResults);
  refresh.addEventListener("click", showCountryResults);

  function pendingMatches() {
    const pending = new Map(memoryQueue);
    try {
      for (const key of Object.keys(localStorage)) {
        if (!key.startsWith(queuePrefix)) continue;
        const match = JSON.parse(localStorage.getItem(key));
        if (match) pending.set(match.id, match);
      }
    } catch {
      // The in-memory queue also works when browser storage is blocked.
    }
    return pending;
  }

  let connecting;
  async function connect() {
    if (client) return;
    if (!connecting) connecting = openClient().finally(()=>{ connecting=null; });
    await connecting;
  }

  async function openClient() {
    if (!client) {
      const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm");
      client = createClient(projectUrl, publishableKey, {
        auth: { storageKey: "ascii-drop-auth-v1", detectSessionInUrl: false }
      });
    }
  }

  let authentication;
  function authenticated() {
    return authentication ||= signIn().finally(()=>{authentication=null});
  }
  async function signIn() {
    await connect();
    const {data,error}=await client.auth.getSession();
    if(error)throw error;
    if(!data.session){
      const login=await client.auth.signInAnonymously();
      if(login.error)throw login.error;
    }
  }
  Growth.controls(document.querySelector('main'));
  Growth.init(async (name,args)=>{
    await authenticated();
    const {error}=await client.rpc(name,args);
    if(error)throw error;
  });
  window.orbitAPI=async payload=>{
    await authenticated();
    const response=await client.functions.invoke('orbit',{body:{...payload,country}});
    if(response.error)throw response.error;
    return response.data;
  };

  async function upload() {
    const matches = pendingMatches();
    if (!matches.size) return;
    await connect();
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    if (!data.session) {
      const signIn = await client.auth.signInAnonymously();
      if (signIn.error) throw signIn.error;
    }

    for (const match of matches.values()) {
      const { error: saveError } = await client.from("ascii_drop_matches")
        .upsert(match, { onConflict: "id", ignoreDuplicates: true });
      if (saveError && saveError.code !== "23514") throw saveError;
      if (saveError) rejected = true;
      else if (match.mode === "duel") {
        await readPersonal(match.id);
        void loadSeason();
      }
      memoryQueue.delete(match.id);
      try {
        localStorage.removeItem(queuePrefix + match.id);
      } catch {
        // Retrying an existing match is safe.
      }
    }
  }

  async function sync() {
    if (syncing || !pendingMatches().size) return;
    rejected = false;
    status.textContent = "RECORD PENDING SYNC";
    if (!navigator.onLine) return;

    clearTimeout(retry);
    syncing = true;
    try {
      if (navigator.locks) {
        await navigator.locks.request("ascii-drop-sync", upload);
      } else {
        await upload();
      }
      status.textContent = pendingMatches().size ? "RECORD PENDING SYNC" : "RECORD SYNCED";
      if (rejected) status.textContent = "INVALID MATCH / RECORD REJECTED";
      void showCountryResults();
    } catch {
      status.textContent = "RECORD PENDING SYNC";
    } finally {
      syncing = false;
      if (pendingMatches().size) retry = setTimeout(sync, 15000);
    }
  }

  window.addEventListener("ascii-drop-finished", ({ detail: match }) => {
    if (match.mode === "duel" && !Object.hasOwn(match, "country")) match.country = country ?? null;
    latestGame=match.id;
    memoryQueue.set(match.id, match);
    try {
      localStorage.setItem(queuePrefix + match.id, JSON.stringify(match));
    } catch {
      // Keep the completed match available for this session.
    }
    void sync();
  });
  window.addEventListener("online", () => {
    countryDetection = detectCountry();
    logVisit();
    void sync();
    void loadSeason();
    void readPersonal();
    void showCountryResults();
  });
  const byId = id => document.getElementById(id);
  const seasonCache = 'ascii-drop-season-cache';
  let season;
  let personal = [];
  let latestGame;
  let personalRequest = 0;
  const goals = [
    ['FIRST CONTACT',1], ['HUNTER',10], ['ACE',50], ['COMMANDER',100],
    ['SURVIVOR',30], ['NATIONAL HERO',1]
  ];

  function progress(row, name) {
    if (name === 'SURVIVOR') return row.best;
    if (name === 'NATIONAL HERO') return Number(row.hero);
    return row.wins;
  }

  function badges(history) {
    return history.flatMap(row => goals.filter(([name,n]) => progress(row,name)>=n)
      .map(([name]) => row.season.slice(0,7)+' / '+name));
  }

  function renderMissions() {
    const box = byId('missions');
    const current = personal.find(row=>row.season===season?.season) || {wins:0,best:0};
    box.replaceChildren();
    for (const [name,n] of goals) {
      const line=document.createElement('div');
      line.className='mission';
      const title=document.createElement('strong');
      title.textContent=name;
      const value=document.createElement('span');
      value.textContent=name==='NATIONAL HERO' ? 'Finish top 3 / country' :
        Math.min(progress(current,name),n)+' / '+n+(name==='SURVIVOR'?' lines in one duel':' wins');
      line.append(title,value);
      box.append(line);
    }
    const hall=document.createElement('p');
    hall.textContent='BADGES / '+(badges(personal).join(' / ') || 'Win your first duel');
    box.append(hall);
  }

  function renderSeason(stale=false) {
    if (!season) return;
    const home=season.countries.find(row=>row.country===country);
    const end=new Date(season.season+'T00:00:00Z');
    end.setUTCMonth(end.getUTCMonth()+1);
    const days=Math.max(0,Math.ceil((end-Date.now())/86400000));
    byId('season-clock').textContent=season.season.slice(0,7)+' / '+(stale?'CACHED':days+'D LEFT');
    byId('home-country').textContent=(country || '-')+' / '+(home?.rank?'#'+home.rank:'UNRANKED')+' / AI Lv.'+(home?.level||1);
    const box=byId('rank-list');
    const goal=document.createElement('p');
    const played=(home?.wins||0)+(home?.losses||0);
    goal.textContent=played<10 ? 'COUNTRY GOAL / '+played+'/10 duels to qualify' : 'COUNTRY GOAL / TOP 3 / #'+home.rank;
    const table=document.createElement('table');
    const head=table.createTHead().insertRow();
    for (const title of ['Team','W','L','Win %','Adj %','AI']) {
      const th=document.createElement('th');
      th.textContent=title;
      head.append(th);
    }
    const body=table.createTBody();
    for (const row of season.countries) {
      if (!row.wins && !row.losses) continue;
      const tr=body.insertRow();
      if (row.country===country) tr.className='home';
      for (const value of [row.rank?'#'+row.rank+' '+row.country:'- '+row.country,row.wins,row.losses,row.raw,row.adjusted,row.level]) {
        tr.insertCell().textContent=value;
      }
    }
    box.replaceChildren(goal,table);
    if (!body.rows.length) box.append('No duels this month yet.');
    renderMissions();
  }

  window.showEvolution = opponent => {
    const box=byId('evolution');
    const home=season?.countries.find(row=>row.country===opponent.country);
    box.replaceChildren();
    if (!home || home.level!==opponent.level) return;
    if (home.level===999) { box.textContent='MAX'; return; }
    const threshold=level=>level===1?0:25+Math.ceil((level-2)*9975/997);
    const start=threshold(home.level);
    const bar=document.createElement('progress');
    bar.max=threshold(home.level+1)-start;
    bar.value=home.total-start;
    box.append(bar,bar.value+'/'+bar.max+' NEXT');
  };

  let loadingSeason;
  function loadSeason() {
    if (loadingSeason) return loadingSeason;
    loadingSeason=(async()=>{
      try {
        const response=await publicRpc('arena_season',{},4500);
        season=await response.json();
        renderSeason();
        try { localStorage.setItem(seasonCache,JSON.stringify(season)); } catch {}
      } catch {
        if (season) renderSeason(true);
        else byId('rank-list').textContent='Ranking unavailable offline';
      } finally { loadingSeason=null; }
    })();
    return loadingSeason;
  }

  async function readPersonal(id=null) {
    const request=++personalRequest;
    try {
      if (!client) {
        if (!localStorage.getItem('ascii-drop-auth-v1')) return;
        await connect();
      }
      const {data,error}=await client.rpc('arena_personal',{game_id:id});
      if (error || request!==personalRequest) return;
      const prior=badges(personal);
      personal=data.history;
      renderMissions();
      const earned=badges(personal).filter(value=>!prior.includes(value));
      const impact=byId('impact');
      if (id && id===latestGame && data.impact && document.body.dataset.mode==='over') {
        const {before,after,country:team}=data.impact;
        const rank=after ? (before?'#'+before:'-')+' -> #'+after : 'QUALIFYING';
        impact.textContent=(team?team+' '+rank:'')+(earned.length?' * '+earned.map(v=>v.slice(10)).join(' / '):'');
        if (earned.length) impact.classList.add('award');
      }
      try { localStorage.setItem('ascii-drop-badges',JSON.stringify(personal)); } catch {}
    } catch {
      // Offline players retain their last confirmed season.
    }
  }

  for (const button of document.querySelectorAll('.season-links button')) {
    button.addEventListener('click',()=>{
      const open=button.getAttribute('aria-expanded')!=='true';
      for (const item of document.querySelectorAll('.season-links button')) {
        const selected=item===button && open;
        item.setAttribute('aria-expanded',String(selected));
        byId(item.getAttribute('aria-controls')).hidden=!selected;
      }
      if (open) {
        void loadSeason();
        void readPersonal();
        button.scrollIntoView({block:'nearest'});
      }
    });
  }
  try {
    season=JSON.parse(localStorage.getItem(seasonCache));
    personal=JSON.parse(localStorage.getItem('ascii-drop-badges')) || [];
  } catch {}
  renderMissions();
  if (season) renderSeason(true);
  void loadSeason();
  void readPersonal();
  setInterval(()=>{
    if (!document.hidden && navigator.onLine && document.body.dataset.mode!=='playing') void loadSeason();
  },30000);
  logVisit();
  void sync();
})();

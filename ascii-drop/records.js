(() => {
  "use strict";

  const projectUrl = "https://dcphmqytvwtqxktprjcy.supabase.co";
  const publishableKey = "sb_publishable_l08alVxv8qv75Z4tldYynQ_VxRRD_DD";
  const queuePrefix = "ascii-drop-pending:";
  const status = document.querySelector("#record-status");
  const memoryQueue = new Map();
  let client;
  let syncing = false;
  let retry;
  let country;
  const visitId = crypto.randomUUID();
  let visitRequest;
  const results = document.querySelector("#country-results");
  const resultStatus = document.querySelector("#country-results-status");
  const regionNames = new Intl.DisplayNames(["en"], { type: "region", fallback: "code" });
  const refresh = document.querySelector("#country-results-refresh");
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
        localStorage.setItem(countryKey, code);
      }
    } catch {
      // Use the previously detected country when offline.
    }
  }

  async function publicRpc(name, data) {
    const response = await fetch(projectUrl + "/rest/v1/rpc/" + name, {
      signal: AbortSignal.timeout(8000),
      headers: { apikey: publishableKey, "Content-Type": "application/json" },
      method: "POST",
      body: JSON.stringify(data)
    });
    if (!response.ok) throw new Error("Request failed");
    return response;
  }

  function logVisit() {
    if (!navigator.onLine || visitRequest) return;
    visitRequest = detectCountry().then(() =>
      publicRpc("ascii_drop_log_visit", { visit_id: visitId, country_code: country ?? null })
    ).catch(() => {
      visitRequest = undefined;
    });
  }

  async function showCountryResults() {
    if (!results.open || refresh.disabled) return;
    const table = results.querySelector("table");
    refresh.disabled = true;
    resultStatus.textContent = "LOADING RESULTS…";
    try {
      const response = await publicRpc("ascii_drop_public_results", {});
      const rows = await response.json();
      table.querySelector("tbody").replaceChildren(...rows.map(row => {
        const entry = document.createElement("tr");
        const countryName = row.country === "ZZ" ? "Unknown" : regionNames.of(row.country);
        for (const value of [countryName, row.wins, row.losses, row.win_rate + "%"]) {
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

  async function upload() {
    const matches = pendingMatches();
    if (!matches.size) return;
    if (!client) {
      const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm");
      client = createClient(projectUrl, publishableKey, {
        auth: { storageKey: "ascii-drop-auth-v1", detectSessionInUrl: false }
      });
    }
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    if (!data.session) {
      const signIn = await client.auth.signInAnonymously();
      if (signIn.error) throw signIn.error;
    }

    for (const match of matches.values()) {
      const { error: saveError } = await client.from("ascii_drop_matches")
        .upsert(match, { onConflict: "id", ignoreDuplicates: true });
      if (saveError) throw saveError;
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
      void showCountryResults();
    } catch {
      status.textContent = "RECORD PENDING SYNC";
    } finally {
      syncing = false;
      if (pendingMatches().size) retry = setTimeout(sync, 15000);
    }
  }

  window.addEventListener("ascii-drop-finished", ({ detail: match }) => {
    if (match.mode === "duel") match.country = country ?? null;
    memoryQueue.set(match.id, match);
    try {
      localStorage.setItem(queuePrefix + match.id, JSON.stringify(match));
    } catch {
      // Keep the completed match available for this session.
    }
    void sync();
  });
  window.addEventListener("online", () => {
    logVisit();
    void sync();
    void showCountryResults();
  });
  logVisit();
  void sync();
})();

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
    void detectCountry();
    void sync();
  });
  if (navigator.onLine) void detectCountry();
  void sync();
})();

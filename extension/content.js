if (!globalThis.__beaconletContent) {
  globalThis.__beaconletContent = true;
  startBeaconletContent();
}

function startBeaconletContent() {
  function detectPlatform() {
    const host = location.hostname;
    const path = location.pathname;
    const ancestors = location.ancestorOrigins ? Array.from(location.ancestorOrigins) : [];
    const insideMetaSuite = ancestors.some((origin) => origin.includes("business.facebook.com"));
    if (host.includes("linkedin.com")) return "linkedin";
    if (host.includes("business.facebook.com") || insideMetaSuite) return "meta_business_suite";
    if ((host === "www.facebook.com" || host === "facebook.com") && path.includes("/latest")) {
      return "meta_business_suite";
    }
    if (host.includes("messenger.com") || host === "www.facebook.com" || host === "facebook.com") return "messenger";
    if (host.includes("instagram.com")) return "instagram";
    if (host.includes("whatsapp.com")) return "whatsapp";
    if (host === "x.com" || host === "www.x.com" || host.includes("twitter.com")) return "x";
    if (host.includes("tiktok.com")) return "tiktok";
    return null;
  }

  const platform = detectPlatform();
  let baseline = null;
  let lastSent = 0;
  let considerTimer = 0;
  const seenAlerts = new WeakSet();
  const observedRoots = new WeakSet();

  function countFromText(value) {
    const match = String(value || "").match(/(\d+)/);
    return match ? Number(match[1]) : 0;
  }

  function collectRoots(root, roots) {
    roots.push(root);
    const nodes = root.querySelectorAll ? root.querySelectorAll("*") : [];
    for (const node of nodes) {
      if (node.shadowRoot) collectRoots(node.shadowRoot, roots);
    }
  }

  function allRoots() {
    const roots = [];
    collectRoots(document, roots);
    return roots;
  }

  function queryAll(selector) {
    const found = [];
    for (const root of allRoots()) {
      if (!root.querySelectorAll) continue;
      found.push(...root.querySelectorAll(selector));
    }
    return found;
  }

  function rowLooksUnread(row) {
    const marker = `${row.getAttribute("aria-label") || ""} ${row.getAttribute("title") || ""} ${row.className || ""}`;
    if (/unread|non lus?|unseen|\bnew\b/i.test(marker)) return true;
    if (row.querySelector('[aria-label="Unread"], [aria-label="Non lu"], [aria-label*="unread" i], [aria-label*="non lu" i]')) {
      return true;
    }
    const weight = Number.parseInt(getComputedStyle(row).fontWeight, 10);
    return Number.isFinite(weight) && weight >= 600;
  }

  function unreadCount() {
    const titleMatch = document.title.match(/\((\d+)\)/);
    let found = titleMatch ? Number(titleMatch[1]) : 0;

    for (const node of queryAll("[aria-label], [title]")) {
      const label = `${node.getAttribute("aria-label") || ""} ${node.getAttribute("title") || ""}`;
      if (/unread|non lus?|nouveaux? messages?|messages? non lus?|unseen/i.test(label)) {
        found = Math.max(found, countFromText(label) || 1);
      }
    }

    let unreadRows = 0;
    for (const row of queryAll('[role="row"], [role="listitem"], [role="option"], [role="gridcell"]')) {
      if (rowLooksUnread(row)) unreadRows += 1;
    }
    return Math.max(found, unreadRows);
  }

  function reportWatch() {
    chrome.runtime.sendMessage(
      {
        type: "watch-status",
        platform,
        href: location.hostname,
        unread: unreadCount(),
      },
      () => void chrome.runtime.lastError,
    );
  }

  function sendSignal() {
    if (!platform) return;
    if (Date.now() - lastSent <= 20000) return;
    lastSent = Date.now();
    chrome.runtime.sendMessage({ type: "message-received", platform }, () => void chrome.runtime.lastError);
  }

  function considerAlerts(allowSignal) {
    let appeared = false;
    for (const node of queryAll('[role="alert"], [aria-live="assertive"]')) {
      if (seenAlerts.has(node)) continue;
      seenAlerts.add(node);
      appeared = true;
    }
    if (allowSignal && appeared) sendSignal();
  }

  function consider() {
    if (!platform) return;
    observeOpenShadows();
    const count = unreadCount();
    reportWatch();
    if (baseline === null) {
      baseline = count;
      considerAlerts(false);
      return;
    }
    considerAlerts(true);
    if (count > baseline) sendSignal();
    baseline = count;
  }

  function scheduleConsider() {
    window.clearTimeout(considerTimer);
    considerTimer = window.setTimeout(consider, 250);
  }

  function observeRoot(root) {
    if (!root || observedRoots.has(root)) return;
    observedRoots.add(root);
    const observer = new MutationObserver(() => scheduleConsider());
    observer.observe(root, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true,
    });
  }

  function observeOpenShadows() {
    for (const root of allRoots()) observeRoot(root);
  }

  if (!platform) return;

  window.addEventListener("message", (event) => {
    if (event.source !== window) return;
    if (event.data?.type !== "beaconlet-page-notification") return;
    sendSignal();
  });

  observeOpenShadows();

  const titleNode = document.querySelector("title");
  if (titleNode) {
    new MutationObserver(() => scheduleConsider()).observe(titleNode, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  }

  consider();
  setInterval(consider, 4000);
}

const DEFAULT_API_BASE = "https://beaconlet.vercel.app";
const COOLDOWN_MS = 20000;
const lastByPlatform = {};

async function readSettings() {
  const stored = await chrome.storage.local.get([
    "apiBase",
    "token",
    "watchLinkedin",
    "watchMeta",
    "watchMessenger",
    "watchInstagram",
    "watchWhatsapp",
    "watchX",
    "watchTiktok",
  ]);
  return {
    apiBase: resolvedApiBase(stored.apiBase),
    token: stored.token || "",
    watchLinkedin: stored.watchLinkedin !== false,
    watchMeta: stored.watchMeta !== false,
    watchMessenger: stored.watchMessenger === true,
    watchInstagram: stored.watchInstagram === true,
    watchWhatsapp: stored.watchWhatsapp === true,
    watchX: stored.watchX === true,
    watchTiktok: stored.watchTiktok === true,
  };
}

function resolvedApiBase(value) {
  const apiBase = (value || "").replace(/\/$/, "");
  if (!apiBase || apiBase === "http://localhost:3002" || apiBase === "http://localhost:3000") {
    return DEFAULT_API_BASE;
  }
  return apiBase;
}

const WATCHED_TAB_MATCHES = [
  "https://www.linkedin.com/*",
  "https://linkedin.com/*",
  "https://business.facebook.com/*",
  "https://www.facebook.com/*",
  "https://facebook.com/*",
  "https://www.messenger.com/*",
  "https://messenger.com/*",
  "https://www.instagram.com/*",
  "https://instagram.com/*",
  "https://web.whatsapp.com/*",
  "https://x.com/*",
  "https://www.x.com/*",
  "https://twitter.com/*",
  "https://www.twitter.com/*",
  "https://www.tiktok.com/*",
  "https://tiktok.com/*",
];

async function injectWatchedTabs() {
  const tabs = await chrome.tabs.query({ url: WATCHED_TAB_MATCHES });
  for (const tab of tabs) {
    if (!tab.id) continue;
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id, allFrames: true },
        files: ["page-hook.js"],
        world: "MAIN",
      });
      await chrome.scripting.executeScript({
        target: { tabId: tab.id, allFrames: true },
        files: ["content.js"],
      });
    } catch {
      // A tab can refuse injection while it is still loading.
    }
  }
}

chrome.runtime.onInstalled.addListener(() => {
  injectWatchedTabs();
});

chrome.runtime.onStartup.addListener(() => {
  injectWatchedTabs();
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status !== "complete" || !tab.url) return;
  if (!WATCHED_TAB_MATCHES.some((pattern) => tab.url.startsWith(pattern.replace("/*", "/")))) return;
  injectWatchedTabs();
});

injectWatchedTabs();

function watching(platform, settings) {
  switch (platform) {
    case "linkedin":
      return settings.watchLinkedin;
    case "meta_business_suite":
      return settings.watchMeta;
    case "messenger":
      return settings.watchMessenger;
    case "instagram":
      return settings.watchInstagram;
    case "whatsapp":
      return settings.watchWhatsapp;
    case "x":
      return settings.watchX;
    case "tiktok":
      return settings.watchTiktok;
    default:
      return false;
  }
}

async function authorize(platform) {
  const { apiBase, token } = await readSettings();
  if (!apiBase || !token) {
    throw new Error("Sign in to Beaconlet first.");
  }
  const response = await fetch(`${apiBase}/api/triggers/authorize`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ platform }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 402) {
      await chrome.storage.local.set({ remaining: 0 });
    }
    throw new Error(data.error || "Signal refused.");
  }
  if ("remaining" in data) {
    await chrome.storage.local.set({ remaining: data.remaining });
  }
  return data;
}

async function pingAgent(webhookUrl, platform, allowed) {
  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      event: "message.received",
      platform,
      received_at: new Date().toISOString(),
      instruction: allowed.instruction,
      reply_mode: allowed.replyMode,
      remaining: allowed.remaining,
      ...(allowed.quotaNotice ? { quota_notice: allowed.quotaNotice } : {}),
    }),
  });
  if (!response.ok) {
    throw new Error(`The agent responded with ${response.status}.`);
  }
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "watch-status") {
    chrome.storage.local.set({
      watchStatus: {
        platform: message.platform || "",
        host: message.href || "",
        unread: Number(message.unread) || 0,
        at: new Date().toISOString(),
      },
    });
    return;
  }
  if (message?.type !== "message-received") return;
  const platform = message.platform;
  const now = Date.now();
  if (lastByPlatform[platform] && now - lastByPlatform[platform] < COOLDOWN_MS) {
    sendResponse({ ok: false, skipped: true });
    return;
  }
  lastByPlatform[platform] = now;

  (async () => {
    try {
      const settings = await readSettings();
      if (!watching(platform, settings)) {
        sendResponse({ ok: false, skipped: true });
        return;
      }
      const allowed = await authorize(platform);
      const webhookUrls = allowed.webhookUrls || (allowed.webhookUrl ? [allowed.webhookUrl] : []);
      for (const webhookUrl of webhookUrls) {
        const origin = new URL(webhookUrl).origin + "/*";
        const granted = await chrome.permissions.contains({ origins: [origin] });
        if (!granted) {
          throw new Error("Allow the agent address in the extension.");
        }
        await pingAgent(webhookUrl, platform, allowed);
      }
      await chrome.storage.local.set({
        lastSignal: {
          platform,
          at: new Date().toISOString(),
          ok: true,
        },
      });
      sendResponse({ ok: true });
    } catch (error) {
      await chrome.storage.local.set({
        lastSignal: {
          platform,
          at: new Date().toISOString(),
          ok: false,
          error: error instanceof Error ? error.message : "The signal failed.",
        },
      });
      sendResponse({ ok: false });
    }
  })();

  return true;
});

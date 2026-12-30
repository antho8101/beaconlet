function detectPlatform() {
  const host = location.hostname;
  const path = location.pathname;
  if (host.includes("linkedin.com")) return "linkedin";
  if (host.includes("business.facebook.com")) return "meta_business_suite";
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

function countFromText(value) {
  const match = String(value || "").match(/(\d+)/);
  return match ? Number(match[1]) : 0;
}

function unreadCount() {
  const titleMatch = document.title.match(/\((\d+)\)/);
  if (titleMatch) return Number(titleMatch[1]);

  const labels = document.querySelectorAll("[aria-label], [title]");
  let found = 0;
  for (const node of labels) {
    const label = `${node.getAttribute("aria-label") || ""} ${node.getAttribute("title") || ""}`;
    if (/unread|non lus?|nouveaux? messages?|messages? non lus?/i.test(label)) {
      found = Math.max(found, countFromText(label) || 1);
    }
  }
  return found;
}

function sendSignal() {
  if (!platform) return;
  if (Date.now() - lastSent <= 20000) return;
  lastSent = Date.now();
  chrome.runtime.sendMessage({ type: "message-received", platform });
}

function consider() {
  if (!platform) return;
  const count = unreadCount();
  if (baseline === null) {
    baseline = count;
    return;
  }
  if (count > baseline) sendSignal();
  baseline = count;
}

if (platform) {
  window.addEventListener("message", (event) => {
    if (event.source !== window) return;
    if (event.data?.type !== "beaconlet-page-notification") return;
    sendSignal();
  });

  const observer = new MutationObserver(() => consider());
  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["aria-label", "title"],
  });

  const titleNode = document.querySelector("title");
  if (titleNode) {
    new MutationObserver(() => consider()).observe(titleNode, { childList: true });
  }

  consider();
  setInterval(consider, 4000);
}

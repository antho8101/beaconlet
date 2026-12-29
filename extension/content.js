function detectPlatform() {
  const host = location.hostname;
  if (host.includes("linkedin.com")) return "linkedin";
  if (host.includes("business.facebook.com")) return "meta_business_suite";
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

function unreadCount() {
  const titleMatch = document.title.match(/^\((\d+)\)/);
  if (titleMatch) return Number(titleMatch[1]);

  const labels = document.querySelectorAll("[aria-label]");
  let found = 0;
  for (const node of labels) {
    const label = node.getAttribute("aria-label") || "";
    const match = label.match(/(\d+)\s+(unread|non lus?|nouveaux? messages?)/i);
    if (match) found = Math.max(found, Number(match[1]));
  }
  return found;
}

function consider() {
  if (!platform) return;
  const count = unreadCount();
  if (baseline === null) {
    baseline = count;
    return;
  }
  if (count > baseline && Date.now() - lastSent > 20000) {
    lastSent = Date.now();
    chrome.runtime.sendMessage({ type: "message-received", platform });
  }
  baseline = count;
}

if (platform) {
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

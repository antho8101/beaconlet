const DEFAULT_API_BASE = "https://beaconlet.vercel.app";
const preview = !(globalThis.chrome && chrome.runtime && chrome.runtime.id);
if (preview) document.body.classList.add("preview");

const loading = document.getElementById("loading");
const createAccount = document.getElementById("create-account");
const signIn = document.getElementById("sign-in");
const signedIn = document.getElementById("signed-in");
const statusNode = document.getElementById("status");

const previewState = loadPreviewState();

function loadPreviewState() {
  const fallback = {
    theme: "light",
    apiBase: DEFAULT_API_BASE,
    token: "",
    email: "",
    plan: "free",
    complimentary: false,
    remaining: 50,
    billingPortal: false,
    replyMode: "validate",
    agents: [],
    mcpUrl: "",
    watchLinkedin: true,
    watchMeta: true,
    watchMessenger: false,
    watchInstagram: false,
    watchWhatsapp: false,
    watchX: false,
    watchTiktok: false,
  };
  if (!preview) return fallback;
  try {
    const stored = { ...fallback, ...JSON.parse(sessionStorage.getItem("beaconlet-preview") || "{}") };
    if (stored.token === "preview") {
      stored.token = "";
      stored.email = "";
      stored.agents = [];
    }
    return stored;
  } catch {
    return fallback;
  }
}

function setStatus(message) {
  statusNode.textContent = message || "";
}

function show(view) {
  loading.hidden = view !== "loading";
  createAccount.hidden = view !== "create-account";
  signIn.hidden = view !== "sign-in";
  signedIn.hidden = view !== "signed-in";
}

async function storageGet(keys) {
  if (preview) {
    const result = {};
    for (const key of keys) result[key] = previewState[key];
    return result;
  }
  return chrome.storage.local.get(keys);
}

async function storageSet(values) {
  if (preview) {
    Object.assign(previewState, values);
    sessionStorage.setItem("beaconlet-preview", JSON.stringify(previewState));
    return;
  }
  await chrome.storage.local.set(values);
}

async function requestOrigin(url) {
  if (preview) return true;
  const origin = new URL(url).origin + "/*";
  return chrome.permissions.request({ origins: [origin] });
}

function resolvedApiBase(value) {
  const apiBase = (value || "").replace(/\/$/, "");
  if (!apiBase || apiBase === "http://localhost:3002" || apiBase === "http://localhost:3000") {
    return DEFAULT_API_BASE;
  }
  return apiBase;
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const button = document.getElementById("theme");
  const icon = document.getElementById("theme-icon");
  const night = theme === "dark";
  button.setAttribute("aria-label", night ? "Day mode" : "Night mode");
  icon.innerHTML = night
    ? '<path d="M12 4.2V2.6M12 21.4v-1.6M4.2 12H2.6M21.4 12h-1.6M6.1 6.1 5 5M19 19l-1.1-1.1M17.9 6.1 19 5M5 19l1.1-1.1M12 8.1a3.9 3.9 0 1 1 0 7.8 3.9 3.9 0 0 1 0-7.8Z" />'
    : '<path d="M20.2 14.6A8 8 0 1 1 9.4 3.8 6.6 6.6 0 0 0 20.2 14.6Z" />';
}

async function api(path, options = {}) {
  const stored = await storageGet(["apiBase", "token"]);
  const apiBase = resolvedApiBase(stored.apiBase);
  const headers = { ...(options.headers || {}) };
  if (options.body && !headers["content-type"]) headers["content-type"] = "application/json";
  if (stored.token && !headers.authorization) headers.authorization = `Bearer ${stored.token}`;
  const response = await fetch(`${apiBase}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "The request failed.");
  }
  return data;
}

async function publicConfig() {
  const stored = await storageGet(["apiBase"]);
  const apiBase = resolvedApiBase(stored.apiBase);
  const allowed = await requestOrigin(apiBase);
  if (!allowed) throw new Error("Allow the Beaconlet address to continue.");
  const response = await fetch(`${apiBase}/api/public-config`);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Beaconlet could not be reached.");
  return { apiBase, ...data };
}

async function firebasePassword(path, email, password) {
  const config = await publicConfig();
  const allowed = await requestOrigin("https://identitytoolkit.googleapis.com");
  if (!allowed) throw new Error("Allow Google sign-in to continue.");
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/${path}?key=${config.apiKey}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      path.includes("signUp")
        ? "The account could not be created. Check the email and use a password of at least 6 characters."
        : "Sign-in failed. Check the email and password.",
    );
  }
  return data.idToken;
}

async function linkWithIdToken(idToken) {
  const stored = await storageGet(["apiBase"]);
  const apiBase = resolvedApiBase(stored.apiBase);
  const response = await fetch(`${apiBase}/api/extension/session`, {
    method: "POST",
    headers: { authorization: `Bearer ${idToken}` },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "The account could not be linked.");
  await storageSet({
    token: data.token,
    email: data.email,
    plan: data.plan,
    complimentary: Boolean(data.complimentary),
    remaining: data.remaining,
    billingPortal: Boolean(data.billingPortal),
    replyMode: data.replyMode === "direct" ? "direct" : "validate",
    agents: data.agents || [],
    mcpUrl: data.mcpUrl || "",
  });
  return data;
}

function quotaCopy(account) {
  if (account.complimentary) return "Signals are unlimited.";
  if (account.plan === "pro") return "Agent plan. Signals are unlimited this month.";
  return `${account.remaining} signals remaining this month.`;
}

async function watchCopy() {
  const watchStatus = (await storageGet(["watchStatus"])).watchStatus;
  const recent = watchStatus?.at && Date.now() - Date.parse(watchStatus.at) < 20000;
  if (recent && watchStatus.platform === "meta_business_suite") return "Watching Meta Business Suite.";
  if (recent && watchStatus.platform) return "Watching a network tab.";
  if (preview) return "No watched tab detected yet.";
  const tabs = await chrome.tabs.query({
    url: ["https://business.facebook.com/*", "https://www.facebook.com/*", "https://facebook.com/*"],
  });
  if (tabs.length) return "Meta Business Suite is open. Reload that tab so Beaconlet can watch it.";
  return "No watched tab detected yet.";
}

async function renderSignedIn(account) {
  document.getElementById("account-email").textContent = account.email || "";
  document.getElementById("account-quota").textContent = quotaCopy(account);
  const watchStatusNode = document.getElementById("watch-status");
  if (watchStatusNode) {
    watchStatusNode.textContent = await watchCopy();
  }
  const lastSignalNode = document.getElementById("last-signal");
  const lastSignal = (await storageGet(["lastSignal"])).lastSignal;
  if (lastSignalNode) {
    if (!lastSignal) {
      lastSignalNode.hidden = true;
      lastSignalNode.textContent = "";
    } else if (lastSignal.ok) {
      lastSignalNode.hidden = false;
      lastSignalNode.textContent = "Last signal sent.";
    } else {
      lastSignalNode.hidden = false;
      lastSignalNode.textContent = lastSignal.error || "The last signal failed.";
    }
  }
  const stored = await storageGet([
    "watchLinkedin",
    "watchMeta",
    "watchMessenger",
    "watchInstagram",
    "watchWhatsapp",
    "watchX",
    "watchTiktok",
    "replyMode",
    "billingPortal",
  ]);
  document.getElementById("watch-linkedin").checked = stored.watchLinkedin !== false;
  document.getElementById("watch-meta").checked = stored.watchMeta !== false;
  document.getElementById("watch-messenger").checked = stored.watchMessenger === true;
  document.getElementById("watch-instagram").checked = stored.watchInstagram === true;
  document.getElementById("watch-whatsapp").checked = stored.watchWhatsapp === true;
  document.getElementById("watch-x").checked = stored.watchX === true;
  document.getElementById("watch-tiktok").checked = stored.watchTiktok === true;
  const replyMode = (account.replyMode || stored.replyMode) === "direct" ? "direct" : "validate";
  const replyValidate = document.getElementById("reply-validate");
  replyValidate.checked = replyMode !== "direct";
  document.getElementById("reply-copy").textContent =
    replyMode === "direct"
      ? "The agent may reply directly to a received message."
      : "The agent will ask you to validate any reply.";
  document.getElementById("manage-subscription").hidden = !(account.billingPortal || stored.billingPortal);
  const exhausted = !account.complimentary && account.plan !== "pro" && account.remaining === 0;
  document.getElementById("quota-modal").hidden = !exhausted;
  show("signed-in");
}

async function requireAccount() {
  const stored = await storageGet(["token", "email"]);
  if (!stored.token || stored.token === "preview" || !stored.email) {
    await storageSet({ token: "", email: "", agents: [] });
    show("create-account");
    setStatus("Create an account or sign in first.");
    return false;
  }
  return true;
}

async function refresh() {
  const stored = await storageGet([
    "theme",
    "token",
    "email",
    "plan",
    "complimentary",
    "remaining",
    "billingPortal",
    "replyMode",
    "apiBase",
  ]);
  applyTheme(stored.theme === "dark" ? "dark" : "light");
  const apiBase = (stored.apiBase || "").replace(/\/$/, "");
  if (!apiBase || apiBase === "http://localhost:3002" || apiBase === "http://localhost:3000") {
    await storageSet({ apiBase: DEFAULT_API_BASE });
  }
  if (!stored.token || stored.token === "preview") {
    await storageSet({ token: "", email: "", agents: [] });
    show("create-account");
    return;
  }
  if (stored.email) {
    await renderSignedIn(stored);
  }
  if (preview) return;
  try {
    const account = await api("/api/extension/config");
    await storageSet({
      email: account.email,
      plan: account.plan,
      complimentary: Boolean(account.complimentary),
      remaining: account.remaining,
      billingPortal: Boolean(account.billingPortal),
      replyMode: account.replyMode === "direct" ? "direct" : "validate",
      agents: account.agents || [],
      mcpUrl: account.mcpUrl || "",
    });
    await renderSignedIn(account);
  } catch (error) {
    await storageSet({ token: "" });
    show("sign-in");
    setStatus(error instanceof Error ? error.message : "Sign in again.");
  }
}

document.getElementById("theme").addEventListener("click", async () => {
  const stored = await storageGet(["theme"]);
  const theme = stored.theme === "dark" ? "light" : "dark";
  await storageSet({ theme });
  applyTheme(theme);
});

document.getElementById("sign-in-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = document.getElementById("sign-in-email").value.trim();
  const password = document.getElementById("sign-in-password").value;
  setStatus("Signing in…");
  try {
    const idToken = await firebasePassword("accounts:signInWithPassword", email, password);
    const account = await linkWithIdToken(idToken);
    await renderSignedIn(account);
    setStatus("");
  } catch (error) {
    setStatus(error instanceof Error ? error.message : "Sign-in failed.");
  }
});

document.getElementById("create-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = document.getElementById("create-email").value.trim();
  const password = document.getElementById("create-password").value;
  setStatus("Creating the account…");
  try {
    const idToken = await firebasePassword("accounts:signUp", email, password);
    const account = await linkWithIdToken(idToken);
    await renderSignedIn(account);
    setStatus("");
  } catch (error) {
    setStatus(error instanceof Error ? error.message : "The account could not be created.");
  }
});

async function startGoogle(mode) {
  setStatus("Opening Google…");
  try {
    const stored = await storageGet(["apiBase"]);
    const apiBase = resolvedApiBase(stored.apiBase);
    const allowed = await requestOrigin(apiBase);
    if (!allowed) throw new Error("Allow the Beaconlet address to continue.");
    const started = await fetch(`${apiBase}/api/extension/pair`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "start" }),
    });
    const pair = await started.json().catch(() => ({}));
    if (!started.ok) throw new Error(pair.error || "Google sign-in could not start.");
    const page = mode === "signup" ? "signup" : "login";
    const loginUrl = `${apiBase}/${page}?from=extension&code=${encodeURIComponent(pair.code)}`;
    if (preview) window.open(loginUrl, "_blank");
    else await chrome.tabs.create({ url: loginUrl });
    setStatus("Finish Google in the new tab.");
    const timer = setInterval(async () => {
      try {
        const response = await fetch(`${apiBase}/api/extension/pair?code=${encodeURIComponent(pair.code)}`);
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          clearInterval(timer);
          setStatus(data.error || "Google sign-in did not finish.");
          return;
        }
        if (data.status === "ready") {
          clearInterval(timer);
          await storageSet({
            token: data.token,
            email: data.account.email,
            plan: data.account.plan,
            complimentary: Boolean(data.account.complimentary),
            remaining: data.account.remaining,
            billingPortal: Boolean(data.account.billingPortal),
            replyMode: data.account.replyMode === "direct" ? "direct" : "validate",
            agents: data.account.agents || [],
            mcpUrl: data.account.mcpUrl || "",
          });
          await renderSignedIn(data.account);
          setStatus("");
        }
      } catch {
        clearInterval(timer);
        setStatus("Google sign-in did not finish.");
      }
    }, 1500);
  } catch (error) {
    setStatus(error instanceof Error ? error.message : "Google sign-in could not start.");
  }
}

document.getElementById("create-google").addEventListener("click", () => {
  startGoogle("signup");
});

document.getElementById("sign-in-google").addEventListener("click", () => {
  startGoogle("login");
});

document.getElementById("go-sign-in").addEventListener("click", () => {
  setStatus("");
  show("sign-in");
});

document.getElementById("go-create").addEventListener("click", () => {
  setStatus("");
  show("create-account");
});

const WATCH_FIELDS = [
  ["watch-linkedin", "watchLinkedin"],
  ["watch-meta", "watchMeta"],
  ["watch-messenger", "watchMessenger"],
  ["watch-instagram", "watchInstagram"],
  ["watch-whatsapp", "watchWhatsapp"],
  ["watch-x", "watchX"],
  ["watch-tiktok", "watchTiktok"],
];

for (const [id, key] of WATCH_FIELDS) {
  document.getElementById(id).addEventListener("change", async (event) => {
    if (!(await requireAccount())) return;
    await storageSet({ [key]: event.target.checked });
  });
}

document.getElementById("reply-validate").addEventListener("change", async (event) => {
  if (!(await requireAccount())) return;
  const replyMode = event.target.checked ? "validate" : "direct";
  document.getElementById("reply-copy").textContent =
    replyMode === "direct"
      ? "The agent may reply directly to a received message."
      : "The agent will ask you to validate any reply.";
  await storageSet({ replyMode });
  if (preview) return;
  try {
    const account = await api("/api/extension/settings", {
      method: "PUT",
      body: JSON.stringify({ replyMode }),
    });
    await storageSet({ replyMode: account.replyMode === "direct" ? "direct" : "validate" });
    setStatus("");
  } catch (error) {
    const previous = replyMode === "direct" ? "validate" : "direct";
    event.target.checked = previous !== "direct";
    await storageSet({ replyMode: previous });
    document.getElementById("reply-copy").textContent =
      previous === "direct"
        ? "The agent may reply directly to a received message."
        : "The agent will ask you to validate any reply.";
    setStatus(error instanceof Error ? error.message : "The reply setting could not be saved.");
  }
});

async function openBilling(path) {
  if (!(await requireAccount())) return;
  if (preview) {
    const stored = await storageGet(["apiBase"]);
    window.open(`${resolvedApiBase(stored.apiBase)}/dashboard`, "_blank");
    return;
  }
  try {
    const data = await api(path, { method: "POST" });
    if (data.url) await chrome.tabs.create({ url: data.url });
  } catch (error) {
    setStatus(error instanceof Error ? error.message : "Billing is unavailable.");
  }
}

document.getElementById("manage-subscription").addEventListener("click", () => {
  openBilling("/api/extension/portal");
});

document.getElementById("unlock-plan").addEventListener("click", () => {
  openBilling("/api/extension/checkout");
});

const copyMcpButton = document.getElementById("copy-mcp");
let copyMcpTimer = 0;

function setCopyMcpLabel(copied) {
  copyMcpButton.classList.toggle("copied", copied);
  const label = document.getElementById("copy-mcp-label");
  if (label) label.textContent = copied ? "Copied" : "Copy MCP link";
}

copyMcpButton.addEventListener("click", async () => {
  if (!(await requireAccount())) return;
  const stored = await storageGet(["apiBase"]);
  const mcpUrl = `${resolvedApiBase(stored.apiBase)}/api/mcp`;
  try {
    await navigator.clipboard.writeText(mcpUrl);
    setCopyMcpLabel(true);
    setStatus("Give the copied link to your agent.");
    window.clearTimeout(copyMcpTimer);
    copyMcpTimer = window.setTimeout(() => setCopyMcpLabel(false), 2000);
  } catch {
    setCopyMcpLabel(false);
    setStatus("The MCP link could not be copied.");
  }
});

document.getElementById("more-options").addEventListener("click", async () => {
  if (!(await requireAccount())) return;
  const stored = await storageGet(["apiBase"]);
  const apiBase = resolvedApiBase(stored.apiBase);
  const url = `${apiBase}/dashboard#agent`;
  if (preview) {
    window.open(url, "_blank");
    return;
  }
  await chrome.tabs.create({ url });
});

document.getElementById("sign-out").addEventListener("click", async () => {
  await storageSet({ token: "", email: "", agents: [], billingPortal: false });
  window.clearTimeout(copyMcpTimer);
  setCopyMcpLabel(false);
  document.getElementById("quota-modal").hidden = true;
  show("create-account");
  setStatus("");
});

refresh();

import { createHash, randomBytes } from "crypto";
import { agentsFromProfile, enabledWebhookUrls } from "./agents";
import { adminDb } from "./firebase-admin";
import { FREE_MONTHLY_LIMIT, type PendingSignal, type Plan, type Platform, type UserProfile } from "./types";

export function monthKey(date = new Date()) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function createExtensionToken() {
  return `bl_${randomBytes(24).toString("hex")}`;
}

export function createPairCode() {
  return randomBytes(4).toString("hex");
}

export function createMcpToken() {
  return `bm_${randomBytes(24).toString("hex")}`;
}

export function appBaseUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL || "https://beaconlet.vercel.app").replace(/\/$/, "");
}

export function mcpPublicUrl() {
  return `${appBaseUrl()}/api/mcp`;
}

export function mcpUrlFor(_token?: string) {
  return mcpPublicUrl();
}

export async function getOrCreateUser(uid: string, email: string) {
  const ref = adminDb().collection("users").doc(uid);
  const snap = await ref.get();
  if (snap.exists) return snap.data() as UserProfile;
  const profile: UserProfile = {
    email,
    plan: "free",
    webhookUrl: "",
    agents: [],
    extensionTokenHash: null,
    mcpToken: createMcpToken(),
    stripeCustomerId: null,
    createdAt: new Date().toISOString(),
  };
  await ref.set(profile);
  return profile;
}

export async function readUsage(uid: string) {
  const snap = await adminDb().collection("usage").doc(`${uid}_${monthKey()}`).get();
  return (snap.data()?.count as number | undefined) ?? 0;
}

export function remainingFor(plan: Plan, used: number) {
  if (plan === "pro") return null;
  return Math.max(0, FREE_MONTHLY_LIMIT - used);
}

export function publicAccountState(uid: string, profile: UserProfile, used: number) {
  const agents = agentsFromProfile(profile);
  return {
    uid,
    email: profile.email,
    plan: profile.plan,
    webhookUrl: profile.webhookUrl || "",
    webhookConfigured: enabledWebhookUrls(profile).length > 0,
    agents,
    mcpUrl: mcpPublicUrl(),
    agentLinked: Boolean(profile.agentLinked) || enabledWebhookUrls(profile).length > 0,
    used,
    limit: profile.plan === "pro" ? null : FREE_MONTHLY_LIMIT,
    remaining: remainingFor(profile.plan, used),
  };
}

export async function markAgentLinked(uid: string) {
  await adminDb().collection("users").doc(uid).set({ agentLinked: true }, { merge: true });
}

export async function agentIsLinked(uid: string, profile: UserProfile) {
  if (profile.agentLinked || enabledWebhookUrls(profile).length > 0) return true;
  const snap = await adminDb().collection("oauthRefreshTokens").where("uid", "==", uid).limit(1).get();
  if (snap.empty) return false;
  await markAgentLinked(uid);
  profile.agentLinked = true;
  return true;
}

export async function recordSignal(uid: string, platform: Platform) {
  const signal: PendingSignal = {
    event: "message.received",
    platform,
    received_at: new Date().toISOString(),
  };
  const ref = adminDb().collection("users").doc(uid);
  await adminDb().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const current = ((snap.data()?.pendingSignals as PendingSignal[] | undefined) || []).slice(-19);
    tx.set(ref, { pendingSignals: [...current, signal] }, { merge: true });
  });
  return signal;
}

export async function takePendingSignals(uid: string) {
  const ref = adminDb().collection("users").doc(uid);
  return adminDb().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const pending = ((snap.data()?.pendingSignals as PendingSignal[] | undefined) || []).map(
      ({ event, platform, received_at }) => ({ event, platform, received_at }),
    );
    tx.set(ref, { pendingSignals: [] }, { merge: true });
    return pending;
  });
}

export async function authorizeTrigger(uid: string, platform: Platform) {
  const db = adminDb();
  const userRef = db.collection("users").doc(uid);
  const usageRef = db.collection("usage").doc(`${uid}_${monthKey()}`);

  return db.runTransaction(async (tx) => {
    const userSnap = await tx.get(userRef);
    if (!userSnap.exists) {
      throw new Error("Account not found.");
    }
    const user = userSnap.data() as UserProfile;
    const webhookUrls = enabledWebhookUrls(user);
    if (!user.agentLinked && webhookUrls.length === 0) {
      throw new Error("Connect an agent first.");
    }
    const usageSnap = await tx.get(usageRef);
    const used = (usageSnap.data()?.count as number | undefined) ?? 0;
    if (user.plan !== "pro" && used >= FREE_MONTHLY_LIMIT) {
      const error = new Error("Monthly quota reached.");
      (error as Error & { status?: number }).status = 402;
      throw error;
    }
    tx.set(
      usageRef,
      {
        uid,
        month: monthKey(),
        count: used + 1,
        lastPlatform: platform,
        updatedAt: new Date().toISOString(),
      },
      { merge: true },
    );
    return {
      webhookUrl: webhookUrls[0],
      webhookUrls,
      plan: user.plan,
      used: used + 1,
      remaining: remainingFor(user.plan, used + 1),
    };
  });
}

export async function findUserByExtensionToken(token: string) {
  const hash = hashToken(token);
  const snap = await adminDb()
    .collection("users")
    .where("extensionTokenHash", "==", hash)
    .limit(1)
    .get();
  if (snap.empty) return null;
  const doc = snap.docs[0];
  return { uid: doc.id, profile: doc.data() as UserProfile };
}

export async function issueExtensionToken(uid: string) {
  const token = createExtensionToken();
  await adminDb().collection("users").doc(uid).set({ extensionTokenHash: hashToken(token) }, { merge: true });
  return token;
}

export async function ensureMcpToken(uid: string, profile: UserProfile) {
  if (profile.mcpToken) return profile.mcpToken;
  const mcpToken = createMcpToken();
  await adminDb().collection("users").doc(uid).set({ mcpToken }, { merge: true });
  profile.mcpToken = mcpToken;
  return mcpToken;
}

export async function findUserByMcpToken(token: string) {
  const snap = await adminDb().collection("users").where("mcpToken", "==", token).limit(1).get();
  if (snap.empty) return null;
  const doc = snap.docs[0];
  return { uid: doc.id, profile: doc.data() as UserProfile };
}

export async function saveAgentWebhook(uid: string, profile: UserProfile, webhookUrl: string, name = "Agent") {
  const agents = agentsFromProfile(profile);
  const existing = agents.find((agent) => agent.name === name) || agents[0];
  if (existing) {
    existing.webhookUrl = webhookUrl;
    existing.enabled = true;
    existing.name = name;
  } else {
    agents.push({
      id: `ag_${randomBytes(8).toString("hex")}`,
      name,
      webhookUrl,
      enabled: true,
    });
  }
  const nextWebhook = agents.find((agent) => agent.enabled && agent.webhookUrl)?.webhookUrl || webhookUrl;
  await adminDb().collection("users").doc(uid).set({ agents, webhookUrl: nextWebhook }, { merge: true });
  return { agents, webhookUrl: nextWebhook };
}


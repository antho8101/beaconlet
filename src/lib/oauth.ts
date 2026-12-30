import { createHash, randomBytes } from "crypto";
import { adminDb } from "./firebase-admin";
import { hashToken } from "./quota";

const CODE_TTL_MS = 10 * 60 * 1000;
const ACCESS_TTL_MS = 60 * 60 * 1000;
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export type OAuthClient = {
  clientId: string;
  clientName: string;
  redirectUris: string[];
  createdAt: string;
};

export type AuthorizeParams = {
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge: string;
  codeChallengeMethod: string;
  resource: string;
  scope: string;
};

type AuthCodeRecord = {
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  resource: string;
  scope: string;
  uid: string;
  expiresAt: number;
};

type TokenRecord = {
  uid: string;
  clientId: string;
  resource: string;
  scope: string;
  expiresAt: number;
  refreshHash?: string;
};

export function issuerUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL || "https://beaconlet.vercel.app").replace(/\/$/, "");
}

export function mcpResourceUrl() {
  return `${issuerUrl()}/api/mcp`;
}

export function protectedResourceMetadataUrl() {
  return `${issuerUrl()}/.well-known/oauth-protected-resource`;
}

export function wwwAuthenticateHeader() {
  return `Bearer realm="beaconlet", resource_metadata="${protectedResourceMetadataUrl()}"`;
}

export function isAllowedRedirectUri(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:") return true;
    if (url.protocol === "http:" && (url.hostname === "localhost" || url.hostname === "127.0.0.1")) {
      return true;
    }
    if (url.protocol === "javascript:" || url.protocol === "data:" || url.protocol === "file:") {
      return false;
    }
    return /^[a-z][a-z0-9+.-]*:$/i.test(url.protocol);
  } catch {
    return false;
  }
}

export function isAllowedResource(value: string) {
  const normalized = value.replace(/\/$/, "");
  const issuer = issuerUrl();
  return normalized === `${issuer}/api/mcp` || normalized === issuer;
}

export function pkceChallenge(verifier: string) {
  return createHash("sha256").update(verifier).digest("base64url");
}

export function readAuthorizeParams(search: URLSearchParams): AuthorizeParams | { error: string } {
  const clientId = search.get("client_id")?.trim() || "";
  const redirectUri = search.get("redirect_uri")?.trim() || "";
  const state = search.get("state") || "";
  const codeChallenge = search.get("code_challenge")?.trim() || "";
  const codeChallengeMethod = search.get("code_challenge_method")?.trim() || "";
  const resource = (search.get("resource") || mcpResourceUrl()).replace(/\/$/, "");
  const scope = search.get("scope")?.trim() || "mcp:tools";
  const responseType = search.get("response_type")?.trim() || "";

  if (responseType !== "code") return { error: "This authorization request is invalid." };
  if (!clientId || !redirectUri || !codeChallenge) return { error: "This authorization request is incomplete." };
  if (codeChallengeMethod !== "S256") return { error: "PKCE S256 is required." };
  if (!isAllowedResource(resource)) return { error: "This authorization request targets the wrong resource." };
  return { clientId, redirectUri, state, codeChallenge, codeChallengeMethod, resource, scope };
}

export async function registerClient(input: {
  clientName?: string;
  redirectUris?: string[];
}): Promise<OAuthClient | { error: string }> {
  const redirectUris = (input.redirectUris || []).map((uri) => uri.trim()).filter(Boolean);
  if (redirectUris.length === 0) return { error: "At least one redirect URI is required." };
  if (redirectUris.some((uri) => !isAllowedRedirectUri(uri))) {
    return { error: "A redirect URI is not allowed." };
  }
  const clientId = `bc_${randomBytes(16).toString("hex")}`;
  const client: OAuthClient = {
    clientId,
    clientName: (input.clientName || "Agent").trim() || "Agent",
    redirectUris,
    createdAt: new Date().toISOString(),
  };
  await adminDb().collection("oauthClients").doc(clientId).set(client);
  return client;
}

export async function getClient(clientId: string) {
  const snap = await adminDb().collection("oauthClients").doc(clientId).get();
  if (!snap.exists) return null;
  return snap.data() as OAuthClient;
}

export async function createAuthorizationCode(
  uid: string,
  params: AuthorizeParams,
): Promise<{ error: string } | { redirect: string }> {
  const client = await getClient(params.clientId);
  if (!client) return { error: "This agent is not registered." };
  if (!client.redirectUris.includes(params.redirectUri)) {
    return { error: "This redirect address is not registered." };
  }
  const code = `ac_${randomBytes(24).toString("hex")}`;
  const record: AuthCodeRecord = {
    clientId: params.clientId,
    redirectUri: params.redirectUri,
    codeChallenge: params.codeChallenge,
    resource: params.resource,
    scope: params.scope,
    uid,
    expiresAt: Date.now() + CODE_TTL_MS,
  };
  await adminDb().collection("oauthCodes").doc(hashToken(code)).set(record);
  const redirect = new URL(params.redirectUri);
  redirect.searchParams.set("code", code);
  if (params.state) redirect.searchParams.set("state", params.state);
  return { redirect: redirect.toString() };
}

async function issueTokens(uid: string, clientId: string, resource: string, scope: string) {
  const accessToken = `ba_${randomBytes(32).toString("hex")}`;
  const refreshToken = `br_${randomBytes(32).toString("hex")}`;
  const access: TokenRecord = {
    uid,
    clientId,
    resource,
    scope,
    expiresAt: Date.now() + ACCESS_TTL_MS,
    refreshHash: hashToken(refreshToken),
  };
  const refresh: TokenRecord = {
    uid,
    clientId,
    resource,
    scope,
    expiresAt: Date.now() + REFRESH_TTL_MS,
  };
  const db = adminDb();
  await db.collection("oauthAccessTokens").doc(hashToken(accessToken)).set(access);
  await db.collection("oauthRefreshTokens").doc(hashToken(refreshToken)).set(refresh);
  return {
    access_token: accessToken,
    refresh_token: refreshToken,
    token_type: "Bearer",
    expires_in: Math.floor(ACCESS_TTL_MS / 1000),
    scope,
  };
}

export async function exchangeAuthorizationCode(input: {
  code: string;
  clientId: string;
  redirectUri: string;
  codeVerifier: string;
  resource: string;
}) {
  const ref = adminDb().collection("oauthCodes").doc(hashToken(input.code));
  const snap = await ref.get();
  const record = snap.data() as AuthCodeRecord | undefined;
  if (!snap.exists || !record || record.expiresAt < Date.now()) {
    return { error: "This authorization code is invalid." };
  }
  await ref.delete();
  if (record.clientId !== input.clientId || record.redirectUri !== input.redirectUri) {
    return { error: "This authorization code is invalid." };
  }
  if (!input.codeVerifier || pkceChallenge(input.codeVerifier) !== record.codeChallenge) {
    return { error: "PKCE verification failed." };
  }
  const resource = (input.resource || record.resource).replace(/\/$/, "");
  if (resource !== record.resource) return { error: "This token request targets the wrong resource." };
  return issueTokens(record.uid, record.clientId, record.resource, record.scope);
}

export async function refreshAccessToken(input: { refreshToken: string; clientId: string; resource: string }) {
  const ref = adminDb().collection("oauthRefreshTokens").doc(hashToken(input.refreshToken));
  const snap = await ref.get();
  const record = snap.data() as TokenRecord | undefined;
  if (!snap.exists || !record || record.expiresAt < Date.now()) {
    return { error: "This refresh token is invalid." };
  }
  if (record.clientId !== input.clientId) return { error: "This refresh token is invalid." };
  const resource = (input.resource || record.resource).replace(/\/$/, "");
  if (resource !== record.resource) return { error: "This token request targets the wrong resource." };
  await ref.delete();
  return issueTokens(record.uid, record.clientId, record.resource, record.scope);
}

export async function findUserByAccessToken(token: string) {
  const snap = await adminDb().collection("oauthAccessTokens").doc(hashToken(token)).get();
  const record = snap.data() as TokenRecord | undefined;
  if (!snap.exists || !record || record.expiresAt < Date.now()) return null;
  if (!isAllowedResource(record.resource)) return null;
  const userSnap = await adminDb().collection("users").doc(record.uid).get();
  if (!userSnap.exists) return null;
  return { uid: record.uid, profile: userSnap.data() };
}

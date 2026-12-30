import { NextResponse } from "next/server";
import { adminConfigured } from "@/lib/firebase-admin";
import { corsPreflight, withCors } from "@/lib/http";
import { exchangeAuthorizationCode, mcpResourceUrl, refreshAccessToken } from "@/lib/oauth";

export function OPTIONS() {
  return corsPreflight();
}

async function readForm(request: Request) {
  const contentType = request.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return (await request.json().catch(() => ({}))) as Record<string, string>;
  }
  const text = await request.text();
  return Object.fromEntries(new URLSearchParams(text));
}

function tokenError(message: string, status = 400) {
  return withCors(NextResponse.json({ error: "invalid_grant", error_description: message }, { status }));
}

export async function POST(request: Request) {
  if (!adminConfigured()) {
    return tokenError("The server is not connected to Firebase yet.", 503);
  }
  const form = await readForm(request);
  const grantType = form.grant_type || "";
  const clientId = form.client_id || "";
  const resource = form.resource || mcpResourceUrl();

  if (grantType === "authorization_code") {
    const result = await exchangeAuthorizationCode({
      code: form.code || "",
      clientId,
      redirectUri: form.redirect_uri || "",
      codeVerifier: form.code_verifier || "",
      resource,
    });
    if ("error" in result) return tokenError(result.error);
    return withCors(NextResponse.json(result));
  }

  if (grantType === "refresh_token") {
    const result = await refreshAccessToken({
      refreshToken: form.refresh_token || "",
      clientId,
      resource,
    });
    if ("error" in result) return tokenError(result.error);
    return withCors(NextResponse.json(result));
  }

  return withCors(
    NextResponse.json({ error: "unsupported_grant_type", error_description: "Use authorization_code or refresh_token." }, { status: 400 }),
  );
}

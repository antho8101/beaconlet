import { NextResponse } from "next/server";
import { corsPreflight, jsonError, withCors } from "@/lib/http";
import { createAuthorizationCode, getClient, readAuthorizeParams } from "@/lib/oauth";
import { markAgentLinked } from "@/lib/quota";
import { requireUser } from "@/lib/session";

export function OPTIONS() {
  return corsPreflight();
}

export async function GET(request: Request) {
  const params = readAuthorizeParams(new URL(request.url).searchParams);
  if ("error" in params) return jsonError(params.error, 400);
  const client = await getClient(params.clientId);
  if (!client) return jsonError("This agent is not registered.", 400);
  if (!client.redirectUris.includes(params.redirectUri)) {
    return jsonError("This redirect address is not registered.", 400);
  }
  return withCors(
    NextResponse.json({
      clientName: client.clientName,
      redirectUri: params.redirectUri,
    }),
  );
}

export async function POST(request: Request) {
  const session = await requireUser(request);
  if ("error" in session) return session.error;
  const body = (await request.json().catch(() => null)) as Record<string, string> | null;
  if (!body) return jsonError("This authorization request is invalid.", 400);
  const search = new URLSearchParams({
    response_type: "code",
    client_id: body.client_id || "",
    redirect_uri: body.redirect_uri || "",
    state: body.state || "",
    code_challenge: body.code_challenge || "",
    code_challenge_method: body.code_challenge_method || "",
    resource: body.resource || "",
    scope: body.scope || "",
  });
  const params = readAuthorizeParams(search);
  if ("error" in params) return jsonError(params.error, 400);
  const created = await createAuthorizationCode(session.uid, params);
  if ("error" in created) return jsonError(created.error, 400);
  await markAgentLinked(session.uid);
  return withCors(NextResponse.json({ redirect: created.redirect }));
}

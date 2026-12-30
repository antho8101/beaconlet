import { NextResponse } from "next/server";
import { adminConfigured } from "@/lib/firebase-admin";
import { corsPreflight, jsonError, withCors } from "@/lib/http";
import { registerClient } from "@/lib/oauth";

export function OPTIONS() {
  return corsPreflight();
}

export async function POST(request: Request) {
  if (!adminConfigured()) {
    return jsonError("The server is not connected to Firebase yet.", 503);
  }
  const body = (await request.json().catch(() => null)) as {
    client_name?: string;
    redirect_uris?: string[];
  } | null;
  if (!body) return jsonError("Invalid client registration.", 400);
  const client = await registerClient({
    clientName: body.client_name,
    redirectUris: body.redirect_uris,
  });
  if ("error" in client) return jsonError(client.error, 400);
  return withCors(
    NextResponse.json(
      {
        client_id: client.clientId,
        client_id_issued_at: Math.floor(Date.now() / 1000),
        client_name: client.clientName,
        redirect_uris: client.redirectUris,
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
        token_endpoint_auth_method: "none",
      },
      { status: 201 },
    ),
  );
}

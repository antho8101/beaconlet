import { NextResponse } from "next/server";
import { adminConfigured } from "./firebase-admin";
import { bearerToken, jsonError, withCors } from "./http";
import { handleMcpMessage } from "./mcp";
import { findUserByAccessToken, wwwAuthenticateHeader } from "./oauth";
import { markAgentLinked } from "./quota";
import type { UserProfile } from "./types";

function unauthorized() {
  const response = jsonError("Connect this Beaconlet account to continue.", 401);
  response.headers.set("WWW-Authenticate", wwwAuthenticateHeader());
  return response;
}

export async function handleMcpHttp(request: Request) {
  if (!adminConfigured()) {
    return jsonError("The server is not connected to Firebase yet.", 503);
  }
  const token = bearerToken(request);
  if (!token) return unauthorized();
  const found = await findUserByAccessToken(token);
  if (!found) return unauthorized();
  const profile = found.profile as UserProfile;
  if (!profile.agentLinked) await markAgentLinked(found.uid);

  if (request.method === "GET") {
    return withCors(jsonError("This Beaconlet MCP link accepts POST requests.", 405));
  }

  const payload = await request.json().catch(() => null);
  if (!payload) return jsonError("Invalid MCP request.", 400);

  const messages = Array.isArray(payload) ? payload : [payload];
  const replies = [];
  let status = 200;
  const account = { uid: found.uid, profile };
  for (const message of messages) {
    const result = await handleMcpMessage(account, message);
    status = result.status;
    if (result.body) replies.push(result.body);
  }

  if (replies.length === 0) {
    return withCors(new NextResponse(null, { status: 202 }));
  }

  return withCors(NextResponse.json(Array.isArray(payload) ? replies : replies[0], { status }));
}

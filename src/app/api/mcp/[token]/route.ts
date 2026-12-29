import { NextResponse } from "next/server";
import { adminConfigured } from "@/lib/firebase-admin";
import { corsPreflight, jsonError, withCors } from "@/lib/http";
import { handleMcpMessage } from "@/lib/mcp";

export function OPTIONS() {
  return corsPreflight();
}

export async function GET() {
  return withCors(jsonError("This Beaconlet MCP link accepts POST requests.", 405));
}

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  if (!adminConfigured()) {
    return jsonError("The server is not connected to Firebase yet.", 503);
  }
  const { token } = await context.params;
  if (!token) return jsonError("This MCP link is invalid.", 401);

  const payload = await request.json().catch(() => null);
  if (!payload) return jsonError("Invalid MCP request.", 400);

  const messages = Array.isArray(payload) ? payload : [payload];
  const replies = [];
  let status = 200;
  for (const message of messages) {
    const result = await handleMcpMessage(token, message);
    status = result.status;
    if (result.body) replies.push(result.body);
  }

  if (replies.length === 0) {
    return withCors(new NextResponse(null, { status: 202 }));
  }

  return withCors(NextResponse.json(Array.isArray(payload) ? replies : replies[0], { status }));
}

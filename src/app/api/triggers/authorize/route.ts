import { NextResponse } from "next/server";
import { adminConfigured } from "@/lib/firebase-admin";
import { bearerToken, corsPreflight, jsonError, withCors } from "@/lib/http";
import { agentIsLinked, authorizeTrigger, findUserByExtensionToken, recordSignal } from "@/lib/quota";
import { PLATFORMS, type Platform } from "@/lib/types";

const PLATFORM_SET = new Set<Platform>(PLATFORMS);

export function OPTIONS() {
  return corsPreflight();
}

export async function POST(request: Request) {
  if (!adminConfigured()) {
    return jsonError("The server is not connected to Firebase yet.", 503);
  }
  const token = bearerToken(request);
  if (!token) return jsonError("Sign in required.", 401);
  const found = await findUserByExtensionToken(token);
  if (!found) return jsonError("Sign in again.", 401);

  const body = (await request.json().catch(() => null)) as { platform?: string } | null;
  if (!body?.platform || !PLATFORM_SET.has(body.platform as Platform)) {
    return jsonError("Unknown platform.", 400);
  }

  try {
    const linked = await agentIsLinked(found.uid, found.profile);
    if (!linked) return jsonError("Connect an agent first.", 400);
    const result = await authorizeTrigger(found.uid, body.platform as Platform);
    await recordSignal(found.uid, body.platform as Platform);
    return withCors(NextResponse.json(result));
  } catch (error) {
    const status = (error as Error & { status?: number }).status ?? 400;
    const message = error instanceof Error ? error.message : "Signal refused.";
    if (status === 402) {
      return withCors(
        NextResponse.json(
          {
            error: message,
            remaining: 0,
            quotaExceeded: true,
          },
          { status: 402 },
        ),
      );
    }
    return jsonError(message, status);
  }
}

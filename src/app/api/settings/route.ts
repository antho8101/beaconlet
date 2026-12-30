import { NextResponse } from "next/server";
import { jsonError } from "@/lib/http";
import { publicAccountState, readUsage, saveReplyMode } from "@/lib/quota";
import { normalizeReplyMode } from "@/lib/reply";
import { requireUser } from "@/lib/session";

export async function PUT(request: Request) {
  const session = await requireUser(request);
  if ("error" in session) return session.error;
  const body = (await request.json().catch(() => null)) as { replyMode?: string } | null;
  if (body?.replyMode !== "direct" && body?.replyMode !== "validate") {
    return jsonError("Choose whether the agent replies directly or asks first.", 400);
  }
  const replyMode = normalizeReplyMode(body.replyMode);
  await saveReplyMode(session.uid, replyMode);
  const used = await readUsage(session.uid);
  return NextResponse.json(
    publicAccountState(session.uid, { ...session.profile, replyMode, email: session.profile.email || session.email }, used),
  );
}

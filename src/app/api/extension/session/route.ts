import { NextResponse } from "next/server";
import { corsPreflight, jsonError, withCors } from "@/lib/http";
import { ensureMcpToken, issueExtensionToken, publicAccountState, readUsage } from "@/lib/quota";
import { requireUser } from "@/lib/session";

export function OPTIONS() {
  return corsPreflight();
}

export async function POST(request: Request) {
  const session = await requireUser(request);
  if ("error" in session) return session.error;
  try {
    const token = await issueExtensionToken(session.uid);
    const profile = { ...session.profile, email: session.profile.email || session.email };
    await ensureMcpToken(session.uid, profile);
    const used = await readUsage(session.uid);
    return withCors(
      NextResponse.json({
        token,
        ...publicAccountState(session.uid, profile, used),
      }),
    );
  } catch {
    return jsonError("The extension could not be linked.", 500);
  }
}

import { NextResponse } from "next/server";
import { agentsFromProfile } from "@/lib/agents";
import { mcpPublicUrl, publicAccountState, readUsage } from "@/lib/quota";
import { requireUser } from "@/lib/session";

export async function GET(request: Request) {
  const session = await requireUser(request);
  if ("error" in session) return session.error;
  const used = await readUsage(session.uid);
  const agents = agentsFromProfile(session.profile);
  const state = publicAccountState(session.uid, { ...session.profile, email: session.profile.email || session.email }, used);
  return NextResponse.json({
    ...state,
    agents,
    mcpUrl: mcpPublicUrl(),
    extensionLinked: Boolean(session.profile.extensionTokenHash),
  });
}

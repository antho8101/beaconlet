import { NextResponse } from "next/server";
import { agentsFromProfile } from "@/lib/agents";
import { ensureMcpToken, mcpUrlFor, readUsage, remainingFor } from "@/lib/quota";
import { requireUser } from "@/lib/session";
import { FREE_MONTHLY_LIMIT } from "@/lib/types";

export async function GET(request: Request) {
  const session = await requireUser(request);
  if ("error" in session) return session.error;
  const used = await readUsage(session.uid);
  const agents = agentsFromProfile(session.profile);
  const mcpToken = await ensureMcpToken(session.uid, session.profile);
  return NextResponse.json({
    email: session.profile.email || session.email,
    plan: session.profile.plan,
    webhookUrl: session.profile.webhookUrl,
    agents,
    mcpUrl: mcpUrlFor(mcpToken),
    extensionLinked: Boolean(session.profile.extensionTokenHash),
    used,
    limit: session.profile.plan === "pro" ? null : FREE_MONTHLY_LIMIT,
    remaining: remainingFor(session.profile.plan, used),
  });
}

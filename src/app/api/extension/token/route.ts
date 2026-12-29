import { NextResponse } from "next/server";
import { corsPreflight, withCors } from "@/lib/http";
import { issueExtensionToken } from "@/lib/quota";
import { requireUser } from "@/lib/session";

export function OPTIONS() {
  return corsPreflight();
}

export async function POST(request: Request) {
  const session = await requireUser(request);
  if ("error" in session) return session.error;
  const token = await issueExtensionToken(session.uid);
  return withCors(NextResponse.json({ token }));
}

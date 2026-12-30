import { NextResponse } from "next/server";
import { corsPreflight, withCors } from "@/lib/http";
import { issuerUrl, mcpResourceUrl } from "@/lib/oauth";

export function OPTIONS() {
  return corsPreflight();
}

export async function GET() {
  return withCors(
    NextResponse.json({
      resource: mcpResourceUrl(),
      authorization_servers: [issuerUrl()],
      scopes_supported: ["mcp:tools"],
      bearer_methods_supported: ["header"],
      resource_name: "Beaconlet",
    }),
  );
}

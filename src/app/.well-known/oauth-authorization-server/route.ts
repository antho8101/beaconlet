import { NextResponse } from "next/server";
import { corsPreflight, withCors } from "@/lib/http";
import { issuerUrl } from "@/lib/oauth";

export function OPTIONS() {
  return corsPreflight();
}

export async function GET() {
  const issuer = issuerUrl();
  return withCors(
    NextResponse.json({
      issuer,
      authorization_endpoint: `${issuer}/oauth/authorize`,
      token_endpoint: `${issuer}/api/oauth/token`,
      registration_endpoint: `${issuer}/api/oauth/register`,
      response_types_supported: ["code"],
      grant_types_supported: ["authorization_code", "refresh_token"],
      code_challenge_methods_supported: ["S256"],
      token_endpoint_auth_methods_supported: ["none"],
      scopes_supported: ["mcp:tools"],
    }),
  );
}

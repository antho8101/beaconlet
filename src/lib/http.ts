import { NextResponse } from "next/server";

export function jsonError(message: string, status: number) {
  return withCors(NextResponse.json({ error: message }, { status }));
}

export function withCors(response: NextResponse) {
  response.headers.set("Access-Control-Allow-Origin", "*");
  response.headers.set(
    "Access-Control-Allow-Headers",
    "authorization, content-type, mcp-protocol-version, accept",
  );
  response.headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS");
  response.headers.set("Access-Control-Expose-Headers", "WWW-Authenticate");
  return response;
}

export function corsPreflight() {
  return withCors(new NextResponse(null, { status: 204 }));
}

export function bearerToken(request: Request) {
  const header = request.headers.get("authorization") || "";
  const [scheme, token] = header.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) return null;
  return token;
}

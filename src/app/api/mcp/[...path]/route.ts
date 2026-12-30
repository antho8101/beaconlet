import { corsPreflight } from "@/lib/http";
import { handleMcpHttp } from "@/lib/mcp-http";

export function OPTIONS() {
  return corsPreflight();
}

export async function GET(request: Request) {
  return handleMcpHttp(request);
}

export async function POST(request: Request) {
  return handleMcpHttp(request);
}

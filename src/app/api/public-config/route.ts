import { NextResponse } from "next/server";
import { corsPreflight, jsonError, withCors } from "@/lib/http";
import { firebaseConfigured } from "@/lib/firebase-client";

export function OPTIONS() {
  return corsPreflight();
}

export async function GET() {
  if (!firebaseConfigured()) {
    return jsonError("Firebase is not configured yet.", 503);
  }
  return withCors(
    NextResponse.json({
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
      authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      appUrl: process.env.NEXT_PUBLIC_APP_URL || "",
    }),
  );
}

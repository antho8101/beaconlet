import { adminAuth, adminConfigured } from "./firebase-admin";
import { bearerToken, jsonError } from "./http";
import { getOrCreateUser } from "./quota";

export async function requireUser(request: Request) {
  if (!adminConfigured()) {
    return { error: jsonError("The server is not connected to Firebase yet.", 503) };
  }
  const token = bearerToken(request);
  if (!token) return { error: jsonError("Sign in required.", 401) };
  try {
    const decoded = await adminAuth().verifyIdToken(token);
    const profile = await getOrCreateUser(decoded.uid, decoded.email || "");
    return { uid: decoded.uid, email: decoded.email || "", profile };
  } catch {
    return { error: jsonError("This session is invalid. Sign in again.", 401) };
  }
}

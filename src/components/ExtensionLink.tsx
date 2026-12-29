"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { firebaseConfigured, getFirebaseAuth } from "@/lib/firebase-client";

export function ExtensionLink() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const code = searchParams.get("code") || "";
  const [message, setMessage] = useState("Linking the extension…");

  useEffect(() => {
    if (!firebaseConfigured()) {
      setMessage("Firebase is not configured yet.");
      return;
    }
    if (!code) {
      setMessage("This pairing request is missing. Start again from the extension.");
      return;
    }
    const auth = getFirebaseAuth();
    return onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace(`/login?from=extension&code=${encodeURIComponent(code)}`);
        return;
      }
      try {
        const idToken = await user.getIdToken();
        const response = await fetch("/api/extension/pair", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ action: "complete", code }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data.error || "The extension could not be linked.");
        }
        setMessage("The extension is linked. You can close this tab.");
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "The extension could not be linked.");
      }
    });
  }, [code, router]);

  return (
    <div className="panel">
      <h1 className="display" style={{ fontSize: "clamp(2.6rem, 6vw, 4.2rem)" }}>
        Extension
      </h1>
      <p style={{ marginTop: 24 }}>{message}</p>
    </div>
  );
}

"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { firebaseConfigured, getFirebaseAuth } from "@/lib/firebase-client";

export function OAuthConsent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [clientName, setClientName] = useState("this agent");
  const [redirectUri, setRedirectUri] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("Checking the connection request…");
  const [ready, setReady] = useState(false);
  const [requestOk, setRequestOk] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!firebaseConfigured()) {
      setMessage("Firebase is not configured yet.");
      return;
    }
    const query = searchParams.toString();
    if (!query) {
      setMessage("This connection request is missing. Start again from the agent.");
      return;
    }

    let cancelled = false;
    fetch(`/api/oauth/consent?${query}`)
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "This connection request is invalid.");
        if (!cancelled) {
          setClientName(data.clientName || "this agent");
          setRedirectUri(data.redirectUri || "");
          setRequestOk(true);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) setMessage(error instanceof Error ? error.message : "This connection request is invalid.");
      });

    const unsubscribe = onAuthStateChanged(getFirebaseAuth(), (user) => {
      if (cancelled) return;
      if (!user) {
        router.replace(`/login?next=${encodeURIComponent(`/oauth/authorize?${query}`)}`);
        return;
      }
      setEmail(user.email || "");
      setReady(true);
      setMessage("");
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [router, searchParams]);

  async function allow() {
    setPending(true);
    setMessage("");
    try {
      const user = getFirebaseAuth().currentUser;
      if (!user) {
        router.replace(`/login?next=${encodeURIComponent(`/oauth/authorize?${searchParams.toString()}`)}`);
        return;
      }
      const idToken = await user.getIdToken();
      const response = await fetch("/api/oauth/consent", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          client_id: searchParams.get("client_id") || "",
          redirect_uri: searchParams.get("redirect_uri") || "",
          state: searchParams.get("state") || "",
          code_challenge: searchParams.get("code_challenge") || "",
          code_challenge_method: searchParams.get("code_challenge_method") || "",
          resource: searchParams.get("resource") || "",
          scope: searchParams.get("scope") || "",
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "The connection could not be confirmed.");
      window.location.assign(data.redirect);
    } catch (error) {
      setPending(false);
      setMessage(error instanceof Error ? error.message : "The connection could not be confirmed.");
    }
  }

  function cancel() {
    const redirect = searchParams.get("redirect_uri");
    const state = searchParams.get("state");
    if (!redirect) {
      setMessage("The connection was cancelled.");
      return;
    }
    const url = new URL(redirect);
    url.searchParams.set("error", "access_denied");
    if (state) url.searchParams.set("state", state);
    window.location.assign(url.toString());
  }

  return (
    <div className="panel">
      <h1 className="display" style={{ fontSize: "clamp(2.6rem, 6vw, 4.2rem)" }}>
        Connect agent
      </h1>
      {ready && requestOk ? (
        <>
          <p className="auth-intro">
            {clientName} wants to connect to the Beaconlet account {email}. After you confirm, it can be
            notified when a message arrives. It never receives message text.
          </p>
          {redirectUri ? <p className="note">After you confirm, Beaconlet returns to {redirectUri}.</p> : null}
          <div className="header-actions" style={{ marginTop: 28 }}>
            <button className="btn btn-solid" type="button" onClick={allow} disabled={pending}>
              Allow connection
            </button>
            <button className="btn" type="button" onClick={cancel} disabled={pending}>
              Cancel
            </button>
          </div>
        </>
      ) : (
        <p style={{ marginTop: 24 }}>{message || "Checking the connection request…"}</p>
      )}
      {ready && message ? <p className="note">{message}</p> : null}
    </div>
  );
}

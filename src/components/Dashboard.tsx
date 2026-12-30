"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { firebaseConfigured, getFirebaseAuth } from "@/lib/firebase-client";
import { Icon } from "./Icon";

type Profile = {
  email: string;
  plan: "free" | "pro";
  webhookUrl: string;
  mcpUrl: string;
  extensionLinked: boolean;
  used: number;
  limit: number | null;
  remaining: number | null;
};

export function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [token, setToken] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const ready = firebaseConfigured();

  async function authedFetch(path: string, init?: RequestInit) {
    if (!user) throw new Error("Sign in required.");
    const idToken = await user.getIdToken();
    const response = await fetch(path, {
      ...init,
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${idToken}`,
        ...(init?.headers || {}),
      },
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "The request failed.");
    return data;
  }

  async function loadProfile(current: User) {
    const idToken = await current.getIdToken();
    const response = await fetch("/api/me", { headers: { authorization: `Bearer ${idToken}` } });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "The profile could not be loaded.");
    setProfile(data);
    setWebhookUrl(data.webhookUrl || "");
  }

  useEffect(() => {
    if (!profile) return;
    if (window.location.hash === "#agent") {
      document.getElementById("agent")?.scrollIntoView();
    }
  }, [profile]);

  useEffect(() => {
    if (!ready) return;
    const auth = getFirebaseAuth();
    return onAuthStateChanged(auth, async (current) => {
      if (!current) {
        router.replace("/login");
        return;
      }
      setUser(current);
      try {
        await loadProfile(current);
      } catch (err) {
        setError(err instanceof Error ? err.message : "The profile could not be loaded.");
      }
    });
  }, [ready, router]);

  async function saveWebhook(event: FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    try {
      await authedFetch("/api/webhook", {
        method: "PUT",
        body: JSON.stringify({ webhookUrl }),
      });
      setMessage("Agent URL saved.");
      if (user) await loadProfile(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The URL could not be saved.");
    }
  }

  async function createToken() {
    setError("");
    setMessage("");
    try {
      const data = await authedFetch("/api/extension/token", { method: "POST" });
      setToken(data.token);
      setMessage("New key created. Paste it into the extension. The previous key no longer works.");
      if (user) await loadProfile(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The key could not be created.");
    }
  }

  async function sendTest() {
    setError("");
    setMessage("");
    try {
      await authedFetch("/api/triggers/test", {
        method: "POST",
        body: JSON.stringify({ platform: "linkedin" }),
      });
      setMessage("Test signal saved for the agent.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "The test failed.");
    }
  }

  async function checkout() {
    setError("");
    try {
      const data = await authedFetch("/api/stripe/checkout", { method: "POST" });
      if (data.url) window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout is unavailable.");
    }
  }

  if (!ready) {
    return (
      <div className="panel">
        <h1 className="display" style={{ fontSize: "3rem" }}>Dashboard</h1>
        <p>Firebase is not configured yet. The account cannot open.</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="panel">
        <p>{error || "Loading the account…"}</p>
      </div>
    );
  }

  const usedRatio = profile.limit ? Math.min(100, (profile.used / profile.limit) * 100) : 0;

  return (
    <div className="shell dash">
      <div>
        <h1 className="display" style={{ fontSize: "clamp(2.8rem, 6vw, 4.6rem)" }}>
          Dashboard
        </h1>
        <p>{profile.email}</p>
      </div>

      {error ? <p>{error}</p> : null}
      {message ? <p>{message}</p> : null}

      <section className="dash-block">
        <h2 className="dash-title">
          <Icon name="shield" />
          Quota
        </h2>
        {profile.plan === "pro" ? (
          <p>Agent plan is active. Signals this month: {profile.used}.</p>
        ) : (
          <>
            <p>
              {profile.used} / {profile.limit} signals used this month. {profile.remaining} remaining.
            </p>
            <div className="meter" aria-hidden="true">
              <span style={{ width: `${usedRatio}%` }} />
            </div>
          </>
        )}
      </section>

      <section className="dash-block" id="agent">
        <h2 className="dash-title">
          <Icon name="agent" />
          Agent
        </h2>
        <p>Give this MCP link to the agent. Confirm the connection on Beaconlet. No address is needed from you.</p>
        {profile.mcpUrl ? (
          <p>
            MCP link: <code>{profile.mcpUrl}</code>
          </p>
        ) : null}
        <form className="stack" onSubmit={saveWebhook}>
          <label>
            Webhook URL
            <input
              type="url"
              placeholder="https://"
              value={webhookUrl}
              onChange={(event) => setWebhookUrl(event.target.value)}
              required
            />
          </label>
          <div className="header-actions">
            <button className="btn btn-solid" type="submit">
              <Icon name="send" />
              Save URL
            </button>
            <button className="btn" type="button" onClick={sendTest}>
              <Icon name="doorbell" />
              Send a test signal
            </button>
          </div>
        </form>
      </section>

      <section className="dash-block">
        <h2 className="dash-title">
          <Icon name="extension" />
          Extension
        </h2>
        <p>
          {profile.extensionLinked
            ? "An extension key is active."
            : "No extension key is active yet."}
        </p>
        <button className="btn btn-solid" type="button" onClick={createToken}>
          <Icon name="key" />
          Create an extension key
        </button>
        {token ? (
          <p>
            Key to paste into the extension: <code>{token}</code>
          </p>
        ) : null}
        <p>
          <Link href="/extension">See the install steps</Link>
        </p>
      </section>

      <section className="dash-block">
        <h2 className="dash-title">
          <Icon name="user" />
          Plan
        </h2>
        <p>{profile.plan === "pro" ? "Agent, €9 a month." : "Free, 50 signals a month."}</p>
        {profile.plan === "free" ? (
          <button className="btn btn-solid" type="button" onClick={checkout}>
            Upgrade to €9
          </button>
        ) : null}
      </section>

      <button
        className="btn"
        type="button"
        onClick={async () => {
          await signOut(getFirebaseAuth());
          router.push("/");
        }}
      >
        Sign out
      </button>
    </div>
  );
}

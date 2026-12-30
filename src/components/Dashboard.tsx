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
  complimentary?: boolean;
  promotionCode?: string;
  webhookUrl: string;
  mcpUrl: string;
  extensionLinked: boolean;
  agentLinked?: boolean;
  billingPortal?: boolean;
  replyMode?: "direct" | "validate";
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
  const [copied, setCopied] = useState(false);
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
        const checkoutState = new URLSearchParams(window.location.search).get("checkout");
        if (checkoutState === "success") {
          const sessionId = new URLSearchParams(window.location.search).get("session_id") || "";
          const idToken = await current.getIdToken();
          await fetch("/api/stripe/confirm", {
            method: "POST",
            headers: {
              "content-type": "application/json",
              authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({ sessionId }),
          }).catch(() => null);
        }
        await loadProfile(current);
        if (checkoutState === "success") {
          setMessage("The Agent plan is active.");
        }
        if (checkoutState === "canceled") {
          setMessage("Checkout was canceled. The free plan is unchanged.");
        }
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
      setMessage("New key created. The previous key no longer works.");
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

  async function manageSubscription() {
    setError("");
    try {
      const data = await authedFetch("/api/stripe/portal", { method: "POST" });
      if (data.url) window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Subscription management is unavailable.");
    }
  }

  async function saveReplyMode(nextMode: "direct" | "validate") {
    setError("");
    setMessage("");
    try {
      const data = await authedFetch("/api/settings", {
        method: "PUT",
        body: JSON.stringify({ replyMode: nextMode }),
      });
      setProfile((current) => (current ? { ...current, ...data } : current));
    } catch (err) {
      setError(err instanceof Error ? err.message : "The reply setting could not be saved.");
    }
  }

  async function copyMcp() {
    if (!profile?.mcpUrl) return;
    try {
      await navigator.clipboard.writeText(profile.mcpUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("The MCP link could not be copied.");
    }
  }

  if (!ready) {
    return (
      <div className="panel">
        <h1 className="display" style={{ fontSize: "3rem" }}>
          Your account
        </h1>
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
  const quotaExhausted = !profile.complimentary && profile.plan === "free" && profile.remaining === 0;
  const askFirst = profile.replyMode !== "direct";
  const signalCopy = profile.complimentary
    ? "Unlimited"
    : profile.plan === "pro"
      ? "Unlimited this month"
      : `${profile.remaining} left this month`;
  const planCopy = profile.complimentary
    ? "Unlimited signals."
    : profile.plan === "pro"
      ? profile.promotionCode
        ? "Agent, unlimited."
        : "Agent, $9 a month."
      : "Free, 50 signals a month.";

  return (
    <div className="dash">
      <div className="dash-hero">
        <h1>Your account</h1>
        <p className="dash-email">
          <Icon name="mail" />
          {profile.email}
        </p>
      </div>

      {error ? <p className="dash-note">{error}</p> : null}
      {message ? <p className="dash-note">{message}</p> : null}

      <div className="account-status" aria-label="Account status">
        <div className={profile.agentLinked ? "status-row live" : "status-row"}>
          <span className="status-label">
            <Icon name="agent" />
            Agent
          </span>
          <strong>{profile.agentLinked ? "Connected" : "Waiting"}</strong>
        </div>
        <div className="status-row">
          <span className="status-label">
            <Icon name="signal" />
            Signals
          </span>
          <strong>{signalCopy}</strong>
        </div>
        {!profile.complimentary && profile.plan === "free" ? (
          <div className="meter" aria-hidden="true">
            <span style={{ width: `${usedRatio}%` }} />
          </div>
        ) : null}
      </div>

      <section className="dash-block">
        <h2 className="dash-title">
          <Icon name="reply" />
          Replies
        </h2>
        <div className="reply-picks">
          <button
            className={askFirst ? "pick on" : "pick"}
            type="button"
            aria-pressed={askFirst}
            onClick={() => saveReplyMode("validate")}
          >
            <span className="pick-title">
              <Icon name="check" />
              Ask me first
            </span>
            <small>The agent waits for your yes.</small>
          </button>
          <button
            className={!askFirst ? "pick on" : "pick"}
            type="button"
            aria-pressed={!askFirst}
            onClick={() => saveReplyMode("direct")}
          >
            <span className="pick-title">
              <Icon name="send" />
              Reply directly
            </span>
            <small>The agent can answer on its own.</small>
          </button>
        </div>
      </section>

      <section className="dash-block" id="agent">
        <h2 className="dash-title">
          <Icon name="agent" />
          Agent
        </h2>
        <p>Give this link to your agent, then confirm on Beaconlet.</p>
        <button className="btn btn-solid" type="button" onClick={copyMcp}>
          <Icon name={copied ? "check" : "copy"} />
          {copied ? "Copied" : "Copy MCP link"}
        </button>
      </section>

      <section className="dash-block">
        <h2 className="dash-title">
          <Icon name="card" />
          Plan
        </h2>
        <p>{planCopy}</p>
        {profile.plan === "free" ? (
          <>
            <button className="btn btn-solid" type="button" onClick={checkout}>
              <Icon name="lock" />
              Upgrade to $9
            </button>
            <p>Have a code? Enter it on the checkout page.</p>
          </>
        ) : null}
        {profile.billingPortal ? (
          <button className="btn" type="button" onClick={manageSubscription}>
            <Icon name="card" />
            Manage subscription
          </button>
        ) : null}
      </section>

      <details className="dash-more">
        <summary>
          <Icon name="more" />
          More options
        </summary>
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
        <p className="dash-email">
          <Icon name="extension" />
          {profile.extensionLinked ? "The extension is signed in." : "The extension is not signed in yet."}{" "}
          <Link href="/extension">Install steps</Link>
        </p>
        <button className="btn" type="button" onClick={createToken}>
          <Icon name="key" />
          Create an extension key
        </button>
        {token ? (
          <p>
            Extension key: <code>{token}</code>
          </p>
        ) : null}
        <button
          className="btn"
          type="button"
          onClick={async () => {
            await signOut(getFirebaseAuth());
            router.push("/");
          }}
        >
          <Icon name="logout" />
          Sign out
        </button>
      </details>

      {quotaExhausted ? (
        <div className="quota-modal">
          <div className="quota-card" role="dialog" aria-modal="true" aria-labelledby="quota-title">
            <h2 id="quota-title">The quota of 50 alerts has been used.</h2>
            <button className="btn btn-solid" type="button" onClick={checkout}>
              <Icon name="lock" />
              Unlock everything
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

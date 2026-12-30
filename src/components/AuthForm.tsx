"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
} from "firebase/auth";
import { firebaseConfigured, getFirebaseAuth } from "@/lib/firebase-client";
import { Icon } from "./Icon";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const ready = firebaseConfigured();

  async function finish() {
    const from = searchParams.get("from");
    const code = searchParams.get("code");
    if (from === "extension" && code) {
      router.push(`/extension/link?code=${encodeURIComponent(code)}`);
      return;
    }
    const next = searchParams.get("next") || "";
    if (next.startsWith("/oauth/authorize")) {
      router.push(next);
      return;
    }
    router.push("/dashboard");
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!ready) return;
    setPending(true);
    setError("");
    try {
      const auth = getFirebaseAuth();
      if (mode === "signup") {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      await finish();
    } catch {
      setError(
        mode === "signup"
          ? "The account could not be created. Check the email and use a password of at least 6 characters."
          : "Sign-in failed. Check the email and password.",
      );
    } finally {
      setPending(false);
    }
  }

  async function onGoogle() {
    if (!ready) return;
    setPending(true);
    setError("");
    try {
      await signInWithPopup(getFirebaseAuth(), new GoogleAuthProvider());
      await finish();
    } catch {
      setError("Google sign-in was interrupted.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="panel">
      <h1 className="display" style={{ fontSize: "clamp(2.6rem, 6vw, 4.2rem)" }}>
        {mode === "signup" ? "Create an account" : "Sign in"}
      </h1>
      <p className="auth-intro">
        {mode === "signup"
          ? "Use an email and a password, or create the account with Google."
          : "Use an email and a password, or continue with Google."}
      </p>
      {!ready ? (
        <p className="note" style={{ marginTop: 24 }}>
          Firebase is not configured on this server yet. Add the keys to the environment variables, then
          reload the page.
        </p>
      ) : (
        <>
          <form onSubmit={onSubmit}>
            <fieldset className="auth-path">
            <legend>Email and password</legend>
            <label>
              Email
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={6}
              />
            </label>
            <button className="btn btn-solid" type="submit" disabled={pending}>
              <Icon name="user" />
              {mode === "signup" ? "Create with email" : "Sign in with email"}
            </button>
            </fieldset>
          </form>
          <p className="auth-or">or</p>
          <button className="btn btn-google" type="button" onClick={onGoogle} disabled={pending}>
            <Icon name="google" />
            {mode === "signup" ? "Create with Google" : "Continue with Google"}
          </button>
          {error ? <p className="note">{error}</p> : null}
        </>
      )}
      <p style={{ marginTop: 22 }}>
        {mode === "signup" ? (
          <>
            Already have an account? <Link href={`/login${searchParams.toString() ? `?${searchParams.toString()}` : ""}`}>Sign in</Link>
          </>
        ) : (
          <>
            Need an account? <Link href={`/signup${searchParams.toString() ? `?${searchParams.toString()}` : ""}`}>Create one</Link>
          </>
        )}
      </p>
    </div>
  );
}

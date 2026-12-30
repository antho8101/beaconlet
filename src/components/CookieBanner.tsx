"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";

const CONSENT_KEY = "beaconlet-consent";

export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem(CONSENT_KEY);
    setVisible(stored !== "necessary");
  }, []);

  useEffect(() => {
    document.body.classList.toggle("has-cookie-banner", visible);
    return () => document.body.classList.remove("has-cookie-banner");
  }, [visible]);

  if (!visible) return null;

  return (
    <div className="cookie-banner" role="dialog" aria-labelledby="cookie-title" aria-describedby="cookie-copy">
      <div className="cookie-copy">
        <p id="cookie-title" className="cookie-title">
          <Icon name="cookie" />
          Cookies and privacy
        </p>
        <p id="cookie-copy">
          Only necessary storage: sign-in, theme, and this choice. No advertising cookie. Read{" "}
          <Link href="/privacy">Privacy</Link> and <Link href="/cookies">Cookies</Link>.
        </p>
      </div>
      <button
        className="btn btn-solid"
        type="button"
        onClick={() => {
          window.localStorage.setItem(CONSENT_KEY, "necessary");
          setVisible(false);
        }}
      >
        <Icon name="check" />
        Accept necessary storage
      </button>
    </div>
  );
}

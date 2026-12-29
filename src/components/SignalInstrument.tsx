"use client";

import { useEffect, useState } from "react";
import { Icon } from "./Icon";

const beats = ["idle", "meta", "linkedin", "idle"] as const;

export function SignalInstrument() {
  const [beat, setBeat] = useState<(typeof beats)[number]>("idle");

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setBeat("linkedin");
      return;
    }
    let index = 0;
    const timer = window.setInterval(() => {
      index = (index + 1) % beats.length;
      setBeat(beats[index]);
    }, 1800);
    return () => window.clearInterval(timer);
  }, []);

  const signal =
    beat === "meta"
      ? "message received on Meta Business Suite"
      : beat === "linkedin"
        ? "message received on LinkedIn"
        : "waiting";

  return (
    <div className="instrument" data-live={beat} aria-live="polite">
      <div className="instrument-row" data-platform="meta">
        <span className="instrument-name">
          <Icon name="inbox" />
          Meta Business Suite
        </span>
        <span className="instrument-state">{beat === "meta" ? "new message" : "tab open"}</span>
      </div>
      <div className="instrument-row" data-platform="linkedin">
        <span className="instrument-name">
          <Icon name="chat" />
          LinkedIn
        </span>
        <span className="instrument-state">{beat === "linkedin" ? "new message" : "tab open"}</span>
      </div>
      <div className="instrument-row">
        <span className="instrument-name">
          <Icon name="agent" />
          Agent
        </span>
        <span className="instrument-state">{signal}</span>
      </div>
    </div>
  );
}

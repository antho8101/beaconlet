"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Icon } from "./Icon";

export function LandingMotion({ children }: { children: ReactNode }) {
  const [ctaOn, setCtaOn] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scenes = Array.from(document.querySelectorAll<HTMLElement>("[data-scene]"));
    const lamp = document.querySelector<HTMLElement>(".scroll-lamp");

    const onScroll = () => {
      setCtaOn(window.scrollY > 240);
      if (!lamp || reduce) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? window.scrollY / max : 0;
      lamp.style.transform = `scaleX(${Math.min(1, Math.max(0, ratio))})`;
    };

    if (reduce) {
      scenes.forEach((scene) => scene.setAttribute("data-inview", "true"));
    } else {
      root.classList.add("js-motion");
    }

    const observer = reduce
      ? null
      : new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (entry.isIntersecting) {
                entry.target.setAttribute("data-inview", "true");
              }
            }
          },
          { threshold: 0.12, rootMargin: "0px 0px -4% 0px" },
        );

    scenes.forEach((scene) => observer?.observe(scene));
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      observer?.disconnect();
      window.removeEventListener("scroll", onScroll);
      root.classList.remove("js-motion");
    };
  }, []);

  return (
    <>
      <div className="scroll-lamp" aria-hidden="true" />
      {children}
      <Link className={ctaOn ? "float-cta btn btn-solid on" : "float-cta btn btn-solid"} href="/signup">
        <Icon name="user" />
        Start free
      </Link>
    </>
  );
}

export function TabMock() {
  return (
    <figure
      className="mock-frame"
      aria-label="Watched Chrome tabs. A new message lights LinkedIn. The conversation stays in the tab."
    >
      <div className="mock-chrome">
        <div className="mock-tabs">
          <span className="mock-tab on">
            <Icon name="linkedin" />
            LinkedIn
            <b>1</b>
          </span>
          <span className="mock-tab">
            <Icon name="meta" />
            Meta
          </span>
          <span className="mock-tab">
            <Icon name="whatsapp" />
            WhatsApp
          </span>
        </div>
        <div className="mock-page">
          <span className="mock-bar" />
          <span className="mock-bar short" />
          <span className="mock-bar" />
          <p>Conversation stays in this tab</p>
        </div>
      </div>
    </figure>
  );
}

export function PopupMock() {
  return (
    <figure
      className="mock-frame mock-popup-frame"
      aria-label="Beaconlet extension. Networks, reply rule, and the agent connection."
    >
      <div className="mock-popup">
        <div className="mock-popup-top">
          <span>
            <Icon name="doorbell" />
            Beaconlet
          </span>
          <span>50 left</span>
        </div>
        <div className="mock-popup-row">
          <span>
            <Icon name="chat" />
            Networks
          </span>
          <span>LinkedIn, Meta</span>
        </div>
        <div className="mock-popup-row">
          <span>
            <Icon name="reply" />
            Replies
          </span>
          <span>Ask first</span>
        </div>
        <div className="mock-popup-row live">
          <span>
            <Icon name="agent" />
            Agent
          </span>
          <span className="mock-wait">waiting</span>
          <span className="mock-arrive">message received on LinkedIn</span>
        </div>
        <div className="mock-popup-action">Copy MCP link</div>
      </div>
    </figure>
  );
}

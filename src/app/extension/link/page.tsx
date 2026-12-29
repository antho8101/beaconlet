import { Suspense } from "react";
import { ExtensionLink } from "@/components/ExtensionLink";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function ExtensionLinkPage() {
  return (
    <>
      <SiteHeader accountHref="/dashboard" />
      <Suspense fallback={<div className="panel">Loading…</div>}>
        <ExtensionLink />
      </Suspense>
      <SiteFooter />
    </>
  );
}

import { Suspense } from "react";
import { OAuthConsent } from "@/components/OAuthConsent";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function AuthorizePage() {
  return (
    <>
      <SiteHeader accountHref="/login" />
      <Suspense fallback={<div className="panel">Loading…</div>}>
        <OAuthConsent />
      </Suspense>
      <SiteFooter />
    </>
  );
}

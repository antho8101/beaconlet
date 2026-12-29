import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function SignupPage() {
  return (
    <>
      <SiteHeader />
      <Suspense fallback={<div className="panel">Loading…</div>}>
        <AuthForm mode="signup" />
      </Suspense>
      <SiteFooter />
    </>
  );
}

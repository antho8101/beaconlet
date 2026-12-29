import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function LoginPage() {
  return (
    <>
      <SiteHeader accountHref="/signup" />
      <Suspense fallback={<div className="panel">Loading…</div>}>
        <AuthForm mode="login" />
      </Suspense>
      <SiteFooter />
    </>
  );
}

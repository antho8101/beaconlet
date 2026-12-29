import { Dashboard } from "@/components/Dashboard";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function DashboardPage() {
  return (
    <>
      <SiteHeader accountHref="/dashboard" />
      <Dashboard />
      <SiteFooter />
    </>
  );
}

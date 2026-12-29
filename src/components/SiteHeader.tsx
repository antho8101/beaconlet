import Link from "next/link";
import { Icon } from "./Icon";
import { ThemeToggle } from "./ThemeToggle";

export function SiteHeader({ accountHref = "/login" }: { accountHref?: string }) {
  return (
    <header className="site-header shell">
      <Link className="wordmark" href="/">
        <Icon name="doorbell" />
        Beaconlet
      </Link>
      <div className="header-actions">
        <ThemeToggle />
        <Link className="btn btn-solid" href={accountHref}>
          <Icon name="user" />
          Account
        </Link>
      </div>
    </header>
  );
}

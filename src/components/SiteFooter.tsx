import Link from "next/link";
import { Icon } from "./Icon";

export function SiteFooter() {
  return (
    <footer className="site-footer shell">
      <span className="wordmark">
        <Icon name="doorbell" />
        Beaconlet
      </span>
      <span>
        <Link href="/privacy">Privacy</Link>
        {" · "}
        <Link href="/cookies">Cookies</Link>
        {" · "}
        <Link href="/terms">Terms</Link>
        {" · "}
        <Link href="/extension">Extension</Link>
      </span>
    </footer>
  );
}

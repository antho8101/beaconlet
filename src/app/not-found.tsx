import Link from "next/link";
import { Icon } from "@/components/Icon";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <div className="panel">
        <h1 className="display" style={{ fontSize: "3rem" }}>
          Page not found
        </h1>
        <p>This address is not part of Beaconlet.</p>
        <p>
          <Link className="btn btn-solid" href="/">
            <Icon name="doorbell" />
            Back to Beaconlet
          </Link>
        </p>
      </div>
      <SiteFooter />
    </>
  );
}

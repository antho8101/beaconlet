import { Icon } from "@/components/Icon";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function CookiesPage() {
  return (
    <>
      <SiteHeader />
      <article className="legal">
        <h1 className="legal-title">
          <Icon name="cookie" />
          Cookies
        </h1>
        <p>
          Beaconlet uses a small amount of browser storage. It does not use advertising cookies, and it
          does not sell data.
        </p>
        <h2>Necessary storage</h2>
        <p>
          Firebase Authentication keeps the signed-in session. The site stores the day or night choice as
          <code> beaconlet-theme</code>. The cookie banner stores <code>beaconlet-consent</code> after you
          accept necessary storage.
        </p>
        <h2>What is not used</h2>
        <p>There is no analytics cookie, no advertising pixel, and no third-party marketing tracker.</p>
        <h2>Your choice</h2>
        <p>
          You can clear site data in the browser. Signing in again, and choosing the theme again, will
          recreate the necessary storage. The privacy notice explains the account data kept on the server.
        </p>
      </article>
      <SiteFooter />
    </>
  );
}

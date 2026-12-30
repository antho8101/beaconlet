import Link from "next/link";
import { Icon } from "@/components/Icon";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <article className="legal">
        <h1 className="legal-title">
          <Icon name="shield" />
          Privacy
        </h1>
        <p>
          Beaconlet detects that a message arrived on a watched social network. It does not send the
          message text, the sender’s name, or the page content.
        </p>
        <h2>Who is responsible</h2>
        <p>
          Beaconlet is the service that holds the account. To ask about your data, write from the email
          address on the account.
        </p>
        <h2>Account data</h2>
        <p>
          Accounts use Firebase Authentication, with email or Google. Beaconlet stores the email address,
          the plan, whether an agent is connected, a hash of the extension key, pending signal notices,
          the reply setting, and the number of signals used that month. A webhook URL is stored only if
          one is saved. Stripe stores the customer and subscription data needed for payment.
        </p>
        <h2>Why this data is kept</h2>
        <p>
          Account data is kept to provide the service, count the monthly quota, connect the agent, and
          take payment. The legal bases are the contract for the account and, for payment, the same
          contract plus Stripe’s own obligations.
        </p>
        <h2>The signal</h2>
        <p>
          After the quota check, Beaconlet stores a notice with the event, the network name, the time, and
          the reply instruction. The connected agent can read that notice. If a webhook URL is saved, the
          same notice is also sent there.
        </p>
        <h2>Processors</h2>
        <p>
          Firebase and Google handle sign-in. Firestore, in Europe, stores the account and the monthly
          count. Vercel hosts the site. Stripe handles checkout and subscription management. These
          providers process data only to run Beaconlet.
        </p>
        <h2>How long data stays</h2>
        <p>
          Account data stays while the account exists. Monthly counts stay for the quota period. A waiting
          signal stays until the agent reads it. Payment records stay with Stripe for as long as the law
          and the subscription require.
        </p>
        <h2>Your rights</h2>
        <p>
          You can ask to access, correct, or delete the account data, and to receive a copy of it. You can
          also object to a use that is not needed for the service. Write from the email address on the
          account. You may also lodge a complaint with your local data protection authority.
        </p>
        <h2>Cookies</h2>
        <p>
          The site uses only necessary storage for sign-in, theme, and the cookie choice. The{" "}
          <Link href="/cookies">cookie notice</Link> lists each item.
        </p>
        <h2>Payment</h2>
        <p>Payment for the Agent plan is handled by Stripe. Beaconlet does not store card numbers.</p>
        <h2>Chrome limited use</h2>
        <p>
          Data read in the browser is used only to detect that a new message arrived and to fire the signal.
          It is not sold, and it is not used for advertising.
        </p>
      </article>
      <SiteFooter />
    </>
  );
}

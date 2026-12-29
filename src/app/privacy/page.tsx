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
        <h2>Account data</h2>
        <p>
          Accounts use Firebase Authentication, with email or Google. Beaconlet stores the email address,
          the plan, the agent webhook URL, a hash of the extension key, and the number of signals used that
          month.
        </p>
        <h2>The signal</h2>
        <p>
          After the quota check, the extension sends a JSON object to the URL chosen by the user, with the
          event, the network name, and the time. That URL is the user’s responsibility.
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

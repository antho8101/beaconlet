import { Icon } from "@/components/Icon";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function TermsPage() {
  return (
    <>
      <SiteHeader />
      <article className="legal">
        <h1 className="legal-title">
          <Icon name="shield" />
          Terms
        </h1>
        <p>
          Beaconlet sends a signal when a message arrives on a watched social network. The service
          does not read conversations and does not act in place of the agent.
        </p>
        <h2>Account</h2>
        <p>An account is required. The user keeps control of the agent URL.</p>
        <h2>Plan</h2>
        <p>
          The free plan includes 50 signals per calendar month. The Agent plan costs €9 a month and removes
          that limit while the subscription is active.
        </p>
        <h2>Limits</h2>
        <p>
          Chrome has to stay open with the network tab loaded. Those interfaces can change and
          interrupt detection. The user remains responsible for following those services’ terms.
        </p>
      </article>
      <SiteFooter />
    </>
  );
}

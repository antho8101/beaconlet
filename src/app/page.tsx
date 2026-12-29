import Link from "next/link";
import { Icon } from "@/components/Icon";
import { SignalInstrument } from "@/components/SignalInstrument";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="hero shell">
          <div>
            <h1 className="display">A message arrives. Your agent is notified.</h1>
            <p className="lede">
              Beaconlet watches the messaging tabs you choose in Chrome. It sends only
              “message received” and the network name. The text, the sender, and the page stay with you.
            </p>
            <div className="hero-actions">
              <Link className="btn btn-solid" href="/signup">
                <Icon name="user" />
                Create an account
              </Link>
              <Link className="btn" href="/extension">
                <Icon name="extension" />
                Install the extension
              </Link>
            </div>
          </div>
          <SignalInstrument />
        </section>

        <section className="band">
          <div className="shell split">
            <h2>The signal, and nothing else.</h2>
            <div>
              <p>
                The agent never receives the conversation, and it never gets access to the tab. It receives a
                dated event, then decides on its own.
              </p>
              <p>
                Chrome has to stay open, with the watched network tab loaded. Beaconlet
                notices that a message arrived. It does not read the message.
              </p>
            </div>
          </div>
        </section>

        <section className="band">
          <div className="shell">
            <h2>Three steps, then the signal goes out on its own.</h2>
            <div className="steps">
              <div className="step">
                <strong>
                  <Icon name="user" />
                  Account
                </strong>
                <span>Sign in with email or Google. An account is required.</span>
              </div>
              <div className="step">
                <strong>
                  <Icon name="agent" />
                  Agent
                </strong>
                <span>Copy the MCP link from the extension and give it to the agent.</span>
              </div>
              <div className="step">
                <strong>
                  <Icon name="chat" />
                  Tabs
                </strong>
                <span>Leave the watched network open. Beaconlet notifies the agent.</span>
              </div>
            </div>
          </div>
        </section>

        <section className="band">
          <div className="shell">
            <h2>50 signals included, then €9.</h2>
            <div className="price-row">
              <div className="price">
                <span>Free</span>
                <strong>€0</strong>
                <p>50 triggers a month. The quota is counted on the server.</p>
              </div>
              <div className="price">
                <span>Agent</span>
                <strong>€9</strong>
                <p>Per month. Unlimited triggers while the subscription is active.</p>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

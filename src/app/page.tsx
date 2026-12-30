import Link from "next/link";
import { Icon } from "@/components/Icon";
import { LandingMotion, PopupMock, TabMock } from "@/components/LandingScenes";
import { SignalInstrument } from "@/components/SignalInstrument";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function HomePage() {
  return (
    <LandingMotion>
      <SiteHeader />
      <main className="landing-main">
        <section className="hero shell" data-scene>
          <div>
            <h1 className="display">A message arrives. Your agent is notified.</h1>
            <p className="lede">
              For people who already run an AI agent and receive messages on LinkedIn, Meta, WhatsApp, and
              the other watched networks. Beaconlet tells the agent that a message arrived. The text, the
              sender, and the page stay with you.
            </p>
            <div className="hero-actions">
              <Link className="btn btn-solid" href="/signup">
                <Icon name="user" />
                Start free
              </Link>
              <Link className="btn" href="/extension">
                <Icon name="extension" />
                Install the extension
              </Link>
            </div>
          </div>
          <SignalInstrument />
        </section>

        <section className="band" data-scene>
          <div className="shell split split-mock">
            <div>
              <h2>The missed message is the problem.</h2>
              <p>
                You already have an agent. The messages still land in tabs you have to watch yourself. If a
                conversation arrives while you are elsewhere, the agent never hears about it.
              </p>
              <p>
                Beaconlet sends the arrival, the network name, and your reply instruction. The page and the
                conversation stay in the tab.
              </p>
            </div>
            <TabMock />
          </div>
        </section>

        <section className="band" data-scene>
          <div className="shell">
            <h2>One offer. A private signal for your agent.</h2>
            <div className="offer-list">
              <div className="offer-item">
                <strong>
                  <Icon name="chat" />
                  Watched networks
                </strong>
                <span>LinkedIn, Meta Business Suite, Messenger, Instagram, WhatsApp, X, and TikTok.</span>
              </div>
              <div className="offer-item">
                <strong>
                  <Icon name="shield" />
                  Private by design
                </strong>
                <span>The agent receives the arrival. The conversation, the sender, and the tab stay with you.</span>
              </div>
              <div className="offer-item">
                <strong>
                  <Icon name="reply" />
                  Your reply rule
                </strong>
                <span>Ask first, or let the agent reply directly. Beaconlet injects that instruction.</span>
              </div>
              <div className="offer-item">
                <strong>
                  <Icon name="agent" />
                  Agent connection
                </strong>
                <span>Copy the MCP link, confirm on Beaconlet, and the agent can read the waiting signals.</span>
              </div>
            </div>
          </div>
        </section>

        <section className="band" data-scene>
          <div className="shell split split-mock split-mock-flip">
            <PopupMock />
            <div>
              <h2>Three steps, then the signal goes out on its own.</h2>
              <div className="steps">
                <div className="step">
                  <strong>
                    <Icon name="user" />
                    Account
                  </strong>
                  <span>Sign in with email or Google. An account is required, including on the free plan.</span>
                </div>
                <div className="step">
                  <strong>
                    <Icon name="agent" />
                    Agent
                  </strong>
                  <span>Copy the MCP link from the extension and give it to the agent. No address is needed.</span>
                </div>
                <div className="step">
                  <strong>
                    <Icon name="chat" />
                    Tabs
                  </strong>
                  <span>Leave the watched network open. Beaconlet notifies the agent when a message arrives.</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="band" data-scene>
          <div className="shell">
            <h2>Start free. Go unlimited when 50 is not enough.</h2>
            <div className="price-row">
              <div className="price">
                <span>Free</span>
                <strong>$0</strong>
                <p>50 signals a month. The same watch, the same private signal, the same reply rule.</p>
                <Link className="btn" href="/signup">
                  <Icon name="user" />
                  Start free
                </Link>
              </div>
              <div className="price price-focus">
                <span>Agent</span>
                <strong>$9</strong>
                <p>Per month. Unlimited signals while the subscription is active. Cancel from the account.</p>
                <Link className="btn btn-solid" href="/signup">
                  <Icon name="card" />
                  Create an account
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="band" data-scene>
          <div className="shell stack-mock">
            <div>
              <h2>The limits, said plainly.</h2>
              <div className="offer-list">
                <div className="offer-item">
                  <strong>
                    <Icon name="lock" />
                    No message text
                  </strong>
                  <span>The conversation stays in the tab. Beaconlet sends only the arrival.</span>
                </div>
                <div className="offer-item">
                  <strong>
                    <Icon name="extension" />
                    Chrome stays open
                  </strong>
                  <span>The watched tab has to stay loaded for a new message to be seen.</span>
                </div>
                <div className="offer-item">
                  <strong>
                    <Icon name="check" />
                    Quota on the server
                  </strong>
                  <span>The free plan stops at 50 signals. The Agent plan removes that limit.</span>
                </div>
              </div>
            </div>
            <TabMock />
          </div>
        </section>

        <section className="band" data-scene>
          <div className="shell">
            <h2>Let the next message reach your agent.</h2>
            <p className="lede">Start with 50 free signals. The conversation stays in the tab.</p>
            <div className="hero-actions">
              <Link className="btn btn-solid" href="/signup">
                <Icon name="user" />
                Start free
              </Link>
              <Link className="btn" href="/extension">
                <Icon name="extension" />
                Install the extension
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </LandingMotion>
  );
}

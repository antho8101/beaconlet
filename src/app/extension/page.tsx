import { Icon } from "@/components/Icon";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function ExtensionPage() {
  return (
    <>
      <SiteHeader />
      <article className="legal">
        <h1 className="legal-title">
          <Icon name="extension" />
          Extension
        </h1>
        <p>
          The Chrome extension watches LinkedIn, Meta Business Suite, Messenger, Instagram, WhatsApp, X, and
          TikTok tabs. It sends the signal only after the Beaconlet account quota allows it.
        </p>
        <h2>Install in Chrome</h2>
        <p>
          Open chrome://extensions, turn on Developer mode, choose Load unpacked, then select the project’s
          extension folder. The extension talks to https://beaconlet.vercel.app.
        </p>
        <h2>Connect</h2>
        <p>
          Open the extension, sign in to your Beaconlet account, then copy the MCP link and give it to the
          agent. The agent opens Beaconlet so you can confirm the connection. More options opens the dashboard
          if you prefer to paste the webhook URL yourself.
        </p>
        <h2>Requirement</h2>
        <p>Chrome has to stay open. The network tab has to stay loaded for a new message to be seen.</p>
      </article>
      <SiteFooter />
    </>
  );
}

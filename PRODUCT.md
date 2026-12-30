# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js on Vercel for the landing, account, dashboard, quota API, and Stripe. Chrome extension Manifest V3 for detection and the outbound ping. Firebase Auth (email and Google) and Firestore for accounts and monthly trigger counts. GitHub as the source repository.

## Users

Primary users are people who already run an AI agent and receive messages on major social networks. They keep those tabs open in Chrome and want the agent to wake when a new message arrives, without giving the agent access to the page.

## Product Purpose

Beaconlet detects a new inbound message on a watched social network and sends a minimal webhook to the user's agent: that a message arrived, and on which network. Success means the agent is notified quickly, the page content never leaves the browser, and the user can see quota, connection, and billing in one place.

## Positioning

Beaconlet is a signal, not an inbox reader. Neighboring tools forward message text or let an agent act inside the chat. Beaconlet sends the event, the platform name, the time, and the user's reply instruction. It still never sends the message text.

## Operating Context

The user installs the Chrome extension, signs in to a Beaconlet account from the popup, copies the public MCP link, and gives that link to the agent. The agent opens Beaconlet in the browser. If the user is signed in, Beaconlet asks to confirm the connection. That confirmation completes the link. The user does not provide an address. Beaconlet stores each allowed signal so the agent can read it, and also sends the agent plain-language instructions. More options opens the dashboard, where a webhook URL can still be pasted if an agent needs one. The user chooses which networks to watch and keeps those tabs open. Chrome must stay open with the platform tab loaded. The user also chooses whether the agent may reply directly or must ask for validation first. Beaconlet injects that instruction with each signal. The agent still never receives the message text.

## Capabilities and Constraints

- Detect a new message on LinkedIn, Meta Business Suite, Messenger, Instagram, WhatsApp, X, and TikTok.
- Record `{ "event": "message.received", "platform": "linkedin" | "meta_business_suite" | "messenger" | "instagram" | "whatsapp" | "x" | "tiktok", "received_at": "<ISO-8601>" }` for the connected agent, with the current reply instruction. If a webhook URL exists, also send that same object to it.
- Warn the agent when 5 or fewer free signals remain, and when the free quota is used up.
- Do not read, store, or transmit message text, sender identity, or page content.
- Account creation is mandatory: Firebase email or Google.
- Free plan: 50 triggers per calendar month. Paid plan: $9 / month, unlimited triggers.
- Quota is enforced server-side before a signal is stored. A webhook ping, when present, goes from the browser to the agent.
- Chrome Web Store publication, custom domains, and live Firebase/Stripe keys are not yet in hand.
- Platform terms for the watched networks remain an operating risk for a public launch.

## Brand Commitments

Name: Beaconlet. Voice: direct, calm, precise. Product language: native English. Visual brief from the user: very modern and spare; light mode by default, dark mode available; surfaces are fully white or fully black.

## Evidence on Hand

No customers, testimonials, logos, or usage numbers. Pricing above is the decided offer, not a measured result. No production webhook endpoint exists yet.

## Product Principles

- The agent never receives the page, only the signal.
- Detection stays in the user's browser session.
- Quota and billing are visible and enforced.
- The interface stays quiet enough that the signal is the product.

## Accessibility & Inclusion

Light mode is the default. Dark mode is a user choice. Text and controls must remain readable in both modes.

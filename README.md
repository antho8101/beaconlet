# Beaconlet

Beaconlet notifies an agent when a message arrives on a watched social network. The signal does not include the message text.

## Run the site

```bash
npm install
copy .env.example .env.local
npm run dev
```

The site listens on [http://localhost:3000](http://localhost:3000).

## Firebase

1. Create a Firebase project.
2. Enable Email/Password and Google authentication.
3. Create a Firestore database.
4. Publish `firestore.rules`: the browser does not write to Firestore. Only the server does.
5. Copy the web config into the `NEXT_PUBLIC_FIREBASE_*` variables.
6. Paste the service account JSON into `FIREBASE_SERVICE_ACCOUNT`.

## Stripe

1. Create a recurring $9 monthly price.
2. Set `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, and `STRIPE_WEBHOOK_SECRET`.
3. Point the Stripe webhook at `/api/stripe/webhook`.

## Extension

1. Open `chrome://extensions`.
2. Turn on Developer mode.
3. Load the `extension` folder.
4. Create an account or sign in. The extension uses `https://beaconlet.vercel.app`.
5. Copy the MCP link and give it to the agent. Confirm the connection on Beaconlet when the agent opens it.

Chrome has to stay open, with the watched network tab loaded.

## Deploy

The site deploys on Vercel. The extension is published separately on the Chrome Web Store, with the public `/privacy` URL.

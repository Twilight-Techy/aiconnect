# Mastra tools with AI Connect

Mastra serves one read-only pickup-hours tool over MCP. The Vercel AI SDK runs
the conversation in the browser through `AiConnect.fetch`. The Node server
has sample data but no model provider key or model route.

## Run it

From this directory, with Node.js 26 or later:

```sh
npm ci
npm start
```

Open http://127.0.0.1:7108 in a browser with AI Wallet installed and a
tool-capable account connected. Click **Connect AI Wallet** and approve the
local site if prompted. Then ask **When is the Riverside pickup desk open?**

The tool reports Saturday, 10:00–14:00 in `Africa/Lagos`. The page displays
**Used tool: get_pickup_hours** after the MCP call succeeds. The model may
phrase the answer differently.

The example listens on loopback and uses fictional public data. It uses the
wallet connection flow, not free answers or TensorPass web sign-in. If you
adapt it for a deployed site, register that domain and set
`VITE_TENSORPASS_SITE_KEY` to its public site key. Put any private tools
behind your own server-side authorization.

## Verify without a wallet

```sh
npm test
npm run build
```

The test scripts the model's tool request, sends it through the actual Mastra
MCP endpoint, and checks that the second model request contains the result.
It does not call a live provider or verify a wallet connection.

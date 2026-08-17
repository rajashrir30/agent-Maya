# Maya Collections Voicebot

This repository contains a local Express mock backend and an importable Vapi assistant configuration for a Kapture Finance collections demo.

## Run locally

Requirements: Node.js 18+ and an account with Vapi for placing the call.

```powershell
npm install
$env:WEBHOOK_SECRET = "replace-with-a-long-demo-secret"
npm start
```

The default port is 3000. In a second terminal, expose it publicly:

```powershell
ngrok http 3000
```

Copy the `https://...ngrok-free.app` URL into every `server.url` in `vapi-assistant-config.json` and into `serverUrl`. Set the same value used for `WEBHOOK_SECRET` in each tool's auth header and `serverUrlSecret`. For a quick local health check, open `http://localhost:3000/health`.

## Configure Vapi

1. Open the Vapi dashboard and create/import an assistant using `vapi-assistant-config.json`.
2. Replace `{{SYSTEM_PROMPT}}` with the contents of `system-prompt.md` (or paste that content into the system message).
3. Confirm the selected ElevenLabs voice and Deepgram multilingual transcriber are available in your account; see `notes.md` for fallbacks.
4. Configure the outbound phone number and test destination in Vapi. Do not use a real customer record for this demo.
5. Place the call and follow `demo-script.md`.

The config uses `gpt-4o-mini`; no real Vapi API key is included. If using the Vapi API instead of the dashboard, supply your own `VAPI_API_KEY` from the Vapi dashboard as an environment variable or secret in your API client.

## Inspect demo activity

```powershell
Invoke-RestMethod http://localhost:3000/admin/logs | ConvertTo-Json -Depth 8
```

The endpoint shows in-memory PTPs, payment-link sends, escalations, and dispositions. Restarting the server clears these logs.

## Webhook security

All six tool endpoints require `x-maya-webhook-secret` (or a matching bearer token). The backend extracts parameters from common Vapi function-call payload shapes and associates successful verification with the originating call id. `get_account_details` will return 403 unless that exact call id has already verified.

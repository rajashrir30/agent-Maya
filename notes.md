# Implementation notes

## Model, voice, and transcription

- **Model:** `gpt-4o-mini` is a practical demo choice: low latency and cost, while being capable enough for a short, instruction-heavy state machine. Temperature is set to 0.2 to reduce improvisation around compliance rules.
- **Voice:** the config uses the ElevenLabs multilingual voice ID `Aarav` as an Indian-English/Hinglish-capable starting point. Voice catalogs and IDs can change, so confirm that this voice is available in the connected Vapi account and substitute an available Indian-English voice if needed.
- **Transcriber:** Deepgram Nova-2 with multilingual language mode and keywords for EMI, Kapture, rupees, and loan. Confirm the exact `multi` language value supported by the selected Vapi/Deepgram integration; if that integration requires a fixed language, use `en-IN` and keep Hindi handling in the assistant voice/model.

## Known limitations and assumptions

Vapi tool calls are assumed to arrive with parameters under `message.functionCall.parameters` or `message.toolCall.function.arguments`, and a call id under `message.call.id` (the server also accepts common top-level variants). The server accepts either `x-maya-webhook-secret` or a bearer token matching `WEBHOOK_SECRET`.

The Vapi assistant prompt is the state machine; the model can still make an incorrect tool choice. The backend provides a hard disclosure gate by tracking successful verification per call id, rejects missing/invalid auth, validates required fields, and never returns debt data from verification. In production, use a database, signed request verification, idempotency, PII controls, and an explicit calling-hours policy.

The sample uses an in-memory customer, logs, and verification sessions. Restarting the process clears them. The shared secret is intentionally a demo placeholder; replace it before any real deployment. `VAPI_API_KEY` is not fabricated or required by this local server; obtain one from the Vapi dashboard when creating/importing an assistant or calling the Vapi API.

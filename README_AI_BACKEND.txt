TRM AI STUDIO v2.5 — OPENAI CHAT BACKEND

WHAT'S NEW
- Implemented a real OpenAI Responses API adapter for POST /api/ai/chat.
- Supports general, creative, edit-assistant, and scriptwriting modes.
- API key remains in the server environment; it is never sent to the browser.
- GET /api/health reports whether OpenAI is configured and which capabilities are enabled.
- Returns clear errors for missing configuration, invalid keys, API limits, and connection failures.
- Image generation, image enhancement, and talking-photo routes explicitly remain unconnected; they return FEATURE_NOT_CONNECTED rather than a fake success.

SERVER SETUP
1. Use Node.js 18 or newer.
2. Copy .env.example to .env on the server, or set the variables in your hosting provider's environment settings.
3. Set OPENAI_API_KEY to your secret API key on the server only.
4. Optionally set OPENAI_MODEL (default: gpt-4.1-mini), PORT, and ALLOWED_ORIGIN.
5. Run: npm start
6. Visit GET /api/health to confirm providerConfigured is true.
7. In TRM AI Studio, enter the deployed backend URL in AI Integration and select Check connection.
8. Send a short test prompt from the TRM AI Assistant.

BILLING AND SECURITY
- Chat API usage may incur charges on the OpenAI API account. ChatGPT subscriptions and API billing are separate.
- Do not paste API keys into the TRM HTML page, browser local storage, screenshots, or chat messages.
- Do not commit .env to source control.
- Use HTTPS, a specific ALLOWED_ORIGIN, authentication, rate limiting, request logging with secrets redacted, and usage limits before public deployment.
- This prototype backend does not yet include user authentication or per-user quotas. Do not expose it publicly without those controls.

CURRENT FEATURE STATUS
- OpenAI chat: implemented; requires a server deployment and valid OPENAI_API_KEY.
- AI image generation: not connected.
- Image enhancement: not connected.
- Talking photo / image-to-video: not connected.
- Health check: implemented.

The backend does not load .env automatically. Use your hosting provider's environment settings or add a dotenv loader as a deliberate deployment dependency.

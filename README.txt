TRM AI Studio — v2.5 OpenAI Chat Integration

This package continues the v2.4 AI Integration Foundation.

Included:
- Existing TRM AI Studio HTML editor and multilingual interface foundation.
- Backend URL setting and health-check UI.
- Node.js 18+ secure backend with a working OpenAI Responses API chat adapter.
- Configurable OpenAI model (default gpt-4.1-mini).
- Server-only API key configuration; no secret is embedded in the HTML.

To run the backend, see README_AI_BACKEND.txt.

Important:
- This is a browser-based prototype plus a Node.js backend, not a native Android/iOS or desktop installer.
- The backend must be deployed to a reachable HTTPS host for remote mobile/desktop access. localhost on a phone refers to the phone itself, not a remote server.
- OpenAI API usage can incur separate charges. Do not add credits until you are ready and have reviewed pricing.
- Image generation, image enhancement, and talking-photo/video generation are not yet connected in this version.
- Before public deployment, add authentication, rate limiting, per-user quotas, HTTPS, and a restrictive CORS origin.

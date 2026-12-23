# Mallang Land for Hong Kong

Build with Node.js 22 using `node build.mjs` and run `node server.mjs`. The release manifest pins the public client assets. An updated park release requires a new manifest and matching index. The web service serves the full client locally, including audio ranges for Safari. Set RENDER_EXTERNAL_HOSTNAME and PORT in production. Only learner requests reach the shared AI and audio backend. Owner controls stay on the original site. No account data or API credentials are stored here.

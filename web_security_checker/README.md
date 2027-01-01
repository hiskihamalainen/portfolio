# Web Security Checker

A local tool that checks a website's HTTPS setup, security headers and cookies, and suggests fixes.

**Scan only sites you own or have permission to test.**

## Run
Requires Node.js 22.

    npm ci
    npm start

Open http://localhost:3000

## Test

    npm test
    npx playwright install chromium
    npm run test:e2e

## Security of the tool itself
- Private and local addresses are blocked, also after redirects (SSRF)
- The connection is pinned to the checked IP address (DNS rebinding)
- The server listens on localhost only and checks the Host header
- Data from scanned sites is rendered as text

## Limitations
Passive checks only, not a penetration test. It sends GET requests without following page content. Old TLS versions that Node.js refuses show up as a connection error. Do not publish it as an online service without rate limiting and further review.

## Use of AI
The first version was built with the help of AI (Claude).

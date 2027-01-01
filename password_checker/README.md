# Password Checker

A browser-based password checker focused on testing and security, based on NIST SP 800-63B-4.

## Features
- Live checklist: length (15, or 8 with multi-factor authentication), common passwords, repeated patterns, username and service name
- Breach check with Have I Been Pwned (k-anonymity)
- Random password generator without modulo bias
- Show/hide, copy and a summary of NIST guidance

## Run
Requires Node.js 22.

    npm ci
    npm start

Open http://localhost:3000

## Test

    npm test
    npx playwright install chromium
    npm run test:e2e

See [docs/test-plan.md](docs/test-plan.md).

## Limitations
This is a demo, not a strength guarantee or a NIST conformance claim. It cannot tell whether you have reused a password or whether someone could guess it from facts about you. The local common-password list is very small. Do not enter your real passwords.

## Use of AI
The first version was built with the help of AI (Claude).

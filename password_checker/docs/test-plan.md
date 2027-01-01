# Test plan

| Risk | Test |
|---|---|
| A weak password is accepted | boundaries 14/15 and 7/8, common, repeated, context words |
| The password leaks to a service | request URL holds only 5 hash characters |
| An error looks like "no breaches" | 503 (unit), network failure (browser) |
| Special characters are miscounted | emoji, NFC normalization |
| The generator is biased | rejected bytes are retried |
| The password stays in the browser | storage check |

**Levels:** unit tests (`node:test`) for logic, browser tests (Playwright) for the UI.

**Not covered:** the real HIBP service, browsers other than Chromium, clipboard, automated accessibility testing.

# Test plan

| Risk | Test |
|---|---|
| The tool is used to reach internal networks (SSRF) | blocked ranges, odd spellings, mixed DNS answers, redirects |
| A good or bad setting is reported wrongly | analysis of fixed responses |
| Cookie values leak into the report | value must be absent |
| A scanned site injects HTML (XSS) | findings rendered as text |

**Not covered automatically:** real network requests and TLS handshakes (try manually), browsers other than Chromium.

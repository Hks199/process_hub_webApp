# Web deployment security

The API enforces authorization and case visibility; browser navigation controls are for usability only. Keep `VITE_API_URL` public and point it at the exact HTTPS API base for the deployment. Vite embeds this value in the build, so never place passwords, tokens, database URLs or private keys in `VITE_*` variables. The browser keeps the bearer token in memory and sends no cookies with API requests.

At the web server or trusted gateway, configure HTTPS and the following response headers for the web application. Replace the example API origin with the actual one; do not include paths, credentials or wildcards. Test the policy against the actual deployed build and approved integrations before enforcing it.

```text
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self' https://api.example.com; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
```

Once HTTPS works for the domain and its intended subdomains, configure an appropriate `Strict-Transport-Security` policy at the TLS endpoint. `frame-ancestors` and HSTS must be delivered as HTTP response headers; the static app cannot enforce them by itself. The API's CORS allowlist must contain the exact web origin. Signed document links open in a separate browser tab and are not placed in the app's storage.

The gateway must also supply shared rate limits when multiple backend instances are deployed and use a reviewed trusted-proxy configuration. Manage secrets outside the frontend, restrict S3 access, configure malware scanning, monitor safely, and test encrypted backups and restores. Refer to the backend deployment and security documents for those controls. Do not log request bodies, bearer tokens, passwords, customer files, bank identifiers or signed URLs.

The production build and automated checks are not a penetration test. Validate response headers, role boundaries, session isolation, scanner and storage behavior in an isolated environment before deployment.

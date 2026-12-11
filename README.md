# Sunvika Process Hub web app

React, TypeScript, Vite and Tailwind client for the existing Process Hub API. Source is in this project; the backend is the sibling `process_hub_backend` project. This is a local source delivery, not evidence of a deployed or production-verified application.

## Install and run

Requirements: Node.js 20 or later, npm, and a configured Process Hub backend. From this folder in PowerShell:

```powershell
npm ci
Copy-Item .env.example .env
npm run dev
```

Set `VITE_API_URL` in `.env` to the backend API base, for example `http://localhost:5001/api/v1`. The backend must be running and allow the web origin through CORS. See the backend's README for its database, storage, scanner and account setup. For a deployed site use an HTTPS API address. Vite embeds `VITE_*` values in browser code: never put credentials, JWT secrets, private keys or connection strings there.

Build and test the web app with:

```powershell
npm run build
npm test
npm run test:browser
```

The browser smoke test uses a local synthetic API, a temporary browser profile, Node.js with a built-in WebSocket implementation, and Chrome. On Windows it defaults to `C:\Program Files\Google\Chrome\Application\chrome.exe`; set `PROCESS_HUB_TEST_BROWSER` to another Chromium executable if needed. The build output is written to `dist`. There is no configured lint script. See [VERIFICATION.md](VERIFICATION.md) for the commands actually run and checks still outstanding.

## Available screens

- Sign-in, password change, active sessions and sign-out controls.
- Role-scoped case pipeline with loaded-page search, stage filter and case detail; server-provided status transitions, assignments, follow-ups, materials and history.
- Customer creation in Process Hub, read-only management-customer search and case creation, and Excel template download, preview, confirmation and import history for authorized roles.
- Case document review and replacement, installation and DCR uploads, and authorized document downloads.
- Dashboard and report export, notifications, team access, dynamic values and master data according to role.

The backend decides authorization, case visibility, validation and workflow. UI navigation does not grant access. The app uses `/api/v1`, endpoint-specific response shapes, in-memory bearer tokens and backend sessions. Reloading the page requires sign-in again. Process Hub customers are separate from the management customer source. Case search and counts cover only pages loaded in the browser; notifications are limited to the recent feed. Subsidy completion is a workflow stage, not a project-completion policy.

## Known limitations

- Browser end-to-end, accessibility, responsive-layout, role-by-role and real storage/scanner checks remain outstanding; passing a build or API test does not verify them.
- A status update whose response is uncertain can be retried with the same key while the page and session remain open. The retry record is not persisted across reload or sign-out. An unfinished upload reservation likewise cannot be recovered in the interface after reload.
- There is no refresh-token endpoint, custom-role API, push service, centralized project-completion policy or independent task engine. The notification API does not paginate older items. These would require backend work if needed; this delivery does not add them.
- Gateway security headers, shared production rate limits, trusted proxy configuration, secret management, private storage, scanning, monitoring and backups require deployment configuration. See [SECURITY_DEPLOYMENT.md](SECURITY_DEPLOYMENT.md) and the backend deployment documentation.
- The case detail and several administrative screens still share state in `src/app/App.tsx`; further feature separation and browser-level tests are recommended.

The backend's integration tests use temporary databases and mocked S3/scanning; they do not verify production services. Do not use production customer documents or a production bucket for local testing.

## Deploy to Vercel

Import the `Hks199/process_hub_webApp` repository into Vercel. Choose the Vite preset, the repository root, `npm run build`, and `dist` as the output directory. The production API URL is `/api/v1` in `.env.production`. Vercel forwards `/api/*` to the EC2 backend, keeping the browser session on the web domain. If `VITE_API_URL` is set in Vercel environment settings, set it to `/api/v1` or remove the override; redeploy after changing it. This is public browser configuration, not a secret.

The included `vercel.json` rewrites page routes to the SPA entry point so direct links and browser refreshes work. Attach an approved custom Sunvika domain to the Vercel project and use the DNS records Vercel provides. The EC2 API must allow the exact web origin in `CORS_ORIGINS`. The API proxy keeps secure SameSite=Strict cookies first-party. The backend must explicitly allow the web domain as an origin for login and protected actions; arbitrary Vercel preview URLs are not automatically allowed.

Vercel can automatically deploy repository branches after the GitHub integration is installed. Check production login, page refresh, and representative API operations after deployment; this configuration does not create a Vercel project, DNS record, or deploy the app by itself.

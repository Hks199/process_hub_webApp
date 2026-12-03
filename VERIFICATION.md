# Verification record

Date: 2026-12-03. Tests used the workspace projects and synthetic data; no production customer data or production bucket was used.

## Commands and results

- Web `npm run build`: passed (TypeScript and Vite production build).
- Web `npm test`: passed, 7 tests. These cover API transport/error handling, role-based navigation rules, safe static rendering, password validation, case-action version matching, transition retry identity, and upload type/size validation.
- Web `npm run test:browser`: passed using headless Chrome, a temporary browser profile and a synthetic local mock API. The smoke test exercised sign-in inputs for email, phone and employee ID, invalid login, menus for ten synthetic roles, logout and simulated expiry, local/session storage and Cache Storage emptiness, first keyboard focus, three viewport widths, loaded-case pagination/search, customer creation, and sending the same synthetic workbook bytes and preview hash on confirmation. The mock does not parse a real workbook or enforce backend permissions.
- Backend `npm run test:integration`: passed. The runner built the backend, started its own temporary local MongoDB instances, and ran its root, identity, workflow API, admin/bank, finance, materials, installation, subsidy, reporting, pagination, lifecycle and import tests. Its lifecycle included a partial loan, installation, later subsidy and remaining-loan processing. The runner uses mocked storage and malware scanning.
- No lint script is configured in the web package.

## Not yet verified

- Browser authentication, session expiry, account switching and logout against the real isolated backend; the browser smoke test uses a mock API.
- End-to-end web interactions for each of the ten roles against the isolated backend, including attempts to access denied routes through the browser.
- Web interactions against the real isolated backend for customer creation, pagination, document replacement, Excel preview/confirm and export, including interrupted requests.
- Browser execution of stale-version conflicts, duplicate transitions, upload retry/cancellation and slow or failing networks. The unit tests check only selected supporting functions.
- Full keyboard navigation, screen readers, focus behavior and visual responsive-layout testing; the browser smoke test only checks initial keyboard focus and absence of page-level horizontal overflow at three widths.
- Real S3, malware scanner, gateway headers, deployed CORS or production credentials. Backend mocks do not establish that these services are configured correctly.

The backend API integration checks do not replace end-to-end web or independent security testing.

# Process Hub web app

Install dependencies with `npm ci`, copy `.env.example` to `.env`, and set `VITE_API_URL` to the Process Hub API base URL (for local development, `http://localhost:5001/api/v1`). Only public configuration belongs in Vite environment variables. Run `npm run dev` for development and `npm run build` for a production build. The backend must be running and configured to allow the web origin.

The application uses in-memory authentication; refreshing the page requires signing in again. New customers and Excel imports create Process Hub records. The existing-customer search reads the separate management system through the backend.

The production build does not establish that a deployment, database, storage, or scanner is configured correctly. Integration and role-specific workflows must be verified against an isolated backend and synthetic data before use.

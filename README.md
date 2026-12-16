# Afya Kakuma

Afya Kakuma is a multi-client health-facility workflow project. The repository contains a public information website, a browser-based clinical dashboard with authentication, and an Expo mobile client.

> **Use and safety:** This repository does not establish that the software is clinically validated, production-hardened, or compliant with any particular health-data regulation. Do not use it for real patient data until security, privacy, access controls, backups, recovery, and applicable legal requirements have been reviewed. Catalogue prices and payment workflows described in the app are demonstrations, not medical or financial advice.

## 🌐 Live Deployments

| Component | URL | Status |
|-----------|-----|--------|
| **Marketing Website** | [kakumaafyawebsite.vercel.app](https://kakumaafyawebsite.vercel.app) | ✅ Live |
| **Web Application** | [afyakakumawebapp.onrender.com](https://afyakakumawebapp.onrender.com) | ✅ Configured |
| **API Endpoint** | [afyakakumawebapp.onrender.com/api/v1](https://afyakakumawebapp.onrender.com/api/v1) | ✅ Configured |

## 📚 Documentation

Comprehensive deployment and development documentation is available:

- **[🚀 Quick Start Guide](QUICK_START.md)** - Get started in minutes (mobile, web, or backend development)
- **[📘 Deployment Guide](DEPLOYMENT.md)** - Complete deployment instructions for all platforms
- **[📗 API Reference](API_ENDPOINTS.md)** - Full API endpoint documentation with examples
- **[📙 Environment Variables Guide](ENV_VARIABLES_GUIDE.md)** - Detailed explanation of all environment variables
- **[✅ Render Setup Checklist](RENDER_SETUP_CHECKLIST.md)** - Step-by-step deployment verification
- **[📊 Hosting Summary](HOSTING_SUMMARY.md)** - Current deployment status and configuration overview

## Repository layout

| Path | Purpose |
| --- | --- |
| `website/` | Public static website and its Vercel serverless demo-request endpoint. The endpoint can forward requests to Google Apps Script. See [`website/README.md`](website/README.md). |
| `platforms/web_app/apps/web/` | React/Vite dashboard and PWA frontend. |
| `platforms/web_app/apps/auth/` | Next.js/Auth.js login, authentication, and application API routes. |
| `platforms/web_app/packages/db/` | Shared Prisma client, PostgreSQL schema, and seed scripts. |
| `platforms/web_app/apps/api/` | Separate Express API implementation that uses MongoDB/Mongoose; it is not the Prisma/PostgreSQL backend used by the auth workspace. |
| `platforms/mobile_app/` | Expo/React Native client for staff workflows. See [`platforms/mobile_app/README.md`](platforms/mobile_app/README.md). |
| `.github/workflows/ci.yml` | CI checks for the public website, web workspaces, and mobile app. |

The web platform is an npm workspace rooted at `platforms/web_app`, not at the repository root. Run its npm commands from that directory.

## Requirements

- Node.js 22 is used in CI. The web workspace declares support for Node.js 18 or newer; use the CI version when possible.
- npm (the web workspace uses npm workspaces and has its own `package-lock.json`).
- PostgreSQL for the Prisma-backed web application.
- Optional: Expo tooling for mobile development, and Vercel plus Google Apps Script if enabling the public site's demo-request form.

## Web platform: local development

From the repository root, enter the workspace and install its dependencies:

```sh
cd platforms/web_app
npm ci
```

Create a local environment file from the example. In PowerShell, use `Copy-Item .env.example .env`; on macOS/Linux, use `cp .env.example .env`. Edit `.env` and provide a reachable PostgreSQL `DATABASE_URL` and a strong, private `AUTH_SECRET`. The example's database URL is only a local placeholder.

Environment files are ignored by Git. Never commit database credentials, authentication secrets, administrator passwords, or other private values. The `DATABASE_URL` used by the server must never be exposed in a browser bundle or placed in the Static Site's client-side environment.

Generate Prisma Client and create/update a local development database from the current schema:

```sh
npm run db:generate
npm run db:push --workspace=afya-kakuma-db
```

The repository currently contains a Prisma schema but no checked-in Prisma migration history. `db:push` is intended here for local development/bootstrap. Do not treat it as a production migration process; add and review migration files before adopting `prisma migrate deploy` for production.

Start the authentication/API service and Vite dashboard in separate terminals, both from `platforms/web_app`:

```sh
npm run dev --workspace=afya-kakuma-auth
```

```sh
npm run dev --workspace=afya-kakuma-web
```

The auth service listens on port `3001` in development and the Vite dashboard on port `5173`. Vite's development proxy forwards the configured `/api/*` routes to the auth service. That proxy is for local development only; it does not configure production routing.

To create the first administrator, set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in the server's environment, then run:

```sh
npm run create-admin --workspace=afya-kakuma-auth
```

Use a unique password of at least 12 characters. Remove the bootstrap password from the environment after account creation. Optional demo catalogue data can be added with:

```sh
npm run seed:catalog
```

## Mobile app

The mobile app authenticates against the existing web service; it does not include a separate backend. Follow [`platforms/mobile_app/README.md`](platforms/mobile_app/README.md) for device-specific API URL setup.

In brief:

1. Start the web auth service and dashboard as described above.
2. From `platforms/mobile_app`, copy `.env.example` to `.env`.
3. Set `EXPO_PUBLIC_API_URL` to the reachable dashboard/API origin. Use the computer's LAN IP for a physical device; emulator and simulator networking differs.
4. Install dependencies and start Expo:

   ```sh
   npm install
   npx expo start
   ```

`EXPO_PUBLIC_*` values are included in the client build and must not contain secrets. Use HTTPS for non-local connections.

## Public website

The public website is separate from the clinical web platform. Its Vercel project should use `website` as its root directory. The demo-request endpoint needs server-side Vercel environment variables and a Google Apps Script deployment; see [`website/README.md`](website/README.md) for setup and troubleshooting. Do not expose its shared secret in frontend code.

## Render deployment

The Vite dashboard can be hosted as a Render Static Site with:

- **Root Directory:** `platforms/web_app`
- **Build Command:** `npm ci && npm run build --workspace=afya-kakuma-web`
- **Publish Directory:** `apps/web/dist`

The Static Site serves only HTML, JavaScript, and other static assets. It cannot run Auth.js or access PostgreSQL by itself. This repository includes a Render Blueprint in [`render.yaml`](render.yaml) for a separate auth/API Web Service. Create or update a Render Blueprint from the repository to deploy that service. It uses:

- **Build Command:** `npm ci && npm run db:generate && npm run build --workspace=afya-kakuma-auth`
- **Start Command:** `npm run start --workspace=afya-kakuma-auth`

When prompted, set `DATABASE_URL` to the Render PostgreSQL **internal** connection string, and deploy the Web Service in the same Render region as the database. The Blueprint generates `AUTH_SECRET` and sets `AUTH_TRUST_HOST=true`. `AUTH_URL` is set to the existing public Auth.js endpoint (`https://afyakakumawebapp.onrender.com/api/auth`); change it if that endpoint changes. Keep all backend secrets on the Web Service, never on the Static Site.

After the Web Service deploys, open the existing Static Site's **Settings → Redirects/Rewrites** and add a rule:

- **Action:** Rewrite
- **Source:** `/api/*`
- **Destination:** `https://afya-kakuma-auth-api.onrender.com/api/*`

Use the actual public URL Render assigns to the Web Service if it differs. This keeps the browser on the Static Site's origin while forwarding API requests, including Auth.js cookies, to the backend. Vite's proxy configuration is only for local development and does not provide production routing.

Verify `https://<auth-service>.onrender.com/api/auth/session` returns a successful response, then verify `https://afyakakumawebapp.onrender.com/api/auth/session` does too after adding the rewrite. `/api/staff` should no longer return a static-site 404. If an old PWA service worker continues using cached assets, unregister it or clear the site's stored data and reload.

The Prisma schema is checked in, but Prisma migration files are not. Ensure the Render PostgreSQL database already has the schema before using the app; do not run `prisma db push` against production without reviewing its effects and backing up the database.

The separate `platforms/web_app/apps/api/` Express service connects through MongoDB/Mongoose. Do not select it as the PostgreSQL backend without first changing its database implementation.

## Validation

From `platforms/web_app`, the web builds can be checked with:

```sh
npm run build --workspace=afya-kakuma-web
npm run build --workspace=afya-kakuma-auth
```

The CI workflow also validates the Prisma schema and client generation, type-checks and exports the mobile app, and runs website JavaScript syntax checks. For the mobile type check, run `npm run typecheck` from `platforms/mobile_app`.

## Environment variable reference

Use the relevant host's environment-variable settings for deployed services. Names below are documented for orientation; values belong in ignored local environment files or the appropriate server-side hosting settings.

| Variable | Used by | Notes |
| --- | --- | --- |
| `DATABASE_URL` | Prisma/PostgreSQL backend | Private server-side connection string; never expose to the browser. |
| `AUTH_SECRET` | Auth.js | Strong secret for signing/encrypting authentication tokens. |
| `AUTH_URL` | Auth.js | Canonical URL for the deployed auth endpoint; use the local example only for local development. |
| `AUTH_TRUST_HOST` | Auth.js | Enable only when the deployment's proxy/host setup is trusted and configured. |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin bootstrap script | Temporary setup values; remove the password after creating the first administrator. |
| `EXPO_PUBLIC_API_URL` | Expo mobile client | Public API origin compiled into the app; never put secrets here. |
| `GOOGLE_APPS_SCRIPT_URL`, `GOOGLE_APPS_SCRIPT_SECRET` | Public website's Vercel function | Server-side only; see `website/README.md`. |

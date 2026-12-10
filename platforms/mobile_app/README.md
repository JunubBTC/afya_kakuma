# Afya Kakuma Mobile

Cross-platform Expo / React Native client for the existing Afya Kakuma backend in `../web_app`.

## Local setup

1. Start the existing services from `platforms/web_app` with `npm run dev`.
2. Copy `.env.example` to `.env` in this directory and set `EXPO_PUBLIC_API_URL`:
   - Android emulator: `http://10.0.2.2:5173`
   - iOS simulator: `http://localhost:5173`
   - Physical device: `http://<computer-LAN-IP>:5173`
   Replace the example value with the computer's current LAN IP; a stale IP makes sign-in wait on an unreachable server. Restart Expo after changing `.env`.
3. Start Expo from this directory:

   ```sh
   npm install
   npx expo start
   ```

The existing Vite server proxies `/api/*` requests to the Next.js authentication and API service. It must be reachable over the LAN when using a physical device. No separate mobile backend is introduced.

The mobile app stores only the Auth.js session cookies in the device's secure storage. Patient and clinical data remain in memory and are fetched from the existing server; do not use a public API URL without HTTPS outside local development.

## Supported staff workflows

- Staff sign-in using the existing Auth.js credentials service.
- Front-desk patient registration and clinician assignment.
- Clinician queue, symptom capture, priced lab orders, and prescriptions.
- Laboratory queue and result entry.
- Pharmacy payment recording and medicine dispensing.
- Billing report, with administrator staff and price-catalogue management.

## Demo prices and pharmacy payments

From `platforms/web_app`, run `npm run db:push --workspace=afya-kakuma-db` and then `npm run seed:catalog` to add the illustrative laboratory and medicine catalogue. The seed is idempotent and leaves existing administrator-set prices unchanged. These sample prices are not clinical guidance.

Pharmacy staff can record cash or M-Pesa as received before dispensing. This is a demo receipt workflow; it does not process payments through a gateway.

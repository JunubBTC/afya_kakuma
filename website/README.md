# Afya Kakuma public website

This is a static website with a Vercel serverless API for demo requests. Set the Vercel project's Root Directory to `website` so that `/api/demo` is deployed with the site.

## Connect demo requests to Google Sheets

1. Create a Google Sheet for demo requests.
2. Open **Extensions → Apps Script** from that sheet and paste the contents of `code.gs`.
3. In Apps Script **Project Settings → Script properties**, add:
   - `DEMO_REQUESTS_SPREADSHEET_ID`: the spreadsheet ID from its URL.
   - `DEMO_FORM_SHARED_SECRET`: a randomly generated secret with at least 32 characters.
4. Deploy the Apps Script as a **Web app**, executing as your account and allowing access to anyone. The Vercel server calls it server-to-server; the shared secret is checked before any row is written. Copy the deployment URL ending in `/exec`.
5. In Vercel, add the following **server-side** environment variables for Production (and Preview/Development if needed):
   - `GOOGLE_APPS_SCRIPT_URL`: the deployed Apps Script `/exec` URL.
   - `GOOGLE_APPS_SCRIPT_SECRET`: the exact same secret as `DEMO_FORM_SHARED_SECRET`.
6. Redeploy the website after setting or changing environment variables.

`GOOGLE_APPS_SCRIPT_URL` and `GOOGLE_APPS_SCRIPT_SECRET` must never be exposed in frontend code or given a `VITE_`/`NEXT_PUBLIC_` prefix. `website/.env.example` lists the variable names. For local Vercel development, create an ignored `website/.env.local` from that example and use `vercel dev`; a plain static file server cannot run `/api/demo`.

Do not open `index.html` directly from File Explorer to test the booking form. A `file://` page has no server running for `/api/demo`, so the browser resolves it to a local file URL and blocks the request. Use the deployed HTTPS website at https://kakumaafyawebsite.vercel.app or run `vercel dev` from the `website` directory after configuring `.env.local`. When opened directly as a local file, the form explains this, links to the hosted form, and blocks the broken request.

The form validates required fields in the browser, the serverless function, and Apps Script before writing to the sheet. It includes the requester's browser time zone with the preferred date and time. It displays the success message only after the Apps Script confirms a row was saved. Failed submissions show an error and keep the entered values so the visitor can retry. The Apps Script creates a `Demo Requests` sheet with headers if it does not exist, adds the time-zone and `Pending review` columns to an existing sheet, and protects cells from spreadsheet-formula injection. A request is not a confirmed appointment; the team should review it in the sheet and contact the requester to confirm a suitable time.

## Troubleshooting failed submissions

An HTTP 502 means the Vercel function could not confirm a successful response from Apps Script. The Vercel runtime log now records a safe reason without logging submitted form data or secrets:

- `Receiver is not configured`: set `DEMO_FORM_SHARED_SECRET` and `DEMO_REQUESTS_SPREADSHEET_ID` in Apps Script Script Properties.
- `Unauthorized`: make `GOOGLE_APPS_SCRIPT_SECRET` in Vercel Production exactly match `DEMO_FORM_SHARED_SECRET` in Apps Script.
- `Could not save request`: inspect Apps Script **Executions** for the spreadsheet error and verify the configured spreadsheet ID and account access.
- `Unexpected Apps Script response`: verify that Vercel uses the Web app URL ending in `/exec`, and that its deployed version is accessible to anyone.
- A fetch failure: check the Vercel runtime log's error name and code, then confirm the Apps Script deployment is reachable.

After changing Apps Script code, publish a new version of its Web app deployment. After changing Vercel environment variables, redeploy the Production site. Never paste secrets into runtime logs, support messages, or source control.

Product modules and AI capabilities are described as intended, planned or configuration-dependent where availability is not confirmed. Review the privacy policy and disclaimer before publishing.

# Demo Form Setup Guide

## Overview
The demo booking form collects information from potential customers and sends it to a Google Spreadsheet via Google Apps Script.

## How It Works

### 1. Frontend (HTML + JavaScript)
- Form in `index.html` with validation attributes
- JavaScript in `script.js` handles form submission
- Sends data to `/api/demo` endpoint

### 2. Backend API (`api/demo.js`)
- Validates all form fields
- Checks for required fields and formats
- Forwards valid submissions to Google Apps Script
- Returns success/error responses

### 3. Google Apps Script (`code.gs`)
- Receives data from the API
- Validates the shared secret for security
- Writes data to Google Spreadsheet
- Returns confirmation

## Required Environment Variables

Set these in your hosting platform (Vercel, Netlify, etc.):

```env
GOOGLE_APPS_SCRIPT_URL=https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec
GOOGLE_APPS_SCRIPT_SECRET=your-32-character-secret
```

The secret must match in both:
- Website `.env` as `GOOGLE_APPS_SCRIPT_SECRET`
- Google Apps Script properties as `DEMO_FORM_SHARED_SECRET`

## Google Spreadsheet Setup

1. Create a new Google Spreadsheet
2. Note the Spreadsheet ID (from the URL)
3. Go to Extensions → Apps Script
4. Paste the contents of `code.gs`
5. Set Script Properties:
   - `DEMO_FORM_SHARED_SECRET`: your secret key
   - `DEMO_REQUESTS_SPREADSHEET_ID`: your spreadsheet ID
6. Deploy as Web App:
   - Execute as: Me
   - Who has access: Anyone
7. Copy the deployment URL to `GOOGLE_APPS_SCRIPT_URL`

## Form Validation Rules

### Required Fields
- Full name (max 120 characters)
- Work email (valid email format, max 180 characters)
- Country (max 100 characters)
- Phone number (7-15 digits, can include +, (), -, spaces)
- Healthcare facility (max 160 characters)
- Role (must select from dropdown)
- Preferred date (valid date, today or future)
- Preferred time (valid time in HH:MM format)
- Consent checkbox (must be checked)

### Phone Validation
- Must contain between 7 and 15 digits
- Can include: + ( ) - . and spaces
- Examples: `+254 700 797 210`, `(123) 456-7890`

### Email Validation
- Standard email format: `user@domain.com`

### Role Options
- Facility administrator
- Healthcare professional
- IT or digital health lead
- Program or organization lead
- Other

## Testing the Form

### Local Testing
1. The form won't work when opened as a file (`file://`)
2. Use a local server: `npx serve .` or `python -m http.server`
3. Or deploy to Vercel: `vercel dev`

### Deployment Testing
1. Deploy to your hosting platform
2. Set environment variables in platform settings
3. Test the form with valid data
4. Check the Google Spreadsheet for the entry

## Troubleshooting

### Form button is disabled
- Check that JavaScript is loading correctly
- Open browser console for errors
- Ensure you're not opening the file directly

### Form submission fails
- Check browser console for error messages
- Verify environment variables are set
- Check Google Apps Script logs
- Ensure spreadsheet ID is correct
- Verify shared secret matches in both places

### Phone validation errors
- Phone must have 7-15 digits (excluding formatting)
- Use only allowed characters: + ( ) - . spaces and digits

### Data not appearing in spreadsheet
- Check Google Apps Script execution logs
- Verify spreadsheet permissions
- Ensure the script has access to the spreadsheet
- Check if the sheet "Demo Requests" exists (it will be created automatically)

## Security Notes

- Never commit `.env` with real secrets to git
- Keep `.env` in `.gitignore`
- Use different secrets for development and production
- Google Apps Script validates the secret before accepting data
- The API validates all input before forwarding to Google

## Form Flow

```
User fills form → JavaScript validates → POST to /api/demo
                                              ↓
                                    API validates data
                                              ↓
                                    POST to Google Apps Script
                                              ↓
                                    Script validates secret
                                              ↓
                                    Data saved to spreadsheet
                                              ↓
                                    Success response to user
```

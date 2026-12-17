# Demo Form Testing Guide

## Quick Start

### 1. Local Development Testing

```bash
# Navigate to the website folder
cd website

# Install Vercel CLI (if not installed)
npm install -g vercel

# Start local development server
vercel dev
```

Then open: `http://localhost:3000/test-form.html`

### 2. Alternative Local Server

If you don't want to use Vercel:

```bash
# Using Node.js http-server
npx serve .

# Or using Python
python -m http.server 8000
```

**Note:** When using alternative servers, the `/api/demo` endpoint won't work unless you're on Vercel.

## Test Cases

### Valid Test Data

Use this data to test a successful submission:

```
Full name: John Doe
Work email: john.doe@kakumahospital.org
Country: Kenya
Phone number: +254 700 797 210
Healthcare facility: Kakuma General Hospital
Your role: Facility administrator
Preferred date: [tomorrow's date]
Preferred time: 14:00
Consent: ✓ checked
```

### Invalid Test Cases

#### 1. Phone Number Tests

**Too few digits (should fail):**
- `123456` (6 digits - minimum is 7)
- `+254 12` (2 digits)

**Too many digits (should fail):**
- `+254 700 797 210 123 456` (18 digits - maximum is 15)

**Invalid characters (should fail):**
- `phone@number` (contains @)
- `call-me-maybe` (contains letters)

**Valid formats (should pass):**
- `+254 700 797 210`
- `(123) 456-7890`
- `123-456-7890`
- `+1 (555) 123.4567`
- `0700797210`

#### 2. Email Tests

**Invalid emails (should fail):**
- `notanemail`
- `@example.com`
- `user@`
- `user @example.com` (space)

**Valid emails (should pass):**
- `user@example.com`
- `john.doe@hospital.org`
- `admin+test@facility.co.ke`

#### 3. Date Tests

**Invalid dates (should fail):**
- Yesterday's date
- Empty date

**Valid dates (should pass):**
- Today
- Tomorrow
- Any future date

#### 4. Role Tests

**Invalid (should fail):**
- Not selecting any role

**Valid (should pass):**
- Any option from the dropdown

#### 5. Required Fields

Test leaving each field empty one at a time to ensure validation works.

## Validation Behavior

### Client-Side Validation (HTML5 + JavaScript)

1. **Immediate feedback:**
   - Phone number digit count is validated on input
   - Custom error messages appear
   - Browser shows validation messages

2. **Before submission:**
   - All required fields must be filled
   - Email must match email pattern
   - Phone must have 7-15 digits
   - Date must be today or future
   - Time must be in HH:MM format
   - Consent checkbox must be checked

### Server-Side Validation (API)

If client-side validation is bypassed:

1. **API validates:**
   - All required fields present
   - Email format correct
   - Phone has 7-15 digits (after removing formatting)
   - Date is valid ISO date
   - Time is valid HH:MM format
   - Role is from allowed list
   - Timezone is valid IANA timezone

2. **Google Apps Script validates:**
   - Shared secret matches
   - All required fields present
   - Field lengths within limits

## Checking Results

### 1. Browser Console

Open Developer Tools (F12) and check Console tab for:
- Form submission logs
- API response data
- Any errors

### 2. Network Tab

In Developer Tools, check Network tab:
- Look for `/api/demo` request
- Status should be 201 (success) or 4xx/5xx (error)
- Check Request Headers
- Check Response body

### 3. Google Spreadsheet

After successful submission:
1. Open your Google Spreadsheet
2. Look for "Demo Requests" sheet (auto-created)
3. New row should appear with submitted data
4. Columns should include:
   - Submitted at (UTC)
   - Full name
   - Work email
   - Country
   - Phone
   - Healthcare facility
   - Role
   - Preferred date
   - Preferred time
   - Contact consent
   - Preferred time zone
   - Request status

### 4. Google Apps Script Logs

If submissions aren't appearing:

1. Open Google Apps Script editor
2. Click "Executions" in left sidebar
3. Check recent executions
4. Look for errors or failed runs

## Common Issues and Solutions

### Issue: Button is disabled

**Solution:**
- Check browser console for JavaScript errors
- Ensure script.js is loading
- Don't open HTML file directly (use a server)

### Issue: Form submits but no data in spreadsheet

**Possible causes:**
1. Wrong `GOOGLE_APPS_SCRIPT_URL`
2. Secret mismatch between API and Apps Script
3. Wrong spreadsheet ID in Apps Script properties
4. Apps Script doesn't have permission to write to spreadsheet

**Check:**
- Google Apps Script execution logs
- Environment variables are set correctly
- Script properties in Apps Script

### Issue: 403 Forbidden error

**Solution:**
- Check CORS settings
- Verify you're on the correct domain
- API checks that origin matches host

### Issue: Phone validation too strict

**Solution:**
- Phone pattern allows: `+ ( ) - . space digits`
- Must have 7-15 digits (after removing formatting)
- Example valid: `+254 700 797 210`

### Issue: Date picker not working

**Solution:**
- Use modern browser (Chrome, Firefox, Edge, Safari)
- Format is YYYY-MM-DD
- Minimum date is set to today automatically

## Environment Checklist

Before testing, verify:

- [ ] `.env` file exists in website folder
- [ ] `GOOGLE_APPS_SCRIPT_URL` is set
- [ ] `GOOGLE_APPS_SCRIPT_SECRET` is at least 32 characters
- [ ] Google Spreadsheet is created
- [ ] Apps Script is deployed as web app
- [ ] Apps Script properties are set:
  - [ ] `DEMO_FORM_SHARED_SECRET`
  - [ ] `DEMO_REQUESTS_SPREADSHEET_ID`
- [ ] Secrets match in both places

## Production Deployment

### Vercel Deployment

1. Push code to GitHub
2. Connect repository to Vercel
3. Add environment variables in Vercel dashboard:
   - `GOOGLE_APPS_SCRIPT_URL`
   - `GOOGLE_APPS_SCRIPT_SECRET`
4. Deploy
5. Test on production URL

### Environment Variables in Vercel

1. Go to Vercel dashboard
2. Select your project
3. Go to Settings → Environment Variables
4. Add:
   - Variable: `GOOGLE_APPS_SCRIPT_URL`
   - Value: Your Apps Script deployment URL
   - Environments: Production, Preview, Development
5. Add:
   - Variable: `GOOGLE_APPS_SCRIPT_SECRET`
   - Value: Your 32+ character secret
   - Environments: Production, Preview, Development
6. Redeploy

## Security Notes

- Never commit `.env` file with real secrets
- Use different secrets for development and production
- Keep `.env` in `.gitignore`
- Rotate secrets if exposed
- Google Apps Script validates secret on every request

## Support

If issues persist:

1. Check all logs (browser console, network, Apps Script)
2. Verify all environment variables
3. Test with the test-form.html page
4. Use browser DevTools to debug
5. Check FORM_SETUP.md for detailed configuration

## Testing Checklist

- [ ] Form loads without errors
- [ ] All fields are visible
- [ ] Submit button is enabled
- [ ] Phone validation shows custom message
- [ ] Date picker shows today as minimum
- [ ] Form validates required fields
- [ ] Form validates email format
- [ ] Form validates phone format
- [ ] Successful submission shows success message
- [ ] Data appears in Google Spreadsheet
- [ ] Error handling works (try with wrong credentials)
- [ ] Form resets after successful submission

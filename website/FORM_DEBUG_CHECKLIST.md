# Form Debug Checklist

## ✅ Quick Checklist

When the form isn't working, check these in order:

### 1. Environment Setup
- [ ] `.env` file exists in website folder
- [ ] `GOOGLE_APPS_SCRIPT_URL` is set and starts with `https://script.google.com/macros/s/`
- [ ] `GOOGLE_APPS_SCRIPT_SECRET` is at least 32 characters long
- [ ] No extra spaces or quotes around environment variable values

### 2. Google Apps Script Setup
- [ ] Script is deployed as Web App
- [ ] Deployment "Execute as" is set to "Me"
- [ ] Deployment "Who has access" is set to "Anyone"
- [ ] Script Properties are set:
  - [ ] `DEMO_FORM_SHARED_SECRET` matches `GOOGLE_APPS_SCRIPT_SECRET`
  - [ ] `DEMO_REQUESTS_SPREADSHEET_ID` is correct
- [ ] Spreadsheet ID is from the URL: `docs.google.com/spreadsheets/d/[THIS_PART]/edit`

### 3. Browser Console
Open Developer Tools (F12) and check:
- [ ] No JavaScript errors in Console
- [ ] `script.js` loads successfully
- [ ] No CORS errors

### 4. Form Validation
- [ ] Submit button is enabled (not grayed out)
- [ ] All required fields (*) are filled
- [ ] Email format is correct (contains @ and .)
- [ ] Phone has 7-15 digits
- [ ] Date is today or future
- [ ] Consent checkbox is checked

### 5. Network Request
In Developer Tools → Network tab:
- [ ] `/api/demo` request appears when form is submitted
- [ ] Request Method is POST
- [ ] Status is 201 (success) or shows error code
- [ ] Response contains JSON data

### 6. Spreadsheet
- [ ] Can access the spreadsheet
- [ ] "Demo Requests" sheet exists (or will be auto-created)
- [ ] Google account has edit permissions

## 🔍 Detailed Error Diagnosis

### Error: "Button is disabled"

**Cause:** JavaScript not loading or file opened directly

**Fix:**
1. Don't open HTML file directly (file://)
2. Use a local server:
   ```bash
   vercel dev
   # or
   npx serve .
   ```

### Error: "This local file cannot submit bookings"

**Cause:** HTML file opened with `file://` protocol

**Fix:** Use a web server (see above)

### Error: "Demo requests are temporarily unavailable"

**Cause:** Environment variables not set or invalid

**Fix:**
1. Check `.env` file exists
2. Restart dev server after changing `.env`
3. For production, set variables in Vercel dashboard and redeploy

### Error: "Could not save your request"

**Causes:**
1. Secret mismatch
2. Wrong spreadsheet ID
3. Apps Script errors

**Fix:**
1. Verify secrets match exactly
2. Check Apps Script execution logs
3. Test spreadsheet ID by opening: `https://docs.google.com/spreadsheets/d/YOUR_ID/edit`

### Error: "Required fields are missing"

**Causes:**
1. Field name mismatch
2. Validation failure on server
3. Data format incorrect

**Fix:**
1. Check browser console for details
2. Ensure all fields are filled correctly
3. Try test-form.html for detailed validation

### Error: "Phone number must contain between 7 and 15 digits"

**Cause:** Phone number has too few or too many digits

**Fix:**
- Count only digits (ignore +, (), -, spaces)
- Valid: `+254 700 797 210` (12 digits) ✅
- Invalid: `123456` (6 digits) ❌
- Invalid: `12345678901234567890` (20 digits) ❌

## 🔧 Testing Tools

### 1. Use test-form.html
Dedicated test page with detailed feedback:
```
http://localhost:3000/test-form.html
```

### 2. Browser Developer Tools
- **Console Tab:** JavaScript errors
- **Network Tab:** API requests/responses
- **Application Tab:** Check if form data is being captured

### 3. Google Apps Script Logs
1. Open script.google.com
2. Open your project
3. Click "Executions" (clock icon)
4. See recent runs and errors

### 4. Manual API Test
Test the API directly with curl:

```bash
curl -X POST http://localhost:3000/api/demo \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "country": "Kenya",
    "phone": "+254 700 000 000",
    "facility": "Test Hospital",
    "role": "Facility administrator",
    "date": "2026-12-20",
    "time": "14:00",
    "timeZone": "Africa/Nairobi",
    "consent": true
  }'
```

Expected response (201):
```json
{
  "message": "Thank you. Your demo request has been received..."
}
```

## 🔐 Security Checks

### Secret Validation
1. Secrets must match EXACTLY (no extra spaces)
2. Length: at least 32 characters
3. Same secret in both places:
   - Website: `GOOGLE_APPS_SCRIPT_SECRET`
   - Apps Script: `DEMO_FORM_SHARED_SECRET`

### Generate New Secret
```bash
openssl rand -base64 32 | tr '+/' '-_' | tr -d '='
```

Then update in both:
1. Website `.env` file
2. Apps Script properties
3. Vercel environment variables (for production)

## 📊 Verification Steps

After fixing issues:

1. **Clear browser cache** (Ctrl+F5)
2. **Restart dev server**
3. **Submit test form** with valid data
4. **Check browser console** for errors
5. **Check network tab** for 201 response
6. **Open spreadsheet** to see new row
7. **Check Apps Script logs** if data missing

## 🎯 Success Indicators

You know it's working when:
- ✅ Form submits without errors
- ✅ Success message appears
- ✅ Form resets after submission
- ✅ Network tab shows 201 status
- ✅ New row appears in spreadsheet
- ✅ Apps Script execution shows success

## 📱 Contact Support

If still not working after checking everything:

1. Take screenshots of:
   - Browser console errors
   - Network tab response
   - Apps Script execution logs
   - Environment variables (hide secrets!)

2. Document:
   - Which step fails
   - Error messages
   - What you've tried

3. Check:
   - Browser version (use modern browser)
   - Internet connection
   - Google account permissions

## 🚀 Production Deployment Notes

### Before deploying:
- [ ] Test locally first
- [ ] Set environment variables in Vercel
- [ ] Use HTTPS URLs only
- [ ] Different secrets for dev/production recommended

### After deploying:
- [ ] Test on production URL
- [ ] Submit test form
- [ ] Verify data in spreadsheet
- [ ] Check error handling works

### Vercel Environment Variables:
1. Project Settings → Environment Variables
2. Add variables for all environments
3. Redeploy after adding variables
4. Changes take effect on next deployment

## 💡 Pro Tips

1. **Use test-form.html** during development for better debugging
2. **Check Apps Script logs** first when data doesn't appear
3. **Verify secrets match** - most common issue
4. **Test locally** before deploying to production
5. **Keep secrets in a password manager** - don't lose them
6. **Monitor Apps Script quota** - check usage limits
7. **Set up error notifications** in Apps Script if available

## ✨ Remember

- Form validation happens at 3 levels: HTML5, JavaScript, Server
- Each level catches different issues
- Check ALL levels when debugging
- Server-side validation is the final authority
- Google Apps Script is the last step - check its logs

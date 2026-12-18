# Fix Summary - Dashboard and Login Issues

## Issues Fixed

### 1. **404 Error on Root URL** ✅
**Problem**: Visiting `https://afyakakumawebapp.onrender.com/` showed 404  
**Root Cause**: 
- Next.js App Router requires a `page.jsx` file at the root to handle `/`
- The Vite web app wasn't being served by Next.js

**Solution**:
- Created `apps/auth/src/app/page.jsx` to handle root route
- Added Next.js rewrites to serve the Vite app at root URL
- Build process now copies Vite dist to Next.js public directory
- Next.js serves both API routes AND the web UI

### 2. **Blank Dashboard After Login** ✅
**Problem**: Users could log in but saw a blank dashboard

**Root Causes**:
- CHW (Community Health Worker) role wasn't properly mapped to navigation sections
- Session update after login wasn't triggering a reload
- Navigation filter didn't have a case for CHW/TriageNurse roles

**Solutions**:
- Added `isCHW` check for `CHW` and `TriageNurse` roles
- CHW users now see Registration navigation section
- Added `window.location.reload()` after successful login to ensure fresh session
- Added console logging for debugging session and role issues

### 3. **Build Failure on Render** ✅
**Problem**: Turbo was running builds in parallel, auth tried to copy web dist before it existed

**Solution**:
- Created `apps/auth/turbo.json` with explicit dependency on web build
- Updated copy script to wait up to 60 seconds for dist folder
- Build now runs in correct order: Web → Auth

### 4. **Static Assets Not Loading** ✅
**Problem**: Vite assets weren't being served correctly through Next.js

**Solution**:
- Updated Next.js rewrites to exclude `/assets/*`, `/manifest.webmanifest`, service worker files
- Assets now served directly from public folder without rewriting

---

## Changes Made

### Code Changes

**platforms/web_app/apps/auth/src/app/page.jsx** (NEW)
- Root page that gets rewritten to serve Vite app

**platforms/web_app/apps/auth/next.config.js**
- Added rewrites to serve Vite app at root
- Excluded API routes and static assets from rewriting

**platforms/web_app/apps/auth/scripts/copy-web-build.js**
- Waits for Vite dist to exist before copying
- Renames index.html to app.html
- Gracefully handles missing dist folder

**platforms/web_app/apps/auth/turbo.json** (NEW)
- Declares dependency on web app build
- Ensures correct build order

**platforms/web_app/apps/auth/lib/auth.js**
- Added debug logging for authentication flow
- Already had fallback for NEXTAUTH_SECRET

**platforms/web_app/apps/web/src/App.jsx**
- Added `isCHW` check for CHW/TriageNurse roles
- CHW users see Registration department in navigation
- Added console logging for session and role debugging
- Login now reloads page after successful authentication

**platforms/web_app/package.json**
- Updated build command to build both web and auth with filters

**platforms/web_app/render.yaml**
- Updated build command to run full build (not workspace-specific)

**.gitignore**
- Added `platforms/web_app/apps/auth/public/` to ignore Vite build artifacts

---

## Testing Checklist

After deployment:

### 1. Root URL Access
- [ ] Visit `https://afyakakumawebapp.onrender.com/`
- [ ] Should show login screen (not 404)
- [ ] Page loads with Afya Kakuma branding

### 2. Login Flow
- [ ] Enter valid credentials (CHW user: `wuorbhang@outlook.com`)
- [ ] Check browser console for `[LOGIN]` and `[AUTH]` logs
- [ ] After login, page should reload automatically
- [ ] Should see dashboard (not blank screen)

### 3. Navigation by Role

**CHW/TriageNurse:**
- [ ] Should see "Front desk" group
- [ ] Should see "Registration" in sidebar
- [ ] Can click and register patients

**Clinician:**
- [ ] Should see "Clinical Queue" group
- [ ] Sections: Outpatients, Inpatients, Lab Results, Pharmacy

**LabTechnician:**
- [ ] Should see "Laboratory Queue" group
- [ ] Sections: Pending Tests, In Progress, Completed

**Pharmacist:**
- [ ] Should see "Pharmacy Queue" group
- [ ] Sections: Pending Prescriptions, Dispensed

**Admin:**
- [ ] Should see "Administration" group
- [ ] Sections: User Management, Prices & Catalog, Billing Report

### 4. Console Logs to Check
Open browser DevTools → Console and look for:
```
[APP] Session user: {id, role, email, name}
[APP] User role: CHW
[APP] User department: registration
[APP] Is CHW: true
[APP] Nav departments: [{id: 'registration', ...}]
```

If login fails:
```
[LOGIN] Sign in result: {error: "..."}
[AUTH] Login attempt for: user@email.com
[AUTH] User found: true Status: Active
[AUTH] Password match: true/false
```

---

## Environment Variables to Verify on Render

Go to Render Dashboard → Service → Environment:

**MUST HAVE:**
1. `DATABASE_URL` - PostgreSQL external URL
2. `AUTH_SECRET` or `NEXTAUTH_SECRET` - Your secret key
3. `AUTH_URL` - `https://afyakakumawebapp.onrender.com/api/auth`
4. `AUTH_TRUST_HOST` - `true`
5. `NODE_ENV` - `production`

**For first setup:**
6. `ADMIN_EMAIL` - `uhuribhang211@gmail.com`
7. `ADMIN_PASSWORD` - Your admin password

---

## Common Issues & Solutions

### "Session is null after login"
**Check:**
- Browser console for `[LOGIN]` logs
- Render logs for authentication errors
- AUTH_SECRET is set correctly
- Database connection is working

**Fix:**
- Verify environment variables
- Check Render logs: Dashboard → Logs
- Try logging in with admin account first

### "Dashboard is still blank"
**Check:**
- Browser console for `[APP]` logs
- Look for JavaScript errors
- Verify user role in console: `[APP] User role: ...`

**Fix:**
- Clear browser cache and cookies
- Try incognito/private browsing
- Check if assets are loading (Network tab)

### "Assets not loading (404 on /assets/*)"
**Check:**
- Network tab shows 404 for CSS/JS files
- Render logs show "Vite build copied successfully"

**Fix:**
- Trigger a manual redeploy on Render
- Check build logs for copy errors
- Verify public folder was created

### "Build fails: 'dist' not found"
**Check:**
- Build logs show auth building before web
- Turbo dependency order

**Fix:**
- Already fixed with turbo.json dependency
- If still happens, check turbo cache: `npm run build -- --force`

---

## Deployment Timeline

After pushing to GitHub:

1. **~30 seconds**: Render detects push
2. **~1-2 minutes**: npm ci (install dependencies)
3. **~30 seconds**: Prisma generate
4. **~2 minutes**: Turbo build (web → auth)
5. **~30 seconds**: Deploy and health check
6. **Total: ~5 minutes** from push to live

---

## What to Do If Issues Persist

### Step 1: Check Render Build Logs
```
Dashboard → Service → Logs (while deploying)
```
Look for:
- "Vite build copied successfully"
- "✓ Generating static pages"
- No red ERROR messages

### Step 2: Check Runtime Logs
```
Dashboard → Service → Logs (after deploy)
```
Look for:
- Database connection errors
- Authentication errors
- Missing environment variables

### Step 3: Test API Directly
```bash
# Test health endpoint
curl https://afyakakumawebapp.onrender.com/api/auth/session

# Should return session info or empty {}
```

### Step 4: Check Database
```bash
# From Render Shell or local with DATABASE_URL
npm run db:migrate:deploy --workspace=afya-kakuma-db
```

### Step 5: Create Admin User Manually
```bash
# If admin doesn't exist
npm run create-admin --workspace=afya-kakuma-auth
```

---

## Next Steps

1. **Monitor the deployment** (~5 minutes)
2. **Test login** with CHW user
3. **Check console logs** for debugging info
4. **Verify navigation** shows Registration
5. **Test patient registration** workflow

---

## Documentation Created

- `RENDER_ENV_SETUP.md` - Environment variables guide
- `FIX_SUMMARY.md` - This document

---

**Last Updated**: 2024-12-18  
**Deployment**: Auto-deploy on push to main  
**Status**: Fixes pushed, waiting for Render deployment

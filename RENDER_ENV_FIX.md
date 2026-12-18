# 🔧 Fix: Sign-in Service Unavailable - Database & Auth.js Secret

## ❌ Current Error

```
Sign-in service is unavailable. Check the database connection and Auth.js secret.
```

## 🔍 Root Cause

The error message indicates two potential issues:
1. **Database Connection**: The `DATABASE_URL` is not set or incorrect in Render
2. **Auth.js Secret**: The `AUTH_SECRET` or `NEXTAUTH_SECRET` is missing in Render

**Important**: The `.env.production` file in your repository is **only for reference**. Render does NOT automatically read this file. You must manually configure environment variables in the Render dashboard.

---

## ✅ Solution: Configure Environment Variables in Render Dashboard

### Step 1: Access Render Dashboard

1. Go to https://dashboard.render.com
2. Log in to your account
3. Find and click on your service: **afyakakumawebapp** (or your auth service name)
4. Click on the **Environment** tab in the left sidebar

### Step 2: Add Required Environment Variables

Click **Add Environment Variable** and add each of these:

#### 🔴 CRITICAL Variables (Must Have)

| Key | Value | Notes |
|-----|-------|-------|
| `DATABASE_URL` | `postgresql://afya_hospital_hmis_user:Usas8R4v6oDXk10XUQiJt0sydoo4tGAe@dpg-dch48hks728c73brrar0-a/afya_hospital_hmis` | Your Render PostgreSQL connection string |
| `AUTH_SECRET` | `vRTlIpqckxd8OF2CHYfInQGOjLck9EN5K3NEwR2J8+Cu/FFZznwmJ6bAeWpYJ+EOifgiDXqJH+l3n6f/oVDKfw==` | Required by Auth.js |
| `NEXTAUTH_SECRET` | `vRTlIpqckxd8OF2CHYfInQGOjLck9EN5K3NEwR2J8+Cu/FFZznwmJ6bAeWpYJ+EOifgiDXqJH+l3n6f/oVDKfw==` | Same as AUTH_SECRET |
| `AUTH_URL` | `https://afyakakumawebapp.onrender.com/api/auth` | Your Render app URL + /api/auth |
| `NEXTAUTH_URL` | `https://afyakakumawebapp.onrender.com/api/auth` | Same as AUTH_URL |
| `AUTH_TRUST_HOST` | `true` | Required for production |

#### 🟡 Configuration Variables

| Key | Value |
|-----|-------|
| `NODE_ENV` | `production` |
| `API_PORT` | `10000` |

#### 🟢 Admin Account Variables

| Key | Value |
|-----|-------|
| `ADMIN_NAME` | `Facility Administrator` |
| `ADMIN_EMAIL` | `uhuribhang211@gmail.com` |
| `ADMIN_PASSWORD` | `Sky5C1@EendO5M633A6m4Tq$RkD` |

#### 🔵 Optional Services (Can add later)

| Key | Value |
|-----|-------|
| `REDIS_URL` | `redis://localhost:6379` |
| `ICD11_API_BASE` | `https://api.icd11.org` |
| `KEML_FILE_PATH` | `packages/db/seed.js` |

### Step 3: Save and Redeploy

1. After adding all environment variables, click **Save Changes**
2. Render will automatically trigger a new deployment
3. Wait for the deployment to complete (usually 2-5 minutes)

---

## 🧪 Verify the Fix

### 1. Check Service is Running

Go to your Render dashboard and check that the service status is **Live** (green).

### 2. Test Authentication Endpoint

Open a browser or use curl:

```bash
curl https://afyakakumawebapp.onrender.com/api/auth/session
```

**Expected Response** (before login):
```json
{
  "user": null
}
```

**If you see this, authentication is working!** ✅

### 3. Try Logging In

Go to: https://afyakakumawebapp.onrender.com

Use these credentials:
- **Email**: `uhuribhang211@gmail.com`
- **Password**: `Sky5C1@EendO5M633A6m4Tq$RkD`

You should now be able to log in successfully! 🎉

---

## 🔐 Database Connection Troubleshooting

If you still see database connection errors after adding environment variables:

### Option 1: Get the Correct DATABASE_URL from Render

1. In Render Dashboard, go to your **PostgreSQL database** service
2. Click on **Info** tab
3. Copy the **External Database URL**
4. Update the `DATABASE_URL` environment variable in your web service

### Option 2: Check Database Status

1. Go to your PostgreSQL service in Render
2. Verify it shows **Available** status
3. Check that it's in the same region as your web service

### Option 3: Test Database Connection

You can test the database connection from Render's shell:

1. Go to your service → **Shell** tab
2. Run:
```bash
npm run db:generate
```

If this succeeds, your database connection is working.

---

## 📋 Quick Checklist

After configuring, verify:

- [ ] `DATABASE_URL` is set in Render Environment tab
- [ ] `AUTH_SECRET` is set in Render Environment tab
- [ ] `NEXTAUTH_SECRET` is set in Render Environment tab
- [ ] `AUTH_URL` matches your actual Render URL
- [ ] `NEXTAUTH_URL` matches your actual Render URL
- [ ] `AUTH_TRUST_HOST` is set to `true`
- [ ] Service has been redeployed after adding variables
- [ ] Service status shows **Live** (green)
- [ ] `/api/auth/session` endpoint responds
- [ ] Login page loads without errors
- [ ] Can successfully log in

---

## 🚨 Important Security Notes

### After First Successful Login:

1. **Change Admin Password Immediately**
   - Log in with the initial credentials
   - Go to Profile/Settings
   - Change to a new strong password

2. **Rotate AUTH_SECRET** (if concerned about exposure)
   - Generate a new secret:
   ```bash
   openssl rand -base64 64
   ```
   - Update both `AUTH_SECRET` and `NEXTAUTH_SECRET` in Render
   - Redeploy

3. **Remove .env Files from Repository**
   - Never commit `.env` or `.env.production` with real secrets
   - Only commit `.env.example` with placeholder values

---

## 🔄 Database Migrations

After environment variables are set, you may need to run migrations:

### In Render Shell:

```bash
npm run db:migrate
```

### Seed Initial Data (if needed):

```bash
npm run seed
```

This creates the initial admin user and sets up the database schema.

---

## 📸 Visual Guide

### Where to Add Environment Variables:

```
Render Dashboard
  └─ Your Service (afyakakumawebapp)
      └─ Environment (left sidebar)
          └─ Environment Variables section
              └─ Click "Add Environment Variable"
                  └─ Key: DATABASE_URL
                  └─ Value: postgresql://...
```

### What Each Variable Does:

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Connects to PostgreSQL database |
| `AUTH_SECRET` | Signs and encrypts JWT tokens |
| `NEXTAUTH_SECRET` | Legacy variable (same as AUTH_SECRET) |
| `AUTH_URL` | Base URL for authentication endpoints |
| `NEXTAUTH_URL` | Legacy variable (same as AUTH_URL) |
| `AUTH_TRUST_HOST` | Allows Render's proxy setup to work |

---

## ❓ Still Not Working?

### Check Render Logs

1. Go to your service in Render dashboard
2. Click **Logs** tab
3. Look for errors like:

**Database Error:**
```
Error: Can't reach database server at ...
```
→ DATABASE_URL is incorrect

**Auth Error:**
```
[auth][error] MissingSecret: Please define a `secret`
```
→ AUTH_SECRET is not set

**Connection Error:**
```
ECONNREFUSED
```
→ Database service is down or URL is wrong

### Common Log Errors & Solutions:

| Error Message | Solution |
|---------------|----------|
| `MissingSecret` | Add `AUTH_SECRET` environment variable |
| `Can't reach database` | Check `DATABASE_URL` and database status |
| `ECONNREFUSED` | Verify database is running and URL is correct |
| `Invalid database URL` | Check connection string format |
| `Authentication timeout` | Database may be in a different region |

---

## 📞 Need Help?

If you're still experiencing issues:

1. **Check the Render logs** for specific error messages
2. **Verify database service** is running in Render dashboard
3. **Test database connection** using Render Shell
4. **Confirm all environment variables** are spelled correctly (case-sensitive!)

---

## ✅ Summary

**What You Need to Do:**

1. Go to Render Dashboard
2. Navigate to your service → Environment tab
3. Add all the CRITICAL environment variables listed above
4. Save changes (Render will auto-redeploy)
5. Wait for deployment to complete
6. Try logging in again

**Expected Result:**

✅ Login page loads without errors  
✅ You can sign in with your credentials  
✅ Dashboard opens after successful login

---

**Created**: December 16, 2026  
**Issue**: Sign-in service unavailable  
**Cause**: Missing environment variables in Render dashboard  
**Solution**: Configure environment variables in Render (not just in .env file)

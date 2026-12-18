# ⚡ QUICK FIX: Add These Environment Variables to Render

## 🎯 Problem
**Error**: "Sign-in service is unavailable. Check the database connection and Auth.js secret."

## ✅ Solution
Add these environment variables in **Render Dashboard** → Your Service → **Environment** tab:

---

## 📋 Copy-Paste These Variables

### 1. Database
```
DATABASE_URL=postgresql://afya_hospital_hmis_user:Usas8R4v6oDXk10XUQiJt0sydoo4tGAe@dpg-dch48hks728c73brrar0-a/afya_hospital_hmis
```

### 2. Authentication Secrets
```
AUTH_SECRET=vRTlIpqckxd8OF2CHYfInQGOjLck9EN5K3NEwR2J8+Cu/FFZznwmJ6bAeWpYJ+EOifgiDXqJH+l3n6f/oVDKfw==
```

```
NEXTAUTH_SECRET=vRTlIpqckxd8OF2CHYfInQGOjLck9EN5K3NEwR2J8+Cu/FFZznwmJ6bAeWpYJ+EOifgiDXqJH+l3n6f/oVDKfw==
```

### 3. Authentication URLs
```
AUTH_URL=https://afyakakumawebapp.onrender.com/api/auth
```

```
NEXTAUTH_URL=https://afyakakumawebapp.onrender.com/api/auth
```

### 4. Trust Host
```
AUTH_TRUST_HOST=true
```

### 5. Node Environment
```
NODE_ENV=production
```

```
API_PORT=10000
```

### 6. Admin Credentials
```
ADMIN_NAME=Facility Administrator
```

```
ADMIN_EMAIL=uhuribhang211@gmail.com
```

```
ADMIN_PASSWORD=Sky5C1@EendO5M633A6m4Tq$RkD
```

---

## 🚀 Steps to Add

1. Open https://dashboard.render.com
2. Click on your service: **afyakakumawebapp**
3. Click **Environment** in left sidebar
4. For each variable above:
   - Click **"Add Environment Variable"**
   - Copy the KEY (before the =)
   - Copy the VALUE (after the =)
   - Click **Save**
5. After adding all variables, Render will automatically redeploy
6. Wait 2-5 minutes for deployment to complete
7. Try logging in again

---

## ✅ Test Login

**URL**: https://afyakakumawebapp.onrender.com

**Credentials**:
- Email: `uhuribhang211@gmail.com`
- Password: `Sky5C1@EendO5M633A6m4Tq$RkD`

---

## 📝 Important Notes

⚠️ **The `.env.production` file in your code is NOT used by Render!**  
⚠️ **You MUST add these variables in the Render Dashboard!**  
✅ After adding, Render will auto-redeploy  
✅ Login should work immediately after deployment completes

---

**Need more help?** See `RENDER_ENV_FIX.md` for detailed troubleshooting.

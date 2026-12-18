# Render Environment Variables Setup

## Required Environment Variables for Production

Go to your Render service dashboard → Environment tab and add these variables:

### 1. Database (REQUIRED)
```
DATABASE_URL=postgresql://afya_hospital_hmis_user:Usas8R4v6oDXk10XUQiJt0sydoo4tGAe@dpg-dch48hks728c73brrar0-a.frankfurt-postgres.render.com/afya_hospital_hmis
```

### 2. Authentication (REQUIRED)
```
AUTH_SECRET=vRTlIpqckxd8OF2CHYfInQGOjLck9EN5K3NEwR2J8+Cu/FFZznwmJ6bAeWpYJ+EOifgiDXqJH+l3n6f/oVDKfw==
AUTH_URL=https://afyakakumawebapp.onrender.com/api/auth
AUTH_TRUST_HOST=true
```

**Alternative (if using NEXTAUTH_ prefix):**
```
NEXTAUTH_SECRET=vRTlIpqckxd8OF2CHYfInQGOjLck9EN5K3NEwR2J8+Cu/FFZznwmJ6bAeWpYJ+EOifgiDXqJH+l3n6f/oVDKfw==
NEXTAUTH_URL=https://afyakakumawebapp.onrender.com/api/auth
```

### 3. Node Environment (REQUIRED)
```
NODE_ENV=production
```

### 4. Admin Account (REQUIRED for first setup)
```
ADMIN_NAME=Facility Administrator
ADMIN_EMAIL=uhuribhang211@gmail.com
ADMIN_PASSWORD=Sky5C1@EendO5M633A6m4Tq$RkD
```

### 5. API Configuration (Optional)
```
API_PORT=10000
```

### 6. External Services (Optional)
```
REDIS_URL=redis://localhost:6379
AFRICA_TALKING_API_KEY=
AFRICA_TALKING_PHONE_NUMBER=
ICD11_API_BASE=https://api.icd11.org
KEML_FILE_PATH=packages/db/seed.js
```

---

## Verification Checklist

After adding environment variables:

- [ ] DATABASE_URL points to your Render PostgreSQL external URL
- [ ] AUTH_SECRET or NEXTAUTH_SECRET is set (at least 32 characters)
- [ ] AUTH_URL or NEXTAUTH_URL matches your Render service URL exactly
- [ ] AUTH_TRUST_HOST is set to `true`
- [ ] NODE_ENV is set to `production`
- [ ] ADMIN_EMAIL and ADMIN_PASSWORD are set
- [ ] All URLs use `https://` (not `http://`)
- [ ] No trailing slashes in URLs

---

## Common Issues

### Issue: "AUTH_SECRET is not set"
**Solution:** Add `AUTH_SECRET` or `NEXTAUTH_SECRET` to environment variables

### Issue: "Database connection failed"
**Solution:** 
- Use the EXTERNAL URL from your Render PostgreSQL dashboard
- Ensure it starts with `postgresql://` (not `postgres://`)
- Include the full hostname: `dpg-xxxxx.frankfurt-postgres.render.com`

### Issue: "Invalid redirect URL"
**Solution:**
- Ensure AUTH_URL matches your service URL exactly
- No trailing slashes
- Use `https://` protocol

### Issue: "Cannot find admin account"
**Solution:**
- Run migrations first: `npm run db:migrate:deploy`
- Check ADMIN_EMAIL is set correctly
- Create admin manually using: `npm run create-admin --workspace=afya-kakuma-auth`

---

## Testing After Setup

1. Check deployment logs for environment variable loading
2. Test health endpoint: `https://afyakakumawebapp.onrender.com/api/auth/session`
3. Try logging in with admin credentials
4. Check Render logs for any authentication errors

---

## Security Notes

- **Never commit `.env` files to git**
- Rotate AUTH_SECRET after initial setup
- Change ADMIN_PASSWORD after first login
- Use strong passwords (minimum 12 characters)
- Restrict database access to Render IPs only

---

## Need to Generate New Secrets?

### Generate AUTH_SECRET:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### Generate ADMIN_PASSWORD:
```bash
node -e "console.log(require('crypto').randomBytes(16).toString('base64'))"
```

---

Last updated: 2024-12-18

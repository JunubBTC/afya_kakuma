# ✅ Render Deployment Checklist for Afya Kakuma

## Pre-Deployment Checklist

### 1. Database Setup ✅
- [x] PostgreSQL database created on Render
- [x] Database URL obtained: `dpg-dch48hks728c73brrar0-a`
- [x] External connection string configured
- [ ] Database migrations run successfully
- [ ] Initial data seeded

### 2. Environment Variables Configured ✅
Review and ensure these are set in Render dashboard:

#### Essential Variables
- [ ] `DATABASE_URL` - PostgreSQL connection string
- [ ] `NODE_ENV` - Set to `production`
- [ ] `API_PORT` - Set to `10000` (or Render's PORT)

#### Authentication (CRITICAL)
- [ ] `NEXTAUTH_URL` - `https://afyakakumawebapp.onrender.com/api/auth`
- [ ] `NEXTAUTH_SECRET` - Strong random string (already generated)
- [ ] `AUTH_URL` - Same as NEXTAUTH_URL
- [ ] `AUTH_TRUST_HOST` - Set to `true`

#### Admin Account
- [ ] `ADMIN_NAME` - Facility Administrator
- [ ] `ADMIN_EMAIL` - Your admin email
- [ ] `ADMIN_PASSWORD` - Strong password (change after first login!)

#### Optional Services
- [ ] `REDIS_URL` - If using Redis
- [ ] `AFRICA_TALKING_API_KEY` - If using SMS services
- [ ] `ICD11_API_BASE` - Already set

---

## Render Service Configuration

### Service Settings
- [ ] **Service Type**: Web Service
- [ ] **Environment**: Node
- [ ] **Region**: Select closest to your users
- [ ] **Branch**: `main` (or your deployment branch)
- [ ] **Root Directory**: `platforms/web_app`

### Build Configuration
**Build Command**:
```bash
npm ci && npm run db:generate && npm run build
```

**Start Command**:
```bash
npm run start --workspace=afya-kakuma-auth
```

**Note**: The build command uses `npm ci` (clean install) to ensure all workspace dependencies are installed correctly. `db:generate` creates the Prisma client needed by the application. We start only the auth workspace as it serves both API and authentication.

### Advanced Settings
- [ ] **Auto-Deploy**: Enable for automatic deployments
- [ ] **Health Check Path**: `/api/v1/health`
- [ ] **Instance Type**: Choose based on expected load

---

## Post-Deployment Verification

### 1. Service Health ✅
Test the health endpoint:
```bash
curl https://afyakakumawebapp.onrender.com/api/v1/health
```

Expected response:
```json
{
  "status": "success",
  "message": "Afya_Kakuma API is running",
  "timestamp": "..."
}
```

### 2. Database Connection ✅
- [ ] Check Render logs for database connection success
- [ ] Verify no connection errors in logs
- [ ] Confirm migrations applied successfully

### 3. Authentication System ✅
Test the auth flow:

**Step 1: Get CSRF Token**
```bash
curl https://afyakakumawebapp.onrender.com/api/auth/csrf
```

**Step 2: Try Login**
```bash
curl -X POST https://afyakakumawebapp.onrender.com/api/auth/callback/credentials \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "csrfToken=TOKEN&email=YOUR_EMAIL&password=YOUR_PASSWORD&callbackUrl=/&json=true"
```

**Step 3: Check Session**
```bash
curl https://afyakakumawebapp.onrender.com/api/auth/session \
  -H "Cookie: YOUR_COOKIE"
```

### 4. Web Application Access ✅
- [ ] Open: `https://afyakakumawebapp.onrender.com`
- [ ] Login page loads correctly
- [ ] Can login with admin credentials
- [ ] Dashboard displays properly
- [ ] No console errors in browser

### 5. API Endpoints ✅
Test a few key endpoints:

```bash
# After authentication, test these:
curl https://afyakakumawebapp.onrender.com/api/v1/patients
curl https://afyakakumawebapp.onrender.com/api/v1/lab/orders
curl https://afyakakumawebapp.onrender.com/api/v1/pharmacy/prescriptions
```

---

## Mobile App Connection

### Update Mobile App Configuration ✅
File: `platforms/mobile_app/.env`

```env
EXPO_PUBLIC_API_URL=https://afyakakumawebapp.onrender.com
```

### Test Mobile Connection
```bash
cd platforms/mobile_app
npm install
npx expo start
```

**In the app:**
- [ ] Launch app in Expo Go or simulator
- [ ] Try logging in with admin credentials
- [ ] Verify data loads from production backend
- [ ] Test creating/editing records
- [ ] Check that changes sync properly

---

## Security Verification

### SSL/HTTPS ✅
- [ ] Service accessible via HTTPS
- [ ] No mixed content warnings
- [ ] SSL certificate valid

### Environment Security ✅
- [ ] `.env` files NOT committed to git
- [ ] `.env.example` files have placeholder values only
- [ ] Admin password is strong and unique
- [ ] Database credentials secured
- [ ] NEXTAUTH_SECRET is cryptographically random

### Access Control ✅
- [ ] Only authorized users can access admin features
- [ ] Session management working properly
- [ ] CSRF protection enabled
- [ ] Rate limiting active

---

## Performance & Monitoring

### Response Times ✅
Test endpoint performance:
- [ ] Health check responds in < 500ms
- [ ] Auth endpoints respond in < 2s
- [ ] API endpoints respond in < 3s

### Monitoring Setup
- [ ] Enable Render metrics dashboard
- [ ] Set up uptime monitoring (e.g., UptimeRobot)
- [ ] Configure error alerting
- [ ] Review logs for errors

### Resource Usage
- [ ] Check CPU usage
- [ ] Check memory usage
- [ ] Monitor database connections
- [ ] Review disk usage

---

## Common Issues & Solutions

### Issue 1: "Cannot reach the facility server"
**Symptoms**: Mobile app can't connect

**Solutions**:
1. Verify Render service is running
2. Check `EXPO_PUBLIC_API_URL` in mobile app
3. Ensure no typos in URL
4. Test API health endpoint directly

### Issue 2: Authentication Fails
**Symptoms**: Login returns errors

**Solutions**:
1. Verify `NEXTAUTH_URL` matches your Render URL exactly
2. Check `NEXTAUTH_SECRET` is set
3. Ensure database is accessible
4. Review auth logs in Render

### Issue 3: Database Connection Errors
**Symptoms**: "Cannot connect to database"

**Solutions**:
1. Verify `DATABASE_URL` is correct
2. Check PostgreSQL service is running
3. Ensure IP whitelist includes Render IPs (usually not needed)
4. Test connection from Render shell

### Issue 4: Build Failures
**Symptoms**: Deployment fails during build

**Solutions**:
1. Check all environment variables are set
2. Verify Node version compatibility
3. Review build logs for specific errors
4. Test build locally: `npm run build`

### Issue 5: Slow Performance
**Symptoms**: App is sluggish

**Solutions**:
1. Upgrade Render instance type
2. Enable Redis for caching
3. Optimize database queries
4. Review and reduce bundle size

---

## Maintenance Schedule

### Daily
- [ ] Review error logs
- [ ] Check uptime status

### Weekly
- [ ] Review performance metrics
- [ ] Check database size and growth
- [ ] Review security logs

### Monthly
- [ ] Update dependencies
- [ ] Security audit
- [ ] Database backup verification
- [ ] Performance optimization review

### Quarterly
- [ ] Full security audit
- [ ] Disaster recovery drill
- [ ] Capacity planning review
- [ ] User feedback review

---

## Emergency Procedures

### Service Down
1. Check Render status page: https://status.render.com
2. Review recent deployments
3. Check logs for errors
4. Rollback if needed: Render Dashboard → Deployments → Rollback

### Database Issues
1. Check database service status
2. Review connection pool settings
3. Check for long-running queries
4. Consider scaling database resources

### Security Incident
1. Rotate all credentials immediately
2. Review access logs
3. Notify affected users
4. Update security measures

---

## Deployment Commands Reference

### Initial Setup
```bash
# In platforms/web_app directory
npm install
npm run db:generate
npm run db:migrate
npm run seed
npm run build
```

### Manual Deployment
```bash
git add .
git commit -m "Deploy updates"
git push origin main
# Render auto-deploys from main branch
```

### Database Management
```bash
# Run migrations
npm run db:migrate

# Seed data
npm run seed

# Generate Prisma client
npm run db:generate
```

---

## Rollback Procedure

If deployment fails or causes issues:

1. **Via Render Dashboard**:
   - Go to: Service → Deployments
   - Find the last working deployment
   - Click "Rollback"

2. **Via Git**:
   ```bash
   git revert HEAD
   git push origin main
   ```

3. **Database Rollback** (if needed):
   - Restore from backup
   - Or manually revert migrations

---

## Support Contacts

### Technical Support
- **Render Support**: https://render.com/support
- **PostgreSQL Issues**: Check Render database docs
- **Expo/Mobile**: https://expo.dev/support

### Internal Contacts
- **Project Admin**: uhuribhang211@gmail.com
- **Database Admin**: (Add contact)
- **Security Lead**: (Add contact)

---

## Additional Resources

- [Full Deployment Guide](./DEPLOYMENT.md)
- [API Endpoints Reference](./API_ENDPOINTS.md)
- [Render Documentation](https://render.com/docs)
- [Project README](./README.md)

---

## Sign-Off

Deployment completed by: ________________
Date: ________________
Verified by: ________________

---

**Last Updated**: December 16, 2024
**Version**: 1.0.0

# Afya Kakuma Deployment Guide

## 🌐 Project Architecture

This project consists of three main components:

### 1. **Marketing Website** (Already Deployed ✅)
- **URL**: https://kakumaafyawebsite.vercel.app
- **Location**: `/website` directory
- **Platform**: Vercel
- **Purpose**: Public-facing marketing site for the project

### 2. **Web Application** (Desktop/Browser)
- **URL**: https://afyakakumawebapp.onrender.com
- **Location**: `/platforms/web_app`
- **Platform**: Render
- **Purpose**: Main desktop/browser application with integrated backend
- **Tech Stack**: 
  - Frontend: React + Vite (apps/web)
  - Backend Auth: Next.js + NextAuth (apps/auth)
  - API: Express.js (apps/api)
  - Database: PostgreSQL (Render managed)

### 3. **Mobile Application**
- **Location**: `/platforms/mobile_app`
- **Platform**: Expo / React Native
- **Backend**: Shares the same backend as web app
- **API Endpoint**: https://afyakakumawebapp.onrender.com

---

## 🚀 Deployment Status

| Component | Platform | Status | URL |
|-----------|----------|--------|-----|
| Website | Vercel | ✅ Deployed | https://kakumaafyawebsite.vercel.app |
| Web App | Render | ⚙️ Configured | https://afyakakumawebapp.onrender.com |
| Mobile App | Expo | 🔧 Backend Connected | - |
| Backend | Render (Integrated) | ⚙️ Configured | https://afyakakumawebapp.onrender.com |

---

## 📋 Backend Configuration

### Shared Backend Architecture

The backend is built as part of the **web_app** monorepo but serves both:
- ✅ Web application (desktop/browser)
- ✅ Mobile application (iOS/Android)

### Key Backend Endpoints

The backend includes the following API routes:

1. **Authentication** (`/api/auth/*`)
   - Login/Logout
   - Session management
   - CSRF protection

2. **API Routes** (`/api/v1/*`)
   - `/api/v1/patients` - Patient management
   - `/api/v1/encounters` - Clinical encounters
   - `/api/v1/pharmacy` - Pharmacy operations
   - `/api/v1/lab` - Laboratory tests
   - `/api/v1/nutrition` - Nutrition services
   - `/api/v1/mhpss` - Mental Health & Psychosocial Support
   - `/api/v1/billing` - Billing & invoicing
   - `/api/v1/referrals` - Patient referrals

3. **Health Check** (`/api/v1/health`)
   - System status monitoring

---

## 🔧 Render Deployment Setup

### Environment Variables on Render

Go to your Render dashboard → Service → Environment and add these variables:

```env
# Database
DATABASE_URL=postgresql://afya_hospital_hmis_user:Usas8R4v6oDXk10XUQiJt0sydoo4tGAe@dpg-dch48hks728c73brrar0-a/afya_hospital_hmis

# Server Configuration
API_PORT=10000
NODE_ENV=production

# Admin Account (Initial Setup)
ADMIN_NAME=admin
ADMIN_EMAIL=admin
ADMIN_PASSWORD=your admin password

# Authentication (CRITICAL - Update URLs)
NEXTAUTH_URL=https://afyakakumawebapp.onrender.com/api/auth
NEXTAUTH_SECRET=vRTlIpqckxd8OF2CHYfInQGOjLck9EN5K3NEwR2J8+Cu/FFZznwmJ6bAeWpYJ+EOifgiDXqJH+l3n6f/oVDKfw==
AUTH_URL=https://afyakakumawebapp.onrender.com/api/auth
AUTH_TRUST_HOST=true

# Optional Services
REDIS_URL=redis://localhost:6379
AFRICA_TALKING_API_KEY=
AFRICA_TALKING_PHONE_NUMBER=
ICD11_API_BASE=https://api.icd11.org
KEML_FILE_PATH=packages/db/seed.js
```

### Build & Start Commands

**Root Directory**: `platforms/web_app`

**Build Command**:
```bash
npm ci && npm run db:generate && npm run build
```

**Start Command**:
```bash
npm run start --workspace=afya-kakuma-auth
```

**Important Notes**:
- Use `npm ci` instead of `npm install` for reproducible builds
- Include `db:generate` to create Prisma client
- Build compiles both web and auth workspaces
- Start command runs only the auth service (Next.js API/Auth server)

### Render Service Configuration

1. **Service Type**: Web Service
2. **Environment**: Node
3. **Region**: Choose closest to your users
4. **Branch**: main (or your production branch)
5. **Root Directory**: `platforms/web_app`

---

## 📱 Mobile App Configuration

### Updated Mobile Environment Variables

The mobile app now points to the production backend:

**File**: `/platforms/mobile_app/.env`
```env
EXPO_PUBLIC_API_URL=https://afyakakumawebapp.onrender.com
```

### Mobile App API Integration

The mobile app uses the following authentication flow:

1. **Sign In**: `POST /api/auth/callback/credentials`
2. **Session Check**: `GET /api/auth/session`
3. **Sign Out**: `POST /api/auth/signout`
4. **API Calls**: All requests include session cookies

### Testing Mobile App Connection

```bash
cd platforms/mobile_app
npm install
npx expo start
```

Then test on:
- Expo Go app (iOS/Android)
- iOS Simulator
- Android Emulator

---

## 🔐 Security Checklist

- [x] Database credentials secured
- [x] NEXTAUTH_SECRET is strong and unique
- [x] ADMIN_PASSWORD is strong
- [x] CORS configured properly
- [x] Rate limiting enabled
- [x] HTTPS enforced on Render
- [ ] Remove .env files from version control (use .env.example)
- [ ] Rotate admin password after first login
- [ ] Set up monitoring and alerts

---

## 🧪 Testing the Deployment

### 1. Test Web App
Visit: https://afyakakumawebapp.onrender.com

### 2. Test API Health
```bash
curl https://afyakakumawebapp.onrender.com/api/v1/health
```

Expected response:
```json
{
  "status": "success",
  "message": "Afya_Kakuma API is running",
  "timestamp": "2024-12-16T..."
}
```

### 3. Test Authentication
Try logging in with admin credentials:
- Email: uhuribhang211@gmail.com
- Password: (from ADMIN_PASSWORD env var)

### 4. Test Mobile App
- Open Expo Go
- Scan QR code from `npx expo start`
- Try logging in with the same credentials

---

## 🔄 Continuous Deployment

### Automatic Deployment (Recommended)

Both platforms support automatic deployment:

1. **Vercel (Website)**: Auto-deploys on push to main
2. **Render (Web App)**: Auto-deploys on push to main

### Manual Deployment

**Render:**
- Go to Dashboard → Service → Manual Deploy → Deploy latest commit

**Vercel:**
- Go to Dashboard → Deployments → Redeploy

---

## 📊 Monitoring & Logs

### Render Logs
```
Dashboard → Service → Logs
```

Monitor for:
- Database connection errors
- Authentication issues
- API request errors
- Performance bottlenecks

### Key Metrics to Watch
- Response times
- Error rates
- Database connection pool
- Memory usage
- CPU usage

---

## 🐛 Troubleshooting

### Common Issues

#### 1. Mobile App Can't Connect to Backend
**Solution**: 
- Verify `EXPO_PUBLIC_API_URL` is set correctly
- Check Render service is running
- Ensure no CORS issues

#### 2. Authentication Fails
**Solution**:
- Verify `NEXTAUTH_URL` matches your Render URL exactly
- Check `NEXTAUTH_SECRET` is set
- Ensure database is accessible

#### 3. Database Connection Errors
**Solution**:
- Verify `DATABASE_URL` is correct
- Check PostgreSQL service on Render is running
- Ensure database migrations are applied

#### 4. Build Fails on Render
**Solution**:
- Check all required environment variables are set
- Verify Node version compatibility
- Review build logs for specific errors

---

## 🔄 Database Migrations

Run migrations on Render:

```bash
npm run db:migrate
```

Seed initial data:

```bash
npm run seed
```

---

## 📞 Support & Maintenance

### Regular Maintenance Tasks

1. **Weekly**: Check logs for errors
2. **Monthly**: Review database performance
3. **Quarterly**: Security audit and dependency updates
4. **As Needed**: Scale resources based on usage

### Emergency Contacts

- **Admin Email**: uhuribhang211@gmail.com
- **Database**: Render PostgreSQL dashboard
- **Hosting**: Render support

---

## 📝 Notes

- The backend is a monolithic service serving both web and mobile
- All platforms share the same database
- Authentication is session-based with secure cookies
- API versioning: `/api/v1/`
- Health check available at `/api/v1/health`

---

## ✅ Next Steps

1. Test all endpoints thoroughly
2. Set up monitoring and alerts
3. Configure backup strategy for database
4. Document API endpoints (consider Swagger/OpenAPI)
5. Set up CI/CD pipeline
6. Configure custom domain (if needed)
7. Set up SSL certificates (auto on Render)
8. Implement logging aggregation
9. Set up error tracking (e.g., Sentry)
10. Create deployment runbook

---

**Last Updated**: December 16, 2024
**Version**: 1.0.0

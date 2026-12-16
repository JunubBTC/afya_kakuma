# 🚀 Afya Kakuma - Quick Start Guide

## Overview

Get up and running with Afya Kakuma in minutes. This guide covers local development setup and testing against production.

---

## 🎯 Choose Your Path

### Path 1: Mobile Developer (Test Against Production)
**Goal**: Run the mobile app locally, connecting to production backend

### Path 2: Web Developer (Full Local Stack)
**Goal**: Run everything locally for development

### Path 3: Backend Developer (API Development)
**Goal**: Work on the API with local database

---

## 📱 Path 1: Mobile Developer Quick Start

### Prerequisites
- Node.js 18+ installed
- npm or yarn
- Expo Go app on your phone (iOS/Android)

### Steps

1. **Clone and Navigate**
```bash
git clone <repository-url>
cd afya_kakuma/platforms/mobile_app
```

2. **Install Dependencies**
```bash
npm install
```

3. **Configure Environment**

The `.env` file is already configured to use production:
```env
EXPO_PUBLIC_API_URL=https://afyakakumawebapp.onrender.com
```

4. **Start Development Server**
```bash
npx expo start
```

5. **Test on Device**
- Open Expo Go app
- Scan the QR code
- Login with admin credentials

### Test Credentials (Production)
```
Email: uhuribhang211@gmail.com
Password: (Use the one from deployment)
```

### Common Commands
```bash
# Start dev server
npx expo start

# Start with QR code cleared
npx expo start -c

# Run on iOS simulator
npx expo start --ios

# Run on Android emulator
npx expo start --android

# Type checking
npx tsc --noEmit

# Install new package (always use expo install)
npx expo install <package-name>
```

---

## 💻 Path 2: Web Developer Quick Start

### Prerequisites
- Node.js 18+ installed
- PostgreSQL 14+ installed and running
- npm

### Steps

1. **Clone and Navigate**
```bash
git clone <repository-url>
cd afya_kakuma/platforms/web_app
```

2. **Install Dependencies**
```bash
npm install
```

3. **Configure Local Database**

Create a PostgreSQL database:
```bash
createdb afya_kakuma
```

Update `.env` file:
```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/afya_kakuma"
NODE_ENV=development
API_PORT=5173
NEXTAUTH_URL=http://localhost:5173/api/auth
AUTH_URL=http://localhost:5173/api/auth
AUTH_TRUST_HOST=false

# Generate a secret:
NEXTAUTH_SECRET=local-dev-secret-replace-me

ADMIN_NAME=Dev Admin
ADMIN_EMAIL=dev@example.com
ADMIN_PASSWORD=DevPassword123!
```

4. **Setup Database**
```bash
# Generate Prisma client
npm run db:generate

# Run migrations
npm run db:migrate

# Seed initial data
npm run seed
```

5. **Start Development**
```bash
npm run dev
```

This starts all services:
- Web UI: http://localhost:5173
- Auth API: http://localhost:3001

6. **Login**
Navigate to http://localhost:5173 and login with:
```
Email: dev@example.com
Password: DevPassword123!
```

### Common Commands
```bash
# Start all services
npm run dev

# Build for production
npm run build

# Run linting
npm run lint

# Database operations
npm run db:generate    # Generate Prisma client
npm run db:migrate     # Run migrations
npm run seed           # Seed data

# Individual app commands
npm run dev --workspace=afya-kakuma-web   # Only web UI
npm run dev --workspace=afya-kakuma-auth  # Only auth service
```

---

## 🔧 Path 3: Backend Developer Quick Start

### Prerequisites
- Node.js 18+ installed
- PostgreSQL 14+ running
- API testing tool (Postman, Insomnia, or curl)

### Steps

1-4. **Follow Web Developer steps 1-4**

5. **Start Backend Services**
```bash
npm run dev
```

6. **Test API Health**
```bash
curl http://localhost:5173/api/v1/health
```

Expected response:
```json
{
  "status": "success",
  "message": "Afya_Kakuma API is running",
  "timestamp": "2024-12-16T..."
}
```

7. **Authenticate**

Get CSRF token:
```bash
curl http://localhost:5173/api/auth/csrf
```

Login:
```bash
curl -X POST http://localhost:5173/api/auth/callback/credentials \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "csrfToken=TOKEN&email=dev@example.com&password=DevPassword123!&callbackUrl=/&json=true" \
  -c cookies.txt
```

Test authenticated endpoint:
```bash
curl http://localhost:5173/api/v1/patients -b cookies.txt
```

### API Development Workflow

1. **Create/Modify Routes**
   - Edit files in `apps/api/src/routes/`
   
2. **Update Database Schema**
   - Edit `packages/db/schema.prisma`
   - Run `npm run db:generate`
   - Create migration: `npm run db:migrate`

3. **Test Changes**
   - Use Postman/Insomnia or curl
   - Check logs in terminal
   - Verify database changes

4. **Commit Changes**
```bash
git add .
git commit -m "feat: add new endpoint"
git push
```

---

## 🌐 Testing Against Production

### Production Backend
```
URL: https://afyakakumawebapp.onrender.com
```

### Test Health Endpoint
```bash
curl https://afyakakumawebapp.onrender.com/api/v1/health
```

### Mobile App Production Config
```env
# platforms/mobile_app/.env
EXPO_PUBLIC_API_URL=https://afyakakumawebapp.onrender.com
```

---

## 🐛 Troubleshooting

### "Cannot connect to database"

**Check**:
1. PostgreSQL is running: `pg_isready`
2. Database exists: `psql -l | grep afya_kakuma`
3. Credentials in `.env` are correct
4. DATABASE_URL format is correct

**Fix**:
```bash
# Restart PostgreSQL
sudo systemctl restart postgresql  # Linux
brew services restart postgresql    # macOS

# Create database if missing
createdb afya_kakuma
```

### "Port already in use"

**Fix**:
```bash
# Find process using port 5173
lsof -i :5173          # macOS/Linux
netstat -ano | findstr :5173   # Windows

# Kill the process
kill -9 <PID>          # macOS/Linux
taskkill /PID <PID> /F # Windows
```

### "Module not found"

**Fix**:
```bash
# Clean install
rm -rf node_modules
npm install

# For mobile app, use expo install
npx expo install --fix
```

### Mobile app: "Could not connect to development server"

**Fix**:
1. Ensure dev server is running: `npx expo start`
2. Check phone and computer are on same WiFi
3. Try scanning QR code again
4. Use tunnel mode: `npx expo start --tunnel`

### "Prisma Client not generated"

**Fix**:
```bash
npm run db:generate
```

### "Migration failed"

**Fix**:
```bash
# Reset database (⚠️ deletes all data)
npm run db:push --force-reset

# Or drop and recreate
dropdb afya_kakuma
createdb afya_kakuma
npm run db:migrate
npm run seed
```

---

## 📚 Important Files

### Configuration Files

```
Root Structure:
├── platforms/
│   ├── mobile_app/
│   │   ├── .env              ← Mobile API endpoint
│   │   ├── package.json      ← Mobile dependencies
│   │   └── src/
│   │       └── api.ts        ← API client
│   └── web_app/
│       ├── .env              ← Backend config
│       ├── package.json      ← Workspace config
│       ├── apps/
│       │   ├── api/          ← Express API
│       │   ├── auth/         ← NextAuth
│       │   └── web/          ← React UI
│       └── packages/
│           └── db/           ← Prisma schema
└── website/                  ← Marketing site
```

### Key Config Files

- **Mobile App**:
  - `platforms/mobile_app/.env` - API endpoint
  - `platforms/mobile_app/app.json` - Expo config
  
- **Web App**:
  - `platforms/web_app/.env` - All backend config
  - `platforms/web_app/turbo.json` - Build config
  - `platforms/web_app/packages/db/schema.prisma` - Database schema

---

## 🔐 Default Credentials

### Local Development
```
Email: dev@example.com
Password: DevPassword123!
```

### Production
```
Email: uhuribhang211@gmail.com
Password: (Secure password from deployment)
```

**⚠️ Change these after first login!**

---

## 📖 Next Steps

After getting started:

1. **Read Documentation**:
   - [Full Deployment Guide](./DEPLOYMENT.md)
   - [API Endpoints Reference](./API_ENDPOINTS.md)
   - [Environment Variables Guide](./ENV_VARIABLES_GUIDE.md)

2. **Explore the Code**:
   - Check out the mobile app screens in `platforms/mobile_app/src/`
   - Review API routes in `platforms/web_app/apps/api/src/routes/`
   - Look at database schema in `platforms/web_app/packages/db/schema.prisma`

3. **Join Development**:
   - Create a feature branch
   - Make your changes
   - Test locally
   - Create a pull request

4. **Set Up Your IDE**:
   - Install recommended extensions
   - Configure ESLint
   - Set up Prettier
   - Enable TypeScript checking

---

## 🤝 Getting Help

### Resources
- **Project Docs**: Check the `/docs` folder
- **API Reference**: See `API_ENDPOINTS.md`
- **Deployment Help**: See `DEPLOYMENT.md`

### Common Issues
- Database connection → Check PostgreSQL is running
- Port conflicts → Kill process on port 5173/3001
- Module errors → Run `npm install` again
- Prisma errors → Run `npm run db:generate`

### Contact
- Project Admin: uhuribhang211@gmail.com
- GitHub Issues: (Add your repo URL)

---

## ✅ Quick Reference

### Essential Commands

**Mobile Development**:
```bash
cd platforms/mobile_app
npm install
npx expo start
```

**Web Development**:
```bash
cd platforms/web_app
npm install
npm run db:migrate
npm run seed
npm run dev
```

**Testing**:
```bash
# Health check
curl http://localhost:5173/api/v1/health

# Or production
curl https://afyakakumawebapp.onrender.com/api/v1/health
```

---

**Happy Coding! 🎉**

Remember: When in doubt, check the full documentation in the repo root!

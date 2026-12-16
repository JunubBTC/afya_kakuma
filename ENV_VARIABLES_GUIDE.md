# 🔐 Environment Variables Guide - Afya Kakuma

## Overview

This guide explains all environment variables used across the Afya Kakuma project.

---

## 📱 Mobile App Environment Variables

**Location**: `platforms/mobile_app/.env`

### Production Configuration
```env
# Backend API URL
EXPO_PUBLIC_API_URL=https://afyakakumawebapp.onrender.com
```

### Local Development Configuration
```env
# For testing with local backend
EXPO_PUBLIC_API_URL=http://192.168.1.X:5173
# Replace X with your computer's local IP address
```

### How to Find Your Local IP:
- **Windows**: `ipconfig` (look for IPv4 Address)
- **macOS/Linux**: `ifconfig` or `ip addr` (look for inet address)

---

## 💻 Web App Environment Variables

**Location**: `platforms/web_app/.env`

### Complete Production Configuration

```env
# ============================================
# DATABASE CONFIGURATION
# ============================================
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DATABASE"
# Example for Render PostgreSQL:
# postgresql://afya_hospital_hmis_user:PASSWORD@dpg-xxxxx-a/afya_hospital_hmis

# ============================================
# SERVER CONFIGURATION
# ============================================
API_PORT=2010
# Render uses PORT environment variable automatically
# This is a fallback

NODE_ENV=production
# Options: development | production | test

# ============================================
# AUTHENTICATION CONFIGURATION
# ============================================

# NextAuth URL - MUST match your deployed URL
NEXTAUTH_URL=https://afyakakumawebapp.onrender.com/api/auth
# Format: https://YOUR-RENDER-APP.onrender.com/api/auth

# NextAuth Secret - Random string for encryption
NEXTAUTH_SECRET=YOUR_RANDOM_SECRET_HERE
# Generate with: openssl rand -base64 64

# Auth.js compatibility
AUTH_URL=https://afyakakumawebapp.onrender.com/api/auth
# Should match NEXTAUTH_URL

AUTH_TRUST_HOST=true
# Required for proxy/load balancer setups

# ============================================
# ADMIN ACCOUNT (Initial Bootstrap)
# ============================================
ADMIN_NAME=Facility Administrator
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=CHANGE_THIS_SECURE_PASSWORD
# ⚠️ Use a strong password with:
#    - At least 12 characters
#    - Uppercase and lowercase letters
#    - Numbers and special characters

# ============================================
# REDIS CONFIGURATION (Optional)
# ============================================
REDIS_URL=redis://localhost:6379
# For BullMQ job queues
# If using Render Redis, format:
# rediss://red-xxxxx:PASSWORD@HOST:6379

# ============================================
# EXTERNAL SERVICES (Optional)
# ============================================

# Africa's Talking SMS Service
AFRICA_TALKING_API_KEY=
AFRICA_TALKING_USERNAME=
AFRICA_TALKING_PHONE_NUMBER=

# ICD-11 API for diagnosis codes
ICD11_API_BASE=https://api.icd11.org
ICD11_CLIENT_ID=
ICD11_CLIENT_SECRET=

# ============================================
# DATA PATHS
# ============================================
KEML_FILE_PATH=packages/db/seed.js
# Kenya Essential Medicines List data location
```

---

## 🔧 Variable Details & Usage

### DATABASE_URL

**Purpose**: PostgreSQL database connection string

**Format**:
```
postgresql://USERNAME:PASSWORD@HOST:PORT/DATABASE
```

**Where to get it**:
- Render Dashboard → PostgreSQL Service → Connection → External Database URL
- Copy the entire string including password

**Security**:
- ⚠️ Never commit this to git
- Keep in .env file only
- Different for each environment (dev/prod)

---

### API_PORT / PORT

**Purpose**: Which port the server listens on

**Values**:
- **Local Development**: `3001` or `5173`
- **Render Production**: `10000` (but Render sets PORT automatically)

**Note**: Render provides a `PORT` environment variable which the app should use. API_PORT is a fallback.

---

### NODE_ENV

**Purpose**: Determines runtime behavior and optimizations

**Values**:
- `development` - Local development with verbose logging
- `production` - Optimized for performance, minimal logging
- `test` - For running tests

**Effects**:
- Logging verbosity
- Error detail in responses
- Performance optimizations
- Security strictness

---

### NEXTAUTH_URL / AUTH_URL

**Purpose**: Base URL for authentication callbacks

**Critical**: Must match your actual deployed URL exactly, including protocol (https)

**Format**:
```
https://YOUR-DOMAIN.com/api/auth
```

**Examples**:
- Production: `https://afyakakumawebapp.onrender.com/api/auth`
- Local: `http://localhost:5173/api/auth`

**Common Issues**:
- ❌ Using http instead of https in production
- ❌ Trailing slash: `/api/auth/` (should be `/api/auth`)
- ❌ Wrong domain name
- ❌ Forgetting `/api/auth` path

---

### NEXTAUTH_SECRET / AUTH_SECRET

**Purpose**: Encrypts session tokens and signs cookies

**Requirements**:
- Minimum 32 characters
- Cryptographically random
- Never reuse across projects
- Different for dev/prod

**How to Generate**:

**Option 1 - OpenSSL (Recommended)**:
```bash
openssl rand -base64 64
```

**Option 2 - Node.js**:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('base64'))"
```

**Option 3 - Online**:
- Visit: https://generate-secret.vercel.app/32

**Security**:
- ⚠️ Changing this will invalidate all sessions
- ⚠️ Never commit to git
- ⚠️ Store securely in Render environment variables

---

### AUTH_TRUST_HOST

**Purpose**: Allows NextAuth to trust the host header

**When to use**: 
- Behind a proxy (like Render)
- Using load balancers
- In production environments

**Values**:
- `true` - Trust the host (use in production)
- `false` - Don't trust (use in development)

---

### ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_NAME

**Purpose**: Creates the first admin account on initial deployment

**When used**:
- First time database is seeded
- When running seed scripts
- Bootstrap process

**Security Best Practices**:
1. Use a strong, unique password
2. Change immediately after first login
3. Never use default passwords in production
4. Consider using a password manager

**Password Requirements**:
- Minimum 12 characters
- Mix of uppercase, lowercase, numbers, special chars
- Not a dictionary word
- Not previously used

**Example Strong Password**:
```
Sky5C1@EendO5M633A6m4Tq$RkD
```

---

### REDIS_URL

**Purpose**: Connection string for Redis (caching & job queues)

**Format**:
```
redis://host:port
rediss://host:port  # SSL/TLS
```

**When needed**:
- Using BullMQ for background jobs
- Implementing caching
- Session storage (optional)

**Render Redis Format**:
```
rediss://red-xxxxx:PASSWORD@HOST:6379
```

**Optional**: Can run without Redis, but loses:
- Background job processing
- Distributed caching
- Rate limiting across instances

---

### AFRICA_TALKING_* Variables

**Purpose**: SMS notifications for patients

**Variables**:
- `AFRICA_TALKING_API_KEY` - Your API key
- `AFRICA_TALKING_USERNAME` - Your account username
- `AFRICA_TALKING_PHONE_NUMBER` - Sender ID

**Where to get**:
1. Sign up at: https://africastalking.com
2. Dashboard → API Key
3. Dashboard → Sender IDs

**Optional**: System works without SMS, just won't send notifications

---

### ICD11_API_BASE

**Purpose**: WHO ICD-11 diagnosis code lookups

**Default**: `https://api.icd11.org`

**Optional Credentials**:
- `ICD11_CLIENT_ID` - For authenticated access
- `ICD11_CLIENT_SECRET` - For authenticated access

**When needed**:
- Looking up diagnosis codes
- Standardizing medical terminology
- Clinical decision support

---

## 🌍 Environment-Specific Configurations

### Local Development Setup

```env
# platforms/web_app/.env
DATABASE_URL="postgresql://postgres:password@localhost:5432/afya_kakuma"
API_PORT=5173
NODE_ENV=development
NEXTAUTH_URL=http://localhost:5173/api/auth
NEXTAUTH_SECRET=local-dev-secret-change-in-production
AUTH_URL=http://localhost:5173/api/auth
AUTH_TRUST_HOST=false
ADMIN_NAME=Dev Admin
ADMIN_EMAIL=dev@example.com
ADMIN_PASSWORD=DevPassword123!
REDIS_URL=redis://localhost:6379
```

```env
# platforms/mobile_app/.env
EXPO_PUBLIC_API_URL=http://192.168.1.100:5173
```

---

### Production (Render) Setup

```env
# platforms/web_app/.env.production
DATABASE_URL="postgresql://afya_hospital_hmis_user:PASSWORD@dpg-xxxxx-a/afya_hospital_hmis"
API_PORT=10000
NODE_ENV=production
NEXTAUTH_URL=https://afyakakumawebapp.onrender.com/api/auth
NEXTAUTH_SECRET=VERY_LONG_RANDOM_STRING_HERE
AUTH_URL=https://afyakakumawebapp.onrender.com/api/auth
AUTH_TRUST_HOST=true
ADMIN_NAME=Facility Administrator
ADMIN_EMAIL=admin@afyakakuma.org
ADMIN_PASSWORD=VERY_STRONG_PASSWORD_HERE
REDIS_URL=rediss://red-xxxxx:PASSWORD@HOST:6379
```

```env
# platforms/mobile_app/.env
EXPO_PUBLIC_API_URL=https://afyakakumawebapp.onrender.com
```

---

## 🔒 Security Checklist

### Before Deploying to Production:

- [ ] All secrets are unique and randomly generated
- [ ] No default or example values used
- [ ] `.env` files are in `.gitignore`
- [ ] Only `.env.example` files are committed (with placeholders)
- [ ] Admin password is strong (12+ chars, mixed case, numbers, symbols)
- [ ] NEXTAUTH_SECRET is cryptographically random (64+ bytes)
- [ ] DATABASE_URL contains actual credentials, not placeholders
- [ ] All URLs use HTTPS in production
- [ ] No sensitive data in logs or error messages
- [ ] Environment variables set in Render dashboard (not in code)

### Regular Maintenance:

- [ ] Rotate admin password every 90 days
- [ ] Regenerate NEXTAUTH_SECRET if compromised
- [ ] Review and remove unused variables
- [ ] Update external service credentials as needed
- [ ] Audit access to environment variables

---

## 🐛 Troubleshooting

### "Cannot connect to database"
**Check**:
- DATABASE_URL format is correct
- PostgreSQL service is running
- Credentials are valid
- Network allows connection

### "NextAuth: Invalid NEXTAUTH_URL"
**Check**:
- URL matches your deployed domain exactly
- Includes protocol (https://)
- Ends with `/api/auth`
- No trailing slash

### "Session invalid or expired"
**Check**:
- NEXTAUTH_SECRET hasn't changed
- Cookies are being sent/received
- AUTH_TRUST_HOST is true in production
- Time sync between client and server

### Mobile app: "Could not reach the facility server"
**Check**:
- EXPO_PUBLIC_API_URL is set correctly
- Backend server is running
- No typos in URL
- Using correct protocol (http vs https)

---

## 📋 Quick Copy Templates

### For Render Environment Variables Dashboard:

```
DATABASE_URL=postgresql://...
NODE_ENV=production
API_PORT=10000
NEXTAUTH_URL=https://afyakakumawebapp.onrender.com/api/auth
NEXTAUTH_SECRET=...
AUTH_URL=https://afyakakumawebapp.onrender.com/api/auth
AUTH_TRUST_HOST=true
ADMIN_NAME=Facility Administrator
ADMIN_EMAIL=your-email@example.com
ADMIN_PASSWORD=...
```

---

## 🔗 Related Documentation

- [Deployment Guide](./DEPLOYMENT.md)
- [API Endpoints](./API_ENDPOINTS.md)
- [Setup Checklist](./RENDER_SETUP_CHECKLIST.md)
- [Render Docs](https://render.com/docs)

---

**Last Updated**: December 16, 2024
**Maintained By**: Afya Kakuma Development Team

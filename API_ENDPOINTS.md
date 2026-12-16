# Afya Kakuma API Endpoints Reference

## 🌐 Base URLs

| Environment | URL |
|-------------|-----|
| **Production** | `https://afyakakumawebapp.onrender.com` |
| **Development** | `http://localhost:5173` |

---

## 🔐 Authentication Endpoints

### 1. Get CSRF Token
```http
GET /api/auth/csrf
```
**Response:**
```json
{
  "csrfToken": "string"
}
```

### 2. Sign In
```http
POST /api/auth/callback/credentials
Content-Type: application/x-www-form-urlencoded
```
**Body:**
```
csrfToken=<token>&email=<email>&password=<password>&callbackUrl=/&json=true
```

### 3. Get Session
```http
GET /api/auth/session
```
**Response:**
```json
{
  "user": {
    "id": "string",
    "name": "string",
    "email": "string",
    "role": "string",
    "department": "string"
  }
}
```

### 4. Sign Out
```http
POST /api/auth/signout
Content-Type: application/x-www-form-urlencoded
```
**Body:**
```
csrfToken=<token>&callbackUrl=/&json=true
```

---

## 🏥 API v1 Endpoints

### Health Check
```http
GET /api/v1/health
```
**Response:**
```json
{
  "status": "success",
  "message": "Afya_Kakuma API is running",
  "timestamp": "2024-12-16T..."
}
```

---

## 👥 Patient Management

### Base Path: `/api/v1/patients`

```http
GET    /api/v1/patients           # List all patients
POST   /api/v1/patients           # Create new patient
GET    /api/v1/patients/:id       # Get patient details
PATCH  /api/v1/patients/:id       # Update patient
DELETE /api/v1/patients/:id       # Delete patient
```

**Patient Object:**
```json
{
  "id": "string",
  "uniqueHealthId": "string",
  "firstName": "string",
  "lastName": "string",
  "sex": "Male|Female|Other",
  "age": "number",
  "dateOfBirth": "ISO8601 date"
}
```

---

## 🩺 Clinical Encounters

### Base Path: `/api/v1/encounters`

```http
GET    /api/v1/encounters         # List encounters
POST   /api/v1/encounters         # Create encounter
GET    /api/v1/encounters/:id     # Get encounter
PATCH  /api/v1/encounters/:id     # Update encounter
DELETE /api/v1/encounters/:id     # Delete encounter
```

**Encounter Object:**
```json
{
  "id": "string",
  "patientId": "string",
  "symptoms": ["string"],
  "symptomNotes": "string",
  "diagnosis": "string",
  "labOrders": [],
  "prescriptions": []
}
```

---

## 💊 Pharmacy

### Base Path: `/api/v1/pharmacy`

```http
GET    /api/v1/pharmacy/prescriptions       # List prescriptions
POST   /api/v1/pharmacy/prescriptions       # Create prescription
GET    /api/v1/pharmacy/prescriptions/:id   # Get prescription
PATCH  /api/v1/pharmacy/prescriptions/:id   # Update prescription
DELETE /api/v1/pharmacy/prescriptions/:id   # Delete prescription
GET    /api/v1/pharmacy/inventory           # View inventory
POST   /api/v1/pharmacy/dispense            # Dispense medication
```

**Prescription Object:**
```json
{
  "id": "string",
  "drugName": "string",
  "dosage": "string",
  "frequency": "string",
  "route": "Oral|Injectable|Topical|...",
  "duration": "string",
  "quantity": "number",
  "instructions": "string",
  "unitPrice": "number"
}
```

---

## 🔬 Laboratory

### Base Path: `/api/v1/lab`

```http
GET    /api/v1/lab/orders          # List lab orders
POST   /api/v1/lab/orders          # Create lab order
GET    /api/v1/lab/orders/:id      # Get lab order
PATCH  /api/v1/lab/orders/:id      # Update lab order (results)
DELETE /api/v1/lab/orders/:id      # Delete lab order
GET    /api/v1/lab/tests            # Available tests
```

**Lab Order Object:**
```json
{
  "id": "string",
  "testName": "string",
  "testType": "Blood|Urine|Stool|...",
  "priority": "Routine|Urgent|Emergency",
  "status": "Pending|InProgress|Completed",
  "resultValue": "string",
  "isCriticalValue": "boolean",
  "orderDateTime": "ISO8601",
  "unitPrice": "number"
}
```

---

## 🥗 Nutrition

### Base Path: `/api/v1/nutrition`

```http
GET    /api/v1/nutrition/assessments        # List assessments
POST   /api/v1/nutrition/assessments        # Create assessment
GET    /api/v1/nutrition/assessments/:id    # Get assessment
PATCH  /api/v1/nutrition/assessments/:id    # Update assessment
POST   /api/v1/nutrition/plans              # Create nutrition plan
```

---

## 🧠 Mental Health & Psychosocial Support (MHPSS)

### Base Path: `/api/v1/mhpss`

```http
GET    /api/v1/mhpss/sessions       # List sessions
POST   /api/v1/mhpss/sessions       # Create session
GET    /api/v1/mhpss/sessions/:id   # Get session
PATCH  /api/v1/mhpss/sessions/:id   # Update session
GET    /api/v1/mhpss/assessments    # List assessments
```

---

## 💰 Billing

### Base Path: `/api/v1/billing`

```http
GET    /api/v1/billing/items          # List billing items
POST   /api/v1/billing/items          # Create billing item
GET    /api/v1/billing/items/:id      # Get billing item
PATCH  /api/v1/billing/items/:id      # Update billing item
POST   /api/v1/billing/invoices       # Generate invoice
GET    /api/v1/billing/invoices/:id   # Get invoice
POST   /api/v1/billing/payments       # Record payment
```

**Billing Item Object:**
```json
{
  "id": "string",
  "category": "Medicine|Laboratory|Consultation|...",
  "itemName": "string",
  "quantity": "number",
  "unitPrice": "number",
  "total": "number",
  "status": "Pending|Paid|Cancelled",
  "patientName": "string",
  "uniqueHealthId": "string"
}
```

---

## 🔄 Referrals

### Base Path: `/api/v1/referrals`

```http
GET    /api/v1/referrals           # List referrals
POST   /api/v1/referrals           # Create referral
GET    /api/v1/referrals/:id       # Get referral
PATCH  /api/v1/referrals/:id       # Update referral
DELETE /api/v1/referrals/:id       # Cancel referral
```

---

## 🔧 Common Request Headers

```http
Accept: application/json
Content-Type: application/json
Cookie: <session-cookie>
```

### For Form-Based Auth:
```http
Content-Type: application/x-www-form-urlencoded
```

---

## 📝 Common Response Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 429 | Too Many Requests (Rate Limited) |
| 500 | Internal Server Error |

---

## 🔐 Authentication Flow

### For Web App:
1. GET `/api/auth/csrf` → Get CSRF token
2. POST `/api/auth/callback/credentials` → Sign in with credentials
3. GET `/api/auth/session` → Verify session
4. Make authenticated API calls with session cookie

### For Mobile App:
1. Same flow as web, but cookies stored in `expo-secure-store`
2. All requests automatically include stored cookies
3. Session persists across app restarts

---

## 📊 Rate Limiting

- **Limit**: 100 requests per minute per IP
- **Window**: 60 seconds
- **Exceeding limit**: Returns 429 with message

---

## 🧪 Testing Examples

### cURL Examples

**Health Check:**
```bash
curl https://afyakakumawebapp.onrender.com/api/v1/health
```

**Get CSRF Token:**
```bash
curl https://afyakakumawebapp.onrender.com/api/auth/csrf \
  -H "Accept: application/json"
```

**Sign In:**
```bash
curl -X POST https://afyakakumawebapp.onrender.com/api/auth/callback/credentials \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "csrfToken=TOKEN&email=EMAIL&password=PASSWORD&callbackUrl=/&json=true" \
  -c cookies.txt
```

**Get Session:**
```bash
curl https://afyakakumawebapp.onrender.com/api/auth/session \
  -b cookies.txt
```

---

## 🔗 Mobile App Integration

The mobile app (`platforms/mobile_app/src/api.ts`) provides wrapper functions:

```typescript
import { signIn, getSession, apiGet, apiPost } from './api';

// Sign in
const user = await signIn(email, password);

// Check session
const user = await getSession();

// API calls
const patients = await apiGet('/api/v1/patients');
const newPatient = await apiPost('/api/v1/patients', patientData);
```

---

## 📚 Additional Resources

- [Full Deployment Guide](./DEPLOYMENT.md)
- [Database Schema](./platforms/web_app/packages/db/schema.prisma)
- [Web App Source](./platforms/web_app)
- [Mobile App Source](./platforms/mobile_app)

---

**Last Updated**: December 16, 2024
**API Version**: v1

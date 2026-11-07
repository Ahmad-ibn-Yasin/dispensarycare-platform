# DispensaryCare — REST API Documentation

## 1. Overview & Authentication

DispensaryCare provides a unified RESTful API for both web and mobile clients.

- **Base URL:** `http://127.0.0.1:8000/api`
- **Interactive Swagger Documentation:** `http://127.0.0.1:8000/api/docs/`
- **OpenAPI Schema:** `http://127.0.0.1:8000/api/schema/`
- **Authentication Method:** JSON Web Tokens (JWT) via SimpleJWT.

### Authentication Header
Every protected endpoint requires the `Authorization` header:
```http
Authorization: Bearer <your_access_token>
```

---

## 2. API Endpoints Catalog

### 2.1 System & Health

#### `GET /api/health/`
Checks backend service availability and database connectivity.
- **Access:** Public (No authentication required)
- **Response `200 OK`:**
```json
{
  "status": "online",
  "service": "DispensaryCare API",
  "version": "1.0.0",
  "database": "ok",
  "database_engine": "django.db.backends.sqlite3",
  "tagline": "Your Medicine, Your Pharmacy, One Platform."
}
```

---

### 2.2 Authentication & User Profiles (`/api/auth/`)

#### `POST /api/auth/register/`
Registers a new customer or pharmacy owner.
- **Access:** Public
- **Request Body:**
```json
{
  "username": "ali_owner",
  "email": "ali@example.com",
  "password": "SecurePassword123!",
  "role": "PHARMACY_OWNER",
  "phone_number": "+923001234567"
}
```

#### `POST /api/auth/login/`
Authenticates credentials and returns JWT access and refresh tokens.
- **Access:** Public
- **Request Body:**
```json
{
  "username": "ali_owner",
  "password": "SecurePassword123!"
}
```
- **Response `200 OK`:**
```json
{
  "access": "eyJhbGciOiJIUzI1Ni...",
  "refresh": "eyJhbGciOiJIUzI1Ni...",
  "user": {
    "id": 1,
    "username": "ali_owner",
    "email": "ali@example.com",
    "role": "PHARMACY_OWNER"
  }
}
```

#### `POST /api/auth/token/refresh/`
Renews an expired access token using the refresh token.

---

### 2.3 Pharmacy Management (`/api/pharmacies/`)

#### `POST /api/pharmacies/register/`
Registers a new pharmacy with drug licensing and location.
- **Access:** Authenticated (`PHARMACY_OWNER`)
- **Request Body:**
```json
{
  "name": "Al-Shifa Pharmacy",
  "license_number": "DL-MIANWALI-2026-881",
  "phone_number": "+923009876543",
  "address": "Main Bazar, Near DHQ Hospital",
  "city": "Mianwali",
  "latitude": 32.5854,
  "longitude": 71.5436,
  "opening_time": "08:00:00",
  "closing_time": "23:00:00"
}
```

#### `GET /api/pharmacies/nearby/?lat={lat}&lng={lng}&radius={km}`
Finds verified, active pharmacies within the specified radius.
- **Access:** Public

#### `PATCH /api/pharmacies/{id}/verify/`
Super Admin verification to approve or reject a pharmacy.
- **Access:** Restricted (`SUPERADMIN`)

---

### 2.4 Inventory & Batches (`/api/inventory/`)

#### `GET /api/inventory/medicines/`
Lists medicines for the authenticated pharmacy (PMS) or all active medicines (Marketplace).
- **Access:** Authenticated / Filtered

#### `POST /api/inventory/medicines/`
Creates a new medicine SKU.
- **Access:** `PHARMACY_OWNER` or authorized `PHARMACY_EMPLOYEE`
- **Request Body:**
```json
{
  "name": "Panadol Extra",
  "generic_name": "Paracetamol + Caffeine",
  "brand": "GSK",
  "strength": "500mg / 65mg",
  "form": "Tablet",
  "min_stock_alert": 20
}
```

#### `POST /api/inventory/batches/`
Adds a new physical batch with expiry date and stock counts.
- **Request Body:**
```json
{
  "medicine": 1,
  "batch_number": "BN-2026A",
  "expiry_date": "2027-12-31",
  "purchase_price": "8.50",
  "selling_price": "12.00",
  "total_stock": 500,
  "available_stock": 500
}
```

#### `GET /api/inventory/alerts/low-stock/`
Retrieves medicines where available stock is below `min_stock_alert`.

#### `GET /api/inventory/alerts/expiring/?days=90`
Retrieves batches expiring within the specified number of days.

---

### 2.5 Counter Sales & POS (`/api/sales/`)

#### `POST /api/sales/`
Records a walk-in counter sale, decrements available stock, and generates an invoice.
- **Access:** `PHARMACY_OWNER` or `PHARMACY_EMPLOYEE`
- **Request Body:**
```json
{
  "customer_name": "Walk-in Patient",
  "discount_amount": "5.00",
  "items": [
    {
      "batch": 1,
      "quantity": 2,
      "unit_price": "12.00"
    }
  ]
}
```

---

### 2.6 Marketplace Orders (`/api/orders/`)

#### `POST /api/orders/`
Places a new customer order for pickup or delivery.
- **Access:** Authenticated (`CUSTOMER`)
- **Request Body:**
```json
{
  "pharmacy": 1,
  "fulfillment_type": "HOME_DELIVERY",
  "delivery_address": "House 12, Street 4, Mianwali",
  "contact_phone": "+923001122334",
  "payment_method": "CASH_ON_DELIVERY",
  "items": [
    {
      "batch": 1,
      "quantity": 3
    }
  ]
}
```

#### `POST /api/orders/{id}/accept/`
Pharmacy accepts order; triggers atomic stock reservation (`available -= qty`, `reserved += qty`).
- **Access:** Pharmacy Staff

#### `POST /api/orders/{id}/cancel/`
Cancels order; releases reserved stock (`reserved -= qty`, `available += qty`).

#### `POST /api/orders/{id}/complete/`
Completes order upon customer pickup or delivery handover; converts reserved stock to sold stock (`reserved -= qty`, `sold += qty`).

---

### 2.7 SaaS Subscriptions (`/api/subscriptions/`)

#### `GET /api/subscriptions/plans/`
Lists available subscription plans (e.g. Starter, Pro, Enterprise).

#### `POST /api/subscriptions/subscribe/`
Subscribes a pharmacy to a selected monthly or yearly billing tier.

---

### 2.8 Financial Reports (`/api/reports/`)

#### `GET /api/reports/dashboard/`
Aggregates today's sales, month-to-date sales, purchases, expenses, low-stock count, and expiring batch count.

#### `GET /api/reports/financial/?start_date={YYYY-MM-DD}&end_date={YYYY-MM-DD}`
Calculates Gross Profit (Total Sales - COGS), Total Expenses, and Net Profit.

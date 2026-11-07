# DispensaryCare

> **Tagline:** Your Medicine, Your Pharmacy, One Platform.  
> **Business Model:** Subscription-Based SaaS (B2B) + Multi-Pharmacy Marketplace (B2C)  
> **Academic Project:** Namal University Mianwali • Semester 05 ENT Project  
> **Team Members:** Ali Abbas (06), Muhammad Ahmad (44), Muhammad Ahmad (45), Muhammad Ali (46)

---

## 1. Executive Summary

**DispensaryCare** is a modern, enterprise-grade HealthTech platform designed to solve the two biggest challenges in independent retail pharmacy:

1. **B2B Pharmacy Management System (PMS):** An operational ERP designed for pharmacy owners to eliminate paper registers, track inventory with 4-state concurrency (Total, Available, Reserved, Sold), monitor batch expiry dates, record counter sales (POS), track supplier purchases, and generate real-time financial statements (Profit/Loss, Stock Valuation).
2. **B2C Multi-Pharmacy Marketplace:** An e-commerce and discovery platform allowing patients and customers to discover verified pharmacies near them via OpenStreetMap, search for medicines, compare prices across pharmacies, add to cart, and order for counter pickup or home delivery with cash payments.

---

## 2. System Architecture & Tech Stack

```
┌─────────────────────────────────────────────────────────────┐
│                      Client Tier                            │
│  ┌───────────────────────────────┬───────────────────────┐  │
│  │   Frontend Web Application    │   Mobile Application  │  │
│  │   React 18 + TS + Tailwind    │   React Native (Expo) │  │
│  └───────────────┬───────────────┴───────────┬───────────┘  │
└──────────────────┼───────────────────────────┼──────────────┘
                   │  REST API + SimpleJWT     │
                   ▼                           ▼
┌─────────────────────────────────────────────────────────────┐
│                      Backend Tier                           │
│  ┌───────────────────────────────────────────────────────┐  │
│  │               Django REST Framework Gateway           │  │
│  │  • accounts (RBAC: Admin, Owner, Staff, Customer)     │  │
│  │  • pharmacies (Profiles, GPS coordinates, Licenses)   │  │
│  │  • inventory (Batches, 4-State Stock, Expiry Alerts)  │  │
│  │  • suppliers_purchases (Suppliers, Purchase Orders)   │  │
│  │  • sales (POS Counter Invoicing & Sales Returns)      │  │
│  │  • expenses (Operational Expense Tracking)            │  │
│  │  • orders (Marketplace Order Lifecycle & Reservation) │  │
│  │  • subscriptions (Monthly/Yearly SaaS Billing)        │  │
│  │  • reviews (Verified Customer Ratings)                │  │
│  │  • reports (Profit/Loss & Inventory Valuation)        │  │
│  └───────────────────────────┬───────────────────────────┘  │
└──────────────────────────────┼──────────────────────────────┘
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                      Database Tier                          │
│  PostgreSQL (Production) / SQLite3 (Zero-Config Dev)        │
└─────────────────────────────────────────────────────────────┘
```

| Component | Technology | Rationale |
| :--- | :--- | :--- |
| **Backend** | Python Django 5.1 + Django REST Framework | Mature ORM, built-in security, atomic transactions for stock reservation. |
| **Authentication** | SimpleJWT (JSON Web Tokens) | Stateless, scalable authentication supporting custom role claims and token refresh. |
| **API Docs** | drf-spectacular (OpenAPI 3.0 / Swagger UI) | Auto-generated interactive API documentation at `/api/docs/`. |
| **Frontend Web** | React 19 + TypeScript + Vite + Tailwind CSS v4 | Rapid reactive UI, type-safe API consumption, professional medical styling. |
| **Mobile App** | React Native with Expo & TypeScript | Cross-platform Android support reusing the exact same backend endpoints. |
| **Database** | PostgreSQL / SQLite3 | Full ACID compliance with dual configuration for zero-setup local dev. |
| **Maps & Geo** | OpenStreetMap (Leaflet / Nominatim) | Open, cost-effective geocoding and radius pharmacy discovery. |

---

## 3. Quick Start & Installation

### Prerequisites
- Python 3.11+ (Tested on Python 3.13)
- Node.js 18+ (Tested on Node.js v24 / npm 11)
- Git

### 1. Clone & Configure Environment
```bash
git clone <repo-url>
cd Project
cp .env.example .env
```

### 2. Backend Setup
```bash
# Navigate to backend and create virtual environment
cd backend
python -m venv venv

# Activate virtual environment
# Windows PowerShell:
.\venv\Scripts\Activate.ps1
# Linux/macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run database migrations
python manage.py migrate

# (Optional) Create superuser
python manage.py createsuperuser

# Start Django development server
python manage.py runserver 8000
```
Backend API will be accessible at: `http://127.0.0.1:8000/api/`  
Interactive Swagger Docs: `http://127.0.0.1:8000/api/docs/`  
Healthcheck: `http://127.0.0.1:8000/api/health/`

### 3. Frontend Web Setup
In a new terminal window:
```bash
cd frontend
npm install
npm run dev
```
Frontend Web will run at: `http://localhost:5173/`

### 4. Mobile App Setup (React Native / Expo)
In a third terminal window:
```bash
cd mobile
npm install
npm start
```

---

## 4. Key Platform Roles (RBAC)

1. **Super Admin:** Platform administrator responsible for reviewing and verifying pharmacy drug licenses, managing SaaS subscription tiers, approving platform-wide accounts, and viewing global analytics.
2. **Pharmacy Owner:** Business proprietor managing store inventory, batch expiries, suppliers, purchase invoices, counter sales, employees, expenses, online marketplace orders, and SaaS plan renewals.
3. **Pharmacy Employee:** Delegated pharmacy staff operating counter POS sales, processing stock intakes, and assembling orders without access to sensitive owner financial statements.
4. **Customer:** Patient/consumer locating pharmacies on map, comparing medicine prices, placing orders for pickup or home delivery with cash payments, and rating pharmacies.

---

## 5. Development Roadmap Summary

- **Phase 1: Project Foundation** *(Completed)*: Environment configuration, Django REST setup with 10 modular apps, React + TypeScript + Tailwind frontend, Expo mobile scaffold, healthcheck endpoint, and full documentation.
- **Phase 2: Authentication & RBAC**: Custom User model, JWT auth, role registration, pharmacy licensing verification flow.
- **Phase 3: Pharmacy PMS Core**: Batch-level inventory, 4-state stock concurrency, POS counter billing, suppliers, purchases, and P&L reporting.
- **Phase 4: Online Marketplace**: OpenStreetMap discovery, medicine catalog, price comparison engine.
- **Phase 5: Ordering & Fulfillment**: Cart, atomic stock reservation, checkout, COD/counter pickup.
- **Phase 6: Subscriptions & Admin**: SaaS billing plans, renewal engine, platform analytics dashboard.
- **Phase 7: Mobile App Integration**: React Native customer ordering & pharmacy alert features.
- **Phase 8: Testing & QA**: End-to-end integration tests, security audit, stress testing.

---

## 6. Documentation Directory

- [`PROJECT_OVERVIEW.md`](./PROJECT_OVERVIEW.md) — Comprehensive business model, user journeys, and feature specs.
- [`DATABASE_DESIGN.md`](./DATABASE_DESIGN.md) — Relational schema diagrams, table structures, and constraints.
- [`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md) — Endpoints, request/response formats, and authentication.
- [`DEVELOPMENT_ROADMAP.md`](./DEVELOPMENT_ROADMAP.md) — Step-by-step 8-phase implementation tracker.
- [`TESTING_GUIDE.md`](./TESTING_GUIDE.md) — Test suites, verification scripts, and QA procedures.
- [`CHANGELOG.md`](./CHANGELOG.md) — Version history and progressive phase logs.
- [`.env.example`](./.env.example) — Configurable environment variables template.

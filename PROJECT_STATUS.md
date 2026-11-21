# DispensaryCare — Current Project Status

**Current Milestone:** Customer Verification, Guest Marketplace, Ordering Security & Customer-Focused Homepage (✅ Complete)  
**Overall Progress:** 
- Phase 1: Project Foundation & Architecture (✅ Complete)
- Phase 2: Authentication, Pharmacy Permissions & Proximity Discovery (✅ Complete)
- Customer Verification, Guest Marketplace & Ordering Security (✅ Complete)
- Phase 3: Advanced Pharmacy Management System Deep-Dive (⏳ Next Phase)

**Last Updated:** 2026-11-18  
**Project Lead Team:** Namal University Mianwali • Semester 05 ENT Project  

---

## Architecture Health & Validation
- **Database Engine:** SQLite3 (Local Zero-Config Dev) & PostgreSQL (Production Ready)
- **Automated Tests:** 21/21 Unit & Integration Tests Passing (100% Pass Rate across `accounts`, `inventory`, `orders` testing OTP verification, guest catalog, atomic stock reservation, call outcome confirmation, role permissions, and suspension guards)
- **OpenAPI 3.0 / Swagger UI:** Validated & active at `/api/docs/`
- **Frontend Build Status:** Passing (`tsc -b && vite build` bundled with 0 TypeScript/compilation errors)
- **Local Dev Server:** Active & verified (Frontend on port 5173, Django API on port 8000)
- **Demo Seed Data:** Primed (`python manage.py seed_demo_data`)
- **Cash-Only Model:** Strict counter pickup & home delivery cash-on-handover compliance (Zero 3rd party gateway dependencies)
- **Email Delivery:** Zero-cost Console Email Backend for local development/testing; environment-driven SMTP (`.env.example`) for production.

---

## Latest Completed Milestone: Customer Verification, Guest Marketplace & Ordering Security

### 1. Customer Registration & Verification
- **Form Fields:** Full Name, Email, Phone Number, City, Password, Confirm Password, optional Area.
- **Email OTP Engine (`EmailOTP` & `otp_service.py`):**
  - 6-digit cryptographically secure numeric OTPs.
  - SHA-256 hashed storage (raw OTP never stored or exposed in logs/responses).
  - 5-minute expiry, 60-second resend cooldown timer, and 5 requests per hour rate limit.
  - Development console email logging with instant code output.
- **Google OAuth Integration (`google_auth.py`):**
  - Google tokeninfo token validation via Python `urllib.request`.
  - Automatically activates verified email status without redundant OTPs.
  - Safe account linking for pre-existing verified email accounts.
- **Strict Ordering Guard:** Unverified email accounts are blocked from checkout (`HTTP 403`).

### 2. Public Guest Marketplace
- **Unauthenticated Exploration:** Guests can browse medicines, filter by category, search by trade name, generic formula, and brand without logging in.
- **Multi-Chemist Price Comparison:** `PublicMedicineSerializer` exposes individual chemist prices, batch expiry dates, and real-time stock levels while protecting sensitive wholesale supplier prices.
- **Approved Pharmacy Enforcement:** Only pharmacies with `verification_status='APPROVED'`, `is_active=True`, and `owner.is_suspended=False` are visible.
- **Therapeutic Categories API:** `/api/inventory/categories/` dynamically aggregates category counts.

### 3. Ordering Security & Phone Confirmation Workflow
- **Persistent Guest Cart:** Cart stored in `localStorage` across page refreshes and seamlessly persists when a guest registers or logs in.
- **Compulsory Valid Contact Phone:** Every order requires a confirmed phone number for checkout.
- **Phone Confirmation Lifecycle:**
  - New orders start in `PENDING_PHONE_CONFIRMATION`.
  - Pharmacy staff must call the customer before any stock reservation or fulfillment begins.
  - Terminal records call outcome (`CONFIRMED`, `NO_ANSWER`, `WRONG_NUMBER`, `CUSTOMER_CANCELLED`, `UNABLE_TO_REACH`), attempt counter, and notes.
  - When marked `CONFIRMED`: Backend atomically locks batch rows using `select_for_update()`, verifies available stock, reserves inventory (`ORDER_RESERVED`), and updates order to `CONFIRMED`.
  - Unconfirmed orders are strictly blocked from being accepted, packed, or fulfilled.
  - Complete chronological audit trail maintained in `OrderStatusHistory`.

### 4. Customer-Focused Discovery Homepage Redesign
- **Discovery-First Hero Section:** Prominent medicine search bar with brand/generic matching, city selector (Mianwali presets), and GPS geolocation.
- **Therapeutic Category Grid:** Fast 1-click filtering across Antibiotics, Pain Relief, Cardiovascular, Diabetes, Respiratory, and GI Health.
- **Live Available Medicines Catalog:** Shows real-time pharmacy stock, prices, dosage forms, and instant Add-to-Cart drawer trigger.
- **OpenStreetMap Pharmacy Locator:** Shows nearby registered DRAP-compliant pharmacies with interactive pins and distance chips.
- **Pharmacy B2B Call-to-Action:** Highlighting POS billing, FEFO batch tracking, and online marketplace channel.
- **Cash Compliance Notice:** Prominently explains cash-on-handover policy (In-Store Pickup & Cash on Delivery).

### 5. Granular RBAC & Subscriptions
- **Predefined Pharmacy Role Templates:** `PHARMACY_ADMIN`, `MANAGER`, `PHARMACIST`, `CASHIER`, `ORDER_HANDLER`, and `CUSTOM`.
- **Phone Confirmation Permission:** `can_confirm_phone_orders` flag restricts call outcome logging to authorized staff.
- **Subscription Engine:** `SubscriptionPlan` (Free Trial, Starter, Professional, Enterprise) and `PharmacySubscription`.
- **System Audit Trail:** `AuditLog` captures platform security events.

---

## Visual Design & Public Experience Deliverables
- [x] Healthcare SaaS color palette: `#159B72` (Primary Green), `#087653` (Dark Green), `#12A89D` (Teal), `#F7FAF9` (Background), `#172B35` (Navy/Charcoal Text), `#718096` (Muted Gray), `#FFFFFF` (Cards).
- [x] Complete Multi-Page Public Website:
  - Homepage (`PublicHome.tsx`) with Hero section, interactive pharmacy mockup, dual B2B/B2C feature pillars, 4-step workflow, trust & regulatory verification explanation, FAQ accordion, and footer.
  - About Us Page (`AboutPage`) explaining Namal University Mianwali academic context and Pakistani pharmacy sector problems.
  - Pharmacy PMS Page (`PharmacyPMSPage`) detailing FEFO inventory, 4-state concurrency, POS billing, and supplier invoicing.
  - Medicine Marketplace Page (`MarketplacePage`) detailing OpenStreetMap discovery, price comparison, and COD.
  - Features Matrix (`FeaturesPage`) comparing Traditional Chemists vs. DispensaryCare Cloud SaaS.
  - How It Works (`HowItWorksPage`) with dual interactive flows for Pharmacy Owners and Patients.
  - Regulatory Trust (`TrustVerificationPage`) detailing DRAP compliance and multi-tenant database isolation.
  - Contact Us (`ContactPage`) with campus office details and interactive inquiry form.
- [x] Dedicated Distinct Workspaces for All 4 Roles:
  - **Super Admin Portal (`SuperAdminPortal.tsx`):** Platform Overview, Pharmacy Applications (live API), Registered Pharmacies, Customers Directory, SaaS Subscriptions, Reviews Moderation, Complaints & Dispute Queue, Platform Reports.
  - **Pharmacy Owner Portal (`PharmacyOwnerPortal.tsx`):** Overview, Store Profile (`MyPharmacyProfile.tsx` - live API), Medicine Inventory, Stock In, Stock Out, FEFO Batches, Expiry Alerts, Low-Stock Alerts, Counter POS Terminal with Receipt Modal, Sales History, Online Marketplace Orders, Employees & RBAC (`EmployeeManagement.tsx` - live API), Expenses, P&L Reports, SaaS Billing.
  - **Pharmacy Employee Portal (`EmployeePortal.tsx`):** Shift Overview, Dynamic RBAC Navigation from `user.permissions` (`can_process_sales`, `can_manage_inventory`, `can_manage_orders`, `can_view_reports`), POS Terminal, and Protected Route Access Denial Guards.
  - **Customer Portal (`CustomerPortal.tsx`):** Medicine Search & Listings, Rx badges, Multi-Chemist Price Comparison, Medicine Details Modal, Shopping Cart with Quantity Controls, Cash Checkout (Pickup vs COD), Order Tracking (4-step visual flow), Order History & Receipts, Saved Favorites, and Live Profile Management (`GET/PATCH /api/auth/profile/`).
- [x] Automated visual screenshot generation via headless Chrome/Puppeteer capturing full role views.
- [x] Fixed `useAuth must be used within an AuthProvider` console error in `main.tsx`.

---

## Phase 2 Completed Deliverables
- [x] Custom SimpleJWT Token Serializer embedding user role, pharmacy ID, and permissions in payload.
- [x] User Registration API (`POST /api/auth/register/customer/`).
- [x] Pharmacy Owner Registration API with atomic Pharmacy record creation (`POST /api/auth/register/pharmacy/`).
- [x] User Login API (`POST /api/auth/login/`) returning JWT tokens and user claims.
- [x] Token Refresh API (`POST /api/auth/token/refresh/`).
- [x] Authenticated User Profile API (`GET/PATCH /api/auth/profile/`).
- [x] Pharmacy Models (`Pharmacy`, `PharmacyEmployee`, `PharmacyStatus`).
- [x] Pharmacy License Document upload and geolocation tracking.
- [x] Super Admin Review Application Queue (`GET /api/pharmacies/applications/`).
- [x] Super Admin Application Approval and Rejection (`POST /api/pharmacies/<id>/verify/`).
- [x] Pharmacy Staff Roster & Employee Creation (`GET/POST /api/pharmacies/employees/`).
- [x] Granular Staff Permissions (`can_manage_inventory`, `can_process_sales`, `can_view_reports`, `can_manage_orders`).
- [x] Strict Multi-Tenant Backend Isolation (Cross-pharmacy query isolation).
- [x] Public Marketplace Filter (Only APPROVED pharmacies visible).
- [x] Full Frontend Interfaces: Login, Customer Signup, Pharmacy Registration, Super Admin Verification Dashboard, Employee Management, and Store Profile.

---

## Location-Based Discovery & UI/UX Redesign Deliverables (2026-11-17)
- [x] Backend spherical Haversine formula calculation in `backend/apps/pharmacies/views.py`.
- [x] Enhanced `GET /api/pharmacies/public/` supporting `lat`, `lng`, `radius`, `search`, and `city` query parameters.
- [x] Automatic proximity sorting (nearest chemists first) and dynamic distance badges (`distance_km`, `distance_text`).
- [x] Coordinate validation (`validate_latitude`, `validate_longitude`) for storefront positioning.
- [x] Strict regulatory compliance: unverified, pending, or rejected stores are completely excluded from public customer discovery.
- [x] 4 automated location discovery test cases in `backend/apps/pharmacies/tests.py` (29/29 total tests passing).
- [x] Reusable OpenStreetMap component (`PharmacyLocationMap.tsx`) with dynamic Leaflet loader, user beacon, green pharmacy pins, popup cards, directions links, and fallback.
- [x] Pharmacy Owner Geolocation Setup (`MyPharmacyProfile.tsx`) with GPS detection, city presets, and interactive click-to-pick marker.
- [x] Pharmacy Owner Dashboard redesign (`PharmacyOwnerPortal.tsx`):
  - Removed 17-item horizontal scrollbar, replacing it with hierarchical primary suites + wrapping secondary tabs.
  - Barcode-ready counter POS terminal with quantity steppers `[-]`/`[+]`, line item deletion, discount controls (% vs PKR), cash tender presets (`Exact`, `+100`, `+500`, etc.), and real-time Change Due.
  - Printable thermal invoice receipt modal with `window.print()` trigger and new sale reset.
- [x] Customer Portal Redesign (`CustomerPortal.tsx`) into 6 structured experiences:
  1. **Home:** Location pill, quick search, nearby pharmacies showcase, popular medicines with price range, active in-flight order tracker.
  2. **Medicines:** Full catalog with category chips, chemist price comparison across stores, clinical indication modal, fast Add-to-Cart.
  3. **Nearby Pharmacies:** Browser geolocation detection, distance in km, radius filter, directions link, dual interactive map / card list view.
  4. **My Orders:** Live 7-stage order lifecycle tracking, visual 4-step progress stepper, order receipt modal, pending cancellation.
  5. **Cart & Checkout:** Quantity stepper controls, Counter Pickup vs COD selector, cash on handover assurance, order confirmation modal.
  6. **Profile:** Clean personal details, default delivery address, city, change password card, location privacy protection notice, logout.

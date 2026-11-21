# DispensaryCare — Changelog

All notable changes to the DispensaryCare platform are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased] - Phase 3 Planned
### Planned
- Batch-level medicine management with FEFO (First-Expiry-First-Out) logic.
- 4-state inventory engine (Total, Available, Reserved, Sold).
- Physical Counter POS sales with instant receipt generation and sales returns.
- Supplier catalog and purchase invoices with automated inventory restocking.
- Operational expense logging and categorized P&L financial reports.

## [1.4.0-role-dashboards-and-homepage-redesign] - 2026-11-21
### Added & Enhanced
- **Public Homepage Redesign for Ordinary Customers (`PublicHome.tsx`):**
  - Bilingual English / Urdu language switch with complete UI translations.
  - Two clearly separated search options:
    - Option 1 (Find Medicine): Real-time trade & generic brand autocomplete, dosage forms, and multi-chemist price comparison.
    - Option 2 (Find Pharmacy): Search by store name, city selector (Islamabad, Rawalpindi, Lahore, Mianwali, etc.), neighborhood/area dropdown, and GPS detection.
  - "Pharmacies Near You" section with Map vs List toggle and distance radius filters (5km, 10km, 25km, All).
  - Real database category grid with live medicine counts.
  - Multi-chemist price comparison modal (`MedicineComparisonModal`) showcasing individual pharmacy pricing and stock availability.
  - 3-step customer guide: Search Medicine -> Choose Pharmacy & Price -> Confirm via Phone Call.
  - Customer trust badges and separate bottom B2B section for pharmacy owners.
- **Zero Horizontal Scrolling Architecture:**
  - Eliminated horizontal viewport scrolling across all post-login portals:
    - `SuperAdminPortal.tsx`: Flex-wrap layout for all 6 administration modules.
    - `CustomerPortal.tsx`: Flex-wrap primary navigation pills and category filter chips.
    - `PharmacyOwnerPortal.tsx`: Contained table scroll container and wrapped action headers.
    - `EmployeePortal.tsx` & `EmployeeManagement.tsx`: Responsive card views and wrapped badge lists.
- **Dedicated Role-Based Dashboards:**
  - **Super Admin (`SuperAdminPortal.tsx`):** Real-time telemetry overview (10 live metrics), license applications review, customers directory, registered pharmacies, SaaS subscription tracking, security audit logs.
  - **Pharmacy Owner (`PharmacyOwnerPortal.tsx`):** Full ERP suite for counter sales, FEFO batches, marketplace orders, employee RBAC delegation, financial reports, store & GPS profile.
  - **Cashier (`CASHIER`):** Specialized fast counter POS terminal with barcode scanner input, quick-add medicine presets, quantity steppers, subtotal & discount controls, net payable display, cash tendered shortcuts (+50, +100, +500, +1000, Exact), real-time change due, and printable thermal receipt modal.
  - **Pharmacist (`PHARMACIST`):** FEFO batch expiry countdowns (<30d, <60d, healthy), stock availability across batches, prescription dispensing log.
  - **Inventory Manager (`INVENTORY_MANAGER`):** Stock batch inventory roster, inward stock receipt modal with FEFO expiration tracking, distributor directory.
  - **Order Handler (`ORDER_HANDLER`):** Marketplace orders queue, click-to-dial `tel:` phone links, interactive phone call outcome dialog (`CONFIRMED`, `UNREACHABLE`, `BUSY`, `WRONG_NUMBER`, `CANCELLED`), call notes, atomic stock reservation, packaging & handover.
  - **Manager (`MANAGER`):** Daily operational telemetry overview, urgent directives, staff shift roster, order dispatch (with strict denial of store owner billing/SaaS settings).
  - **Custom Staff (`CUSTOM`):** Dynamic permissions-based view with informative access denied cards for unauthorized routes.
- **Enhanced Staff Management & Permissions (`EmployeeManagement.tsx`):**
  - Support for all 5 predefined role presets (`MANAGER`, `PHARMACIST`, `CASHIER`, `INVENTORY_MANAGER`, `ORDER_HANDLER`, `CUSTOM`).
  - Create and Edit Employee subaccount modals with password reset capability.
  - Active / Inactive status toggle.
  - Integrated Security Audit Log tab recording employee operations from `/api/auth/audit-logs/`.
- **Sample Accounts & Fixture Seeding (`seed_demo_data.py` & `SAMPLE_ACCOUNTS.md`):**
  - Idempotent seed script creating 1 Super Admin, 5 Customers (including 1 unverified), 5 Pharmacies (1 pending approval), 5 Staff Subaccounts under Shaheen Chemist, real medicines, batches, orders, and audit logs.
  - Comprehensive documentation in `SAMPLE_ACCOUNTS.md` with credentials table and testing instructions for every role.

## [1.3.0-customer-marketplace] - 2026-11-18
### Added & Enhanced
- **Customer Registration & Verification Security:**
  - Mandatory registration fields: Full Name, Email, Phone Number, City, Password, Confirm Password, and optional Area.
  - Implemented 6-digit SHA-256 hashed Email OTP system (`EmailOTP` & `otp_service.py`) with 5-minute expiry, 60-second cooldown, and 5 requests/hour rate limiting.
  - Console email backend for development testing; SMTP configuration ready for production.
  - Google OAuth token validation via Python `urllib.request` (`google_auth.py`).
  - Mandatory email verification guard: blocks order placement for unverified accounts with `HTTP 403`.
- **Public Guest Marketplace:**
  - Guest exploration of medicine catalog, therapeutic categories (`/api/inventory/categories/`), and public search (`/api/inventory/public-medicines/`).
  - Multi-chemist price comparison across approved and active pharmacies while protecting wholesale prices.
  - Automatic filtering excluding unverified, inactive, or suspended pharmacies.
- **Ordering Security & Phone Confirmation Workflow:**
  - Guest cart with `localStorage` persistence across authentication.
  - Compulsory verified contact phone number per order.
  - New order status `PENDING_PHONE_CONFIRMATION`.
  - Phone confirmation terminal in pharmacy portal: records call outcome (`CONFIRMED`, `NO_ANSWER`, `WRONG_NUMBER`, `CUSTOMER_CANCELLED`, `UNABLE_TO_REACH`), attempt counter, and notes.
  - Atomic stock reservation: upon `CONFIRMED` call outcome, `select_for_update()` atomically reserves batch stock (`ORDER_RESERVED`).
  - Blocked unauthorized progression: orders cannot be accepted or packed without phone confirmation.
  - Full audit history recorded via `OrderStatusHistory`.
- **Customer-Focused Homepage Discovery Redesign:**
  - Hero search prioritizing customer medicine discovery (live brand, generic, and name lookup).
  - OpenStreetMap pharmacy locator with DRAP-approved pharmacy markers.
  - Therapeutic category grid with count indicators.
  - Live available medicine cards with price comparison and slide-out Cart Drawer (`CartDrawer.tsx`).
  - Cash payment compliance badge (Counter Pickup and Cash on Delivery).
- **System Administration & Granular RBAC:**
  - Predefined role templates: `PHARMACY_ADMIN`, `MANAGER`, `PHARMACIST`, `CASHIER`, `ORDER_HANDLER`, and `CUSTOM`.
  - Added `can_confirm_phone_orders` permission flag for employee order workflows.
  - Subscription tiers (`SubscriptionPlan`, `PharmacySubscription`) and system `AuditLog`.

## [1.2.0-location-ui] - 2026-11-17
### Added & Enhanced
- **Location-Based Pharmacy Discovery Engine:**
  - Added mathematical Haversine distance calculation (`calculate_haversine_distance`) in `backend/apps/pharmacies/views.py`.
  - Updated `GET /api/pharmacies/public/` to accept `lat`, `lng`, `radius`, `search`, and `city`.
  - Added proximity sorting (closest chemists first) and dynamic distance calculation returning `distance_km` and `distance_text` (e.g. `1.2 km away`, `850 m away`).
  - Added coordinate validation (`validate_latitude`, `validate_longitude`) in `PharmacyPublicSerializer` and `PharmacyDetailSerializer`.
  - Added 4 automated location discovery test cases in `backend/apps/pharmacies/tests.py` (29/29 total tests passing in 169s).
  - Strict visibility rules: only verified, active pharmacies (`verification_status='APPROVED', is_active=True`) appear in consumer searches.
- **Reusable OpenStreetMap Component (`PharmacyLocationMap.tsx`):**
  - Zero paid API key dependencies; utilizes standard OpenStreetMap tiles with dynamic Leaflet loader.
  - Interactive map view featuring customer beacon marker, approved pharmacy pins with proximity distance chips, and popup cards with Google Maps / OSM directions link.
  - Interactive click-to-pick marker support for pharmacy owners setting storefront GPS coordinates.
  - Resilient SVG fallback view if tile networks are unavailable.
- **Pharmacy Store Profile Geolocation Setup (`MyPharmacyProfile.tsx`):**
  - Integrated browser GPS detection (`handleDetectCurrentGPS`) and Pakistani city presets (Mianwali DHQ, Lahore, Islamabad).
  - Live interactive map coordinate picker saving `latitude` and `longitude` via `PATCH /api/pharmacies/my-pharmacy/`.
- **Pharmacy Dashboard Commercial SaaS Polish (`PharmacyOwnerPortal.tsx`):**
  - Eliminated 17-tab horizontal scrollbar; implemented clean 2-tier SaaS suite navigation (Primary suites + secondary wrapping sub-tabs).
  - Redesigned POS & Billing terminal: barcode-ready search input (Enter to quick-add), quantity stepper controls (`[-]`/`[+]`), line item deletion, discount controls (% vs PKR), cash tendered presets (`Exact`, `+100`, `+500`, `+1000`, `+5000`), and real-time Change Due.
  - Authentic printable thermal invoice receipt modal with cashier details, itemization, gross, discount, net paid, and `window.print()` trigger.
- **Customer Portal Complete Redesign (`CustomerPortal.tsx`):**
  - Restructured customer experience into 6 primary sections:
    1. **Home:** Location status pill, quick search, nearby pharmacies showcase with distance chips, popular medicines with price ranges, and active in-flight order tracker.
    2. **Medicines:** Full catalog, category filter chips, chemist price comparison across pharmacies, medicine details modal (indications, dosage form, manufacturer), and fast Add-to-Cart.
    3. **Nearby Pharmacies:** Dedicated location discovery, browser geolocation detection, distance in km, radius filter, directions link, and dual interactive map/card view.
    4. **My Orders:** Live 7-stage order lifecycle tracking, 4-step progress stepper, receipt details modal, and pending order cancellation.
    5. **Cart & Checkout:** Quantity stepper controls, line item deletion, fulfillment selector (Counter Pickup vs COD), cash payment on handover guarantee, and modal order confirmation.
    6. **Profile:** Clean personal information, default delivery street address, city, change password form, location privacy protection notice, and sign out.

## [1.1.1-ui] - 2026-11-04
### Added & Enhanced
- **Healthcare SaaS Visual Brand Identity:**
  - Applied the mandatory healthcare color palette: Emerald Green (`#159B72`), Dark Green (`#087653`), Teal (`#12A89D`), Clean Light Background (`#F7FAF9`), Dark Navy/Charcoal text (`#172B35`), Muted Gray (`#718096`), and Soft White cards (`#FFFFFF`).
  - Added soft subtle shadows (`shadow-soft`, `shadow-card-hover`), rounded corner tokens, and professional healthcare iconography via `lucide-react`.
- **Public Homepage (`PublicHome.tsx`):**
  - High-converting Hero section communicating the core value proposition ("Connecting independent pharmacies with customers through one unified platform").
  - Live interactive healthcare mockup showing verified pharmacy badge, real-time medicine price ticker, stock concurrency counters, and COD delivery badges.
  - Dedicated **Pharmacy Management System (B2B SaaS)** feature breakdown (FEFO batches, 4-state concurrency, POS, supplier billing, P&L reports, staff RBAC).
  - Dedicated **Online Medicine Marketplace (B2C)** section (OpenStreetMap pharmacy discovery, price comparison, cash delivery).
  - Step-by-Step 4-stage operational workflow ("How DispensaryCare Operates").
  - Side-by-side Dual Benefits matrix for Pharmacy Owners vs Customers.
  - Drug Regulatory Authority & Verification explanation highlighting 100% verified pharmacy licensing and multi-tenant database isolation.
  - Interactive FAQ accordion addressing common concurrency and security questions.
  - Professional footer with university credit (Namal University Mianwali, Semester 05 ENT Project), team roster, and direct OpenAPI spec links.
- **Dedicated Role-Based Dashboard Experiences (`DashboardLayout.tsx`):**
  - Fixed collapsible navigation sidebar with brand pill badge, breadcrumb navigation, and active role tag.
  - Distinct views for all 4 roles: Super Admin (application queue & audit), Pharmacy Owner (verification status, employee management, profile settings), Pharmacy Employee (staff terminal with granular permission badges), and Customer (marketplace pharmacy explorer & medicine search).
- **Authentication Context Architecture Fix:**
  - Resolved `Uncaught Error: useAuth must be used within an AuthProvider` by cleanly wrapping `<App />` within `<AuthProvider>` in `main.tsx`.

---

## [1.1.0-phase2] - 2026-11-04
### Added
- **Authentication & SimpleJWT Engine:**
  - `CustomTokenObtainPairSerializer` embedding user roles, pharmacy context (`pharmacy_id`, `pharmacy_name`, `is_verified`), and granular staff permissions in both JWT claims and response body.
  - Endpoints for customer registration (`POST /api/auth/register/customer/`), pharmacy registration (`POST /api/auth/register/pharmacy/`), login (`POST /api/auth/login/`), token refresh (`POST /api/auth/token/refresh/`), and user profile (`GET/PATCH /api/auth/profile/`).
- **Pharmacy Licensing & Compliance Domain (`pharmacies` App):**
  - `Pharmacy` model with drug regulatory license number, license document upload, geolocation (`latitude`/`longitude`), operating hours, and 3-state verification (`PENDING`, `APPROVED`, `REJECTED`).
  - Super Admin application review endpoint (`GET /api/pharmacies/applications/`) and approval/rejection endpoint (`POST /api/pharmacies/<id>/verify/`) with mandatory rejection reasons.
  - Public marketplace filter (`GET /api/pharmacies/public/`) ensuring only verified, active stores appear to consumers.
- **Granular Staff Permissions & Multi-Tenant RBAC:**
  - `PharmacyEmployee` model with boolean permissions: `can_manage_inventory`, `can_process_sales`, `can_view_reports`, `can_manage_orders`.
  - Permission classes: `IsSuperAdmin`, `IsPharmacyOwner`, `IsPharmacyStaff`, `IsVerifiedPharmacy`, `RequiresEmployeePermission`, and `IsTenantObject`.
  - Strict database-level tenant isolation preventing cross-pharmacy data access.
- **Automated Test Suite (16/16 Passing):**
  - Complete coverage for login, invalid credentials, token refresh, role restrictions, admin approval, admin rejection, employee creation, permissions toggles, and cross-pharmacy isolation.
- **Interactive HealthTech Frontend:**
  - `AuthModal`: Tabbed login, customer registration, pharmacy onboarding with license file upload, and demo login shortcuts.
  - `AdminVerificationDashboard`: Super Admin queue to review licenses, view uploaded PDFs/scans, approve stores, and submit rejection rationales.
  - `EmployeeManagement`: Pharmacy Owner staff portal to add employees, toggle individual permissions, and deactivate accounts.
  - `MyPharmacyProfile`: Store details, regulatory status banner, and compliance update form.
  - Seed command `python manage.py seed_demo_data` to initialize demo accounts across all 4 roles.

---

## [1.0.0-phase1] - 2026-11-04
### Added
- Scaffolded Django 5.1 REST project with 10 modular domain apps.
- React 19 + TypeScript + Vite + Tailwind CSS v4 frontend.
- React Native Expo mobile application scaffold.
- OpenAPI 3.0 / Swagger UI documentation at `/api/docs/`.
- Dual database support (SQLite dev + PostgreSQL production ready).
- Initial system documentation suite (`README.md`, `PROJECT_OVERVIEW.md`, `DATABASE_DESIGN.md`, `API_DOCUMENTATION.md`, `DEVELOPMENT_ROADMAP.md`, `TESTING_GUIDE.md`, `.env.example`).

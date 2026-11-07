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

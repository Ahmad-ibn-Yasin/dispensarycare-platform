# DispensaryCare — Development Roadmap & Implementation Tracker

This document tracks progressive implementation across the 8 defined engineering phases.

---

## 🚦 Roadmap Status Matrix

| Phase | Module | Target Platform | Status |
| :---: | :--- | :--- | :---: |
| **Phase 1** | **Project Foundation & Environment Setup** | Backend, Web, Mobile | ✅ **Completed** |
| **Phase 2** | **Authentication, User Roles & Tenant RBAC** | Backend & Web | ✅ **Completed** |
| **Phase 3** | **Pharmacy Management System (PMS Core)** | Backend & Web | ⏳ *Next in Queue* |
| **Phase 4** | **Online Multi-Pharmacy Marketplace** | Backend & Web | 📋 *Planned* |
| **Phase 5** | **Order Lifecycle & Atomic Stock Reservation** | Backend & Web | 📋 *Planned* |
| **Phase 6** | **SaaS Subscriptions & Super Admin Hub** | Backend & Web | 📋 *Planned* |
| **Phase 7** | **React Native Mobile App Integration** | Android / Mobile | 📋 *Planned* |
| **Phase 8** | **Comprehensive Testing, Security & Hardening** | All Platforms | 📋 *Planned* |

---

## Detailed Phase Breakdown

### Phase 1: Project Foundation & Architecture (✅ Completed)
- [x] Inspect development environment (Python 3.13, Node 24, Git).
- [x] Create project structure (`backend/`, `frontend/`, `mobile/`).
- [x] Set up Django 5.1 virtual environment with DRF, SimpleJWT, CORS, and PostgreSQL support.
- [x] Establish modular Django app structure with 10 core domain apps.
- [x] Configure dual database support (SQLite local zero-setup dev + PostgreSQL production ready).
- [x] Initialize OpenAPI 3.0 schema and Swagger UI (`/api/docs/`).
- [x] Build live `/api/health/` connectivity endpoint with database status verification.
- [x] Scaffold React 19 + TypeScript + Vite + Tailwind CSS frontend with Axios API client and JWT interceptors.
- [x] Scaffold React Native Expo mobile application structure.
- [x] Author comprehensive project documentation suite.

### Phase 2: Authentication, User Roles & Tenant RBAC (✅ Completed)
- [x] Implement Custom User Model with 4 distinct roles: `SUPERADMIN`, `PHARMACY_OWNER`, `PHARMACY_EMPLOYEE`, `CUSTOMER`.
- [x] Configure SimpleJWT custom serializer embedding user role, pharmacy ID, and permissions in token payload and login response.
- [x] User registration, login, logout, and token refresh endpoints.
- [x] Pharmacy onboarding flow with drug license document upload and GPS coordinates.
- [x] Super Admin pharmacy verification and approval/rejection workflows with deficiency reasons.
- [x] Tenant isolation base classes and custom DRF permission classes (`IsSuperAdmin`, `IsPharmacyOwner`, `IsPharmacyStaff`, `IsVerifiedPharmacy`, `RequiresEmployeePermission`).
- [x] Pharmacy staff management with granular permission toggles (`can_manage_inventory`, `can_process_sales`, `can_view_reports`, `can_manage_orders`).
- [x] 16 automated unit and integration tests passing (100% test pass rate).
- [x] Professional frontend interfaces: AuthModal (Login, Customer, Pharmacy Owner tabs), Admin Verification Dashboard, Employee Management, and Store Profile.

### Phase 3: Pharmacy Management System (PMS Core) (⏳ Next)
- [ ] Medicine category and SKU management.
- [ ] Multi-batch tracking with expiry dates and purchase/selling prices.
- [ ] 4-state stock concurrency tracking (Total, Available, Reserved, Sold).
- [ ] Low-stock and expiring medicine alert algorithms.
- [ ] Supplier records and purchase invoice logging with auto-restocking.
- [ ] Counter Sales (POS) interface with instant bill generation and stock deduction.
- [ ] Sales return handling and restock/damage marking.
- [ ] Operational expense recording by category.
- [ ] Financial statements: Gross Profit, Net Profit, and Stock Valuation.

### Phase 4: Online Multi-Pharmacy Marketplace
- [ ] OpenStreetMap integration for pharmacy discovery based on user geolocation.
- [ ] Universal medicine catalog search across active, verified pharmacies.
- [ ] Real-time cross-pharmacy medicine price comparison view.
- [ ] Store profiles displaying address, operating hours, ratings, and available medicines.

### Phase 5: Order Lifecycle & Stock Reservation
- [ ] Customer cart validation (single-pharmacy constraint per order).
- [ ] Order placement for Counter Pickup or Home Delivery.
- [ ] Pharmacy order receipt, acceptance, and rejection.
- [ ] Atomic stock reservation on order acceptance (`select_for_update`).
- [ ] Order cancellation with automatic reserved stock release.
- [ ] Order completion with reserved stock transitioning to sold stock.
- [ ] Cash payment tracking (Counter pickup cash or Cash on Delivery).

### Phase 6: Subscriptions & Super Admin Management
- [ ] Dynamic subscription plan model (Starter, Pro, Enterprise) with monthly and yearly pricing.
- [ ] Subscription activation, renewal tracking, and expiry handling.
- [ ] Plan-based feature and inventory limits enforcement in backend.
- [ ] Super Admin global dashboard with platform statistics and complaint logs.

### Phase 7: React Native Mobile Application
- [ ] Shared API integration with mobile client.
- [ ] Customer mobile views: Pharmacy map locator, medicine search, cart, checkout, order tracking.
- [ ] Pharmacy owner mobile quick dashboard: Daily sales counter, low stock push notifications.

### Phase 8: Quality Assurance, Security & Launch Prep
- [ ] Automated unit and integration tests across inventory and order concurrency.
- [ ] Security audit: SQL injection, IDOR, pharmacy cross-tenant data leakage checks.
- [ ] Cross-browser and responsive mobile design testing.
- [ ] Final demonstration script preparation for university defense.

# DispensaryCare — Development Sample Accounts & Testing Guide

This document contains credentials and operational instructions for testing every major user role and dashboard on the DispensaryCare platform.

> [!IMPORTANT]
> **DEVELOPMENT ONLY:** These accounts are seeded exclusively for local development and academic evaluation. Never deploy these sample credentials or test accounts to production.
> To re-seed or refresh this data at any time, run:
> ```bash
> python backend/manage.py seed_demo_data
> ```
> The seed command is strictly idempotent and safe to run multiple times without duplicating or corrupting records.

---

## 1. Designated Platform Super Administrator

| Username | Password | Role | Scope & Permissions | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `super_admin` | `AdminPass123!` | `SUPERADMIN` | Platform-wide governance, DRAP license reviews, customer moderation, SaaS subscription oversight, platform audit logs. | **Exactly ONE** designated superadmin account. |

---

## 2. Sample Retail Customer Accounts (5 Accounts)

All customer accounts share the default development password: `CustomerPass123!`

| Username | Password | Full Name | Location | Email Status | Purpose / Test Scenario |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `customer_tariq` | `CustomerPass123!` | Tariq Mahmood | PAF Colony, Mianwali | **Verified** | Standard medicine discovery, placing pickup orders, receiving phone confirmation. |
| `customer_ayesha` | `CustomerPass123!` | Ayesha Bibi | Kachehri Road, Mianwali | **Verified** | Ordering home delivery (COD) across town, checking order history. |
| `customer_usman` | `CustomerPass123!` | Usman Ali | Gulberg III, Lahore | **Verified** | Inter-city medicine price comparison (Lahore chemists) and OpenStreetMap discovery. |
| `customer_bilal` | `CustomerPass123!` | Bilal Hassan | Saddar, Rawalpindi | **Verified** | Multi-chemist browsing and cart persistence. |
| `customer_unverified` | `CustomerPass123!` | Zainab Fatima | DHQ Vicinity, Mianwali | ⚠️ **Unverified** | **Checkout Restriction Test:** Verify that unverified email accounts are blocked with `HTTP 403` until OTP verification is completed. |

*Note: `regular_customer` (`customer@dispensarycare.com` / `CustomerPass123!`) is also maintained for backwards compatibility.*

---

## 3. Sample Pharmacy Owner / Admin Accounts (5 Pharmacies)

All pharmacy owner accounts share the default development password: `OwnerPass123!`

| Username | Password | Owner Name | Pharmacy Name | Location | Status | Subscription Tier |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `owner_shaheen` | `OwnerPass123!` | Dr. Tariq Shaheen | **Shaheen Chemist** | Main Hospital Rd, Mianwali | **APPROVED** (Active) | Professional SaaS (`PROFESSIONAL`) |
| `owner_alrehman` | `OwnerPass123!` | Rehman Ali | **Al-Rehman Medicose** | Kachehri Bazar, Mianwali | ⏳ **PENDING** | Free Trial (`FREE_TRIAL`) |
| `owner_khyber` | `OwnerPass123!` | Farhan Khan | **Khyber Medical Store** | PAF Road, Mianwali | **APPROVED** (Active) | Starter Chemist (`STARTER`) |
| `owner_punjab` | `OwnerPass123!` | Dr. M. Arshad | **Punjab Pharmacy Care** | Ferozepur Rd, Lahore | **APPROVED** (Active) | Enterprise Chain (`ENTERPRISE`) |
| `owner_capital` | `OwnerPass123!` | Sajjad Ahmed | **Capital Chemist Hub** | Blue Area G-7, Islamabad | **APPROVED** (Active) | Professional SaaS (`PROFESSIONAL`) |

> [!TIP]
> **Super Admin Approval Testing:** Log in as `super_admin`, navigate to **Pharmacy Applications**, and inspect `Al-Rehman Medicose` to test the live license verification, approval, and rejection workflow. Unapproved pharmacies are hidden from public consumer search.

---

## 4. Pharmacy Staff Subaccounts (5 Roles under Shaheen Chemist)

These accounts demonstrate the dedicated role-tailored dashboard views and granular RBAC enforcement:

| Username | Password | Staff Name | Assigned Role | Dedicated Dashboard Features |
| :--- | :--- | :--- | :--- | :--- |
| `manager_khalid` | `ManagerPass123!` | Khalid Mehmood | **Manager / In-Charge** | **Manager Dashboard:** Daily operational overview, incoming orders, stock level alerts, shift staff overview, sales summaries (No sensitive billing or bank info). |
| `pharmacist_sara` | `PharmPass123!` | Dr. Sara Qureshi | **Pharmacist / Dispenser** | **Pharmacist Dashboard:** Complete medicine master catalog, batch FEFO lookup, expiry countdowns, stock availability, prescription checks (No financial margins). |
| `cashier_ali` | `CashierPass123!` | Ali Ahmad | **Cashier / POS Operator** | **Cashier Dashboard:** Ultra-fast counter POS, barcode/name search, quick-add buttons, quantity steppers, cash tendered presets, change due, and printable thermal receipts. |
| `inv_asif` | `InvPass123!` | Asif Raza | **Inventory Manager** | **Inventory Manager Dashboard:** Batch management, FEFO tracking, inward/outward adjustments, near-expiry alerts, low-stock reorder warnings, supplier records. |
| `order_hassan` | `OrderPass123!` | Hassan Raza | **Order Handler / Dispatcher** | **Order Handler Dashboard:** Incoming order queue, `PENDING_PHONE_CONFIRMATION` queue, direct click-to-dial `tel:` link, call outcome logging, atomic stock reservation, and handover completion. |

---

## 5. Seeded Business Data Overview

1. **Therapeutic Categories:**
   - Fever & Pain Relief
   - Antibiotics & Anti-Infectives
   - Heart & Blood Pressure
   - Diabetes Care
   - Respiratory & Cough
   - Stomach & Digestion
2. **Medicines & Multi-Chemist Comparison:**
   - Panadol 500mg, Panadol Extra, Augmentin 625mg, Brufen 400mg, Risek 20mg Capsule, Softin 10mg, Glucophage 500mg, Concor 5mg, Arinac Forte, Disprin 300mg.
   - Seeded with different prices across Shaheen Chemist, Khyber Medical Store, Punjab Pharmacy Care, and Capital Chemist Hub to demonstrate consumer price comparison.
3. **Sample Orders in Multiple Lifecycle States:**
   - `DC-ORD-DEMO01`: In `PENDING_PHONE_CONFIRMATION` from `customer_tariq` (phone `+923001112222`) ready for `order_hassan` to test call confirmation.
   - `DC-ORD-DEMO02`: In `CONFIRMED` state with stock atomically reserved.
   - `DC-ORD-DEMO03`: In `COMPLETED` state.

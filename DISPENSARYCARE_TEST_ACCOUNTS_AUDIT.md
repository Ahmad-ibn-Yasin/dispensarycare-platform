# DispensaryCare — Test Accounts Audit & Report

**Audit Date:** 2026-12-08
**Project Root:** `D:\Projects\DispensaryCare`
**Audit Scope:** Read-only investigation of backend authentication, user models, management seeders, automated tests, frontend code/scripts, environment configuration, and database accessibility.

---

## 1. Executive Summary & Database Verification Status

> [!WARNING]
> **DATABASE VERIFICATION COULD NOT BE COMPLETED**
> Live database access is **unavailable** in the current workspace environment:
> 1. **No `.env` file** exists in `D:\Projects\DispensaryCare\` or `D:\Projects\DispensaryCare\backend\`.
> 2. **No database environment variables** (`SUPABASE_DATABASE_URL`, `DATABASE_URL`, or `USE_POSTGRES`) are set in the shell environment.
> 3. **No local SQLite file** (`D:\Projects\DispensaryCare\backend\db.sqlite3`) exists—which is Django's fallback when PostgreSQL environment variables are absent (`backend/dispensarycare/settings.py`).
> 4. **No Python virtual environment** (`backend/venv`) exists, and `django` is not installed in the system Python (`C:\Program Files\Python313\python.exe`).
>
> Consequently, **0 accounts can be confirmed as currently saved in a live/connected database**. All accounts listed in this report are **Unconfirmed** (defined in seeders, scripts, documentation, or automated tests).

### Environment & Database Configuration Summary

| Environment | Configured Engine (`backend/dispensarycare/settings.py`) | Status in Current Workspace |
| :--- | :--- | :--- |
| **Production / Remote (Supabase)** | PostgreSQL via `SUPABASE_DATABASE_URL` or `DATABASE_URL` (`dj_database_url.parse(..., ssl_require=True)`) | **Unreachable** — neither environment variable is set locally and no `.env` file exists. |
| **Local PostgreSQL** | PostgreSQL (`dispensarycare_db` on `localhost:5432`) when `USE_POSTGRES=True` | **Not configured** — `USE_POSTGRES` is unset. |
| **Local SQLite (Default Fallback)** | SQLite at `D:\Projects\DispensaryCare\backend\db.sqlite3` | **File does not exist** (`db.sqlite3` absent). |

---

## 2. Classification of Identified Test Accounts

### 2.1 New Baseline Seeder Accounts (`seed_fresh_baseline.py`) — *Expected New Test Accounts*

Defined in `backend/apps/accounts/management/commands/seed_fresh_baseline.py` (added in commit `6057647`: *"Add seed_fresh_baseline command for clean Supabase baseline dataset"*).
When run with `--reset --confirm-reset`, `_wipe_in_fk_order()` deletes **all** existing `User`, `Pharmacy`, `PharmacyEmployee`, `Order`, `Inventory`, `EmailOTP`, and `AuditLog` records before creating these **21 accounts**:

| Name | Username | Email | Role | Password | Account Status (Configured) | Source | Verification |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Ahsan Mahmood | `dc_superadmin` | `superadmin@dispensarycare.com` | `SUPERADMIN` | `DC_Admin#2026!Secure` | Active, Email Verified | `seed_fresh_baseline.py` | **Unconfirmed** (DB unavailable) |
| Tariq Mehmood | `owner_crescent` | `owner.crescent@dispensarycare.com` | `PHARMACY_OWNER` (Crescent Care Pharmacy) | `DC_Owner#2026!1` | Active, Email Verified | `seed_fresh_baseline.py` | **Unconfirmed** (DB unavailable) |
| Sanaullah Khan | `owner_greenleaf` | `owner.greenleaf@dispensarycare.com` | `PHARMACY_OWNER` (GreenLeaf Pharmacy) | `DC_Owner#2026!2` | Active, Email Verified | `seed_fresh_baseline.py` | **Unconfirmed** (DB unavailable) |
| Faisal Qureshi | `owner_margalla` | `owner.margalla@dispensarycare.com` | `PHARMACY_OWNER` (Margalla Medicos) | `DC_Owner#2026!3` | Active, Email Verified | `seed_fresh_baseline.py` | **Unconfirmed** (DB unavailable) |
| Nadia Javed | `owner_potohar` | `owner.potohar@dispensarycare.com` | `PHARMACY_OWNER` (Potohar Wellness Pharmacy) | `DC_Owner#2026!4` | Active, Email Verified | `seed_fresh_baseline.py` | **Unconfirmed** (DB unavailable) |
| Kamran Haider | `owner_indus` | `owner.indus@dispensarycare.com` | `PHARMACY_OWNER` (Indus Valley Chemist) | `DC_Owner#2026!5` | Active, Email Verified | `seed_fresh_baseline.py` | **Unconfirmed** (DB unavailable) |
| Farhan Ali | `staff_crescent_mgr` | `staff.manager.crescent@dispensarycare.com` | `PHARMACY_EMPLOYEE` (Operations Manager @ Crescent Care) | `DC_Staff#2026!Demo` | Active, Email Verified | `seed_fresh_baseline.py` | **Unconfirmed** (DB unavailable) |
| Hina Riaz | `staff_crescent_pharm` | `staff.pharmacist.crescent@dispensarycare.com` | `PHARMACY_EMPLOYEE` (Licensed Pharmacist @ Crescent Care) | `DC_Staff#2026!Demo` | Active, Email Verified | `seed_fresh_baseline.py` | **Unconfirmed** (DB unavailable) |
| Bilal Ahmed | `staff_crescent_cashier` | `staff.cashier.crescent@dispensarycare.com` | `PHARMACY_EMPLOYEE` (Counter Cashier @ Crescent Care) | `DC_Staff#2026!Demo` | Active, Email Verified (`can_change_password=False`) | `seed_fresh_baseline.py` | **Unconfirmed** (DB unavailable) |
| Ayesha Siddiqui | `staff_greenleaf_pharm` | `staff.pharmacist.greenleaf@dispensarycare.com` | `PHARMACY_EMPLOYEE` (Senior Pharmacist @ GreenLeaf) | `DC_Staff#2026!Demo` | Active, Email Verified | `seed_fresh_baseline.py` | **Unconfirmed** (DB unavailable) |
| Usman Ghani | `staff_greenleaf_inv` | `staff.inventory.greenleaf@dispensarycare.com` | `PHARMACY_EMPLOYEE` (Inventory Controller @ GreenLeaf) | `DC_Staff#2026!Demo` | Active, Email Verified | `seed_fresh_baseline.py` | **Unconfirmed** (DB unavailable) |
| Zainab Raza | `staff_margalla_mgr` | `staff.manager.margalla@dispensarycare.com` | `PHARMACY_EMPLOYEE` (Store Manager @ Margalla) | `DC_Staff#2026!Demo` | Active, Email Verified | `seed_fresh_baseline.py` | **Unconfirmed** (DB unavailable) |
| Hamza Tariq | `staff_margalla_orders` | `staff.orders.margalla@dispensarycare.com` | `PHARMACY_EMPLOYEE` (Order Dispatcher @ Margalla) | `DC_Staff#2026!Demo` | Active, Email Verified | `seed_fresh_baseline.py` | **Unconfirmed** (DB unavailable) |
| Saad Malik | `staff_potohar_pharm` | `staff.pharmacist.potohar@dispensarycare.com` | `PHARMACY_EMPLOYEE` (Dispensing Pharmacist @ Potohar) | `DC_Staff#2026!Demo` | Active, Email Verified | `seed_fresh_baseline.py` | **Unconfirmed** (DB unavailable) |
| Mahnoor Aziz | `staff_potohar_cashier` | `staff.cashier.potohar@dispensarycare.com` | `PHARMACY_EMPLOYEE` (POS Cashier @ Potohar) | `DC_Staff#2026!Demo` | Active, Email Verified | `seed_fresh_baseline.py` | **Unconfirmed** (DB unavailable) |
| Waqas Bhatti | `staff_indus_mgr` | `staff.manager.indus@dispensarycare.com` | `PHARMACY_EMPLOYEE` (Pharmacy Manager @ Indus Valley) | `DC_Staff#2026!Demo` | Active, Email Verified | `seed_fresh_baseline.py` | **Unconfirmed** (DB unavailable) |
| Zoya Khan | `cust_zoya` | `customer.zoya@dispensarycare.com` | `CUSTOMER` | `DC_Customer#2026!Demo` | Active, Email Verified | `seed_fresh_baseline.py` | **Unconfirmed** (DB unavailable) |
| Omar Farooq | `cust_omar` | `customer.omar@dispensarycare.com` | `CUSTOMER` | `DC_Customer#2026!Demo` | Active, Email Verified | `seed_fresh_baseline.py` | **Unconfirmed** (DB unavailable) |
| Fatima Zahra | `cust_fatima` | `customer.fatima@dispensarycare.com` | `CUSTOMER` | `DC_Customer#2026!Demo` | Active, Email Verified | `seed_fresh_baseline.py` | **Unconfirmed** (DB unavailable) |
| Hassan Raza | `cust_hassan` | `customer.hassan@dispensarycare.com` | `CUSTOMER` | `DC_Customer#2026!Demo` | Active, Email Verified | `seed_fresh_baseline.py` | **Unconfirmed** (DB unavailable) |
| Maryam Nawazish | `cust_maryam` | `customer.maryam@dispensarycare.com` | `CUSTOMER` | `DC_Customer#2026!Demo` | Active, Email Verified | `seed_fresh_baseline.py` | **Unconfirmed** (DB unavailable) |

---

### 2.2 Legacy Seeder & Documentation Accounts (`seed_demo_data.py` & `SAMPLE_ACCOUNTS.md`)

Defined in `backend/apps/accounts/management/commands/seed_demo_data.py` and documented in `SAMPLE_ACCOUNTS.md` (**19 accounts** total, including 2 backward-compatibility owner aliases):

| Name | Username | Email | Role | Password | Account Status (Configured) | Source | Verification |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Platform Administrator | `super_admin` | `admin@dispensarycare.com` | `SUPERADMIN` | `AdminPass123!` | Active, Email Verified | `seed_demo_data.py`, `SAMPLE_ACCOUNTS.md` | **Unconfirmed** (DB unavailable) |
| Tariq Mahmood | `customer_tariq` | `tariq.customer@example.com` | `CUSTOMER` | `CustomerPass123!` | Active, Email Verified | `seed_demo_data.py`, `SAMPLE_ACCOUNTS.md` | **Unconfirmed** (DB unavailable) |
| Ayesha Bibi | `customer_ayesha` | `ayesha.customer@example.com` | `CUSTOMER` | `CustomerPass123!` | Active, Email Verified | `seed_demo_data.py`, `SAMPLE_ACCOUNTS.md` | **Unconfirmed** (DB unavailable) |
| Usman Ali | `customer_usman` | `usman.customer@example.com` | `CUSTOMER` | `CustomerPass123!` | Active, Email Verified | `seed_demo_data.py`, `SAMPLE_ACCOUNTS.md` | **Unconfirmed** (DB unavailable) |
| Bilal Hassan | `customer_bilal` | `bilal.customer@example.com` | `CUSTOMER` | `CustomerPass123!` | Active, Email Verified | `seed_demo_data.py`, `SAMPLE_ACCOUNTS.md` | **Unconfirmed** (DB unavailable) |
| Zainab Fatima | `customer_unverified` | `zainab.unverified@example.com` | `CUSTOMER` | `CustomerPass123!` | Active, **Unverified** (`is_email_verified=False`) | `seed_demo_data.py`, `SAMPLE_ACCOUNTS.md` | **Unconfirmed** (DB unavailable) |
| Hamza Khan | `regular_customer` | `customer@dispensarycare.com` | `CUSTOMER` | `CustomerPass123!` | Active, Email Verified | `seed_demo_data.py`, `SAMPLE_ACCOUNTS.md`, `frontend/test_workflow.js`, `frontend/capture_screenshots.js` | **Unconfirmed** (DB unavailable) |
| Dr. Tariq Shaheen | `owner_shaheen` | `owner@shaheen.com` | `PHARMACY_OWNER` (Shaheen Chemist - APPROVED) | `OwnerPass123!` | Active, Email Verified | `seed_demo_data.py`, `SAMPLE_ACCOUNTS.md` | **Unconfirmed** (DB unavailable) |
| Dr. Tariq Shaheen (Alias) | `owner_b` | `owner_b@dispensarycare.com` | `PHARMACY_OWNER` (Alias) | `OwnerPass123!` | Active, Email Verified | `seed_demo_data.py`, `frontend/test_workflow.js`, `frontend/capture_screenshots.js` | **Unconfirmed** (DB unavailable) |
| Rehman Ali | `owner_alrehman` | `owner@alrehman.com` | `PHARMACY_OWNER` (Al-Rehman Medicose - PENDING) | `OwnerPass123!` | Active, Email Verified | `seed_demo_data.py`, `SAMPLE_ACCOUNTS.md` | **Unconfirmed** (DB unavailable) |
| Rehman Ali (Alias) | `owner_a` | `owner_a@dispensarycare.com` | `PHARMACY_OWNER` (Alias) | `OwnerPass123!` | Active, Email Verified | `seed_demo_data.py` | **Unconfirmed** (DB unavailable) |
| Farhan Khan | `owner_khyber` | `owner@khyberchemist.com` | `PHARMACY_OWNER` (Khyber Medical Store - APPROVED) | `OwnerPass123!` | Active, Email Verified | `seed_demo_data.py`, `SAMPLE_ACCOUNTS.md` | **Unconfirmed** (DB unavailable) |
| Dr. M. Arshad | `owner_punjab` | `owner@punjabcare.com` | `PHARMACY_OWNER` (Punjab Pharmacy Care - APPROVED) | `OwnerPass123!` | Active, Email Verified | `seed_demo_data.py`, `SAMPLE_ACCOUNTS.md` | **Unconfirmed** (DB unavailable) |
| Sajjad Ahmed | `owner_capital` | `owner@capitalhub.com` | `PHARMACY_OWNER` (Capital Chemist Hub - APPROVED) | `OwnerPass123!` | Active, Email Verified | `seed_demo_data.py`, `SAMPLE_ACCOUNTS.md` | **Unconfirmed** (DB unavailable) |
| Khalid Mehmood | `manager_khalid` | `khalid.manager@shaheen.com` | `PHARMACY_EMPLOYEE` (Operations Manager @ Shaheen) | `ManagerPass123!` | Active, Email Verified | `seed_demo_data.py`, `SAMPLE_ACCOUNTS.md` | **Unconfirmed** (DB unavailable) |
| Dr. Sara Qureshi | `pharmacist_sara` | `sara.pharm@shaheen.com` | `PHARMACY_EMPLOYEE` (Licensed Pharmacist @ Shaheen) | `PharmPass123!` | Active, Email Verified | `seed_demo_data.py`, `SAMPLE_ACCOUNTS.md` | **Unconfirmed** (DB unavailable) |
| Ali Ahmad | `cashier_ali` | `ali.cashier@shaheen.com` | `PHARMACY_EMPLOYEE` (Head Cashier @ Shaheen) | `CashierPass123!` | Active, Email Verified | `seed_demo_data.py`, `SAMPLE_ACCOUNTS.md` | **Unconfirmed** (DB unavailable) |
| Asif Raza | `inv_asif` | `asif.inventory@shaheen.com` | `PHARMACY_EMPLOYEE` (Inventory Manager @ Shaheen) | `InvPass123!` | Active, Email Verified | `seed_demo_data.py`, `SAMPLE_ACCOUNTS.md` | **Unconfirmed** (DB unavailable) |
| Hassan Raza | `order_hassan` | `hassan.orders@shaheen.com` | `PHARMACY_EMPLOYEE` (Order Handler @ Shaheen) | `OrderPass123!` | Active, Email Verified | `seed_demo_data.py`, `SAMPLE_ACCOUNTS.md` | **Unconfirmed** (DB unavailable) |

---

### 2.3 Additional Demo Staff Seeder (`seed_sample_staff.py`)

Defined in `backend/apps/accounts/management/commands/seed_sample_staff.py` (**4 accounts**, targeting pharmacies from `seed_demo_data.py`):

| Name | Username | Email | Role | Password | Account Status (Configured) | Source | Verification |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Zainab Noor | `demo_pharm_khyber` | `demo.pharmacist.khyber@dispensarycare.com` | `PHARMACY_EMPLOYEE` (Pharmacist @ Khyber Medical Store) | `DemoStaff123!` | Active, Email Verified | `seed_sample_staff.py` | **Unconfirmed** (DB unavailable) |
| Bilal Raza | `demo_cashier_punjab` | `demo.cashier.punjab@dispensarycare.com` | `PHARMACY_EMPLOYEE` (Cashier @ Punjab Pharmacy Care) | `DemoStaff123!` | Active, Email Verified | `seed_sample_staff.py` | **Unconfirmed** (DB unavailable) |
| Omar Farooq | `demo_mgr_capital` | `demo.manager.capital@dispensarycare.com` | `PHARMACY_EMPLOYEE` (Manager @ Capital Chemist Hub) | `DemoStaff123!` | Active, Email Verified | `seed_sample_staff.py` | **Unconfirmed** (DB unavailable) |
| Imran Qureshi | `demo_locked_shaheen` | `demo.restricted.shaheen@dispensarycare.com` | `PHARMACY_EMPLOYEE` (Order Dispatcher @ Shaheen, `can_change_password=False`) | `DemoStaff123!` | Active, Email Verified | `seed_sample_staff.py` | **Unconfirmed** (DB unavailable) |

---

### 2.4 Hardcoded Credentials in Frontend Scripts

- **Frontend UI Components** (`AdminLogin.tsx`, `CustomerLogin.tsx`, `PharmacyLogin.tsx`, `AuthModal.tsx`): **No hardcoded test credentials** found.
- **Frontend E2E / Screenshot Scripts** (`frontend/test_workflow.js`, `frontend/capture_screenshots.js`): Hardcode legacy `seed_demo_data.py` credentials:
  - `regular_customer` / `CustomerPass123!`
  - `owner_b` / `OwnerPass123!`

---

### 2.5 Automated Test Accounts (`backend/apps/*/tests.py`)

These accounts are created **ephemerally** inside Django's isolated test database during `python manage.py test` and are never persisted to the live database:

- **`accounts/tests.py`**:
  - `admin_user` (`admin@dispensarycare.com` / `AdminPassword123!`, `SUPERADMIN`)
  - `customer_user` (`customer@example.com` / `CustomerPassword123!`, `CUSTOMER`)
  - `cust_recover` (`cust_recover@example.com` / `OldPassword123!`, `CUSTOMER`)
  - `owner_recover` (`owner_recover@example.com` / `OwnerPassword123!`, `PHARMACY_OWNER`)
  - `admin_recover` (`admin_recover@example.com` / `AdminPassword123!`, `SUPERADMIN`)
  - `owner_staff_test` (`owner_staff_test@example.com` / `OwnerPassword123!`, `PHARMACY_OWNER`)
  - Dynamic test registrations: `hamza.tariq@example.com`, `new_pharm@example.com`, `locked.staff@example.com`
- **`inventory/tests.py`**:
  - `owner_a` (`owner_a@test.com` / `OwnerPass123!`)
  - `owner_b` (`owner_b@test.com` / `OwnerPass123!`)
  - `owner_c` (`owner_c@test.com` / `OwnerPass123!`)
  - `owner_d` (`owner_d@test.com` / `OwnerPass123!`)
- **`orders/tests.py`**:
  - `owner_alpha` (`alpha@test.com` / `OwnerPass123!`)
  - `owner_beta` (`beta@test.com` / `OwnerPass123!`)
  - `patient_tariq` (`tariq@test.com` / `CustomerPass123!`)
  - `unverified_user` (`unverified@test.com` / `CustomerPass123!`)
- **`pharmacies/tests.py`**:
  - `super_admin` (`admin@dispensarycare.com` / `AdminPass123!`)
  - `owner_a` (`owner_a@pharmacy.com` / `OwnerPass123!`)
  - `owner_b` (`owner_b@pharmacy.com` / `OwnerPass123!`)
  - `regular_customer` (`customer@example.com` / `CustomerPass123!`)
  - `emp_b_isolated` (`emp_iso@b.com` / `Password123!`)
  - `owner_c` (`c@pharmacy.com` / `Password123!`), `owner_d` (`d@pharmacy.com` / `Password123!`), `owner_c_radius` (`c_rad@pharmacy.com` / `Password123!`), and `employee_b1`.

---

## 3. Audit Analysis & Findings

### 3.1 Previous Testing Setup & Cleanup Findings
- The project contains **two competing seeder systems**:
  1. **Legacy seeder (`seed_demo_data.py` + `seed_sample_staff.py`)**: 23 accounts (`super_admin`, `owner_shaheen`, `customer_tariq`, etc.), documented in `SAMPLE_ACCOUNTS.md`.
  2. **New baseline seeder (`seed_fresh_baseline.py`)**: 21 accounts (`dc_superadmin`, `owner_crescent`, `cust_zoya`, etc.), added in commit `6057647` with a destructive `--reset --confirm-reset` mode (`_wipe_in_fk_order()`) designed to wipe all old accounts and seed a clean baseline on Supabase.
- **Cleanup Verification:** Because neither the remote Supabase database nor a local SQLite database is accessible from this workspace, **it cannot be verified whether `--reset --confirm-reset` was actually executed against the target database**, or whether legacy accounts (`super_admin`, `owner_shaheen`, `regular_customer`, etc.) still exist alongside or instead of the new baseline accounts.

### 3.2 Expected New Accounts & Missing Accounts
- **Expected New Baseline (`seed_fresh_baseline.py`):** 21 accounts (1 Super Admin, 5 Pharmacy Owners, 10 Pharmacy Staff, 5 Customers).
- **Status:** All 21 are **Unconfirmed** in the live database due to missing database connectivity.

### 3.3 Duplicate, Conflicting, or Outdated Records in Codebase
1. **Documentation & Script Drift:**
   - `SAMPLE_ACCOUNTS.md`, `PROJECT_STATUS.md`, and `CHANGELOG.md` still reference `seed_demo_data` and the old credentials (`super_admin`, `AdminPass123!`, `owner_shaheen`, `customer_tariq`), not `seed_fresh_baseline.py` (`dc_superadmin`, `DC_Admin#2026!Secure`).
   - `frontend/test_workflow.js` and `frontend/capture_screenshots.js` still hardcode `regular_customer` and `owner_b` from `seed_demo_data.py`—these scripts will fail against a database seeded only with `seed_fresh_baseline.py`.
2. **Email / Username Overlaps Across Seeders & Tests:**
   - `admin@dispensarycare.com` is used by `seed_demo_data.py` (`super_admin`), `accounts/tests.py` (`admin_user`), and `pharmacies/tests.py` (`super_admin`).
   - `owner_a` / `owner_b` appear as backward-compatibility aliases in `seed_demo_data.py` and as test users in `inventory/tests.py` and `pharmacies/tests.py`.

### 3.4 Production Account Misclassification Risk
- All seeder emails use `@dispensarycare.com`, `@example.com`, or demo pharmacy domains (`@shaheen.com`, `@alrehman.com`, `@khyberchemist.com`, `@punjabcare.com`, `@capitalhub.com`), and `seed_fresh_baseline.py` uses `DEMO-LIC-*` license numbers.
- However, because `seed_fresh_baseline.py --reset --confirm-reset` performs `User.objects.all().delete()`, running it on a shared database would also delete any real/production users if any existed. Live DB inspection is required before assuming which accounts are test vs. real.

---

## 4. Final Summary Counts

1. **Total Verified (Database-Confirmed) Test Accounts:** **0** *(Database inaccessible in current workspace)*
2. **Total Unverified / Configured Test Accounts:** **44** persistent/seeder accounts across project seeders (**21** in `seed_fresh_baseline.py` + **19** in `seed_demo_data.py` + **4** in `seed_sample_staff.py`), plus **~22** ephemeral accounts in automated `tests.py` suites.
3. **Seeder Accounts Grouped by Role:**
   - `SUPERADMIN`: **2** (`dc_superadmin` [new], `super_admin` [legacy])
   - `PHARMACY_OWNER`: **12** (5 in `seed_fresh_baseline.py` + 5 primary & 2 aliases in `seed_demo_data.py`)
   - `PHARMACY_EMPLOYEE`: **19** (10 in `seed_fresh_baseline.py` + 5 in `seed_demo_data.py` + 4 in `seed_sample_staff.py`)
   - `CUSTOMER`: **11** (5 in `seed_fresh_baseline.py` + 6 in `seed_demo_data.py`)
4. **Missing Expected Accounts:** Cannot be determined without live database access; all 21 `seed_fresh_baseline.py` accounts are unconfirmed.
5. **Suspicious / Conflicting Records:**
   - `SAMPLE_ACCOUNTS.md`, `frontend/test_workflow.js`, and `frontend/capture_screenshots.js` are out of sync with `seed_fresh_baseline.py`.
   - `seed_sample_staff.py` targets pharmacy names from `seed_demo_data.py` (`Shaheen Chemist`, `Khyber Medical Store`, `Punjab Pharmacy Care`, `Capital Chemist Hub`), which do not exist if only `seed_fresh_baseline.py` was run.
6. **Findings on Previous Test Account Cleanup:**
   - `seed_fresh_baseline.py` implements the requested wipe-and-reseed mechanism (`--reset --confirm-reset` -> `_wipe_in_fk_order()`), but **whether it was executed on the active Supabase/PostgreSQL database cannot be verified** without database credentials/access.

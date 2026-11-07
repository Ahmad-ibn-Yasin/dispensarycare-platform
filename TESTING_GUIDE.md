# DispensaryCare — Testing & Quality Assurance Guide

## 1. Testing Philosophy

DispensaryCare handles critical health inventory, financial transactions, and multi-tenant pharmacy records. Testing is organized around four core pillars:

1. **System Health & Connectivity:** Verifying API availability, CORS headers, and database readiness.
2. **Multi-Tenant Security Isolation:** Proving that Pharmacy A cannot read, update, or delete Pharmacy B's inventory, sales, or financials under any circumstances.
3. **Inventory Concurrency & Invariants:** Validating that race conditions during simultaneous counter sales and online orders never cause stock to become negative or oversold.
4. **Client Interface & Build Integrity:** Validating TypeScript type-safety, responsive layouts, and zero-error frontend builds.

---

## 2. Test Execution Commands

### 2.1 Backend Tests (Django)

Activate the backend virtual environment first:
```bash
cd backend
.\venv\Scripts\Activate.ps1   # Windows PowerShell
# or: source venv/bin/activate # Linux / macOS
```

#### Run All Test Suites
```bash
python manage.py test
```

#### Validate OpenAPI Schema Integrity
```bash
python manage.py spectacular --validate
```

#### Perform System Architecture Check
```bash
python manage.py check
```

---

### 2.2 Healthcheck Verification Script

Run the following command to test API response and database connection directly:
```bash
python -c "
import os, django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'dispensarycare.settings')
django.setup()
from django.test import RequestFactory
from dispensarycare.urls import health_check

rf = RequestFactory()
request = rf.get('/api/health/')
response = health_check(request)
assert response.status_code == 200
print('✅ HEALTH CHECK PASSED:', response.data)
"
```

---

### 2.3 Frontend Tests & Build Verification

```bash
cd frontend
# Verify TypeScript types and Vite production bundle
npm run build
```

Expected output:
```
✓ built in <1s with 0 errors
```

---

## 3. Concurrency & Race Condition Test Strategy

To verify the 4-state inventory model ($\text{total} = \text{available} + \text{reserved} + \text{sold}$), concurrency test scripts simulate 50 simultaneous checkout requests against a single medicine batch with only 10 available units:

- **Expected Outcome:** Exactly 10 requests succeed; 40 requests receive HTTP 400 (`Insufficient Stock`).
- **Invariant Check:** `available_stock == 0`, `reserved_stock == 10`, `total_stock == 10`.

---

## 4. Tenant Isolation Verification Protocol

Tenant tests authenticate as `user_pharmacy_1` and attempt:
1. `GET /api/inventory/medicines/?pharmacy_id=2` -> Must return **only** medicines belonging to Pharmacy 1 or HTTP 403 Forbidden.
2. `PATCH /api/inventory/medicines/{pharmacy_2_item_id}/` -> Must return **HTTP 404** or **HTTP 403**.
3. `GET /api/reports/financial/` -> Must calculate profits exclusively from Pharmacy 1's sales and expense tables.

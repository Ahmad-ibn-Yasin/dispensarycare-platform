# DispensaryCare — Project Overview

## 1. Vision & Problem Statement

### 1.1 The Independent Pharmacy Challenge
Independent community pharmacies in developing and regional markets face severe operational bottlenecks:
- **Manual Logbooks & Erroneous Records:** Inability to accurately monitor thousands of Stock Keeping Units (SKUs) leading to stockouts, misplaced items, and financial shrinkage.
- **Stock Expiry Losses:** Failure to practice First-Expiry-First-Out (FEFO) results in expired drugs remaining on shelves, resulting in dead capital and regulatory penalties.
- **Lack of Digitized Sales:** Counter transactions are written on paper or generic registers with no automatic deduction from central inventory.
- **Fragmented Supplier Records:** Supplier invoices, credit terms, and purchase histories are often scattered and unsearchable.

### 1.2 The Patient / Customer Challenge
- **Medicine Scarcity & Running Between Stores:** Patients waste hours driving from one pharmacy to another seeking prescribed medications.
- **Price Disparities:** Significant price variations exist for the same formulation across retail stores without transparency.
- **No Direct Discovery:** Consumers lack a centralized digital directory to identify registered pharmacies near them with active operating hours.

### 1.3 The DispensaryCare Solution
DispensaryCare unites both domains into a cohesive, high-performance platform:
- **For Pharmacy Owners:** A specialized SaaS operational dashboard handling batches, expiry alerts, counter POS billing, supplier purchases, and financial reports.
- **For Retail Customers:** A localized digital marketplace powered by OpenStreetMap allowing users to find nearby pharmacies, compare prices, check real-time stock, and place orders with cash payment (Counter Pickup or Home Delivery).

---

## 2. Business Model

DispensaryCare operates on a sustainable dual-revenue hybrid model:

```
                          ┌──────────────────────────┐
                          │   DispensaryCare Model   │
                          └─────────────┬────────────┘
                                        │
                 ┌──────────────────────┴──────────────────────┐
                 ▼                                             ▼
       ┌───────────────────┐                         ┌───────────────────┐
       │     B2B SaaS      │                         │  B2C Marketplace  │
       │ Subscription Fee  │                         │ Transaction Flow  │
       └───────────────────┘                         └───────────────────┘
       • Monthly / Yearly Plans                      • Community Marketplace
       • Starter, Pro, Enterprise                    • Cash on Delivery (COD)
       • Feature-gated by Plan                       • In-Store Counter Pickup
```

### 2.1 B2B Subscription Tiers (Configurable via Admin)
- **Starter Plan:** Up to 500 SKUs, 2 employee accounts, counter POS, basic sales reports.
- **Professional Plan:** Up to 3,000 SKUs, 5 employee accounts, supplier & purchase tracking, expiry alerts, profit & loss statements.
- **Enterprise Plan:** Unlimited SKUs, unlimited staff, full financial accounting, priority customer support, marketplace featured listing.

---

## 3. Core Functional Modules

### 3.1 B2B Pharmacy Management System (PMS)
1. **Interactive Dashboard:** Live metrics for total sales, purchases, stock valuation, gross profit, low-stock notifications, and imminent expiry alerts.
2. **Batch & Inventory Management:** 
   - Medicine profile: Name, Generic formula, Category, Brand, Strength, Form (Tablets, Syrup, Injection).
   - Multi-batch tracking: Batch number, Expiry date, Cost Price, Selling Price.
   - 4-State Inventory logic: Total, Available, Reserved, Sold.
3. **Purchases & Suppliers:**
   - Vendor directory with contact numbers and tax registration.
   - Purchase invoice logging with automatic inventory and batch replenishment.
4. **Counter Sales & POS:**
   - Quick search by brand/generic name or batch.
   - Auto-calculation of item subtotals, discounts, tax, and net payable.
   - Instant printable receipt and stock deduction.
   - Sales returns handling with stock restock/damage marking.
5. **Operational Expenses:**
   - Categorized recording (Rent, Salaries, Utilities, Logistics).
   - Real-time deduction in Net Profit statements.
6. **Financial & Analytical Reports:**
   - Period-based Sales, Purchase, and Expense reports.
   - Gross Profit (Sales - Cost of Goods Sold) and Net Profit (Gross Profit - Expenses).
   - Total inventory valuation based on current cost price.

### 3.2 B2C Multi-Pharmacy Marketplace
1. **Nearby Pharmacy Locator:**
   - Geolocation search using OpenStreetMap coordinates (lat/lng).
   - Pharmacy information: Address, phone number, opening/closing hours, rating.
2. **Universal Medicine Catalog:**
   - Search across all approved pharmacies in the user's city/radius.
   - Dynamic price comparison table showcasing which local pharmacy offers the best rate.
3. **Shopping Cart & Checkout:**
   - Cart validation ensuring selected items belong to an active, verified pharmacy.
   - Choice between Store Pickup or Home Delivery.
   - Initial payment method: Cash (Cash on Pickup / Cash on Delivery).
4. **Order Tracking:**
   - Status updates: `PENDING` ➔ `ACCEPTED` ➔ `PREPARING` ➔ `READY_FOR_PICKUP` / `OUT_FOR_DELIVERY` ➔ `COMPLETED`.
   - Real-time stock reservation upon pharmacy acceptance.

---

## 4. Key Non-Functional Requirements

- **Strict Tenant Isolation:** Every pharmacy's private inventory, customer records, supplier bills, sales, and financial reports are isolated at the database query level via authenticated tenant filters. One pharmacy can never view or modify another's data.
- **Concurrency & Anti-Overselling:** Atomic database transactions (`select_for_update`) ensure that physical sales and online marketplace orders never oversell the same batch.
- **Extensible Architecture:** Django REST framework API and React TypeScript decoupled architecture enables effortless addition of payment gateways (Stripe, JazzCash, EasyPaisa) and mobile platforms.

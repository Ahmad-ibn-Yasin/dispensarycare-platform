# DispensaryCare — Relational Database Design

## 1. Overview & Principles

The database architecture for **DispensaryCare** is designed around third normal form (3NF) principles, multi-tenant isolation, data integrity, and high-performance querying under concurrent transactions.

### Key Architectural Tenets:
1. **Tenant Isolation:** Every pharmacy-specific model contains a foreign key to `pharmacies.Pharmacy`. Backend querysets enforce strict filtering using the requesting user's pharmacy context.
2. **Batch-Level Traceability:** Medicines are never tracked solely by generic count; instead, each physical stock intake creates or increments an explicit `MedicineBatch` with its own batch number, expiry date, purchase cost, and selling price.
3. **Atomic 4-State Inventory Concurrency:** Prevents overselling across simultaneous counter POS sales and online marketplace orders.
4. **Auditability:** All stock inflows, sales deductions, reservations, returns, and adjustments generate records in `StockMovement` logs.

---

## 2. Entity-Relationship (ER) Overview

```
 [User (accounts)] ──1:1── [Pharmacy (pharmacies)] ──1:N── [PharmacyEmployee]
         │                          │
         │                          ├──1:N── [Supplier (suppliers_purchases)]
         │                          ├──1:N── [Purchase (suppliers_purchases)] ──1:N── [PurchaseItem]
         │                          ├──1:N── [MedicineCategory (inventory)]
         │                          ├──1:N── [Medicine (inventory)] ──1:N── [MedicineBatch]
         │                          │                                           ▲
         │                          ├──1:N── [Sale (sales)] ──1:N── [SaleItem] ─┤
         │                          ├──1:N── [Expense (expenses)]               │
         │                          ├──1:N── [Order (orders)] ──1:N── [OrderItem]
         │                          └──1:N── [PharmacySubscription (subscriptions)]
         ▼
  [Customer Review (reviews)]
```

---

## 3. Core Database Entities

### 3.1 `accounts` App

#### `accounts_user`
| Field | Type | Modifiers / Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | BigAutoField | Primary Key | Unique user identifier |
| `username` | VarChar(150) | Unique, Indexed | Username / Login identifier |
| `email` | VarChar(254) | Unique, Indexed | Email address |
| `password` | VarChar(128) | Not Null | Argon2 / PBKDF2 hashed password |
| `role` | VarChar(20) | Choices, Indexed | `SUPERADMIN`, `PHARMACY_OWNER`, `PHARMACY_EMPLOYEE`, `CUSTOMER` |
| `phone_number` | VarChar(20) | Nullable | Contact phone number |
| `address` | Text | Nullable | Street address |
| `city` | VarChar(100) | Nullable, Indexed | City for marketplace filtering |
| `latitude` | Decimal(9,6) | Nullable | Geolocation latitude |
| `longitude` | Decimal(9,6) | Nullable | Geolocation longitude |
| `profile_picture`| VarChar(100) | Nullable | File path in media directory |
| `created_at` | DateTime | Auto_Now_Add | Account creation timestamp |
| `updated_at` | DateTime | Auto_Now | Last modification timestamp |

---

### 3.2 `pharmacies` App

#### `pharmacies_pharmacy`
| Field | Type | Modifiers / Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | BigAutoField | Primary Key | Unique pharmacy ID |
| `owner_id` | BigInt | FK -> `accounts_user`, 1:1, OnDelete=CASCADE | Pharmacy owner account |
| `name` | VarChar(255) | Indexed | Registered trade name of pharmacy |
| `license_number`| VarChar(100) | Unique, Indexed | Official Drug Regulatory License No. |
| `license_document`| VarChar(255)| Nullable | Uploaded verification certificate |
| `is_verified` | Boolean | Default=False, Indexed | Super Admin approval status |
| `phone_number`| VarChar(20) | Not Null | Store contact phone |
| `email` | VarChar(254) | Nullable | Store contact email |
| `address` | Text | Not Null | Physical storefront address |
| `city` | VarChar(100) | Indexed | Operating city |
| `latitude` | Decimal(9,6) | Not Null, Indexed | GPS latitude for OpenStreetMap |
| `longitude` | Decimal(9,6) | Not Null, Indexed | GPS longitude for OpenStreetMap |
| `opening_time`| Time | Default='08:00:00' | Daily opening hour |
| `closing_time`| Time | Default='23:00:00' | Daily closing hour |
| `is_active` | Boolean | Default=True | Operating switch |
| `created_at` | DateTime | Auto_Now_Add | Registration timestamp |

#### `pharmacies_pharmacyemployee`
| Field | Type | Modifiers / Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | BigAutoField | Primary Key | Unique employee assignment ID |
| `pharmacy_id` | BigInt | FK -> `pharmacy`, OnDelete=CASCADE | Associated pharmacy |
| `user_id` | BigInt | FK -> `accounts_user`, 1:1, OnDelete=CASCADE | User account |
| `can_manage_inventory` | Boolean | Default=True | Permission to edit medicines/batches |
| `can_process_sales` | Boolean | Default=True | Permission to operate POS counter |
| `can_view_reports` | Boolean | Default=False | Restricts access to P&L/financials |
| `can_manage_orders` | Boolean | Default=True | Permission to accept online orders |

---

### 3.3 `inventory` App

#### `inventory_medicinecategory`
| Field | Type | Modifiers / Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | BigAutoField | Primary Key | Category identifier |
| `pharmacy_id` | BigInt | FK -> `pharmacy`, Nullable (Global/Local) | Owning pharmacy or system-wide |
| `name` | VarChar(100) | Indexed | Category name (e.g., Antibiotics, Analgesics) |
| `description` | Text | Blank | Optional category notes |

#### `inventory_medicine`
| Field | Type | Modifiers / Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | BigAutoField | Primary Key | Unique medicine SKU ID |
| `pharmacy_id` | BigInt | FK -> `pharmacy`, OnDelete=CASCADE, Indexed | Tenant isolation foreign key |
| `category_id` | BigInt | FK -> `medicinecategory`, Nullable | Therapeutic classification |
| `name` | VarChar(255) | Indexed | Brand name (e.g. Panadol, Augmentin) |
| `generic_name`| VarChar(255) | Indexed | Generic molecule (e.g. Paracetamol) |
| `brand` | VarChar(150) | Blank | Manufacturer / Pharma company |
| `strength` | VarChar(100) | Blank | Strength (e.g. 500mg, 10ml, 250mg/5ml) |
| `form` | VarChar(50) | Choices | Tablet, Capsule, Syrup, Injection, Ointment |
| `description` | Text | Blank | Usage and dosage instructions |
| `min_stock_alert`| Integer | Default=10 | Threshold triggering Low Stock Alert |
| `is_prescription_required` | Boolean | Default=False | Regulatory flag |
| `is_active` | Boolean | Default=True | Active for marketplace & counter |

#### `inventory_medicinebatch`
| Field | Type | Modifiers / Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | BigAutoField | Primary Key | Unique batch ID |
| `medicine_id` | BigInt | FK -> `medicine`, OnDelete=CASCADE, Indexed | Parent medicine SKU |
| `batch_number`| VarChar(100) | Indexed | Physical batch/lot number on box |
| `expiry_date` | Date | Indexed | Expiration date |
| `purchase_price`| Decimal(10,2)| Not Null | Cost of Goods Sold (COGS) unit price |
| `selling_price` | Decimal(10,2)| Not Null | Retail price per unit |
| `total_stock` | Integer | Check(total_stock >= 0) | Cumulative incoming stock |
| `available_stock` | Integer | Check(available_stock >= 0) | Stock ready for immediate sale |
| `reserved_stock` | Integer | Check(reserved_stock >= 0) | Stock locked in active online orders |
| `sold_stock` | Integer | Check(sold_stock >= 0) | Cumulative finalized units sold |

#### `inventory_stockmovement`
| Field | Type | Modifiers / Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | BigAutoField | Primary Key | Audit log ID |
| `batch_id` | BigInt | FK -> `medicinebatch`, OnDelete=CASCADE | Affected batch |
| `movement_type`| VarChar(20) | Choices | `PURCHASE`, `SALE_COUNTER`, `ORDER_RESERVED`, `ORDER_RELEASED`, `ORDER_COMPLETED`, `RETURN`, `ADJUSTMENT` |
| `quantity` | Integer | Not Null | Quantity incremented or decremented |
| `reference_id`| VarChar(100) | Blank | Invoice number or Order ID |
| `notes` | Text | Blank | Explanation for adjustments |
| `created_at` | DateTime | Auto_Now_Add, Indexed | Timestamp of modification |

---

### 3.4 `suppliers_purchases` App

#### `suppliers_purchases_supplier`
| Field | Type | Modifiers / Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | BigAutoField | Primary Key | Supplier ID |
| `pharmacy_id` | BigInt | FK -> `pharmacy`, OnDelete=CASCADE | Owning pharmacy |
| `name` | VarChar(255) | Indexed | Distributor / Vendor name |
| `contact_person`| VarChar(150)| Blank | Representative name |
| `phone_number`| VarChar(20) | Not Null | Phone number |
| `email` | VarChar(254) | Blank | Email address |
| `address` | Text | Blank | Warehouse / Office address |

#### `suppliers_purchases_purchase`
| Field | Type | Modifiers / Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | BigAutoField | Primary Key | Purchase record ID |
| `pharmacy_id` | BigInt | FK -> `pharmacy`, OnDelete=CASCADE | Owning pharmacy |
| `supplier_id` | BigInt | FK -> `supplier`, OnDelete=PROTECT | Vendor |
| `invoice_number`| VarChar(100)| Indexed | Supplier's tax invoice reference |
| `purchase_date`| Date | Default=Today | Date invoice received |
| `total_amount`| Decimal(12,2)| Not Null | Cumulative purchase cost |
| `paid_amount` | Decimal(12,2)| Default=0.00 | Amount paid |
| `payment_status`| VarChar(20) | Choices | `PAID`, `PARTIAL`, `UNPAID` |

---

### 3.5 `sales` App

#### `sales_sale` (Counter POS Sales)
| Field | Type | Modifiers / Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | BigAutoField | Primary Key | Physical sale ID |
| `pharmacy_id` | BigInt | FK -> `pharmacy`, OnDelete=CASCADE | Owning pharmacy |
| `served_by_id`| BigInt | FK -> `accounts_user`, Nullable | Cashier / Employee who billed sale |
| `invoice_number`| VarChar(100)| Unique, Indexed | POS printable invoice serial |
| `customer_name`| VarChar(150)| Blank | Walk-in customer name |
| `customer_phone`| VarChar(20) | Blank | Customer phone for receipt SMS |
| `subtotal` | Decimal(12,2)| Not Null | Sum of items before discount |
| `discount_amount`| Decimal(10,2)| Default=0.00 | Total discount applied |
| `net_amount` | Decimal(12,2)| Not Null | Final amount collected |
| `created_at` | DateTime | Auto_Now_Add, Indexed | Time of sale |

---

### 3.6 `orders` App (Marketplace Orders)

#### `orders_order`
| Field | Type | Modifiers / Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | BigAutoField | Primary Key | Marketplace order ID |
| `order_number`| VarChar(50) | Unique, Indexed | Order serial (e.g. `DC-2026-1001`) |
| `pharmacy_id` | BigInt | FK -> `pharmacy`, OnDelete=CASCADE | Fulfilling pharmacy |
| `customer_id` | BigInt | FK -> `accounts_user`, OnDelete=CASCADE | Purchasing customer |
| `fulfillment_type`| VarChar(20)| Choices | `PICKUP`, `HOME_DELIVERY` |
| `status` | VarChar(30) | Choices, Indexed | `PENDING`, `ACCEPTED`, `PREPARING`, `READY_FOR_PICKUP`, `OUT_FOR_DELIVERY`, `COMPLETED`, `CANCELLED`, `REJECTED` |
| `delivery_address`| Text | Blank | Delivery location for home delivery |
| `contact_phone`| VarChar(20) | Not Null | Recipient phone number |
| `total_amount`| Decimal(12,2)| Not Null | Order total |
| `payment_method`| VarChar(20) | Choices | `CASH_ON_PICKUP`, `CASH_ON_DELIVERY` |
| `payment_status`| VarChar(20) | Choices | `UNPAID`, `PAID` |
| `created_at` | DateTime | Auto_Now_Add | Order placement timestamp |

---

### 3.7 `subscriptions` App (B2B SaaS)

#### `subscriptions_subscriptionplan`
| Field | Type | Modifiers / Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | BigAutoField | Primary Key | Plan ID |
| `name` | VarChar(100) | Unique | E.g. Starter, Professional, Enterprise |
| `price_monthly`| Decimal(10,2)| Not Null | Monthly subscription price |
| `price_yearly` | Decimal(10,2)| Not Null | Yearly subscription price (discounted) |
| `max_medicines`| Integer | Not Null | SKU inventory limit (0 = Unlimited) |
| `max_employees`| Integer | Not Null | Staff user accounts allowed |
| `features_json`| JSONField | Default=dict | Enabled features flags |
| `is_active` | Boolean | Default=True | Available for new signups |

---

## 4. Concurrency & Inventory Formulas

The invariant relationship maintained at all times for any medicine batch is:

$$\text{total\_stock} = \text{available\_stock} + \text{reserved\_stock} + \text{sold\_stock}$$

### Critical Concurrency Triggers:
1. **Physical Counter Sale:**
   ```python
   with transaction.atomic():
       batch = MedicineBatch.objects.select_for_update().get(id=batch_id)
       if batch.available_stock < qty:
           raise InsufficientStockError()
       batch.available_stock -= qty
       batch.sold_stock += qty
       batch.save()
   ```
2. **Online Marketplace Order Acceptance:**
   ```python
   with transaction.atomic():
       batch = MedicineBatch.objects.select_for_update().get(id=batch_id)
       if batch.available_stock < qty:
           raise InsufficientStockError()
       batch.available_stock -= qty
       batch.reserved_stock += qty
       batch.save()
   ```
3. **Online Order Cancellation / Rejection:**
   ```python
   with transaction.atomic():
       batch = MedicineBatch.objects.select_for_update().get(id=batch_id)
       batch.reserved_stock -= qty
       batch.available_stock += qty
       batch.save()
   ```
4. **Online Order Completed:**
   ```python
   with transaction.atomic():
       batch = MedicineBatch.objects.select_for_update().get(id=batch_id)
       batch.reserved_stock -= qty
       batch.sold_stock += qty
       batch.save()
   ```

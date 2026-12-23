# Kovai Fresh Supermarket — Commercial Retail E-Commerce Platform

A production-ready, highly scalable Supermarket Online Ordering and Delivery Management Platform built for commercial retail operations in the ₹2,00,000–₹3,00,000 commercial product tier.

---

## 1. System Architecture

- **Backend Monolith Domain Architecture**: Django 5 + Django REST Framework + PostgreSQL 16 / SQLite fallback + Redis 7 + Celery.
  - Divided into 15 domain applications under `backend/apps/`:
    - `accounts`: 9-role granular RBAC (Super Admin, Store Admin, Store Manager, Inventory Manager, Order Manager, Delivery Manager, Delivery Executive, Customer Support, Customer) with JWT authentication and rotation.
    - `customers`: Customer profiles, multi-address book with GPS coordinates, wallet balance, loyalty point ledgers.
    - `catalog`: Hierarchical category tree (unlimited depth), Brands, Products with Tamil/regional names, SKUs, EAN-13 barcodes, HSN codes, and variant management.
    - `inventory`: **Double-entry inventory ledger** (`InventoryTransaction`) recording every stock movement (`OPENING`, `PURCHASE`, `SALE`, `DAMAGE`, `EXPIRED`, `ADJUSTMENT`) with atomic row-level locking (`select_for_update`) to prevent race conditions during peak flash deals.
    - `cart`: Persistent and guest carts, automated tax breakdown, coupon evaluation, and free delivery thresholds.
    - `orders`: Complete 14-state order machine (`PLACED` → `CONFIRMED` → `PACKED` → `OUT_FOR_DELIVERY` → `DELIVERED` etc.) with permanent timeline logs.
    - `payments`: Razorpay integration with HMAC-SHA256 signature verification and webhook idempotency.
    - `delivery`: Delivery slot capacity auto-disabling, delivery executive roster, and **Customer Delivery OTP** required for order completion.
    - `promotions`: Percentage, flat amount, and free delivery coupon engine, flash deal countdowns, and loyalty rewards.
    - `reports`: Executive dashboard KPIs (GMV, AOV, sales trends), low stock alerts, and 1-click CSV exports.
    - `settings_app`: Store branding, legal GSTIN, FSSAI license, delivery zone radii, and threshold configurations.
- **Frontend Architecture**: Next.js 15 App Router, React 19, TypeScript, Tailwind CSS, TanStack Query, Zustand, Lucide icons.
  - Customer Storefront (`/`, `/products`, `/products/[slug]`, `/checkout`, `/orders/[orderNumber]`, `/account`)
  - Delivery Executive Mobile PWA (`/driver`) with GPS navigation, customer calling, and OTP verification
  - Executive SaaS Admin Portal (`/admin`, `/admin/orders`, `/admin/inventory`, `/admin/catalog`, `/admin/delivery`, `/admin/reports`, `/admin/settings`)
- **Infrastructure**: Docker Compose, Nginx reverse proxy with gzip and static media caching, Gunicorn/Uvicorn, PostgreSQL, Redis.

---

## 2. Quick Start & Local Development

### Option A: Direct Local Execution (Zero-Docker Instant Mode)

#### 1. Backend Setup (Django & SQLite/Postgres)
```powershell
# From project root:
cd d:\Myself\ECOMMERCE

# Activate virtual environment
.\venv\Scripts\activate

# Run migrations & seed realistic commercial data
python backend\manage.py migrate
python backend\seed_data.py

# Start Django API on port 8000
python backend\manage.py runserver 0.0.0.0:8000
```
API Documentation will be available at:
- **Swagger UI**: `http://localhost:8000/api/docs/`
- **ReDoc**: `http://localhost:8000/api/redoc/`
- **Health Check**: `http://localhost:8000/health/`

#### 2. Frontend Setup (Next.js 15)
```powershell
# In a second terminal:
cd d:\Myself\ECOMMERCE\frontend

# Start frontend dev server
npm run dev
```
Open **`http://localhost:3000`** in your browser.

---

### Option B: Production Docker Compose Stack
```bash
docker compose up --build
```
This boots up:
- `PostgreSQL 16` on port `5432`
- `Redis 7` on port `6379`
- `Django API + Gunicorn` on port `8000`
- `Celery Worker` for background notifications
- `Next.js App` on port `3000`
- `Nginx Reverse Proxy` on port `80`

---

## 3. Demo Accounts & Credentials

| Role | Email | Password | Access Area |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@freshsupermarket.in` | `Admin@12345` | Full SaaS Admin (`/admin`) |
| **Store Manager** | `manager@freshsupermarket.in` | `Manager@12345` | Inventory & Fulfillment (`/admin/orders`) |
| **Delivery Driver** | `driver@freshsupermarket.in` | `Driver@12345` | Delivery Mobile PWA (`/driver`) |
| **Customer Priya** | `customer@gmail.com` | `Customer@12345` | Storefront & Orders (`/account`) |

> **Live Demo Active Delivery OTP**: For order **`ORD-20260911-LIVE02`**, the customer OTP is **`7392`**. Test verifying it on the Driver Portal (`/driver`).

---

## 4. Active Commercial Coupons

- **`FRESH100`**: Flat ₹100 OFF on orders above ₹499
- **`SUPER20`**: 20% OFF (up to ₹150) on orders above ₹399
- **`FREEDEL`**: Free Express Delivery on orders above ₹199

---

## 5. Verification & Testing

To run the backend test suite:
```powershell
.\venv\Scripts\python backend\manage.py test core
```
Tests verify:
1. Double-entry inventory ledger accounting on stock adjustments.
2. Race condition and overselling prevention with row-level database locks.
3. Coupon validation (minimum spend requirements and usage expiration).
4. Customer Delivery OTP requirement before order status can transition to `DELIVERED`.

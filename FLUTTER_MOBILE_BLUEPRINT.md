# FLUTTER MOBILE BLUEPRINT: Supermarket Retail App

> Paste this whole file into Antigravity as the master prompt (or keep it in the project root and tell the agent: "Read FLUTTER_MOBILE_BLUEPRINT.md and follow it exactly").
> Search for `[EDIT]` and fill in the values before you start.

---

## 0. ROLE & WORKING RULES

You are a senior Flutter architect and mobile UI/UX designer. Build a production-grade Flutter mobile app for a **multi-branch supermarket platform**. The backend is already built in **Django REST Framework**, and a React web frontend exists. The mobile app must connect to that same backend.

Working rules (follow strictly):

1. **Plan first.** Before writing code, produce an implementation plan: folder structure, packages, screen list, route map, API-to-screen mapping. Wait for my approval of the plan, then build phase by phase (Section 12).
2. **Never invent API endpoints.** First inspect the Django backend (`urls.py`, serializers, viewsets, permissions) or its OpenAPI/Swagger schema at `[EDIT: http://<host>/api/schema/ or /swagger/]`. Generate models and repositories from what actually exists. If an endpoint the UI needs is missing, list it under "Backend Gaps" instead of guessing.
3. **Small, verifiable steps.** After each phase run `flutter analyze` and `flutter test`, fix all warnings, and summarize what was done.
4. **No placeholder code.** No `TODO`, fake data, or lorem ipsum in finished screens. Mock data is allowed only behind a clearly separated `mock` repository used for tests.
5. **Clean, readable code** with consistent naming, no giant files (max about 300 lines per widget file), and comments only where logic is non-obvious.

---

## 1. PRODUCT OVERVIEW

| Item | Value |
|---|---|
| App name | `[EDIT: e.g. FreshMart]` |
| Platforms | Android (primary), iOS (secondary) |
| Backend | Django REST Framework, JWT auth |
| Backend modules | accounts, organizations, branches, products, inventory, purchases, suppliers, customers, pos, sales, expenses, reports, intelligence, audit |
| Languages | English first; architecture ready for localization (`[EDIT: add e.g. Tamil/Hindi/Urdu/Arabic if needed]`) |
| Currency | `[EDIT: e.g. INR / PKR / USD]`, formatted by locale |

### Two experiences in one app (role-based)

The app shows a different shell depending on the logged-in user's role from the backend:

- **A. Customer experience:** browse, search, cart, checkout, orders, loyalty, profile.
- **B. Staff experience:** cashier/POS sales, barcode scanning, stock lookup and adjustment, branch dashboard for managers.

> `[EDIT]` If you only want one of them (e.g. staff-only or customer-only), delete the other section and tell the agent. Default: build both, starting with A.

---

## 2. TECH STACK (fixed choices)

- **Flutter** stable channel, **Dart 3+**, null-safe, Material 3
- **State management:** Riverpod (`flutter_riverpod` + `riverpod_generator`)
- **Navigation:** `go_router` with role-based redirects and auth guard
- **Networking:** `dio` with interceptors (auth header, refresh-token retry, logging in debug, error mapping)
- **Models:** `freezed` + `json_serializable`
- **Secure storage:** `flutter_secure_storage` for tokens
- **Local DB / offline cache:** `drift` (SQLite) or `isar` (pick one and justify in the plan)
- **Barcode scanning:** `mobile_scanner`
- **Images:** `cached_network_image`
- **Connectivity:** `connectivity_plus`
- **Push notifications:** `firebase_messaging` (+ local notifications)
- **Payments (customer):** abstraction layer with Cash on Delivery now; Razorpay/Stripe/other pluggable later `[EDIT]`
- **Printing (staff):** `[EDIT: optional] Bluetooth thermal receipt printer via esc_pos_bluetooth, and PDF receipt via printing + pdf`
- **Charts:** `fl_chart`
- **Testing:** `flutter_test`, `mocktail`, `integration_test`
- **Config:** flavors `dev`, `staging`, `prod` with `--dart-define` for `BASE_URL`

---

## 3. ARCHITECTURE

Feature-first Clean Architecture:

```
lib/
  main_dev.dart / main_staging.dart / main_prod.dart
  app/                # MaterialApp, router, theme, localization
  core/
    network/          # dio client, interceptors, api_exception
    storage/          # secure storage, local db
    errors/           # Failure types
    utils/            # formatters, validators, debouncer
    widgets/          # shared design-system widgets
    constants/
  features/
    auth/
    home/
    catalog/          # categories, products, search, filters
    cart/
    checkout/
    orders/
    customer_profile/ # addresses, loyalty, settings
    pos/              # staff selling
    scanner/
    inventory/        # staff stock view/adjust
    dashboard/        # manager reports
    notifications/
  l10n/
```

Each feature has `data/` (datasource, DTOs, repository impl), `domain/` (entities, repository interface, use cases), `presentation/` (screens, widgets, controllers/providers).

Rules:
- UI never calls Dio directly; always UI to provider to use case to repository to datasource.
- All repository methods return `Result<T, Failure>` (or throw typed exceptions mapped in one place).
- Every list screen handles four states: **loading (skeleton), empty, error (retry), data**.
- Pagination, with infinite scroll for products and orders, following the backend's pagination format.

---

## 4. AUTHENTICATION & ROLES

- Login (username/phone/email per backend), registration for customers, forgot/reset password, logout.
- JWT access + refresh. On 401, refresh once, retry the request, and on failure force logout.
- Persist session securely; optional biometric unlock (`local_auth`).
- Fetch user profile + role + branch + permissions after login. Route into the correct shell:
  - `customer` goes to the Customer shell.
  - `cashier`, `manager`, `admin` (and other roles in `accounts`) go to the Staff shell with features gated by backend permissions.
- Branch selection: customers choose a branch/store (delivery/pickup); staff are bound to their assigned branch (managers/admin may switch).
- Show friendly messages for disabled accounts, wrong credentials, and no network.

---

## 5. CUSTOMER EXPERIENCE: SCREENS & FUNCTIONALITY

1. **Splash, onboarding (3 slides, skippable), login/register.**
2. **Home**
   - Branch selector header + search bar
   - Banners/offers carousel, category chips/grid, "Deals", "Frequently bought", "New arrivals", "Reorder" (from past orders)
   - Pull to refresh
3. **Category & Product Listing**
   - Grid/list toggle, sort (price, popularity, name), filters (category, brand, price range, in-stock, on-offer)
   - Product card: image, name, unit/size, price, discount badge, stock badge, quick add (+/-) stepper
4. **Search**
   - Debounced live search, recent searches, barcode-scan search, empty-result suggestions
5. **Product Detail**
   - Image gallery, price/MRP/discount, unit options (e.g. 500g/1kg), stock status at selected branch, description, nutrition/details if the backend has them, related products, add to cart
6. **Cart**
   - Editable quantities, remove with undo, price breakdown (subtotal, discount, tax, delivery fee, total), coupon/promo input, out-of-stock/price-change warnings, persistent across restarts
7. **Checkout**
   - Delivery vs pickup, address picker/add (with map pin optional), delivery slot, payment method, order summary, place order, with idempotency to prevent double submit
8. **Order Success, Orders list, Order Detail**
   - Status timeline (placed, confirmed, packed, out for delivery, delivered, cancelled), items, totals, invoice/receipt view, reorder, cancel (if allowed), support contact
9. **Loyalty & Wallet** (if backend `customers` module supports points): points balance, history, redeem at checkout
10. **Profile**
    - Edit profile, saved addresses, order history, notifications settings, language, theme (light/dark/system), help/FAQ, logout, delete account

---

## 6. STAFF EXPERIENCE: SCREENS & FUNCTIONALITY

1. **Staff Home:** today's sales, quick actions (New Sale, Scan, Stock, Orders), branch name, shift info.
2. **POS / New Sale (fast and one-handed)**
   - Scan barcode (continuous scan mode) or search by name/SKU, add to sale
   - Line items with quantity, price override (permission-gated), per-item and bill-level discount
   - Customer attach (search by phone) or walk-in
   - Hold/resume multiple bills
   - Payment: cash (change calculator), card, UPI/wallet, split payment
   - Complete sale, then receipt (share PDF, print Bluetooth), new sale
   - Works offline: queue the sale locally and sync when online (see Section 9)
3. **Scanner:** full-screen camera with torch toggle, beep/vibrate, manual code entry fallback; result shows product price and stock for the branch.
4. **Inventory**
   - Stock list with search/filter (low stock, out of stock, expiring)
   - Product stock detail by branch, stock adjustment (reason required), receive stock against a purchase order (if the backend supports it)
5. **Sales History & Returns:** list/filter by date, view invoice, process return/refund (permission-gated).
6. **Manager Dashboard** (from `reports` / `intelligence` modules)
   - KPIs (sales, orders, average basket, profit if allowed), sales trend chart, top products, low-stock alerts, expense summary, date range picker
7. **Online Orders Queue** (if customer orders exist): accept, pack, mark ready/out for delivery, with push notification on a new order.

---

## 7. UI / UX DESIGN SYSTEM

**Design language:** modern, clean, grocery-friendly: fresh, high-contrast, large touch targets, image-led.

- **Material 3** with a custom `ColorScheme` seeded from brand green `[EDIT: e.g. #2E7D32]` with an accent `[EDIT: e.g. #FF8F00]` for offers. Provide light and dark themes.
- **Typography:** one family (e.g. Poppins or Inter via `google_fonts`, bundled offline for release), clear scale for headline/title/body/label.
- **Spacing:** 4/8 grid. **Corners:** 12-16 for cards, 24 for sheets. Subtle elevation.
- **Components (build once in `core/widgets/`):** `AppButton` (primary/secondary/text, loading state), `AppTextField`, `ProductCard`, `QuantityStepper`, `PriceTag`, `StatusChip`, `SectionHeader`, `EmptyState`, `ErrorState`, `SkeletonLoader`, `AppBottomSheet`, `AppSnackbar`.
- **Navigation:** bottom navigation. Customer: Home, Categories, Cart (with badge), Orders, Profile. Staff: Home, POS, Scan, Inventory, More.
- **Interaction quality:** hero image transitions, add-to-cart micro-animation, haptic feedback on scan/add, skeleton loaders (never blank screens), swipe-to-delete with undo, pull-to-refresh.
- **Accessibility:** min 48dp touch targets, semantic labels, scalable text up to 200%, WCAG AA contrast, no color-only status.
- **Responsive:** phones first; tablets get a two-pane layout for POS and product lists.
- **Forms:** inline validation, correct keyboard types, autofill hints, and prevent the keyboard from hiding the submit button.

---

## 8. API INTEGRATION RULES

- Base URL and flavor come from `--dart-define=BASE_URL=...`.
- Central `ApiClient` (Dio) with: auth interceptor, refresh interceptor (queue concurrent 401s, refresh once), timeout (connect 15s, receive 30s), retry with backoff for safe GETs only.
- Map backend errors (DRF `detail`, field errors dictionary) into a typed `Failure` and show user-friendly messages.
- Generate a **screen-to-endpoint table** in the plan (screen, endpoint, method, request, response model).
- Handle DRF pagination (`count/next/previous/results` or cursor), filtering, ordering, and search query params exactly as the backend defines them.
- Upload images (e.g. profile photo) with multipart and show progress.
- Never hardcode secrets. Never log tokens.

---

## 9. OFFLINE & PERFORMANCE

- Cache categories, products (per branch), and the customer's cart locally; show cached data instantly, then refresh (stale-while-revalidate).
- **Staff POS offline mode:** store completed sales in a local outbox with a client-generated UUID (idempotency key), a visible "pending sync" counter, automatic sync on reconnect, and conflict/error handling with a manual retry screen.
- Image caching with proper sizes, list virtualization (`ListView.builder`/slivers), `const` constructors, avoid rebuild storms with granular providers.
- Target: cold start under 2s on mid-range Android, 60fps scrolling, APK/AAB size awareness.

---

## 10. SECURITY & QUALITY

- Tokens only in secure storage; certificate pinning optional (`[EDIT]`); obfuscated release builds (`--obfuscate --split-debug-info`).
- Role/permission checks in UI **and** assume the server enforces them; hide, don't just disable, forbidden actions.
- Input sanitization, session timeout for staff devices, optional PIN lock.
- Crash/error reporting hook (Firebase Crashlytics or Sentry) behind an interface.
- Tests: unit tests for repositories/use cases, widget tests for core widgets and cart/POS logic, at least one integration test for the login, add to cart, checkout flow, and the scan, sell flow.

---

## 11. DELIVERABLES

1. Working Flutter project (`dev/staging/prod` flavors) that runs against the Django backend.
2. `README.md`: setup, flavors, env vars, build commands, architecture notes.
3. `docs/API_MAPPING.md`: screen-to-endpoint table and the list of **Backend Gaps**.
4. Android release config (signing placeholder, app id `[EDIT: com.yourcompany.supermarket]`, icon, splash).
5. Brief **QA checklist** per phase.

---

## 12. BUILD PHASES (stop for my review after each)

| Phase | Scope |
|---|---|
| **1. Foundation** | Project setup, flavors, theme/design system, core widgets, Dio client, storage, router, error handling |
| **2. Auth & Roles** | Login/register/reset, token refresh, role-based shell routing, branch selection |
| **3. Catalog** | Home, categories, listing with filters/sort/pagination, search, product detail |
| **4. Cart & Checkout** | Cart logic and persistence, promos, address, checkout, order placement |
| **5. Orders & Profile** | Orders list/detail/tracking, addresses, profile, loyalty, settings, notifications |
| **6. Staff Core** | Scanner, POS sale flow, receipts, held bills, customer attach |
| **7. Staff Operations** | Inventory, stock adjust, sales history/returns, online orders queue |
| **8. Dashboard** | Manager KPIs and charts from reports/intelligence |
| **9. Offline & Polish** | Offline POS outbox and sync, caching, animations, accessibility, dark mode, localization |
| **10. Hardening** | Tests, performance pass, security checks, release build, docs |

---

## 13. START NOW

1. Inspect the Django backend and summarize: auth method, roles/permissions, endpoints per module, pagination style, any gaps for the screens above.
2. Produce the **implementation plan** (folder structure, package list with versions, route map, screen-to-endpoint table, risks).
3. Wait for my approval, then begin **Phase 1**.

Ask me at most one batched set of clarifying questions, only if something in the backend is truly ambiguous. Otherwise make a sensible assumption, state it, and continue.
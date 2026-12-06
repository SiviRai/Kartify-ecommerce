# Application Architecture

## 1. Project Overview
An e-commerce web application (**Kartify**) usable on both mobile phones and laptops. Customers browse store categories and products, search and filter items, add products to their shopping cart, pay online (UPI, Debit Card, Credit Card, Net Banking, Cash on Delivery), and track orders step-by-step. Admins manage categories, products, users, and order delivery statuses.

## 2. Tech Stack
- **Frontend:** React 18 with Vite, React Router, responsive CSS (mobile bottom navigation + desktop header)
- **Backend:** Java 17, Spring Boot 3.3.4, Maven, Spring Web, Spring Data JPA, Spring Security Crypto (BCrypt), JJWT 0.11.5
- **Database:** MySQL 8.0 (`kartify_db`)

## 3. Ports and URLs
- **Frontend:** `http://localhost:5173` (and LAN IP `:5173` for phone access; Vite proxies `/api` and `/admin` to `http://localhost:8080`)
- **Backend:** `http://localhost:8080`
- **Customer APIs:** start with `/api`
- **Admin APIs:** start with `/admin`

## 4. Backend Layers
`Controller -> Service -> Repository -> Entity`
- Controllers only receive HTTP requests, delegate to Services, and return DTO response objects.
- Business rules and database-backed filtering live only in Services.
- Only Repositories talk to the MySQL database.

## 5. Backend Folder Structure
Base package: `com.kartify.ecommerce`
- `controller/` — Customer & Auth REST controllers (`AuthController`, `UserController`, `CategoryController`, `ProductController`, `CartController`, `OrderController`, `PaymentController`, `AddressController`, `HealthController`)
- `admincontrollers/` — Admin REST controllers (`AdminController`, `AdminProductController`, `AdminUserController`, `AdminBusinessController`) mapped to `/admin/**` and `/api/admin/**`
- `service/` — Customer & Auth services (`AuthService`, `ProductService`, `CartService`, `OrderService`, `PaymentService`, `RazorpayClientService`)
- `adminservices/` — Admin services (`AdminService`, `AdminProductService`, `AdminUserService`, `AdminBusinessService`)
- `repository/` — Spring Data JPA interfaces (`UserRepository`, `JwtTokenRepository`, `CategoryRepository`, `ProductRepository`, `CartItemRepository`, `OrderRepository`, `PaymentRepository`, etc.)
- `model/` — JPA Entities
- `dto/` — Request and Response DTOs (`RegisterRequest`, `LoginRequest`, `UserResponse`, `AuthResponse`, `ProductResponse`, `ProductListResponse`, `CreatePaymentOrderRequest`, `CreatePaymentOrderResponse`, `VerifyPaymentRequest`, `VerifyPaymentResponse`, `PaymentFailureRequest`, `PaymentResponse`)
- `filter/` — `AuthenticationFilter` (runs once per request)
- `security/` — `JwtUtil`, `PasswordUtil`
- `config/` — `DataInitializer`
- `exception/` — `ApiException`, `GlobalExceptionHandler`

## 6. Frontend Structure
- **Customer Home Page parts:** Header, Logo, Cart Icon with live badge, Profile Dropdown (username, Account, Orders, Logout), Category Navigation, Product List, Footer (`src/components/Footer.jsx`)
- **Cart Page (`/cart`):** Cart item rows (`+`/`-`/delete), Order Summary card (subtotal, shipping, total products, total, Proceed to Checkout), empty cart message `"Your cart is empty. Start shopping!"`
- **Admin UI:** `AdminLoginPage` (`/admin/login`), `AdminLayout` (`ADMIN` role-guarded), `AdminDashboard` (`/admin`, 8 quick-action cards with reusable `Modal` component + live analytics charts), and `/admin/products`, `/admin/categories`, `/admin/inventory`, `/admin/orders`, `/admin/users`, `/admin/payments`, `/admin/analytics`, `/admin/settings`.
- `src/pages/` — `HomePage`, `LoginPage`, `RegisterPage`, `ProductDetailPage`, `CartPage`, `CheckoutPage`, `OrdersPage`, `AccountPage`, `AdminLoginPage`, `pages/admin/*`
- `src/routes.jsx` — Central route definitions
- `src/api/client.js` — Fetch wrapper using `credentials: 'include'` for HttpOnly cookie auth
- `src/context/AppContext.jsx` — Global auth, cart, search, and toast state

## 7. Database Tables
- `users` (`user_id`, `username`, `full_name`, `email`, `phone`, `password`, `role` ADMIN/CUSTOMER, `created_at`, `updated_at`)
- `jwt_tokens` (`token_id`, `user_id`, `token`, `created_at`, `expires_at`)
- `categories` (`category_id`, `category_name` unique) — one category has many products
- `products` (`product_id`, `name` indexed, `brand`, `description`, `price` exact `DECIMAL(10,2)`, `mrp` exact `DECIMAL(10,2)`, `stock`, `category_id` FK -> `categories`, `highlights`, `rating`, `review_count`, `seller_name`, `active`, `created_at`, `updated_at`)
- `product_images` (`image_id`, `product_id` FK -> `products`, `image_url`) — one product has many images
- `cart_items` (`id`, `user_id` FK -> `users`, `product_id` FK -> `products`, `quantity`) with one row per `(user_id, product_id)`
- `orders` (`order_id`, `user_id`, `subtotal`, `discount_amount`, `delivery_fee`, `total_amount`, `status`, `order_status`, `payment_method`, `payment_status`, `delivery_name`, `delivery_phone`, `delivery_address_text`, `return_reason`, `created_at`, `updated_at`)
- `order_items` (`id`, `order_id`, `product_id`, `product_name`, `product_image`, `quantity`, `price_per_unit`, `total_price`)
- `payments` (`id`, `order_id` nullable until verified, `user_id`, `payment_method`, `payment_details_masked`, `razorpay_order_id` unique, `razorpay_payment_id`, `transaction_id` unique, `currency`, `amount`, `status` PENDING/SUCCESS/FAILED/PAID/PENDING_COD, `failure_reason`, `created_at`, `updated_at`) — never stores card numbers, CVV, PIN, or secrets

## 8. Authentication & API Conventions
- Passwords are always BCrypt-hashed; never returned in any response.
- Registration (`POST /api/users/register`) always sets role `CUSTOMER`.
- Login (`POST /api/auth/login`) sets HttpOnly cookie `authToken` (1h expiry) and stores token in `jwt_tokens`.
- `AuthenticationFilter` protects all APIs except `POST /api/users/register`, `POST /api/auth/login`, `GET /api/health`.
- **Product Service APIs (require logged-in user; return 401 if unauthenticated):**
  - `GET /api/categories` — returns list of all category names.
  - `GET /api/products` — optional `category`, `q`, `minPrice`, `maxPrice`, `sort` filtered in the database; returns `{ username, role, products: [...] }`.
  - `GET /api/products/{id}` — returns product details DTO + reviews.
- **Cart Service APIs (require logged-in user; user always taken from login token):**
  - `POST /api/cart/add` — adds product (`productId`) or increments quantity; validates stock.
  - `GET /api/cart/count` — returns `{ count }` (sum of quantities).
  - `GET /api/cart` — returns `CartSummaryResponse` (items + subtotal, shipping, totalProducts, total).
  - `PUT /api/cart/update` — updates quantity for `(user, productId)`; removes item if `quantity <= 0`; rejects above stock.
  - `DELETE /api/cart/remove` — removes `(user, productId)` from cart.
- **Payment Service APIs (Razorpay Test Mode; require logged-in user):**
  - `POST /api/payments/create-order` — calculates exact amount in rupees from `CartService` (or Buy Now product), converts to paise, creates Razorpay Order via backend API, saves `Payment` (`PENDING`), returns `keyId` (`rzp_test_*`) and `razorpayOrderId` (never `keySecret`).
  - `POST /api/payments/verify` — verifies `HmacSHA256(razorpay_order_id + "|" + razorpay_payment_id)` with `RAZORPAY_KEY_SECRET`, marks `Payment` & `Order` as `SUCCESS`, deducts stock, and clears cart ONLY after verification succeeds.
  - `POST /api/payments/fail` — records `FAILED` status + reason when payment fails or checkout is cancelled, preserving cart items for retry.
  - `GET /api/payments/history` & `GET /api/payments/{id}` — returns safe masked payment DTOs for the authenticated user.
- **Order Service APIs (require logged-in user):**
  - `POST /api/orders` — places Cash on Delivery (`CASH_ON_DELIVERY`) orders (online methods must go through `/api/payments/create-order` + `/api/payments/verify`). Returns `OrderResponse` DTO.
  - `GET /api/orders` — returns only the logged-in user's `SUCCESS` orders, newest first, by default (with batch product lookup for descriptions without N+1 queries); supports optional `?status=` (`ORDER_CONFIRMED`, `PRODUCT_PACKED`, `SHIPPED`, `OUT_FOR_DELIVERY`, `DELIVERED`, `CANCELLED`, `RETURNED`, `ALL`) and `?q=` search.
  - `GET /api/orders/summary` — returns `OrderSummaryStatsResponse` (total, active, delivered, cancelled, returned, totalSpent).
  - `GET /api/orders/{id}` & `GET /api/orders/{id}/tracking` — returns order details and delivery tracking timeline DTOs.
  - `POST /api/orders/{id}/cancel` — cancels unshipped orders (`ORDER_CONFIRMED` / `PRODUCT_PACKED`) with optional reason and restores product stock.
  - `POST /api/orders/{id}/return` — marks `DELIVERED` orders as `RETURNED` with optional reason and restores product stock.
- **Admin Services APIs (`/admin/**` & `/api/admin/**`; require role `ADMIN`, return `403` for customers and `401` if logged out):**
  - `POST /admin/products/add` — adds product with strict validation (non-empty fields, `price > 0`, `stock >= 0`, known category).
  - `DELETE /admin/products/delete` — soft-deletes product (keeping historical `order_items` readable) and removes it from all customer carts.
  - `GET /admin/user/getbyid` & `PUT /admin/user/modify` — views user details (never passwords) and updates `username`, `email`, `role` with uniqueness validation.
  - `GET /admin/business/daily`, `/monthly`, `/yearly`, `/overall` — database-aggregated revenue and category-wise items sold counting ONLY `SUCCESS` orders.
  - Plus `/api/admin/analytics`, `/orders`, `/orders/{id}/status`, `/payments`, `/categories`.
- Admins are seeded by the developer (`DataInitializer` from config) and are never created through registration.

## 9. Coding Rules
- Prices and totals are always calculated on the backend using exact database `BigDecimal` (`DECIMAL(10,2)`) prices.
- Shipping rule: Free shipping above ₹999, otherwise ₹50.
- The logged-in user always comes from the login token (`AuthenticationFilter`), never from the request body.
- Customers see only their own `SUCCESS` orders by default, newest first; unit prices always come from `order_items` (never overwritten by current product prices).
- Business reports count only `SUCCESS` orders; revenue and category totals are calculated directly in the database (JPQL aggregations), and passwords are never returned.
- APIs always return response DTO objects, never raw database entities or passwords.
- Never hard-code production secrets.

## 10. Current Progress
- **Authentication Service:** Done
- **Product Service:** Done
- **Cart Service:** Done (`cart_items` table, `POST /api/cart/add`, `GET /api/cart/count`, `GET /api/cart`, `PUT /api/cart/update`, `DELETE /api/cart/remove`, live header badge, Cart page with Order Summary)
- **Payment Service (Razorpay Test Mode):** Done (`PaymentController`, `PaymentService`, `RazorpayClientService`, `payments` table, Razorpay Checkout integration in `CheckoutPage.jsx`). Verified live against Razorpay Test API: `PENDING` order creation from Cart totals in paise, `HmacSHA256` signature verification, `SUCCESS` order creation + cart clearing (`0`), and `FAILED`/cancelled cart preservation.
- **Order Service:** Done (`OrderResponse`, `OrderItemResponse`, `OrderTrackingResponse`, `OrderSummaryStatsResponse` DTOs, `CASH_ON_DELIVERY` + verified Razorpay orders, status/search filtering, 5-stage live tracking, Cancel & Return workflows with stock restoration, Tax Invoice)
- **Admin Services:** Done (`AdminProductController/Service`, `AdminUserController/Service`, `AdminBusinessController/Service`, `AdminController/Service`, role-guarded `/admin` & `/api/admin/**`, 8-card Admin Dashboard + reusable `Modal` + live MySQL admin pages). All modules complete.

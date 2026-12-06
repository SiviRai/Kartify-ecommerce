# Kartify — Full-Stack E-Commerce Application

Responsive marketplace web application built for **both Phone & Laptop** using **React + Vite**, **Java Spring Boot**, and **MySQL**.

## Features Implemented
- **Product Catalog**: Images, brand, title, price, MRP discount %, description, highlights, ratings, and verified customer reviews.
- **Instant Search & Filters**: Search by product name, brand, or category (e.g., `"Laptop"`, `"Shoes"`, `"Gift"`), filter by price & category, and sort by price or rating.
- **Shopping Cart**: Add/remove items, update quantities, and server-side bill calculation (MRP, discount, free delivery ₹499+).
- **User Account & Saved Addresses**: Register/Login with JWT authentication, save profile (Name, Phone, Email) and multiple Delivery Addresses.
- **Online Payment & Checkout**: Supports **UPI**, **Debit Card**, **Credit Card**, **Net Banking**, and **Cash on Delivery (COD)**, plus a Payment History log.
- **5-Step Live Order Tracking**: `Order Confirmed` → `Product Packed` → `Shipped` → `Out for Delivery` → `Delivered`.
- **Seller & Delivery Partner Hub**: View incoming orders, advance delivery status through all 5 stages, and add new products to MySQL.

## How to Run

### 1. MySQL Database
Ensure MySQL 8.0 is running on `localhost:3306`.
Default credentials in `backend/src/main/resources/application.properties`:
- Username: `root` (or `DB_USERNAME`)
- Password: `root` (or `DB_PASSWORD`)
- Database: `kartify_db` (auto-created on startup, or run `database/schema.sql`)

### 2. Start Spring Boot Backend (`http://localhost:8080`)
```powershell
cd backend
.\run-backend.ps1
```

### 3. Start React + Vite Frontend (`http://localhost:5173`)
```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

### 4. Open on Laptop & Phone
- **Laptop:** Open `http://localhost:5173`
- **Phone (same Wi-Fi):** Vite prints a `Network: http://<your-laptop-ip>:5173` URL — open that directly in your mobile browser! All `/api` requests proxy automatically through Vite to Spring Boot.

### Demo Accounts (Seeded Automatically)
- **Customer:** `customer@kartify.in` / `customer123` (username: `aarav_sharma`)
- **Admin & Delivery Hub:** `admin@kartify.in` / `admin123` (username: `kartify_admin`)

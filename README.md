# 🛒 Kartify – Modern MERN E-Commerce Platform

Kartify is a full-stack E-Commerce web application built using the **MERN Stack**. It provides a modern shopping experience with secure authentication, product management, shopping cart, checkout, **Razorpay payments**, **email OTP verification**, order management, invoice generation and an admin dashboard.

The project follows an industry-standard architecture with **JWT Authentication**, **Redis**, **Cloudinary**, **MongoDB**, and a responsive React frontend.

---

## 🚀 Features

### 👤 Authentication
- User Registration & Login
- JWT Authentication
- Role-based Authorization (Admin & Customer)
- Secure Password Hashing (bcrypt)
- Protected Routes & Profile Management

### 🛍️ Product Management
**Admin**
- Add / Update / Delete Product
- Upload Multiple Images (Cloudinary)
- Stock Management

**Customer**
- Browse Products, Product Details, Availability
- Responsive Product Cards

### 🛒 Shopping Cart
- Add / Update Quantity / Remove / Clear Cart
- Persistent Cart per User
- Real-time Total Calculation

### 📦 Checkout
- Add / Edit / Delete / Select Saved Address
- Map Location (Leaflet + Nominatim) with Coordinates
- Payment Method Selection (COD / UPI / Card via Razorpay)
- **Email OTP Verification (only once)** before placing order
- Order Summary & Place Order

### ❤️ Wishlist
- Add / Remove Wishlist
- Persistent Wishlist per User
- Wishlist Page (table view) + Quick View Modal

---

## 💳 Razorpay Payment Integration

Kartify integrates **Razorpay** for secure online payments.

**Features:**
- Razorpay Payment Gateway & Razorpay Checkout
- Online, UPI & Card Payment Support
- Secure Payment Verification (HMAC SHA256)
- Razorpay Order ID / Payment ID / Signature Verification
- Payment Status Tracking (Pending / Paid / Failed)
- Failed & Successful Payment Handling
- Automatic Order Confirmation after verification

**Payment Flow**
```
Checkout
  ↓
Create Razorpay Order (/payment/create-order)
  ↓
Open Razorpay Checkout (UPI / Card / NetBanking / Wallet)
  ↓
Customer Completes Payment
  ↓
Razorpay Returns razorpay_order_id + payment_id + signature
  ↓
Backend Signature Verification (/payment/verify)
  ↓
Payment Verified → Order Confirmed (paymentStatus: Paid, orderStatus: Confirmed)
  ↓
Invoice Email Sent + Cart Cleared
```

---

## 📧 Email System

Kartify uses **Nodemailer (Gmail) + PDFKit** for transactional emails.

**Email Features**
- Registration Welcome Email (Kartify branded)
- Login Security Alert (time, IP, device, user-agent)
- Email OTP Verification (Checkout)
- Order Confirmation & Payment Confirmation
- Invoice / Order Bill Email (PDF attached)

**Email OTP Verification (Checkout)**
```
User enters Checkout → Email input
        ↓
Send OTP (EmailOtp hashed with bcrypt, 10 min expiry, 5 attempts)
        ↓
OTP sent to email (business template)
        ↓
User enters 6-digit OTP → Verify
        ↓
Email marked as verified (user.emailVerified = true)
        ↓
Continue to Payment (only once — verified flag reused, OTP deleted)
```

> The email verification is designed to be completed **only once** per user. After `emailVerified=true`, the checkout skips OTP and the backend enforces `if (!user.emailVerified) return 400`.

---

## 📋 Order Management

### Customer
- View My Orders & Order History
- Order Status Tracking, Payment Status, Total, Date
- Cancel Pending & Confirmed Orders (stock auto-restored)
- View Purchased Products, Shipping & Payment Details

**Order Status**
```
Pending → Confirmed → Processing → Shipped → Delivered
                              ↘ Cancelled
```

### Admin
- View All Orders (with customer & payment info)
- Change Order Status
- Monitor Payment & Order Status
- Automatic Stock Updates on Order/Cancel

---

## 🧾 Invoice & Billing

Every order stores billing-ready data:

- Customer Name, Customer Email (verified), Shipping Address
- Order ID, Order Date, Payment Method/Status
- Razorpay Order ID / Payment ID / Signature (if online)
- Ordered Products, Quantity, Price, Subtotal, Shipping, Total

**Invoice Generation**
- **PDF** — Business invoice (Kartify header, Bill To, Invoice Details box, items table with black header, totals card, Paid badge, footer) via `PDFKit`
- **Email** — Business HTML (640px card, order meta, items table, total paid, View Order CTA) + `Invoice-INV-XXXXXXXX.pdf` attached
- Sent automatically after `Order.create()` (COD) and after `verifyRazorpayPayment` (Paid orders) via `sendInvoiceEmail()`

---

## 📊 Admin Features

**Product Management**
- Add / Edit / Delete Product, Image Management, Stock Management

**Order Management**
- View All / Customer Orders, Change Order Status, Monitor Payment Status

**Customer Management**
- View Customers, Customer Order Monitoring

---

## 🛠️ Tech Stack

### Frontend
- React.js, Vite, React Router DOM, Axios, Tailwind CSS, DaisyUI, React Hot Toast, Leaflet

### Backend
- Node.js, Express.js, MongoDB, Mongoose, JWT, bcrypt, Cloudinary, Multer, Redis, Nodemailer, PDFKit, Razorpay

### Database
- MongoDB (Users, Products, Cart, Orders, EmailOtp)

---

## 📂 Project Structure

```
E-commerce project/
├── backend/
│   ├── .env
│   ├── server.js
│   └── src/
│       ├── config/ (db, redis, cloudinary, email, razorpay, generateToken)
│       ├── controllers/ (auth, product, cart, order, payment, wishlist, emailVerification)
│       ├── models/ (user, product, cart, order, emailOtp)
│       ├── routes/ (auth, product, cart, order, wishlist, payment, email-verification)
│       ├── middlewares/ (auth, error)
│       └── utils/ (asyncHandler, ApiError, emailOtp, emailService)
├── frontend/
│   ├── src/
│   │   ├── api/axios.js
│   │   ├── components/navbar
│   │   └── pages/home/{shop, wishlist, checkout, cart, orders}
│   └── vite.config.js
└── README.md
```

---

## ⚙️ Installation

### 1. Clone
```bash
git clone https://github.com/VijayMundargi/Kartify.git
cd E-commerce\ project
```

### 2. Install Dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
```

### 🐳 Redis Setup (Required)
```bash
docker run -d --name redis -p 6379:6379 redis:7
docker ps # should show redis:7 Up
```

### 🔐 Environment Variables — `backend/.env`
```env
PORT=8000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
NODE_ENV=development

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

REDIS_URL=redis://localhost:6379

# Razorpay
RAZORPAY_KEY_ID=rzp_test_xxx
RAZORPAY_KEY_SECRET=your_razorpay_secret

# Email (Gmail App Password)
EMAIL_USER=yourgmail@gmail.com
EMAIL_PASS=your 16-char app password
FRONTEND_URL=http://localhost:5173
```

---

## ▶️ Run

**Backend**
```bash
cd backend
npm run dev # http://localhost:8000
```

**Frontend**
```bash
cd frontend
npm run dev # http://localhost:5173
```

---

## 📦 Current Modules

- ✅ User Registration
- ✅ User Login
- ✅ JWT Authentication
- ✅ Role-Based Authorization
- ✅ Password Hashing
- ✅ Email Notifications
- ✅ Email OTP Verification
- ✅ Product CRUD
- ✅ Multiple Image Upload
- ✅ Cloudinary Integration
- ✅ Shopping Cart
- ✅ Cart Quantity Management
- ✅ Cart Persistence
- ✅ Wishlist
- ✅ Address Management
- ✅ Checkout
- ✅ Email Verification at Checkout
- ✅ Razorpay Payment Gateway
- ✅ UPI Payment
- ✅ Card Payment
- ✅ Payment Verification
- ✅ Order Placement
- ✅ Order Status Tracking
- ✅ Customer Orders
- ✅ Admin Orders
- ✅ Cancel Order
- ✅ Stock Management
- ✅ Redis Integration

---

## 🚧 Upcoming Features

The following features are planned for future releases:

- ⭐ Product Reviews & Ratings
- 🎟️ Coupon & Discount System
- 📑 Invoice PDF Generation
- 🔍 Advanced Product Search
- 🔎 Product Filters
- 📄 Pagination
- 📈 Admin Dashboard Analytics
- 📊 Sales Reports
- 🔔 Low Stock Notifications
- 📱 Progressive Web App (PWA)
- 🌙 Dark Mode
- 📦 Advanced Order Details
- 🔄 Reorder Previous Orders
- 🚚 Delivery Tracking
- 💰 Refund & Return Management
- 📧 Advanced Transactional Email Templates
- 📊 Revenue Analytics

---

## 🤝 Contributing

1. Fork → `git checkout -b feature/your-feature`
2. Commit → `git commit -m "feat: add your feature"`
3. Push → `git push origin feature/your-feature`
4. Open Pull Request

---

## 📄 License

Educational and portfolio purposes.

---

## 👨‍💻 Author

**Vijay Mundargi** — If you like this project, ⭐ star the repo!

# 🛒 Kartify – Modern MERN E-Commerce Platform

Kartify is a full-stack E-Commerce web application built using the **MERN Stack**. It provides a modern shopping experience with secure authentication, product management, shopping cart, checkout, order management, and an admin dashboard.

The project follows an industry-standard architecture with **JWT Authentication**, **Redis**, **Cloudinary**, **MongoDB**, and a responsive React frontend.

---

# 🚀 Features

## 👤 Authentication

- User Registration
- User Login
- JWT Authentication
- Role-based Authorization (Admin & Customer)
- Secure Password Hashing (bcrypt)
- Protected Routes
- Profile Management

---

## 🛍️ Product Management

### Admin

- Add Product
- Update Product
- Delete Product
- Upload Multiple Images
- Cloudinary Image Storage
- Stock Management

### Customer

- Browse Products
- Product Details
- Product Availability
- Responsive Product Cards

---

## 🛒 Shopping Cart

- Add Products to Cart
- Update Product Quantity
- Remove Products
- Clear Cart
- Persistent Cart per User
- Real-time Total Calculation

---

## 📦 Checkout

- Add Shipping Address
- Edit Saved Address
- Delete Saved Address
- Select Existing Address
- Payment Method Selection
- Order Summary
- Place Order

---

## 📋 Order Management

### Customer

- View My Orders
- Order Status Tracking
- Cancel Order (Pending & Confirmed Orders)
- View Purchased Products
- Shipping Address Details
- Payment Details

### Admin

- View All Orders
- Change Order Status

```
Pending
↓

Confirmed
↓

Processing
↓

Shipped
↓

Delivered
```

- Cancel Orders
- Automatic Stock Updates

---

## 📍 Address Management

- Save Address
- Edit Address
- Delete Address
- Reuse Saved Address During Checkout

---

## 📊 Admin Features

- Product CRUD
- Order Management
- Customer Order Monitoring
- Inventory Updates

---

# 🛠️ Tech Stack

## Frontend

- React.js
- Vite
- React Router DOM
- Axios
- Tailwind CSS
- DaisyUI
- React Hot Toast

---

## Backend

- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication
- bcrypt
- Cloudinary
- Multer
- Redis

---

## Database

- MongoDB

Collections

- Users
- Products
- Cart
- Orders

---

# 📂 Project Structure

```
E-commerce project/
│
├── backend/
│   ├── .env
│   ├── logs/
│   ├── node_modules/
│   ├── package.json
│   ├── package-lock.json
│   ├── server.js
│   └── src/
│
├── frontend/
│   ├── .gitignore
│   ├── eslint.config.js
│   ├── index.html
│   ├── node_modules/
│   ├── package.json
│   ├── package-lock.json
│   ├── public/
│   ├── README.md
│   ├── src/
│   └── vite.config.js
│
├── Software requirement specification/
├── .gitignore
├── package.json
└── package-lock.json
```

---

# ⚙️ Installation

## 1. Clone Repository

```bash
git clone https://github.com/VijayMundargi/Kartify.git
```

```bash
cd E-commerce\ project
```

---

## 2. Install Dependencies

### Backend

```bash
cd backend
npm install
```

### Frontend

```bash
cd frontend
npm install
```

---

# 🐳 Redis Setup (Required)

Kartify uses **Redis** for caching and session-related operations.

### On Windows Command Prompt

```bash
docker run -d --name redis -p 6379:6379 redis:7
```

### On PowerShell

```bash
docker run -d --name redis -p 6379:6379 redis:7
```

---

## If Redis image is not downloaded

```bash
docker pull redis:7
```

Then run:

```bash
docker run -d --name redis -p 6379:6379 redis:7
```

---

## Verify Redis Container

```bash
docker ps
```

You should see something similar to:

```bash
CONTAINER ID   IMAGE      STATUS
xxxxxxxxxxxx   redis:7    Up
```

---

# 🔐 Environment Variables

Create a `.env` file inside the **backend** folder.

Example:

```env
PORT=8000

MONGODB_URI=your_mongodb_connection_string

JWT_SECRET=your_jwt_secret

NODE_ENV=development

CLOUDINARY_CLOUD_NAME=your_cloud_name

CLOUDINARY_API_KEY=your_api_key

CLOUDINARY_API_SECRET=your_api_secret

REDIS_URL=redis://localhost:6379
```

---

# ▶️ Run the Application

## Backend

```bash
cd backend
npm run dev
```

---

## Frontend

```bash
cd frontend
npm run dev
```

Frontend

```
http://localhost:5173
```

Backend

```
http://localhost:8000
```

---

# 📦 Current Modules

- ✅ Authentication
- ✅ Role Based Authorization
- ✅ Product Management
- ✅ Image Upload
- ✅ Shopping Cart
- ✅ Checkout
- ✅ Address Management
- ✅ Order Placement
- ✅ Order Status Tracking
- ✅ Customer Orders
- ✅ Admin Orders
- ✅ Cancel Order
- ✅ Stock Management
- ✅ Redis Integration

---

# 🚧 Upcoming Features

The following features are planned for future releases:

- ❤️ Wishlist
- 💳 Razorpay Payment Gateway
- ⭐ Product Reviews & Ratings
- 🎟️ Coupon & Discount System
- 📑 Invoice PDF Generation
- 📧 Email Notifications
- 🔍 Product Search & Filters
- 📄 Pagination
- 📈 Admin Dashboard Analytics
- 📊 Sales Reports
- 🔔 Low Stock Notifications
- 📱 Progressive Web App (PWA)
- 🌙 Dark Mode
- 📦 Order Details Page
- 🔄 Reorder Previous Orders
- 🚚 Delivery Tracking
- 💰 Refund & Return Management

---

# 📸 Screenshots

Add screenshots of the following pages:

- Home
- Shop
- Product Details
- Cart
- Checkout
- My Orders
- Admin Dashboard
- Admin Products
- Admin Orders
- Login
- Register

---

# 🤝 Contributing

1. Fork the repository

2. Create a feature branch

```bash
git checkout -b feature/your-feature-name
```

3. Commit your changes

```bash
git commit -m "feat: add your feature"
```

4. Push the branch

```bash
git push origin feature/your-feature-name
```

5. Open a Pull Request

---

# 📄 License

This project is developed for educational and portfolio purposes.

---

# 👨‍💻 Author

**Vijay Mundargi**

If you like this project, don't forget to ⭐ star the repository!

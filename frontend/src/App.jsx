import React from "react";
import { Route, Routes } from "react-router-dom";

import ProtectedRoute from "./routes/ProtectedRoute";
import AdminRoute from "./routes/AdminRoute";

// Auth
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register/Register";

// Customer
import Home from "./pages/home/Home";
import Shop from "./pages/home/shop/Shop";
import Cart from "./pages/home/cart/Cart";
import Checkout from "./pages/home/checkout/Checkout";
import MyOrders from "./pages/home/myorders/Myorders";

// Admin
import Dashboard from "./pages/dashboard/Dashboard";
import Product from "./pages/dashboard/product/Product";
import AddProduct from "./pages/dashboard/product/AddProduct";
import EditProduct from "./pages/dashboard/product/EditProduct";
import DeleteProduct from "./pages/dashboard/product/DeleteProduct";
import Order from "./pages/dashboard/order/Order";
import Customer from "./pages/dashboard/customer/Customer";
import Categories from "./pages/dashboard/categories/Categories";
import Wishlist from "./pages/home/wishlist/Wishlist";

// Others
import NotFound from "./pages/notfound/NotFound";

/**
 * Defines the application's public, customer-protected, admin-protected, wishlist, and fallback routes.
 * @return {JSX.Element} The configured route tree.
 */
function App() {
  return (
    <Routes>
      {/* ========================= */}
      {/* Public Routes */}
      {/* ========================= */}

      <Route path="/" element={<Home />} />

      <Route path="/shop" element={<Shop />} />

      <Route path="/login" element={<Login />} />

      <Route path="/register" element={<Register />} />

      {/* ========================= */}
      {/* Customer Protected Routes */}
      {/* ========================= */}

      <Route
        path="/cart"
        element={
          <ProtectedRoute>
            <Cart />
          </ProtectedRoute>
        }
      />

      <Route
        path="/checkout"
        element={
          <ProtectedRoute>
            <Checkout />
          </ProtectedRoute>
        }
      />

      <Route
        path="/my-orders"
        element={
          <ProtectedRoute>
            <MyOrders />
          </ProtectedRoute>
        }
      />

      {/* ========================= */}
      {/* Admin Protected Routes */}
      {/* ========================= */}

      <Route
        path="/admin/dashboard"
        element={
          <AdminRoute>
            <Dashboard />
          </AdminRoute>
        }
      />

      <Route
        path="/admin/products"
        element={
          <AdminRoute>
            <Product />
          </AdminRoute>
        }
      />

      <Route
        path="/admin/create-product"
        element={
          <AdminRoute>
            <AddProduct />
          </AdminRoute>
        }
      />

      <Route
        path="/admin/products/edit/:id"
        element={
          <AdminRoute>
            <EditProduct />
          </AdminRoute>
        }
      />

      <Route
        path="/admin/products/delete/:id"
        element={
          <AdminRoute>
            <DeleteProduct />
          </AdminRoute>
        }
      />

      <Route
        path="/admin/orders"
        element={
          <AdminRoute>
            <Order />
          </AdminRoute>
        }
      />

      <Route
        path="/admin/customers"
        element={
          <AdminRoute>
            <Customer />
          </AdminRoute>
        }
      />

      <Route
        path="/admin/categories"
        element={
          <AdminRoute>
            <Categories />
          </AdminRoute>
        }
      />


      <Route
  path="/wishlist"
  element={<Wishlist />}
/>

      {/* ========================= */}
      {/* 404 */}
      {/* ========================= */}

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default App;
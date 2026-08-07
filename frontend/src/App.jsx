import React from "react";
import { Route, Routes } from "react-router";

import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register/Register";

import Home from "./pages/home/Home";
import Cart from "./pages/home/cart/Cart";
import Shop from "./pages/home/shop/Shop";
import Checkout from "./pages/home/checkout/Checkout";

import Dashboard from "./pages/dashboard/Dashboard";
import Product from "./pages/dashboard/product/Product";
import EditProduct from "./pages/dashboard/product/EditProduct";
import DeleteProduct from "./pages/dashboard/product/DeleteProduct";
import Order from "./pages/dashboard/order/Order";
import Customer from "./pages/dashboard/customer/Customer";
import Categories from "./pages/dashboard/categories/Categories";
import AddProduct from "./pages/dashboard/product/AddProduct";
import NotFound from "./pages/notfound/NotFound.jsx";
import MyOrders from "./pages/home/myorders/Myorders.jsx";


function App() {
  return (
    <Routes>

      {/* Admin Routes */}
      <Route path="/admin/dashboard" element={<Dashboard />} />

      <Route path="/admin/products" element={<Product />} />

      <Route
        path="/admin/products/edit/:id"
        element={<EditProduct />}
      />

      <Route
        path="/admin/products/delete/:id"
        element={<DeleteProduct />}
      />

      <Route
  path="/admin/create-product"
  element={<AddProduct />}
/>

      <Route path="/admin/orders" element={<Order />} />

      <Route path="/admin/customers" element={<Customer />} />

      <Route path="/admin/categories" element={<Categories />} />

      {/* Customer Routes */}
      <Route path="/" element={<Home />} />

      <Route path="/shop" element={<Shop />} />

      <Route path="/cart" element={<Cart />} />

      <Route path="/checkout" element={<Checkout />} />

      {/* Auth Routes */}
      <Route path="/login" element={<Login />} />

      <Route path="/register" element={<Register />} />


      <Route path="*" element={<NotFound />}  />

      <Route path="/my-orders" element={<MyOrders />} />

    </Routes>
  );
}

export default App;
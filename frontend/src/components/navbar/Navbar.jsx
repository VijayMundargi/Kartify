import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";

/**
 * Renders the site navigation bar with role-based links and product search.
 * @param {Function} [onSearch] - Called with the current search text after the user stops typing.
 * @return {JSX.Element} The navigation bar.
 */
function Navbar({ onSearch }) {
  const navigate = useNavigate();

  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));

  const role = user?.role;

  const [search, setSearch] = useState("");

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    navigate("/login");
  };

  // Live Search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (onSearch) {
        onSearch(search);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [search, onSearch]);

  return (
    <div className="fixed top-0 left-0 w-full bg-base-100 shadow-md z-50">

      <div className="navbar max-w-7xl mx-auto px-4">

        {/* Logo */}
        <div className="navbar-start">
          <Link to="/" className="text-2xl font-bold text-primary">
            Kartify
          </Link>
        </div>

        {/* Desktop Menu */}
        <div className="navbar-center hidden lg:flex">
          <ul className="menu menu-horizontal gap-2">

            {!token ? (
              <>
                <li><Link to="/">Home</Link></li>
                <li><Link to="/shop">Shop</Link></li>
              </>
            ) : role === "admin" ? (
              <>
                <li>
                  <Link to="/admin/dashboard">Dashboard</Link>
                </li>

                <li>
                  <Link to="/admin/products">Products</Link>
                </li>

                <li>
                  <Link to="/admin/orders">Orders</Link>
                </li>

                <li>
                  <Link to="/admin/customers">Customers</Link>
                </li>

                <li>
                  <Link to="/admin/categories">Categories</Link>
                </li>
              </>
            ) : (
              <>
                <li>
                  <Link to="/">Home</Link>
                </li>

                <li>
                  <Link to="/shop">Shop</Link>
                </li>

                <li>
                  <Link to="/cart">Cart</Link>
                </li>

                <li>
                  <Link to="/checkout">Checkout</Link>
                </li>
              </>
            )}

          </ul>
        </div>

        {/* Search */}
        <div className="navbar-end gap-2">

          {role !== "admin" && (
            <input
              type="text"
              placeholder="Search Products..."
              className="input input-bordered w-52 md:w-72"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          )}

          {!token ? (
            <>
              <Link
                to="/login"
                className="btn btn-outline"
              >
                Login
              </Link>

              <Link
                to="/register"
                className="btn btn-primary"
              >
                Register
              </Link>
            </>
          ) : (
            <button
              onClick={handleLogout}
              className="btn btn-error"
            >
              Logout
            </button>
          )}

        </div>

      </div>

      {/* Mobile Menu */}
      <div className="lg:hidden bg-base-100 border-t">
        <ul className="menu p-4">

          {!token ? (
            <>
              <li><Link to="/">Home</Link></li>
              <li><Link to="/shop">Shop</Link></li>

              <li><Link to="/login">Login</Link></li>
              <li><Link to="/register">Register</Link></li>
            </>
          ) : role === "admin" ? (
            <>
              <li>
                <Link to="/admin/dashboard">Dashboard</Link>
              </li>

              <li>
                <Link to="/admin/products">Products</Link>
              </li>

              <li>
                <Link to="/admin/orders">Orders</Link>
              </li>

              <li>
                <Link to="/admin/customers">Customers</Link>
              </li>

              <li>
                <Link to="/admin/categories">Categories</Link>
              </li>

              <li>
                <button onClick={handleLogout}>
                  Logout
                </button>
              </li>
            </>
          ) : (
            <>
              <li>
                <Link to="/">Home</Link>
              </li>

              <li>
                <Link to="/shop">Shop</Link>
              </li>

              <li>
                <Link to="/cart">Cart</Link>
              </li>

              <li>
                <Link to="/checkout">Checkout</Link>
              </li>

              <li>
                <button onClick={handleLogout}>
                  Logout
                </button>
              </li>
            </>
          )}

        </ul>
      </div>

    </div>
  );
}

export default Navbar;
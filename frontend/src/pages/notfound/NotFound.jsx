import React from "react";
import { Link } from "react-router-dom";
import Navbar from "../../components/navbar/Navbar.jsx";

const NotFound = () => {
  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-neutral-100 flex items-center justify-center px-6">
        <div className="text-center max-w-md">
          <p className="text-sm font-semibold tracking-widest text-primary uppercase mb-4">
            Error 404
          </p>

          <h1 className="text-7xl font-bold text-neutral-900 mb-4">404</h1>

          <h2 className="text-2xl font-semibold text-neutral-800 mb-3">
            Page not found
          </h2>

          <p className="text-neutral-500 mb-8">
            The page you're looking for doesn't exist or may have been moved.
          </p>

          <div className="flex items-center justify-center gap-4">
            <Link to="/" className="btn btn-primary">
              Back to Home
            </Link>
            <Link to="/shop" className="btn btn-outline">
              Continue Shopping
            </Link>
          </div>
        </div>
      </main>
    </>
  );
};

export default NotFound;
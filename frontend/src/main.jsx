import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App.jsx";
import { Toaster } from "react-hot-toast";
import { WishlistProvider } from "./pages/home/wishlist/WishlistContext.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
    <WishlistProvider>
      <App />
      </WishlistProvider>
      <Toaster position="top-right" />
    </BrowserRouter>
  </StrictMode>
);
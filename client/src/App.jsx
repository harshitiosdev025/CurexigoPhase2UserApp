import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { LocationProvider } from './context/LocationContext';
import Home from './pages/Home';
import ProductCatalog from './pages/ProductCatalog';
import ProductDetails from './pages/ProductDetails';
import CartCheckout from './pages/CartCheckout';
import OrderTracking from './pages/OrderTracking';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import Layout from './components/Layout';

import { AnimatePresence } from 'framer-motion';

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <LocationProvider>
          <Router>
            <Layout>
              <AnimatePresence mode="wait">
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/products" element={<ProductCatalog />} />
                  <Route path="/products/:slug" element={<ProductDetails />} />
                  <Route path="/cart" element={<CartCheckout />} />
                  <Route path="/track/:orderId" element={<OrderTracking />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/profile" element={<Profile />} />
                </Routes>
              </AnimatePresence>
            </Layout>
          </Router>
        </LocationProvider>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;

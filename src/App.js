import { BrowserRouter, Routes, Route } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async"; // Added for SEO
import Home from "./pages/Home/home";
import Signup from "./pages/SignUp";
import Login from "./pages/Login/userlogin";
import Products from "./pages/Products/products";
import ProductDetails from "./pages/ProductDetails/productdetails";
import Cart from "./pages/Cart/cart";
import Library from "./pages/Library/library";
import Categories from "./pages/Categories/categories";
import Layout from "./components/Layout";
import AdminDashboard from "./pages/Admin/AdminDashboard";
import AdminProducts from "./pages/Admin/AdminProducts";
import AdminOrders from "./pages/Admin/AdminOrders";
import AdminAIInventory from "./pages/Admin/AdminAIInventory";
import AdminSEO from "./pages/Admin/AdminSEO";
import Resources from "./pages/Resources/Resources";
import Checkout from "./pages/Cart/checkout";


function App() {
  return (
    <HelmetProvider> {/* Wrapped the entire app here */}
      <BrowserRouter>
        <Routes>
          <Route path="/signup" element={<Signup />} />
          <Route
            path="/login"
            element={
              <Login />
            }
          />
          <Route 
            path="/" 
            element={
            <Layout>
              <Home />
            </Layout>
            } />
          
          <Route
            path="/products"
            element={
              <Layout>
                <Products />
              </Layout>
            }
          />
          <Route
            path="/product/:slug"
            element={
              <Layout>
                <ProductDetails />
              </Layout>
            }
          />
          <Route
            path="/cart"
            element={
              <Layout>
                <Cart />
              </Layout>
            }
          />
          <Route 
            path="/checkout" 
            element={
              <Layout>
                <Checkout/>
              </Layout>
            } 
          />
          <Route
            path="/library"
            element={
              <Layout>
                <Library />
              </Layout>
            }
          />
          <Route
            path="/categories"
            element={
              <Layout>
                <Categories />
              </Layout>
            }
          />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/products" element={<AdminProducts />} />
          <Route path="/admin/orders" element={<AdminOrders />} />
          <Route path="/admin/ai-inventory" element={<AdminAIInventory />} />
          <Route path="/admin/seo" element={<AdminSEO />} />
          <Route
            path="/resources"
            element={
              <Layout>
                <Resources />
              </Layout>
            }
          />
        </Routes>
      </BrowserRouter>
    </HelmetProvider>
  );
}

export default App;
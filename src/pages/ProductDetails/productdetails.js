import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate, useLocation } from "react-router-dom"; // Added useNavigate, useLocation
import { Helmet } from "react-helmet-async"; 
import { supabase } from "../../services/supabase";
import "./productdetails.css";

function ProductDetails() {
  const { slug } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [alreadyOwned, setAlreadyOwned] = useState(false);
  
  // Hooks for navigation and auth redirect
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    fetchProductDetails();
    window.scrollTo(0, 0);
  }, [slug]);

  useEffect(() => {
    if (product?.id) {
      checkOwnership();
    }
  }, [product]);

  const fetchProductDetails = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("slug", slug)
      .single();

    if (!error) setProduct(data);
    setLoading(false);
  };

  const checkOwnership = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setAlreadyOwned(false);
        return;
      }

      const { data, error } = await supabase
        .from('order_items')
        .select('id')
        .eq('product_id', product.id)
        .eq('orders.user_id', session.user.id)
        .eq('orders.status', 'completed')
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Ownership check failed:', error.message);
      }
      setAlreadyOwned(Boolean(data));
    } catch (err) {
      console.error('Ownership check error:', err.message);
      setAlreadyOwned(false);
    }
  };

  // --- NEW: ADD TO CART LOGIC ---
  const handleAddToCart = async () => {
    // 1. Check if user is logged in
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      // 2. If not logged in, save current path and redirect to login
      sessionStorage.setItem('returnTo', location.pathname);
      alert("Please login to add items to your cart!");
      navigate('/login'); 
      return;
    }

    if (alreadyOwned) {
      alert('You already own this asset. You can download it from your library.');
      return;
    }

    // 3. If logged in, add to cart_items table
    const userId = session.user.id;

    const { error } = await supabase
      .from('cart_items')
      .upsert(
        { 
          user_id: userId, 
          product_id: product.id,
          quantity: 1 
        }, 
        { onConflict: 'user_id, product_id' }
      );

    if (error) {
      console.error("Error adding to cart:", error.message);
      alert("Could not add to cart. Please try again.");
    } else {
      alert(`${product.name} has been added to your bag!`);
    }
  };
  // --- END NEW LOGIC ---

  if (loading) return <div className="pd-loader">Loading...</div>;
  if (!product) return <div className="pd-loader">Product not found.</div>;

  return (
    <div className="pd-page-wrapper">
      <Helmet>
        <title>{product.seo_title || `${product.name} | DevMarket`}</title>
        <meta name="description" content={product.seo_description || product.description} />
        <meta name="keywords" content={product.seo_keywords || `${product.tag}, ${product.category}`} />
        
        <meta property="og:title" content={product.name} />
        <meta property="og:description" content={product.description} />
        <meta property="og:image" content={product.image_url} />
        <meta property="og:type" content="product" />
      </Helmet>

      <div className="pd-container">
        <nav className="pd-breadcrumbs">
          <Link to="/">Store</Link> <span>›</span> 
          <Link to="/products">{product.category}</Link> <span>›</span> 
          <span className="current">{product.name}</span>
        </nav>

        <div className="pd-main-grid">
          <div className="pd-left-content">
            <div className="pd-image-section">
              <img src={product.image_url} alt={product.name} className="pd-hero-image" />
            </div>

            <div className="pd-description-area">
              <h2 className="pd-section-title">Product Description</h2>
              <div className="pd-text-content">
                {product.description}
              </div>

              <div className="pd-badge-grid">
                <div className="pd-info-card">
                  <span className="icon">📄</span>
                  <div>
                    <strong>Category</strong>
                    <p>{product.category}</p>
                  </div>
                </div>
                <div className="pd-info-card">
                  <span className="icon">🏷️</span>
                  <div>
                    <strong>Tag</strong>
                    <p>{product.tag || "Premium Asset"}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <aside className="pd-sidebar">
            <div className="pd-sticky-card">
              <div className="pd-rating-header">
                <span className="stars">{"★".repeat(Math.round(product.rating || 5))}</span>
                <span className="rev-count">({product.reviews_count} Reviews)</span>
              </div>

              <h1 className="pd-main-title">{product.name}</h1>
              <p className="pd-subtitle">{product.tag} {product.category} for Developers</p>

              <div className="pd-price-row">
                <span className="pd-price">${parseFloat(product.price).toFixed(2)}</span>
                <span className="pd-save-badge">Save 38%</span>
              </div>

              <div className="pd-button-group">
                {alreadyOwned ? (
                  <button
                    className="btn-owned"
                    onClick={() => navigate('/library')}
                  >
                    <span>📥</span> Already Owned — Go to Library
                  </button>
                ) : (
                  <>
                    <button 
                      className="btn-buy-now" 
                      onClick={async () => {
                        await handleAddToCart();
                        navigate('/cart');
                      }}
                    >
                      <span>🛒</span> Buy Now
                    </button>

                    <button 
                      className="btn-add-cart" 
                      onClick={handleAddToCart}
                    >
                      <span>➕</span> Add to Cart
                    </button>
                  </>
                )}
              </div>

              <div className="pd-key-features">
                <h3>⚡ Key Features</h3>
                <ul>
                  <li>Fully Responsive Layouts</li>
                  <li>Clean & Documented Code</li>
                  <li>Instant Digital Download</li>
                  <li>Lifetime Updates & Support</li>
                </ul>
              </div>

              <div className="pd-license-box">
                <div className="license-info">
                  <strong>Personal License</strong>
                  <p>1 Project, Lifetime</p>
                </div>
                <button className="btn-license-update">Update License</button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default ProductDetails;
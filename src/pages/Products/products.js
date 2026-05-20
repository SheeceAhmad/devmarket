import React, { useEffect, useState } from "react";
import { supabase } from "../../services/supabase"; 
import { useNavigate, useLocation } from "react-router-dom";
import "./products.css";

function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("All Assets");
  const [categories, setCategories] = useState([{ name: "All Assets", count: 0 }]);
  const [ownedProductIds, setOwnedProductIds] = useState([]);
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const itemsPerPage = 9; 

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const categoryParam = params.get("category");

    if (categoryParam && categoryParam !== activeCategory) {
      setActiveCategory(categoryParam);
    }
  }, [location.search, activeCategory]);

  useEffect(() => {
    fetchCategoryCounts();
    fetchOwnedProductIds();
  }, []);

  useEffect(() => {
    fetchProducts();
    setCurrentPage(1); 
  }, [activeCategory, searchTerm]);

  const fetchCategoryCounts = async () => {
    const { data, error } = await supabase
      .from("products")
      .select("category")
      .eq("is_deleted", false);

    if (error) {
      console.error("Error fetching category counts:", error);
      setCategories([{ name: "All Assets", count: 0 }]);
      return;
    }

    const counts = data.reduce((acc, product) => {
      const category = product.category || "Uncategorized";
      acc[category] = (acc[category] || 0) + 1;
      return acc;
    }, {});

    const categoryList = [
      { name: "All Assets", count: data.length },
      ...Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .map(([name, count]) => ({ name, count })),
    ];

    setCategories(categoryList);
  };

  const fetchProducts = async () => {
    setLoading(true);
    
    // Start the query
    let query = supabase
      .from("products")
      .select("*")
      .eq("is_deleted", false); // ✅ ONLY show active products to users

    // Add category filter if not "All Assets"
    if (activeCategory !== "All Assets") {
      query = query.eq("category", activeCategory);
    }

    if (searchTerm.trim()) {
      const searchFilter = `%${searchTerm.trim()}%`;
      query = query.or(`name.ilike.${searchFilter},description.ilike.${searchFilter}`);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Error fetching products:", error);
    } else {
      setProducts(data || []);
    }
    setLoading(false);
  };

  const fetchOwnedProductIds = async () => {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData?.session?.user?.id;
      if (!userId) {
        setOwnedProductIds([]);
        return;
      }

      const { data, error } = await supabase
        .from('order_items')
        .select('product_id, orders!inner(user_id, status)')
        .eq('orders.user_id', userId)
        .eq('orders.status', 'completed');

      if (error) throw error;
      const ids = (data || []).map(item => item.product_id);
      setOwnedProductIds(ids);
    } catch (err) {
      console.error('Owned product fetch failed:', err.message);
      setOwnedProductIds([]);
    }
  };

  // Pagination Logic
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = products.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(products.length / itemsPerPage);
  const hasProducts = products.length > 0;

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAddToCart = async (e, product) => {
    e.preventDefault(); 
    e.stopPropagation();

    // 1. Check Auth Status
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      // 2. If not logged in, save current path and redirect
      sessionStorage.setItem('returnTo', location.pathname);
      navigate('/login'); // Ensure this matches your login route path
      return;
    }

    // 3. Check if item already exists and increment quantity, or insert new
    const userId = session.user.id;

    if (ownedProductIds.includes(product.id)) {
      window.alert('You already own this asset. It is available in your library.');
      return;
    }
    
    const { data: existingItem } = await supabase
      .from('cart_items')
      .select('id, quantity')
      .eq('user_id', userId)
      .eq('product_id', product.id)
      .single();

    if (existingItem) {
      // Update quantity if item exists
      const { error } = await supabase
        .from('cart_items')
        .update({ quantity: existingItem.quantity + 1 })
        .eq('id', existingItem.id);

      if (error) throw error;
    } else {
      // Insert new item if doesn't exist
      const { error } = await supabase
        .from('cart_items')
        .insert({
          user_id: userId,
          product_id: product.id,
          quantity: 1
        });

      if (error) throw error;
    }
  };

  return (
    <div className="page-wrapper">
      <div className="products-page-container">
        
        {/* --- SIDEBAR --- */}
        <aside className="filters-sidebar">
          <div className="filter-header">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon></svg>
            <span>Filters</span>
          </div>

          <div className="filter-group">
            <h4>CATEGORY</h4>
            <div className="category-list">
              {categories.map((cat) => (
                <label key={cat.name} className={`filter-option ${activeCategory === cat.name ? 'active' : ''}`}>
                  <div className="checkbox-wrapper">
                    <input 
                      type="radio" 
                      name="category" 
                      checked={activeCategory === cat.name} 
                      onChange={() => setActiveCategory(cat.name)}
                    />
                    <span className="custom-checkbox"></span>
                    <span className="cat-name">{cat.name}</span>
                  </div>
                  <span className="cat-count">{cat.count}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <h4>PRICE RANGE</h4>
            <input type="range" min="0" max="200" className="price-slider" />
            <div className="price-labels">
              <span>$0</span>
              <span>$200</span>
            </div>
          </div>

          <div className="filter-group">
            <h4>POPULAR TAGS</h4>
            <div className="tag-cloud">
              {["React", "Figma", "SaaS", "Tailwind", "Next.js", "Admin", "Design"].map(tag => (
                <span key={tag} className="tag-pill">{tag}</span>
              ))}
            </div>
          </div>

          <button className="clear-filters-btn" onClick={() => setActiveCategory("All Assets")}>
            Clear all filters
          </button>
        </aside>

        {/* --- MAIN CONTENT --- */}
        <main className="products-main-content">
          <header className="explore-header">
            <div className="header-left">
              <h1>Explore Digital Assets</h1>
              <p>Showing {products.length} results for {activeCategory}</p>
            </div>
            <div className="header-right">
              <div className="search-bar-modern">
                <ion-icon name="search-outline"></ion-icon>
                <input
                  type="text"
                  placeholder="Search assets..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="header-action-controls">
                <div className="view-mode-toggle">
                  <button className="view-btn active">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
                  </button>
                </div>
              </div>
            </div>
          </header>

          <div className="product-grid-layout">
            {loading ? (
              <div className="loading-state">
                <p>Loading digital assets...</p>
              </div>
            ) : !hasProducts ? (
              <div className="empty-state">
                <h2>No assets found</h2>
                <p>Try clearing filters or selecting another category.</p>
              </div>
            ) : (
              currentItems.map((product) => (
                /* Updated navigation using product.slug */
                <div 
                  className="asset-card" 
                  key={product.id} 
                  onClick={() => navigate(`/product/${product.slug}`)}
                >
                  <div className="asset-image-container">
                    <img 
                      src={product.image_url || "https://via.placeholder.com/400x250"} 
                      alt={product.name} 
                    />
                    <span className="category-badge">{product.category || "Asset"}</span>
                  </div>
                  
                  <div className="asset-content">
                    <h3 className="asset-title">{product.name}</h3>
                    <div className="asset-rating">
                      <span className="stars">★★★★★</span> <span className="rating-count">({product.rating || 5})</span>
                    </div>
                    
                    <span className="asset-price">${parseFloat(product.price).toFixed(2)}</span>
                    
                    <button 
                      className={`add-to-cart-btn ${ownedProductIds.includes(product.id) ? 'owned' : ''}`} 
                      onClick={(e) => handleAddToCart(e, product)}
                      disabled={ownedProductIds.includes(product.id)}
                    >
                      {ownedProductIds.includes(product.id) ? 'Owned in Library' : (
                        <>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
                          Add to Cart
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* --- PAGINATION --- */}
          {totalPages > 1 && (
            <div className="pagination">
              <button 
                className="page-nav" 
                onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
              >
                &lt;
              </button>

              {[...Array(totalPages)].map((_, i) => (
                <button 
                  key={i + 1}
                  className={`page-btn ${currentPage === i + 1 ? 'active' : ''}`}
                  onClick={() => handlePageChange(i + 1)}
                >
                  {i + 1}
                </button>
              ))}

              <button 
                className="page-nav"
                onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
              >
                &gt;
              </button>
            </div>
          )}
        </main>
      </div>

      {/* --- NEWSLETTER --- */}
      <section className="newsletter-section">
        <div className="newsletter-container">
          <span className="newsletter-tag">Customized News</span>
          <h2 className="newsletter-heading">Stay ahead of the curve</h2>
          <p className="newsletter-subheading">
            Join 20,000+ developers getting the latest UI kits and templates.
          </p>
          <div className="newsletter-form">
            <input type="email" placeholder="Enter your email" className="newsletter-input" />
            <button className="newsletter-btn">Subscribe</button>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Products;
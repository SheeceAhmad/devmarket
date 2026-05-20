import React, { useEffect, useState } from "react";
import { supabase } from "../../services/supabase";
import { Link, useNavigate } from "react-router-dom";
import "./Home.css";

function Home() {
  const [products, setProducts] = useState([]);
  const [homepageCategories, setHomepageCategories] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      const { data: userData } = await supabase.auth.getUser();
      console.log("User:", userData);

      const { data: prodData } = await supabase
        .from("products")
        .select("id,name,price,category,slug,image_url,description")
        .eq("is_deleted", false)
        .order("created_at", { ascending: false })
        .limit(8);

      const productsList = prodData || [];
      setProducts(productsList);

      const categoryCounts = productsList.reduce((acc, product) => {
        const category = product.category || "Assets";
        acc[category] = (acc[category] || 0) + 1;
        return acc;
      }, {});

      const categoryPreview = Object.entries(categoryCounts)
        .map(([name, count]) => ({ name, count }))
        .slice(0, 4);

      setHomepageCategories(categoryPreview);
    };
    fetchData();
  }, []);



  return (
    <div className="page-wrapper">
      <header className="hero-sleek-section">
  <div className="hero-content-wrapper">
    <div className="hero-text-side">
      <span className="hero-tag-pill">New Assets Available Weekly</span>
      <h1 className="hero-main-title">
        High-Quality Digital <br />
        <span className="accent-purple">Assets for Devs</span>
      </h1>
      <p className="hero-paragraph">
        The minimalist marketplace for premium UI kits, website templates, 
        specialized source code, and design systems. Built by developers, for developers.
      </p>
      
      <div className="hero-btns">
          <button className="btn-primary-purple" onClick={() => navigate('/products')}>Explore Marketplace</button>
          <button className="btn-secondary-white" onClick={() => navigate('/categories')}>Browse Categories</button>
        </div>
      <div className="hero-social-validation">
        <div className="avatar-stack">
          <img src="https://i.pravatar.cc/100?u=a" alt="user" />
          <img src="https://i.pravatar.cc/100?u=b" alt="user" />
          <img src="https://i.pravatar.cc/100?u=c" alt="user" />
          <img src="https://i.pravatar.cc/100?u=d" alt="user" />
        </div>
        <p><strong>2,500+</strong> creators already onboard</p>
      </div>
    </div>

    <div className="hero-visual-side">
      <div className="dark-preview-box">
        <img src="https://images.unsplash.com/photo-1614850523296-d8c1af93d400?q=80&w=800" alt="Code Preview" />
      </div>
      <div className="top-performer-card">
        <div className="tp-icon">📈</div>
        <div className="tp-info">
          <small>Top Performer</small>
          <h5>SaaS UI Kit v2.0</h5>
        </div>
      </div>
    </div>
  </div>
</header>

      {/* --- VALUE PROPS --- */}
      <section className="values-row">
        <div className="value-item">
          <div className="v-icon v-blue">🛡️</div>
          <div className="v-text">
            <h4>Trusted Assets</h4>
            <p>Every product is vetted by our internal review team for quality.</p>
          </div>
        </div>
        <div className="value-item">
          <div className="v-icon v-purple">⚡</div>
          <div className="v-text">
            <h4>Instant Delivery</h4>
            <p>Access your downloads immediately after purchase.</p>
          </div>
        </div>
        <div className="value-item">
          <div className="v-icon v-indigo">⌨️</div>
          <div className="v-text">
            <h4>Clean Code</h4>
            <p>We prioritize modular, commented, and standard-compliant code.</p>
          </div>
        </div>
      </section>

      {/* --- FEATURED PRODUCTS --- */}
      <section className="featured-container">
        <div className="section-title-bar">
          <h2>Featured Products</h2>
          <Link className="view-all" to="/products">View All Products →</Link>
        </div>
        <p className="subtitle">Handpicked digital excellence for your next big project.</p>
        
        <div className="product-grid">
          {(products.length ? products.slice(0, 4) : [
            { name: "PixelPro UI System", tag: "UI Kit", price: 49 },
            { name: "SaaS Dashboard React", tag: "Source Code", price: 79 },
            { name: "Modern Portfolio Template", tag: "Website", price: 29 },
            { name: "FinTech App Screens", tag: "Mobile UI", price: 59 }
          ]).map((item, idx) => (
            <div
              className="prod-card"
              key={idx}
              onClick={() => item.slug ? navigate(`/product/${item.slug}`) : navigate('/products')}
            >
              <div className="prod-image">
                <img src={item.image_url || `https://images.unsplash.com/photo-1515879218367-8466d910aaa4?q=80&w=800`} alt={item.name} />
                <span className="prod-tag">{item.category || item.tag || "Asset"}</span>
              </div>
              <div className="prod-body">
                <div className="prod-title-row">
                  <h4>{item.name}</h4>
                  <span className="star">⭐ 4.9</span>
                </div>
                <p>{item.description ? item.description.slice(0, 80) + "…" : "Production-ready assets designed for modern teams."}</p>
                <div className="prod-footer">
                  <span className="prod-price">${item.price ? Number(item.price).toFixed(0) : "49"}</span>
                  <button className="btn-card-action">View Details →</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* --- BROWSE BY CATEGORY --- */}
<section className="category-container">
  <h2 className="category-header">Browse by Category</h2>
  <p className="category-text">
    Quickly find the assets you need by exploring our specialized digital collections.
  </p>

  <div className="category-grid">
    {(homepageCategories.length ? homepageCategories : [
      { name: "UI Kits", count: 142 },
      { name: "Templates", count: 285 },
      { name: "Source Code", count: 94 },
      { name: "Assets", count: 512 }
    ]).map((category, index) => {
      const iconMap = ["color-palette-outline", "browsers-outline", "code-slash-outline", "cube-outline"];
      const iconName = iconMap[index] || "layers-outline";
      return (
        <div key={category.name} className="category-item" onClick={() => navigate(`/products?category=${encodeURIComponent(category.name)}`)}>
          <div className={`icon-box icon-${index}`}> 
            <ion-icon name={iconName}></ion-icon>
          </div>
          <h3 className="category-label">{category.name}</h3>
          <span className="category-count">{category.count} products</span>
        </div>
      );
    })}
  </div>
</section>

{/* --- CTA BANNER --- */}
<section className="cta-banner-container">
  <div className="cta-purple-card">
    <h2 className="cta-heading">Ready to Accelerate Your <br /> Development Workflow?</h2>
    <p className="cta-subheading">
      Join thousands of creators who use DevMarket to ship products faster with <br /> 
      production-ready code and pixel-perfect designs.
    </p>
    <div className="cta-action-row">
      <button className="btn-cta-light">Browse Storefront</button>
      <button className="btn-cta-transparent">Join as Creator</button>
    </div>
  </div>
</section>
    </div>
  );
}


export default Home;
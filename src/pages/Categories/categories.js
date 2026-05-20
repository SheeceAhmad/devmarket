import React, { useEffect, useState } from "react";
import { supabase } from "../../services/supabase";
import { Link } from "react-router-dom";
import "./categories.css";

function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("products")
      .select("category")
      .eq("is_deleted", false);

    if (error) {
      console.error("Error fetching categories:", error);
      setError("Unable to load categories.");
      setCategories([]);
      setLoading(false);
      return;
    }

    const counts = data.reduce((acc, product) => {
      const category = product.category || "Uncategorized";
      acc[category] = (acc[category] || 0) + 1;
      return acc;
    }, {});

    const categoryList = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count }));

    setCategories(categoryList);
    setError(null);
    setLoading(false);
  };

  return (
    <div className="categories-page-wrapper">
      <div className="categories-header">
        <div>
          <p className="eyebrow">Browse categories</p>
          <h1>Explore every asset type</h1>
          <p>Find digital products organized by category and jump straight into the marketplace.</p>
        </div>
        <Link to="/products" className="browse-all-btn">
          Browse all assets
        </Link>
      </div>

      {loading ? (
        <div className="categories-loading">Loading categories…</div>
      ) : error ? (
        <div className="categories-error">{error}</div>
      ) : (
        <div className="categories-grid">
          {categories.map((cat) => (
            <div key={cat.name} className="category-card">
              <div className="category-info">
                <h2>{cat.name}</h2>
                <span>{cat.count} assets</span>
              </div>
              <Link
                to={`/products?category=${encodeURIComponent(cat.name)}`}
                className="category-action"
              >
                View assets
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Categories;

import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../services/supabase";

function ProductCard({ product }) {
  const navigate = useNavigate();
  const [isAdding, setIsAdding] = useState(false);

  const handleAddToCart = async () => {
    setIsAdding(true);
    
    try {
      // Check auth status
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        navigate('/login');
        return;
      }

      // Check if item already exists in cart
      const { data: existingItem } = await supabase
        .from('cart_items')
        .select('id, quantity')
        .eq('user_id', session.user.id)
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
            user_id: session.user.id,
            product_id: product.id,
            quantity: 1
          });

        if (error) throw error;
      }

      // Show success feedback
      alert(`✅ Added "${product.name}" to your cart!`);
    } catch (error) {
      console.error('Add to cart error:', error);
      alert('Failed to add to cart. Please try again.');
    } finally {
      setIsAdding(false);
    }
  };

  const handleCardClick = (e) => {
    // Prevent navigation if clicking on the add to cart button
    if (e.target.tagName === 'BUTTON' || e.target.closest('button')) {
      return;
    }
    navigate(`/product/${product.slug}`);
  };

  return (
    <div 
      style={{ 
        border: "1px solid #ccc", 
        padding: "8px", 
        maxWidth: "160px",
        cursor: "pointer",
        transition: "box-shadow 0.2s ease"
      }}
      onClick={handleCardClick}
      onMouseEnter={(e) => e.currentTarget.style.boxShadow = "0 4px 8px rgba(0,0,0,0.1)"}
      onMouseLeave={(e) => e.currentTarget.style.boxShadow = "none"}
    >
      <img src={product.image_url} width="120" style={{ height: "80px", objectFit: "cover" }} />
      <h4 style={{ fontSize: "14px", margin: "4px 0" }}>{product.name}</h4>
      <p style={{ fontSize: "12px", margin: "2px 0", color: "#666" }}>${product.price}</p>

      <button 
        onClick={handleAddToCart}
        disabled={isAdding}
        style={{ 
          padding: "4px 8px", 
          fontSize: "12px", 
          backgroundColor: isAdding ? "#ccc" : "#6366f1", 
          color: "white", 
          border: "none", 
          borderRadius: "4px", 
          cursor: isAdding ? "not-allowed" : "pointer",
          width: "100%",
          opacity: isAdding ? 0.7 : 1,
          marginTop: "8px"
        }}
      >
        {isAdding ? "Adding..." : "Add to Cart"}
      </button>
    </div>
  );
}

export default ProductCard;
import React, { useEffect, useState } from "react";
import { supabase } from "../../services/supabase";
import { useNavigate, Link } from "react-router-dom";
import { FiTrash2, FiPlus, FiMinus, FiArrowLeft, FiShield, FiZap, FiCheckCircle } from "react-icons/fi";
import "./cart.css";

function Cart() {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchCart();
  }, []);

  const fetchCart = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { navigate("/login"); return; }

    const { data, error } = await supabase
      .from("cart_items")
      .select(`id, quantity, products ( id, name, price, image_url, category )`)
      .eq("user_id", session.user.id);

    if (!error) setCartItems(data || []);
    setLoading(false);
  };

  const updateQuantity = async (id, newQty) => {
    if (newQty < 1) return;
    const { error } = await supabase.from("cart_items").update({ quantity: newQty }).eq("id", id);
    if (!error) {
      setCartItems(cartItems.map(item => item.id === id ? { ...item, quantity: newQty } : item));
    }
  };

  const removeItem = async (id) => {
    const { error } = await supabase.from("cart_items").delete().eq("id", id);
    if (!error) {
      setCartItems(cartItems.filter(item => item.id !== id));
    }
  };

  const subtotal = cartItems.reduce((acc, item) => acc + item.products.price * item.quantity, 0);
  const tax = subtotal * 0.08;
  const total = subtotal + tax;

  if (loading) return <div className="cart-loading-state">Syncing your bag...</div>;

  return (
    <div className="cart-theme-purple">
      <div className="cart-max-width">
        <header className="cart-top-nav">
          <div className="cart-title-section">
            <h1>Shopping Cart</h1>
            <p>You have <strong>{cartItems.length} items</strong> in your bag</p>
          </div>
          <Link to="/products" className="continue-link-top">
            <FiArrowLeft /> Continue Shopping
          </Link>
        </header>

        <div className="cart-layout-grid">
          <div className="cart-left-col">
            <div className="cart-table-header">
              <span>PRODUCT</span>
              <span>UNIT PRICE</span>
              <span>QUANTITY</span>
              <span>TOTAL</span>
            </div>

            <div className="cart-items-container">
              {cartItems.map((item) => (
                <div key={item.id} className="cart-row">
                  <div className="prod-info">
                    <img src={item.products.image_url} alt={item.products.name} />
                    <div>
                      <h3>{item.products.name}</h3>
                      <span className="cat-tag">{item.products.category}</span>
                      <span className="license-tag">Digital License</span>
                    </div>
                  </div>
                  <div className="prod-price">${item.products.price.toFixed(2)}</div>
                  <div className="prod-qty">
                    <div className="qty-stepper">
                      <button onClick={() => updateQuantity(item.id, item.quantity - 1)}><FiMinus /></button>
                      <span>{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.id, item.quantity + 1)}><FiPlus /></button>
                    </div>
                  </div>
                  <div className="prod-total">
                    ${(item.products.price * item.quantity).toFixed(2)}
                    <button className="row-delete" onClick={() => removeItem(item.id)}><FiTrash2 /></button>
                  </div>
                </div>
              ))}
            </div>

            <div className="purchase-protection-card">
               <div className="shield-icon-bg"><FiShield /></div>
               <div className="protection-text">
                 <h4>Purchase Protection</h4>
                 <p>Get exactly what you bought or your money back. Your purchase is protected by DevMarket.</p>
               </div>
               <button className="learn-more-btn">Learn More</button>
            </div>
          </div>

          <aside className="cart-right-col">
            <div className="summary-sticky-card">
              <h2>Order Summary</h2>
              <div className="summary-line">
                <span>Subtotal</span>
                <strong>${subtotal.toFixed(2)}</strong>
              </div>
              <div className="summary-line">
                <span>Estimated Tax (8%)</span>
                <strong>${tax.toFixed(2)}</strong>
              </div>
              <div className="summary-line">
                <span>Service Fee</span>
                <strong className="free-text">FREE</strong>
              </div>

              <div className="total-divider"></div>
              
              <div className="grand-total-row">
                <div>
                  <h3>TOTAL AMOUNT</h3>
                  <p>Including VAT</p>
                </div>
                <span className="total-price">${total.toFixed(2)}</span>
              </div>

              <div className="promo-section">
                <p>PROMO CODE</p>
                <div className="promo-input-group">
                  <input type="text" placeholder="ENTER CODE" />
                  <button>Apply</button>
                </div>
              </div>

              <button className="checkout-main-btn" onClick={() => navigate('/checkout')}>
                Proceed to Checkout
              </button>

              <div className="security-badges">
                <p><FiCheckCircle /> Secure payment encrypted with 256-bit SSL</p>
                <p><FiZap /> All major cards and PayPal accepted</p>
              </div>
            </div>

            <div className="instant-delivery-card">
              <FiZap className="zap-icon" />
              <div>
                <strong>INSTANT DELIVERY</strong>
                <p>Your digital files will be available for download immediately after purchase.</p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default Cart;
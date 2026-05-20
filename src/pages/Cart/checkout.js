import React, { useEffect, useState } from "react";
import { supabase } from "../../services/supabase";
import { useNavigate, Link } from "react-router-dom";
import { FiLock, FiCreditCard, FiShield } from "react-icons/fi";
import { FaPaypal } from "react-icons/fa";
import SuccessModal from "./SuccessModal"; // Ensure the path is correct
import Library from '../../pages/Library/library';
import "./checkout.css";

function Checkout() {
  const navigate = useNavigate();
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [profile, setProfile] = useState(null);
  
  // --- NEW: MODAL STATE ---
  const [showSuccess, setShowSuccess] = useState(false);
  const [notice, setNotice] = useState("");

  const [formData, setFormData] = useState({
    firstName: "", lastName: "", email: "",
    address: "", city: "", state: "", zip: ""
  });

  useEffect(() => {
    fetchCheckoutData();
  }, []);

  const fetchCheckoutData = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { navigate("/login"); return; }

    const { data, error } = await supabase
      .from("cart_items")
      .select(`id, quantity, product_id, products ( id, name, price, image_url, file_url )`)
      .eq("user_id", session.user.id);

    if (error) {
      console.error('Checkout cart fetch failed:', error.message);
      setLoading(false);
      return;
    }

    const { data: profileData, error: profileError } = await supabase
      .from("profiles")
      .select("first_name, last_name, email, company")
      .eq("id", session.user.id)
      .single();

    if (!profileError && profileData) {
      setProfile(profileData);
      setFormData((prev) => ({
        ...prev,
        firstName: profileData.first_name || prev.firstName,
        lastName: profileData.last_name || prev.lastName,
        email: profileData.email || prev.email,
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        email: session.user.email || prev.email,
      }));
    }

    const cartData = data || [];
    const ownedFilter = await cleanupOwnedCartItems(session.user.id, cartData);
    setCartItems(ownedFilter);
    setLoading(false);
  };

  const cleanupOwnedCartItems = async (userId, cartData) => {
    if (!cartData.length) return [];

    const { data: ownedItems, error: ownedError } = await supabase
      .from('order_items')
      .select('product_id, orders!inner(user_id, status)')
      .eq('orders.user_id', userId)
      .eq('orders.status', 'completed');

    if (ownedError) {
      console.error('Checkout owned items fetch failed:', ownedError.message);
      return cartData;
    }

    const ownedProductIds = (ownedItems || []).map(item => item.product_id);
    const duplicateItems = cartData.filter(item => ownedProductIds.includes(item.product_id));

    if (duplicateItems.length) {
      const productIdsToRemove = duplicateItems.map(item => item.product_id);
      await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', userId)
        .in('product_id', productIdsToRemove);

      setNotice('Removed already purchased assets from your cart. They are available in your library.');
    }

    return cartData.filter(item => !ownedProductIds.includes(item.product_id));
  };

  const subtotal = cartItems.reduce((acc, item) => acc + item.products.price * item.quantity, 0);
  const tax = subtotal * 0.08;
  const total = subtotal + tax;

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setProcessing(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const userId = session.user.id;
      const filteredCart = await cleanupOwnedCartItems(userId, cartItems);
      if (!filteredCart.length) {
        setProcessing(false);
        setCartItems([]);
        alert('Your cart did not contain any purchasable assets. Please browse the library for downloads.');
        navigate('/library');
        return;
      }

      // 1. Insert into 'orders'
      const { data: order, error: orderError } = await supabase
        .from("orders")
        .insert([{
          user_id: userId,
          total_amount: total,
          first_name: formData.firstName,
          last_name: formData.lastName,
          email: formData.email,
          street_address: formData.address,
          city: formData.city,
          state: formData.state,
          zip_code: formData.zip,
          status: 'completed',
          payment_method: 'credit_card'
        }])
        .select()
        .single();

      if (orderError) throw orderError;

      // 2. Insert into 'order_items'
      const orderItemsToInsert = cartItems.map(item => ({
        order_id: order.id,
        product_id: item.products.id,
        price_at_purchase: item.products.price,
        quantity: item.quantity
      }));

      const { error: itemsError } = await supabase
        .from("order_items")
        .insert(orderItemsToInsert);

      if (itemsError) throw itemsError;

      // 3. Clear the User's Cart
      await supabase.from("cart_items").delete().eq("user_id", userId);

      // --- THE LINK: TRIGGER MODAL INSTEAD OF ALERT ---
      setShowSuccess(true);

    } catch (error) {
      // DEBUG: Look at your browser console to see the specific Supabase error
      console.error("CRITICAL CHECKOUT ERROR:", error); 
      alert(`Checkout failed: ${error.message}`); 
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <div className="checkout-loader">Loading assets...</div>;

  return (
    <div className="checkout-page-wrapper">
      {/* --- SUCCESS MODAL COMPONENT --- */}
      <SuccessModal 
        isOpen={showSuccess} 
        orderItems={cartItems} 
        onClose={() => navigate("/library")} 
      />

      <div className="checkout-max-width">
        <nav className="checkout-breadcrumbs">
          <Link to="/cart">Cart</Link> <span>›</span> <span className="current">Checkout</span>
        </nav>

        <h1 className="checkout-main-title">Checkout</h1>

        <div className="checkout-profile-card">
          <div className="profile-summary">
            <span className="profile-chip">Account</span>
            <h2>{profile ? `${profile.first_name || ""} ${profile.last_name || ""}`.trim() || "Checkout profile" : "Guest Checkout"}</h2>
            <p>{(profile && profile.email) || formData.email || "No email provided"}</p>
          </div>
          <div className="profile-stats-grid">
            <div className="stat-item">
              <span>{cartItems.length}</span>
              <small>Items in cart</small>
            </div>
            <div className="stat-item">
              <span>${total.toFixed(2)}</span>
              <small>Current total</small>
            </div>
          </div>
        </div>

        {notice && <div className="notice-banner">{notice}</div>}

        <form className="checkout-grid" onSubmit={handlePlaceOrder}>
          <div className="checkout-form-section">
            <section className="input-group-card">
              <h2>Contact Information</h2>
              <p className="sub-instruction">Digital assets will be delivered to this email.</p>
              <div className="dual-input">
                <div className="field">
                  <label>First Name</label>
                  <input type="text" required value={formData.firstName} onChange={(e) => setFormData({...formData, firstName: e.target.value})} />
                </div>
                <div className="field">
                  <label>Last Name</label>
                  <input type="text" required value={formData.lastName} onChange={(e) => setFormData({...formData, lastName: e.target.value})} />
                </div>
              </div>
              <div className="field full">
                <label>Email Address</label>
                <input type="email" required value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} />
              </div>
            </section>

            <section className="input-group-card">
              <h2>Billing Address</h2>
              <div className="field full">
                <label>Street Address</label>
                <input type="text" required value={formData.address} onChange={(e) => setFormData({...formData, address: e.target.value})} />
              </div>
              <div className="triple-input">
                <div className="field"><label>City</label><input type="text" required value={formData.city} onChange={(e) => setFormData({...formData, city: e.target.value})} /></div>
                <div className="field"><label>State</label><input type="text" required value={formData.state} onChange={(e) => setFormData({...formData, state: e.target.value})} /></div>
                <div className="field"><label>ZIP</label><input type="text" required value={formData.zip} onChange={(e) => setFormData({...formData, zip: e.target.value})} /></div>
              </div>
            </section>

            <section className="input-group-card">
              <h2>Payment Method</h2>
              <div className="payment-tabs">
                <button type="button" className="payment-tab active"><FiCreditCard /> Credit Card</button>
                <button type="button" className="payment-tab"><FaPaypal /> PayPal</button>
              </div>
              <div className="card-input-box">
                <div className="field full">
                  <label>Card Number</label>
                  <div className="input-with-icon">
                    <FiLock className="icon-inner" />
                    <input type="text" placeholder="XXXX XXXX XXXX XXXX" required />
                  </div>
                </div>
              </div>
            </section>
          </div>

          <aside className="checkout-summary-section">
            <div className="order-summary-card">
              <h3>Order Summary</h3>
              <div className="mini-product-list">
                {cartItems.map((item) => (
                  <div key={item.id} className="mini-item">
                    <img src={item.products.image_url} alt="" />
                    <div className="mini-details">
                      <h4>{item.products.name}</h4>
                      <span>Qty: {item.quantity}</span>
                    </div>
                    <span className="mini-price">${item.products.price.toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="summary-calc">
                <div className="calc-row"><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
                <div className="calc-row"><span>Tax (8%)</span><span>${tax.toFixed(2)}</span></div>
                <div className="total-row">
                  <span>Total</span>
                  <span className="total-val">${total.toFixed(2)}</span>
                </div>
              </div>

              <button 
                type="submit" 
                className={`place-order-btn ${processing ? "loading" : ""}`}
                disabled={processing || cartItems.length === 0}
              >
                {processing ? "Processing..." : "Place Order"}
              </button>
            </div>
            
            <div className="guarantee-footer">
              <FiShield /> <span>100% Satisfaction Guarantee</span>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}

export default Checkout;
import { Link, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { supabase } from "../../services/supabase";
import "./Navbar.css";

function Navbar() {
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [cartCount, setCartCount] = useState(0); // State for dynamic qty

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user ?? null);
      if (session?.user) fetchCartCount(session.user.id);
    };

    checkUser();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchCartCount(session.user.id);
      } else {
        setCartCount(0); // Reset count on logout
      }
    });

    // --- REALTIME CART LISTENER ---
    // This updates the badge automatically when database changes
    const cartSubscription = supabase
      .channel('public:cart_items')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'cart_items' }, () => {
        if (user) fetchCartCount(user.id);
      })
      .subscribe();

    return () => {
      authListener.subscription.unsubscribe();
      supabase.removeChannel(cartSubscription);
    };
  }, [user?.id]); // Re-run if user ID changes

  // Function to fetch the total count of items
  const fetchCartCount = async (userId) => {
    const { count, error } = await supabase
      .from("cart_items")
      .select("*", { count: 'exact', head: true })
      .eq("user_id", userId);

    if (!error) setCartCount(count || 0);
  };

  return (
    <nav className="navbar-sleek">
      <div className="nav-container">
        <div className="nav-left">
          <Link to="/" className="brand-logo">
            <div className="logo-square">
              <ion-icon name="square-outline"></ion-icon>
              <div className="logo-inner-diamond"></div>
            </div>
            <span>DevMarket</span>
          </Link>
        </div>

        <div className="nav-menu">
          <Link to="/" className={location.pathname === "/" ? "active" : ""}>Home</Link>
          <Link to="/products" className={location.pathname === "/products" ? "active" : ""}>Products</Link>
          <Link to="/categories" className={location.pathname === "/categories" ? "active" : ""}>Categories</Link>
        </div>

        <div className="nav-right">
          <div className="nav-user-actions">
            {user ? (
              <>
                {/* --- FUNCTIONAL CART ICON --- */}
                <Link to="/cart" className="cart-wrapper" style={{ textDecoration: 'none', color: 'inherit' }}>
                  <ion-icon name="cart-outline"></ion-icon>
                  {cartCount > 0 && (
                    <span className="cart-badge">{cartCount}</span>
                  )}
                </Link>

                <Link to="/library" className="profile-icon-wrapper">
                  <ion-icon name="person-outline" className="profile-icon"></ion-icon>
                </Link>

                <button 
                  onClick={() => supabase.auth.signOut()} 
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280', fontSize: '0.8rem', marginLeft: '10px' }}
                >
                  Logout
                </button>
              </>
            ) : (
              <Link to="/login" className="login-nav-link">
                Login / Signup
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
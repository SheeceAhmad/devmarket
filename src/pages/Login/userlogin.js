import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "../../services/supabase";
import "./Login.css";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

const handleLogin = async (e) => {
  e.preventDefault();
  setLoading(true);

  // 1. Authenticate user
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email: email,
    password: password,
  });

  if (authError) {
    alert("Account not found or invalid credentials.");
    setLoading(false);
    return;
  }

  try {
    // 2. Fetch role from the profiles table
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", authData.user.id)
      .single();

    if (profileError) throw profileError;

    // 3. Role-Based Redirection Logic
    if (profile?.role === "admin") {
      // Admins always go to the dashboard
      navigate("/admin/dashboard"); 
    } else {
      // Regular users follow the "returnTo" logic
      const returnTo = sessionStorage.getItem("returnTo");
      if (returnTo) {
        sessionStorage.removeItem("returnTo");
        navigate(returnTo);
      } else {
        navigate("/");
      }
    }
  } catch (err) {
    console.error("Error fetching profile:", err.message);
    // Fallback: if profile check fails, send to home
    navigate("/");
  } finally {
    setLoading(false);
  }
};

  return (
    <div className="login-page-container">
      <div className="login-card">
        <div className="login-header">
          <div className="brand-logo-center">
            <div className="logo-square">
               {/* Visual match for the DevMarket icon */}
               <ion-icon name="square-outline"></ion-icon>
            </div>
            <span>DevMarket</span>
          </div>
          <h1>Welcome back</h1>
          <p>Enter your credentials to access your library</p>
        </div>

        <form className="login-form" onSubmit={handleLogin}>
          <div className="input-group">
            <label>Email address</label>
            <div className="input-wrapper">
              <ion-icon name="mail-outline"></ion-icon>
              <input 
                type="email" 
                placeholder="name@company.com" 
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="input-group">
            <div className="label-row">
              <label>Password</label>
            </div>
            <div className="input-wrapper">
              <ion-icon name="lock-closed-outline"></ion-icon>
              <input 
                type="password" 
                placeholder="••••••••" 
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <a href="#" className="forgot-link">Forgot password?</a>
            </div>
          </div>

          <div className="remember-me">
            <input type="checkbox" id="remember" />
            <label htmlFor="remember">Remember me for 30 days</label>
          </div>

          <button type="submit" className="login-submit-btn" disabled={loading}>
            {loading ? "Signing in..." : "Sign In"} 
            <ion-icon name="arrow-forward-outline"></ion-icon>
          </button>
        </form>

        <div className="divider">
          <span>OR CONTINUE WITH</span>
        </div>

        <div className="social-login-row">
          <button type="button" className="social-btn">
            <ion-icon name="logo-github"></ion-icon> Github
          </button>
          <button type="button" className="social-btn">
            <ion-icon name="logo-google"></ion-icon> Google
          </button>
        </div>

        <p className="signup-prompt">
          Don't have an account? <Link to="/signup">Sign up for free</Link>
        </p>
      </div>
      
      <div className="login-footer-links">
        <span><ion-icon name="shield-checkmark-outline"></ion-icon> Secure SSL Encryption</span>
        <span className="dot-separator">•</span>
        <span>Support</span>
        <span className="dot-separator">•</span>
        <span>Privacy</span>
      </div>
      <Link to="/" className="back-link">← Back to marketplace</Link>
    </div>
  );
}

export default Login;
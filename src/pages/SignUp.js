import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabase';
import './Login/Login.css'; // Reusing Login.css for consistent "Sleek" styling

function Signup() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true);

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        }
      }
    });

    if (error) {
      alert(error.message);
    } else {
      alert("Registration successful! Check your email for a confirmation link.");
      navigate('/login');
    }
    setLoading(false);
  };

  return (
    <div className="login-page-container">
      <div className="login-card">
        <div className="login-header">
          <div className="brand-logo-center">
            <div className="logo-square">💠</div>
            <span>DevMarket</span>
          </div>
          <h1>Create an account</h1>
          <p>Join the marketplace for premium digital assets</p>
        </div>

        <form className="login-form" onSubmit={handleSignup}>
          <div className="input-group">
            <label>Full Name</label>
            <div className="input-wrapper">
              <ion-icon name="person-outline"></ion-icon>
              <input 
                type="text" 
                placeholder="John Doe" 
                required 
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
          </div>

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
            <label>Password</label>
            <div className="input-wrapper">
              <ion-icon name="lock-closed-outline"></ion-icon>
              <input 
                type="password" 
                placeholder="Create a strong password" 
                required 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" className="login-submit-btn" disabled={loading}>
            {loading ? "Creating Account..." : "Sign Up Free"} 
            <ion-icon name="rocket-outline"></ion-icon>
          </button>
        </form>

        <div className="divider">
          <span>OR SIGN UP WITH</span>
        </div>

        <div className="social-login-row">
          <button className="social-btn">
            <ion-icon name="logo-github"></ion-icon> Github
          </button>
          <button className="social-btn">
            <ion-icon name="logo-google"></ion-icon> Google
          </button>
        </div>

        <p className="signup-prompt">
          Already have an account? <Link to="/login">Sign in here</Link>
        </p>
      </div>
      
      <div className="login-footer-links">
        <span><ion-icon name="shield-checkmark-outline"></ion-icon> Secure SSL Encryption</span>
        <span>Terms</span>
        <span>Privacy</span>
      </div>
      <a href="/" className="back-link">← Back to marketplace</a>
    </div>
  );
}

export default Signup;
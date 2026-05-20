import { Link } from "react-router-dom";
import "./Footer.css";

function Footer() {
  return (
    <footer className="footer-main">
  <div className="footer-top-content">
    {/* Column 1: Branding & Social */}
    <div className="footer-col-brand">
      <div className="footer-logo">
        <div className="logo-square">💠</div>
        <span>DevMarket</span>
      </div>
      <p className="footer-tagline">
        High-quality digital assets for modern developers and designers. UI Kits, Templates, and more.
      </p>
      <div className="footer-social-icons">
        <ion-icon name="logo-twitter"></ion-icon>
        <ion-icon name="logo-github"></ion-icon>
        <ion-icon name="mail-outline"></ion-icon>
      </div>
    </div>

    {/* Column 2: Marketplace */}
    <div className="footer-col">
      <h4 className="footer-title">Marketplace</h4>
      <ul className="footer-links">
        <li>All Products</li>
        <li>Freebies</li>
        <li>UI Kits</li>
        <li>Templates</li>
      </ul>
    </div>

    {/* Column 3: Account */}
    <div className="footer-col">
      <h4 className="footer-title">Account</h4>
      <ul className="footer-links">
        <li>My Library</li>
        <li>Login</li>
        <li>Affiliate Program</li>
      </ul>
    </div>

    {/* Column 4: Support */}
    <div className="footer-col">
      <h4 className="footer-title">Support</h4>
      <ul className="footer-links">
        <li>Help Center</li>
        <li>Contact Us</li>
        <li>Privacy Policy</li>
      </ul>
    </div>
  </div>

  <div className="footer-copyright-bar">
    <p>© 2026 DevMarket. All rights reserved.</p>
  </div>
</footer>
  );
}

export default Footer;

import React from 'react';
import { Link } from 'react-router-dom';
import { FiGrid, FiBox, FiShoppingBag, FiShare2, FiActivity, FiLogOut, FiUser } from 'react-icons/fi';
import { supabase } from '../../services/supabase';
import './AdminSidebar.css';

const AdminSidebar = ({ activePage }) => {
  return (
    <aside className="dm-sidebar">
      <div className="dm-sidebar-top">
        <div className="dm-sidebar-brand">
          <div className="dm-logo-box"></div>
          <span>DevMarket</span>
        </div>
        
        <nav className="dm-nav-list">
          <Link to="/admin/dashboard" className={`dm-nav-link ${activePage === 'dashboard' ? 'active' : ''}`}>
            <FiGrid /> <span>Dashboard</span>
          </Link>
          <Link to="/admin/ai-inventory" className={`dm-nav-link ${activePage === 'ai' ? 'active' : ''}`}>
            <FiActivity /> <span>AI Inventory</span>
          </Link>
          <Link to="/admin/seo" className={`dm-nav-link ${activePage === 'seo' ? 'active' : ''}`}>
            <FiShare2 /> <span>SEO Control</span>
          </Link>
          <Link to="/admin/products" className={`dm-nav-link ${activePage === 'products' ? 'active' : ''}`}>
            <FiBox /> <span>Manage Products</span>
          </Link>
          <Link to="/admin/orders" className={`dm-nav-link ${activePage === 'orders' ? 'active' : ''}`}>
            <FiShoppingBag /> <span>Manage Orders</span>
          </Link>
        </nav>
      </div>

      <div className="dm-sidebar-footer">
        <div className="dm-admin-profile">
          <div className="dm-avatar-circle">
            <FiUser />
          </div>
          <div className="dm-admin-details">
            <span className="dm-admin-name">Admin User</span>
            <span className="dm-admin-role">Super Admin</span>
          </div>
        </div>
        <button className="dm-logout-btn" onClick={async () => {
          await supabase.auth.signOut();
          window.location.href = '/login';
        }}>
          <FiLogOut /> <span>Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default AdminSidebar;
import React, { useState, useEffect } from 'react'; // Added hooks here
import { useNavigate } from 'react-router-dom';     // Added navigation here
import { supabase } from "../../services/supabase"; // Import your supabase client
import AdminSidebar from "../../components/Admin/AdmiNSidebar";
import { 
  FiTrendingUp, 
  FiShoppingCart, 
  FiUsers, 
  FiBox, 
  FiArrowUpRight, 
  FiArrowDownRight, 
  FiDownload, 
  FiRefreshCw 
} from 'react-icons/fi';
import "./AdminDashboard.css";

function AdminDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalRevenue: 0,
    totalOrders: 0,
    activeUsers: 0,
    productsSold: 0
  });
  const [recentOrders, setRecentOrders] = useState([]);

  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        navigate('/login');
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      if (profile?.role !== 'admin') {
        navigate('/');
      } else {
        await fetchDashboardData();
        setLoading(false);
      }
    };

    checkUser();
  }, [navigate]);

  const fetchDashboardData = async () => {
    try {
      // Fetch all orders
      const { data: orders, error: ordersError } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });

      if (ordersError) throw ordersError;

      const enrichedOrders = [];
      if (orders && orders.length > 0) {
        const userIds = [...new Set(orders.filter(order => order.user_id).map(order => order.user_id))];
        let profileMap = {};

        if (userIds.length > 0) {
          const { data: profiles } = await supabase
            .from('profiles')
            .select('id, first_name, last_name, email')
            .in('id', userIds);

          if (profiles) {
            profileMap = Object.fromEntries(profiles.map(profile => [profile.id, profile]));
          }
        }

        for (const order of orders) {
          const orderFirstName = order.first_name?.trim();
          const orderLastName = order.last_name?.trim();
          const orderName = [orderFirstName, orderLastName].filter(Boolean).join(' ').trim();
          const profile = order.user_id ? profileMap[order.user_id] : null;
          const profileName = profile ? [profile.first_name?.trim(), profile.last_name?.trim()].filter(Boolean).join(' ').trim() : '';
          const customerName = orderName || profileName || profile?.email?.split('@')[0] || order.email?.split('@')[0] || 'Guest';
          const customerEmail = order.email || profile?.email || 'N/A';

          enrichedOrders.push({
            ...order,
            customer_name: customerName,
            customer_email: customerEmail
          });
        }
      }

      // Fetch total users
      const { count: userCount, error: usersError } = await supabase
        .from('profiles')
        .select('id', { count: 'exact', head: true });

      if (usersError) throw usersError;

      // Try to fetch order items for products sold
      const { data: orderItems, error: itemsError } = await supabase
        .from('order_items')
        .select('quantity');

      // Calculate products sold from order_items or fallback to order count
      let productsSold = 0;
      if (!itemsError && orderItems && orderItems.length > 0) {
        productsSold = orderItems.reduce((sum, item) => sum + (item.quantity || 1), 0);
      } else {
        // Fallback: count is 1 product per order if no items table
        productsSold = (orders || []).length;
      }

      // Calculate metrics
      const totalRevenue = (orders || []).reduce((sum, order) => sum + (order.total_amount || 0), 0);
      const totalOrders = (orders || []).length;
      const activeUsers = userCount || 0;

      setStats({
        totalRevenue,
        totalOrders,
        activeUsers,
        productsSold
      });

      // Set recent orders (first 5)
      setRecentOrders(enrichedOrders.slice(0, 5));
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    }
  };

  if (loading) return (
    <div style={{ 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      height: '100vh',
      fontFamily: 'Inter, sans-serif'
    }}>
      Checking Permissions...
    </div>
  );
  return (
    <div className="dm-grid-shell">
      {/* Sidebar - Integrated with the profile at bottom as requested before */}
      <AdminSidebar activePage="dashboard" />

      <div className="dm-main-viewport">
        <main className="dm-content-area">
          <div className="dm-container">
            
            {/* HEADER */}
            <header className="dm-welcome-header">
              <div className="dm-welcome-text">
                <h1>Dashboard Overview</h1>
                <p>Welcome back, Admin. Here’s a summary of your store’s performance.</p>
              </div>
              <div className="dm-header-actions">
                <button className="dm-btn-secondary"><FiDownload /> Export Report</button>
                <button className="dm-btn-primary"><FiRefreshCw /> Update Prices</button>
              </div>
            </header>

            {/* STATS GRID */}
            <section className="dm-stats-grid">
              <div className="dm-stat-card">
                <div className="dm-stat-header">
                  <div className="dm-icon-box purple"><FiTrendingUp /></div>
                  <span className="dm-trend pos"><FiArrowUpRight /> Live</span>
                </div>
                <div className="dm-stat-info">
                  <label>Total Revenue</label>
                  <h2>${stats.totalRevenue.toFixed(2)}</h2>
                </div>
              </div>

              <div className="dm-stat-card">
                <div className="dm-stat-header">
                  <div className="dm-icon-box blue"><FiShoppingCart /></div>
                  <span className="dm-trend pos"><FiArrowUpRight /> Updated</span>
                </div>
                <div className="dm-stat-info">
                  <label>Total Orders</label>
                  <h2>{stats.totalOrders}</h2>
                </div>
              </div>

              <div className="dm-stat-card">
                <div className="dm-stat-header">
                  <div className="dm-icon-box orange"><FiUsers /></div>
                  <span className="dm-trend pos"><FiArrowUpRight /> Registered</span>
                </div>
                <div className="dm-stat-info">
                  <label>Active Users</label>
                  <h2>{stats.activeUsers}</h2>
                </div>
              </div>

              <div className="dm-stat-card">
                <div className="dm-stat-header">
                  <div className="dm-icon-box red"><FiBox /></div>
                  <span className="dm-trend neg"><FiArrowDownRight /> Tracked</span>
                </div>
                <div className="dm-stat-info">
                  <label>Products Sold</label>
                  <h2>{stats.productsSold}</h2>
                </div>
              </div>
            </section>

            {/* RECENT ORDERS TABLE */}
            <section className="dm-table-card">
              <div className="dm-card-header">
                <h3>Recent Orders</h3>
                <button className="dm-text-btn" onClick={() => navigate('/admin/orders')}>View All Orders</button>
              </div>
              <div className="dm-table-wrapper">
                <table className="dm-data-table">
                  <thead>
                    <tr>
                      <th>ORDER ID</th>
                      <th>CUSTOMER</th>
                      <th>DATE</th>
                      <th>AMOUNT</th>
                      <th>STATUS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.length === 0 ? (
                      <tr>
                        <td colSpan="5" style={{ textAlign: 'center', padding: '20px', color: '#94a3b8' }}>
                          No orders yet
                        </td>
                      </tr>
                    ) : (
                      recentOrders.map((order) => {
                        const orderIdText = order.id ? order.id.toString().slice(0, 8) : 'N/A';
                        return (
                        <tr key={order.id}>
                          <td className="dm-id-cell">#{orderIdText}</td>
                          <td>
                            <div className="dm-customer-info">
                              <div className="dm-avatar-circle">
                                {(order.customer_name || 'Guest').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                              </div>
                              <div className="dm-cust-meta">
                                <p>{order.customer_name || 'Guest'}</p>
                                <span>{order.customer_email || 'N/A'}</span>
                              </div>
                            </div>
                          </td>
                          <td>{new Date(order.created_at).toLocaleDateString()}</td>
                          <td className="dm-price-cell">${(order.total_amount || 0).toFixed(2)}</td>
                          <td>
                            <span className={`dm-badge ${order.status === 'completed' ? 'success' : order.status === 'pending' ? 'pending' : 'processing'}`}>
                              {order.status ? order.status.charAt(0).toUpperCase() + order.status.slice(1) : 'Processing'}
                            </span>
                          </td>
                        </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>

          </div>
        </main>
      </div>
    </div>
  );
}

export default AdminDashboard;
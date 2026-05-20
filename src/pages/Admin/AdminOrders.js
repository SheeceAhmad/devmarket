import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../services/supabase';
import AdminSidebar from '../../components/Admin/AdmiNSidebar';
import { FiRefreshCw, FiEye } from 'react-icons/fi';
import './AdminOrders.css';

function AdminOrders() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderItems, setOrderItems] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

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
        return;
      }
      fetchOrders();
    };
    checkUser();
  }, [navigate]);

  const fetchOrders = async () => {
    setLoading(true);
    const { data: orders, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && orders) {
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

      const enrichedOrders = orders.map((order) => {
        const orderFirstName = order.first_name?.trim();
        const orderLastName = order.last_name?.trim();
        const orderName = [orderFirstName, orderLastName].filter(Boolean).join(' ').trim();
        const profile = order.user_id ? profileMap[order.user_id] : null;
        const profileName = profile ? [profile.first_name?.trim(), profile.last_name?.trim()].filter(Boolean).join(' ').trim() : '';
        const customerName = orderName || profileName || profile?.email?.split('@')[0] || order.email?.split('@')[0] || 'Guest';
        const customerEmail = order.email || profile?.email || 'N/A';

        return {
          ...order,
          customer_name: customerName,
          customer_email: customerEmail
        };
      });

      setOrders(enrichedOrders);
    } else {
      setOrders([]);
    }
    setLoading(false);
  };

  const handleViewOrder = async (order) => {
    setSelectedOrder(order);
    setIsModalOpen(true);
    setOrderItems([]);

    const { data, error } = await supabase
      .from('order_items')
      .select(`id, quantity, price_at_purchase, products ( id, name, image_url )`)
      .eq('order_id', order.id);

    if (!error && data) {
      setOrderItems(data);
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedOrder(null);
    setOrderItems([]);
  };

  return (
    <div className="dm-grid-shell">
      <AdminSidebar activePage="orders" />
      <div className="dm-main-viewport">
        <main className="dm-content-area">
          <div className="dm-container">
            <header className="dm-welcome-header">
              <div className="dm-welcome-text">
                <h1>Order Management</h1>
                <p>Track incoming orders, update status, and review order history.</p>
              </div>
              <div className="dm-header-actions">
                <button className="dm-btn-secondary" onClick={fetchOrders}>
                  <FiRefreshCw /> Refresh
                </button>
              </div>
            </header>

            {loading ? (
              <div className="dm-loading-full"><FiRefreshCw className="spin" /> Loading orders...</div>
            ) : orders.length === 0 ? (
              <div className="dm-empty-state">
                <h2>No orders found</h2>
                <p>There are no orders recorded yet. Check back after your first sale.</p>
              </div>
            ) : (
              <div className="dm-orders-grid">
                {orders.map((order) => {
                  const orderIdText = order.id ? order.id.toString().slice(0, 8) : 'N/A';
                  return (
                    <div key={order.id || orderIdText} className="dm-order-card">
                      <div className="dm-order-header">
                        <span>Order #{orderIdText}</span>
                        <span className={`order-status ${order.status === 'completed' ? 'status-complete' : order.status === 'pending' ? 'status-pending' : 'status-processing'}`}>
                          {order.status || 'Processing'}
                        </span>
                      </div>
                    <div className="dm-order-body">
                      <p><strong>Customer:</strong> {order.customer_name || 'Guest'}</p>
                      <p><strong>Total:</strong> ${order.total_amount?.toFixed(2) || '0.00'}</p>
                      <p><strong>Date:</strong> {new Date(order.created_at).toLocaleDateString()}</p>
                    </div>
                    <div className="dm-order-actions">
                      <button className="dm-text-btn" onClick={() => handleViewOrder(order)}><FiEye /> View</button>
                    </div>
                  </div>
                );
                })}
              </div>
            )}

            {isModalOpen && selectedOrder && (
              <div className="dm-modal-overlay" onClick={closeModal}>
                <div className="dm-modal-card" onClick={(e) => e.stopPropagation()}>
                  <div className="dm-modal-header">
                    <div>
                      <h2>Order Details</h2>
                      <p className="dm-modal-subtitle">Order #{selectedOrder.id?.toString().slice(0, 8)}</p>
                    </div>
                    <button className="dm-modal-close" onClick={closeModal}>&times;</button>
                  </div>

                  <div className="dm-modal-section">
                    <div className="dm-modal-row">
                      <span>Customer</span>
                      <strong>{selectedOrder.customer_name}</strong>
                    </div>
                    <div className="dm-modal-row">
                      <span>Email</span>
                      <strong>{selectedOrder.customer_email}</strong>
                    </div>
                    <div className="dm-modal-row">
                      <span>Status</span>
                      <strong>{selectedOrder.status || 'Processing'}</strong>
                    </div>
                    <div className="dm-modal-row">
                      <span>Total</span>
                      <strong>${selectedOrder.total_amount?.toFixed(2) || '0.00'}</strong>
                    </div>
                    <div className="dm-modal-row">
                      <span>Placed</span>
                      <strong>{new Date(selectedOrder.created_at).toLocaleString()}</strong>
                    </div>
                  </div>

                  <div className="dm-modal-section">
                    <h3>Items</h3>
                    {orderItems.length > 0 ? orderItems.map(item => (
                      <div key={item.id} className="dm-modal-item">
                        <div>
                          <p className="dm-item-name">{item.products?.name || 'Unknown item'}</p>
                          <p className="dm-item-meta">Qty: {item.quantity}</p>
                        </div>
                        <span>${item.price_at_purchase?.toFixed(2) || '0.00'}</span>
                      </div>
                    )) : (
                      <p className="dm-modal-empty">Loading order items…</p>
                    )}
                  </div>

                  <div className="dm-modal-actions">
                    <button className="dm-btn-secondary" onClick={closeModal}>Close</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default AdminOrders;

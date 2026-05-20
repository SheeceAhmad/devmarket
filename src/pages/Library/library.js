import React, { useEffect, useState } from 'react';
import { supabase } from '../../services/supabase';
import { FiDownload } from "react-icons/fi";
import "./library.css";

function Library() {
    const [purchasedProducts, setPurchasedProducts] = useState([]);
    const [orderHistory, setOrderHistory] = useState([]);
    const [orderProductsByOrderId, setOrderProductsByOrderId] = useState({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchLibraryData();
    }, []);

    const fetchLibraryData = async () => {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;

            // 1. Fetch products linked to user's orders via order_items
            const { data: items, error: itemsError } = await supabase
                .from('order_items')
                .select(`
                    id,
                    product_id,
                    products (
                        id,
                        name,
                        image_url,
                        file_url,
                        category,
                        price
                    ),
                    orders!inner (
                        id,
                        user_id,
                        created_at
                    )
                `)
                .eq('orders.user_id', session.user.id);

            if (itemsError) throw itemsError;

            // 2. Fetch the flat order history for the table
            const { data: orders, error: ordersError } = await supabase
                .from('orders')
                .select('*')
                .eq('user_id', session.user.id)
                .order('created_at', { ascending: false });

            if (ordersError) throw ordersError;

            // Remove duplicates in the library card grid and build order-product lists
            const uniqueProducts = Array.from(new Map(items.map(item => [item.products.id, item])).values());
            const grouped = items.reduce((acc, item) => {
                const key = item.orders?.id;
                if (!key) return acc;
                if (!acc[key]) acc[key] = [];
                if (item.products?.name) acc[key].push(item.products.name);
                return acc;
            }, {});

            setPurchasedProducts(uniqueProducts);
            setOrderHistory(orders);
            setOrderProductsByOrderId(grouped);
        } catch (error) {
            console.error("Library Fetch Error:", error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDownload = async (filePath, fileName) => {
        if (!filePath) {
            alert('Download not available yet. Please visit your Library or contact support.');
            return;
        }

        const isAbsoluteUrl = /^https?:\/\//i.test(filePath);
        if (isAbsoluteUrl) {
            const link = document.createElement('a');
            link.href = filePath;
            link.target = '_blank';
            link.download = fileName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            return;
        }

        const normalizedPath = filePath.replace(/^\//, '');
        const { data, error } = await supabase.storage
            .from('digital-assets')
            .createSignedUrl(normalizedPath, 60);

        if (error) throw error;
        if (data?.signedUrl) {
            const link = document.createElement('a');
            link.href = data.signedUrl;
            link.download = fileName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    if (loading) return <div className="loader">Syncing your library...</div>;

    return (
        <div className="lib-container">
            <header className="lib-header">
                <nav className="breadcrumbs">Home <span>›</span> My Library</nav>
                <h1>My Asset Library</h1>
                <div className="stats-row">
                    <div className="stat-card">
                        <span>PURCHASED ASSETS</span>
                        <strong>{purchasedProducts.length}</strong>
                    </div>
                    <div className="divider" />
                    <div className="stat-card">
                        <span>LIBRARY VALUE</span>
                        <strong>${orderHistory.reduce((acc, o) => acc + o.total_amount, 0).toFixed(2)}</strong>
                    </div>
                </div>
            </header>

            {/* Assets Grid - Now pulling from order_items -> products */}
            <div className="assets-grid">
                {purchasedProducts.length > 0 ? purchasedProducts.map((item) => (
                    <div key={item.id} className="asset-card">
                        <div className="asset-img-wrapper">
                            <img src={item.products.image_url} alt={item.products.name} />
                            <span className="tag-category">{item.products.category || 'Asset'}</span>
                        </div>
                        <div className="asset-content">
                            <h3>{item.products.name}</h3>
                            <div className="asset-meta-row">
                                <span>ZIP Archive</span>
                                <span>Verified Access</span>
                            </div>
                            <button 
                                className="btn-download-main"
                                onClick={() => handleDownload(item.products.file_url, item.products.name)}
                            >
                                <FiDownload /> Download Now
                            </button>
                        </div>
                    </div>
                )) : (
                    <div className="empty-state">No assets found. Start shopping!</div>
                )}
            </div>

            {/* Purchase History Table */}
            <section className="history-section">
                <div className="history-heading-row">
                    <div>
                        <h2>Purchase History</h2>
                        <p>Orders are listed with their full digital asset purchases. Use your library to download assets safely.</p>
                    </div>
                </div>
                <div className="history-table-container">
                  <table className="history-table">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Date</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Products</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orderHistory.map((order) => (
                        <tr key={order.id}>
                          <td>DM-{order.id.toString().slice(0, 8)}</td>
                          <td>{new Date(order.created_at).toLocaleDateString()}</td>
                          <td>${order.total_amount.toFixed(2)}</td>
                          <td><span className="status-pill">Completed</span></td>
                          <td>{(orderProductsByOrderId[order.id] || []).join(', ') || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
            </section>
        </div>
    );
}

export default Library;
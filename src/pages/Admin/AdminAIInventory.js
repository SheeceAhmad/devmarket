import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../services/supabase';
import AdminSidebar from '../../components/Admin/AdmiNSidebar';
import { FiActivity, FiRefreshCw } from 'react-icons/fi';
import './AdminDashboard.css';
import './AdminAIInventory.css';

function AdminAIInventory() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [insight, setInsight] = useState('Analyzing product demand and pricing trends...');
  const [summary, setSummary] = useState({
    totalOrders: 0,
    totalRevenue: 0,
    totalUnits: 0,
    priceAlerts: 0,
    highDemandCategories: 0,
  });
  const [categoryStats, setCategoryStats] = useState([]);
  const [revenueTrend, setRevenueTrend] = useState([]);
  const [revenueHistory, setRevenueHistory] = useState({ day: [], month: [], year: [] });
  const [revenuePeriod, setRevenuePeriod] = useState('month');
  const [highRiskProducts, setHighRiskProducts] = useState([]);
  const [priceAlerts, setPriceAlerts] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [highCategories, setHighCategories] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [dataError, setDataError] = useState('');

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
      await fetchInventoryData();
    };
    checkUser();
  }, [navigate]);

  useEffect(() => {
    if (revenueHistory[revenuePeriod]) {
      setRevenueTrend(revenueHistory[revenuePeriod]);
    }
  }, [revenuePeriod, revenueHistory]);

  const fetchInventoryData = async () => {
    setLoading(true);
    setDataError('');
    setRecommendations([]);

    try {
      const { data: orders, error } = await supabase
        .from('orders')
        .select(`
          id,
          total_amount,
          created_at,
          status,
          order_items(quantity, price_at_purchase, products(id, name, category, price, image_url, slug))
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      let inventoryOrders = orders || [];
      let inventoryItems = [];

      if (!inventoryOrders.length) {
        const { data: items, error: itemsError } = await supabase
          .from('order_items')
          .select(`
            id,
            quantity,
            price_at_purchase,
            products(id, name, category, price, image_url, slug),
            orders!inner(id, created_at, status)
          `)
          .order('orders.created_at', { ascending: false });

        if (itemsError) throw itemsError;

        inventoryItems = items || [];

        const groupedOrders = {};
        inventoryItems.forEach((item) => {
          const orderId = item.orders?.id || `order-${item.id}`;
          if (!groupedOrders[orderId]) {
            groupedOrders[orderId] = {
              id: orderId,
              total_amount: 0,
              created_at: item.orders?.created_at || new Date().toISOString(),
              status: item.orders?.status || 'unknown',
              order_items: [],
            };
          }
          groupedOrders[orderId].order_items.push(item);
        });

        inventoryOrders = Object.values(groupedOrders);
      }

      const now = new Date();
      const thirtyDaysAgo = new Date(now);
      thirtyDaysAgo.setDate(now.getDate() - 30);

      if (inventoryOrders.length === 0) {
        const { data: products, error: productError } = await supabase
          .from('products')
          .select('id, name, category, price, image_url, slug')
          .eq('is_deleted', false)
          .order('created_at', { ascending: false });

        if (productError) throw productError;

        const categoryMap = {};
        (products || []).forEach((product) => {
          const category = product.category || 'Uncategorized';
          categoryMap[category] = categoryMap[category] || { category, units: 0, revenue: 0, orders: 0 };
          categoryMap[category].units += 1;
          categoryMap[category].revenue += Number(product.price || 0);
        });

        const chartCategories = Object.values(categoryMap).sort((a, b) => b.units - a.units);

        const zeroMonthTrend = Array.from({ length: 6 }, (_, idx) => ({
          label: new Date(now.getFullYear(), now.getMonth() - (5 - idx), 1).toLocaleString('default', { month: 'short' }),
          revenue: 0,
        }));
        const zeroDayTrend = Array.from({ length: 14 }, (_, idx) => {
          const date = new Date(now);
          date.setDate(now.getDate() - (13 - idx));
          return {
            label: date.toLocaleDateString('default', { month: 'short', day: 'numeric' }),
            revenue: 0,
          };
        });
        const zeroYearTrend = Array.from({ length: 6 }, (_, idx) => {
          const year = now.getFullYear() - (5 - idx);
          return { label: `${year}`, revenue: 0 };
        });

        setSummary({
          totalOrders: 0,
          totalRevenue: 0,
          totalUnits: 0,
          priceAlerts: 0,
          highDemandCategories: chartCategories.length,
        });
        setCategoryStats(chartCategories);
        setRevenueHistory({ day: zeroDayTrend, month: zeroMonthTrend, year: zeroYearTrend });
        setRevenueTrend(zeroMonthTrend);
        setTopProducts((products || []).slice(0, 5).map((product) => ({
          id: product.id,
          name: product.name,
          category: product.category || 'General',
          soldAllTime: 0,
          currentPrice: Number(product.price || 0),
          priceChangePct: 0,
          score: 0,
        })));
        setHighRiskProducts([]);
        setPriceAlerts([]);
        setRecommendations([
          'No completed orders found in the database. Generate sales by running checkout or inserting order records.',
          'Verify that completed orders include order_items entries and product relationships.',
          'Enable real sales data to populate trend and demand analytics.',
        ]);
        setInsight('No order history found. This panel will display full inventory intelligence once sales records appear.');
        return;
      }

      const categoryMap = {};
      const productMap = {};
      const orderIds = new Set();
      let totalRevenue = 0;
      let totalUnits = 0;
      const revenueByDay = {};
      const revenueByMonth = {};
      const revenueByYear = {};

      inventoryOrders.forEach((order) => {
        const orderDate = order.created_at ? new Date(order.created_at) : null;
        const dayKey = orderDate ? `${orderDate.getFullYear()}-${String(orderDate.getMonth() + 1).padStart(2, '0')}-${String(orderDate.getDate()).padStart(2, '0')}` : 'unknown';
        const dayLabel = orderDate ? orderDate.toLocaleDateString('default', { month: 'short', day: 'numeric' }) : 'Unknown';
        const monthKey = orderDate ? `${orderDate.getMonth() + 1}-${orderDate.getFullYear()}` : 'unknown';
        const monthLabel = orderDate ? orderDate.toLocaleString('default', { month: 'short', year: 'numeric' }) : 'Unknown';
        const yearKey = orderDate ? `${orderDate.getFullYear()}` : 'unknown';
        const yearLabel = orderDate ? orderDate.getFullYear().toString() : 'Unknown';
        const items = order.order_items || [];

        orderIds.add(order.id);
        const orderRevenue = items.reduce((sum, item) => sum + (Number(item.price_at_purchase || item.products?.price || 0) * Number(item.quantity || 0)), 0);
        totalRevenue += orderRevenue;

        if (!revenueByDay[dayKey]) {
          revenueByDay[dayKey] = { label: dayLabel, revenue: 0, date: orderDate };
        }
        revenueByDay[dayKey].revenue += orderRevenue;

        if (!revenueByMonth[monthKey]) {
          revenueByMonth[monthKey] = { label: monthLabel, revenue: 0, date: orderDate };
        }
        revenueByMonth[monthKey].revenue += orderRevenue;

        if (!revenueByYear[yearKey]) {
          revenueByYear[yearKey] = { label: yearLabel, revenue: 0, date: orderDate };
        }
        revenueByYear[yearKey].revenue += orderRevenue;

        items.forEach((item) => {
          const quantity = Number(item.quantity || 1);
          const price = Number(item.price_at_purchase || item.products?.price || 0);
          const revenue = quantity * price;
          const product = item.products || {};
          const category = product.category || 'Uncategorized';
          const recentSale = orderDate && orderDate >= thirtyDaysAgo;

          totalUnits += quantity;

          if (!categoryMap[category]) {
            categoryMap[category] = { category, units: 0, revenue: 0, orders: new Set() };
          }
          categoryMap[category].units += quantity;
          categoryMap[category].revenue += revenue;
          if (order.id) categoryMap[category].orders.add(order.id);

          if (!productMap[product.id]) {
            productMap[product.id] = {
              id: product.id,
              name: product.name,
              category,
              currentPrice: Number(product.price || 0),
              soldAllTime: 0,
              soldLast30Days: 0,
              totalRevenue: 0,
              orderEvents: 0,
            };
          }

          productMap[product.id].soldAllTime += quantity;
          productMap[product.id].totalRevenue += revenue;
          productMap[product.id].orderEvents += 1;
          if (recentSale) productMap[product.id].soldLast30Days += quantity;
        });
      });

      const chartCategories = Object.values(categoryMap).map((category) => {
        const daysActive = Math.max(1, Math.ceil((now - thirtyDaysAgo) / (1000 * 60 * 60 * 24)));
        return {
          ...category,
          orders: category.orders.size,
          avgDaily: +(category.units / daysActive).toFixed(2),
        };
      }).sort((a, b) => b.units - a.units);

      const productList = Object.values(productMap).map((product) => {
        const averagePrice = product.orderEvents ? product.totalRevenue / product.soldAllTime : product.currentPrice;
        const priceChangePct = averagePrice > 0
          ? Math.round(((product.currentPrice - averagePrice) / averagePrice) * 100)
          : 0;
        const riskScore = product.soldLast30Days >= 6 ? 'high' : product.soldLast30Days >= 3 ? 'medium' : 'low';
        return {
          ...product,
          avgBoughtPrice: averagePrice,
          priceChangePct,
          riskScore,
          trend: product.soldLast30Days >= 8 ? 'Accelerating' : product.soldLast30Days >= 3 ? 'Stable' : 'Emerging',
        };
      });

      const maxSales = Math.max(1, ...productList.map((item) => item.soldAllTime));
      const scoredProductList = productList.map((item) => ({
        ...item,
        performance: Math.round((item.soldAllTime / maxSales) * 100),
      }));

      const sortedHighRisk = productList
        .filter((item) => item.soldLast30Days > 0)
        .sort((a, b) => b.soldLast30Days - a.soldLast30Days)
        .slice(0, 5);

      const sortedPriceAlerts = productList
        .filter((item) => item.priceChangePct >= 10)
        .sort((a, b) => b.priceChangePct - a.priceChangePct)
        .slice(0, 5);

      const topProductList = scoredProductList
        .sort((a, b) => b.soldAllTime - a.soldAllTime)
        .slice(0, 5);

      const highCatList = chartCategories
        .filter(c => c.units > 0)
        .slice(0, 5)
        .map((c) => ({
          ...c,
          score: Math.round((c.units / (chartCategories[0]?.units || 1)) * 100),
        }));

      const topCategory = chartCategories[0];
      const demandCategories = chartCategories.filter(c => c.avgDaily >= 1.2);

      const trendData = Array.from({ length: 6 }, (_, idx) => {
        const month = new Date(now.getFullYear(), now.getMonth() - (5 - idx), 1);
        const key = `${month.getMonth() + 1}-${month.getFullYear()}`;
        return {
          label: month.toLocaleString('default', { month: 'short' }),
          revenue: revenueByMonth[key]?.revenue || 0,
        };
      });

      const sortedDayEntries = Object.values(revenueByDay)
        .filter((entry) => entry.date instanceof Date)
        .sort((a, b) => a.date - b.date);
      const salesDayEntries = sortedDayEntries.filter((entry) => entry.revenue > 0);
      const recentSalesDays = salesDayEntries.length >= 7 ? salesDayEntries.slice(-14) : salesDayEntries;
      const dayTrend = recentSalesDays.length > 0
        ? recentSalesDays.map((day) => ({
            label: day.date.toLocaleDateString('default', { month: 'short', day: 'numeric' }),
            revenue: day.revenue,
          }))
        : Array.from({ length: 14 }, (_, idx) => {
            const date = new Date(now);
            date.setDate(now.getDate() - (13 - idx));
            return {
              label: date.toLocaleDateString('default', { month: 'short', day: 'numeric' }),
              revenue: 0,
            };
          });

      const yearTrend = Array.from({ length: 6 }, (_, idx) => {
        const year = now.getFullYear() - (5 - idx);
        const key = `${year}`;
        return {
          label: `${year}`,
          revenue: revenueByYear[key]?.revenue || 0,
        };
      });

      setSummary({
        totalOrders: orderIds.size,
        totalRevenue: totalRevenue || 0,
        totalUnits: totalUnits || 0,
        priceAlerts: sortedPriceAlerts.length,
        highDemandCategories: demandCategories.length,
      });
      setCategoryStats(chartCategories);
      setRevenueHistory({ day: dayTrend, month: trendData, year: yearTrend });
      setRevenueTrend(revenuePeriod === 'day' ? dayTrend : revenuePeriod === 'year' ? yearTrend : trendData);
      setHighRiskProducts(sortedHighRisk);
      setPriceAlerts(sortedPriceAlerts);
      setTopProducts(topProductList);
      setHighCategories(highCatList);
      setRecommendations([
        `${topCategory ? topCategory.category : 'Mixed'} demand is strongest; prioritize inventory in that category.`,
        ...sortedPriceAlerts.slice(0, 3).map((item) => `Review pricing for ${item.name}, which shows a +${item.priceChangePct}% increase over average purchase price.`),
      ].slice(0, 5));
      setInsight(topCategory ?
        `AI warns that ${topCategory.category} is the fastest-moving category with ${topCategory.units} units sold in the period. ${sortedPriceAlerts.length} products are showing strong price pressure and should be reviewed for smart markdowns before demand softens.`
        : 'Sales data is available, but category demand is evenly distributed.');
    } catch (error) {
      console.error('AI Inventory fetch failed:', error);
      setDataError(error?.message || String(error));
      setInsight('Unable to calculate inventory intelligence right now. Please refresh or check your data connection.');
    } finally {
      setLoading(false);
    }
  };

  // Render a responsive SVG line + area chart for revenueTrend
  const renderRevenueChart = () => {
    const data = revenueTrend || [];
    const w = 680;
    const h = 340;
    const padding = { top: 30, right: 24, bottom: 44, left: 48 };
    const innerW = w - padding.left - padding.right;
    const innerH = h - padding.top - padding.bottom;
    const max = Math.max(1, ...data.map((d) => d.revenue || 0));

    let points = data.map((d, i) => {
      const denom = Math.max(1, data.length - 1);
      const x = padding.left + (innerW * (i / denom));
      const y = padding.top + (innerH - ((d.revenue || 0) / max) * innerH);
      return { x, y, label: d.label, value: d.revenue || 0 };
    });

    // If there's only one data point, create a second point at the right edge so the line spans the chart
    if (points.length === 1) {
      const p0 = points[0];
      const p1 = { x: padding.left + innerW, y: p0.y, label: p0.label, value: p0.value };
      points = [p0, p1];
    }

    const areaPath = points.length
      ? `M ${points[0].x} ${h - padding.bottom} L ` + points.map((p) => `${p.x} ${p.y}`).join(' L ') + ` L ${points[points.length - 1].x} ${h - padding.bottom} Z`
      : '';
    const linePath = points.length ? points.map((p) => `${p.x},${p.y}`).join(' ') : '';

    return (
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: '320px' }} preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="revGrad" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#fef3c7" stopOpacity="0.08" />
          </linearGradient>
        </defs>

        {/* horizontal grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => (
          <line key={idx} x1={padding.left} x2={w - padding.right} y1={padding.top + innerH * t} y2={padding.top + innerH * t} stroke="#eef2ff" strokeWidth="1" />
        ))}

        {/* area (subtle) */}
        {areaPath && <path d={areaPath} fill="url(#revGrad)" stroke="none" />}

        {/* line (bold) */}
        {linePath && <polyline fill="none" stroke="#b2833f" strokeWidth="3.5" points={linePath} strokeLinejoin="round" strokeLinecap="round" />}

        {/* points (visible) */}
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r={4.5} fill="#b2833f" stroke="#ffffff" strokeWidth={1.5} />
          </g>
        ))}

        {/* baseline */}
        <line x1={padding.left} x2={w - padding.right} y1={h - padding.bottom} y2={h - padding.bottom} stroke="#e6eef6" strokeWidth={1} />

        {/* x labels */}
        {points.map((p, i) => (
          <text key={i} x={p.x} y={h - 10} fontSize={12} fill="#475569" textAnchor="middle">{p.label}</text>
        ))}

        {/* y axis labels (left) */}
        {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
          const y = padding.top + innerH - innerH * t;
          const val = Math.round(max * t);
          return (<text key={i} x={12} y={y + 4} fontSize={12} fill="#94a3b8">${val}</text>);
        })}
      </svg>
    );
  };

  // Render a horizontal bar SVG for categoryStats
  const renderCategoryChart = () => {
    const data = categoryStats || [];
    const w = 540;
    const rowH = 36;
    const h = Math.max(120, data.length * rowH + 28);
    const padding = { left: 120, right: 20, top: 12, bottom: 30 };
    const innerW = w - padding.left - padding.right;
    const maxUnits = Math.max(1, ...data.map((d) => d.units || 0));

    return (
      <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
        {/* rows */}
        {data.map((d, i) => {
          const y = padding.top + i * rowH;
          const barH = 14;
          const barW = Math.round(((d.units || 0) / maxUnits) * innerW);
          return (
            <g key={d.category}>
              <text x={12} y={y + 12} fontSize={13} fill="#0f172a" fontWeight={700}>{d.category}</text>
              <rect x={padding.left} y={y + 4} width={innerW} height={barH} rx={4} fill="#f1f5f9" />
              <rect x={padding.left} y={y + 4} width={barW} height={barH} rx={4} fill="#b2833f" />
              <text x={padding.left + barW + 8} y={y + 14} fontSize={12} fill="#475569">{d.units}</text>
            </g>
          );
        })}

        {/* x axis ticks */}
        <g>
          {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
            const x = padding.left + innerW * t;
            const val = Math.round(maxUnits * t);
            return (<text key={i} x={x} y={h - 8} fontSize={11} fill="#94a3b8" textAnchor="middle">{val}</text>);
          })}
        </g>
      </svg>
    );
  };
  return (
    <div className="dm-grid-shell">
      <AdminSidebar activePage="ai" />
      <div className="dm-main-viewport">
        <main className="dm-content-area">
          <div className="dm-container">
            <header className="dm-welcome-header">
              <div className="dm-welcome-text">
                <h1>AI Inventory Control</h1>
                <p>Use real order and pricing data to forecast category demand, price risks, and restock opportunities.</p>
              </div>
              <div className="dm-header-actions">
                <button className="dm-btn-secondary" onClick={fetchInventoryData}>
                  <FiRefreshCw /> Refresh Data
                </button>
              </div>
            </header>

            <section className="dm-ai-banner">
              <FiActivity className="dm-ai-banner-icon" />
              <p>{insight}</p>
            </section>

            {dataError ? (
              <div className="dm-error-banner">
                <strong>Data connection issue:</strong> {dataError}
              </div>
            ) : null}

            {recommendations.length > 0 ? (
              <section className="dm-recommendation-card">
                <h3>AI Recommendations</h3>
                <ul>
                  {recommendations.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              </section>
            ) : null}

            <section className="dm-status-grid">
              <div className="dm-status-card">
                <span>TOTAL ORDERS</span>
                <strong>{summary.totalOrders}</strong>
              </div>
              <div className="dm-status-card">
                <span>TOTAL UNITS SOLD</span>
                <strong>{summary.totalUnits}</strong>
              </div>
              <div className="dm-status-card">
                <span>HIGH DEMAND CATEGORIES</span>
                <strong>{summary.highDemandCategories}</strong>
              </div>
              <div className="dm-status-card">
                <span>PRICE ALERTS</span>
                <strong>{summary.priceAlerts}</strong>
              </div>
            </section>

            <div className="dm-panel-grid-large">
              <div className="dm-chart-card dm-hero-chart-card">
                <div className="dm-panel-head">
                  <div>
                    <h3>Revenue Trend</h3>
                    <span>Showing {revenuePeriod === 'day' ? 'recent sales days' : revenuePeriod === 'year' ? 'last 6 years' : 'last 6 months'} performance</span>
                  </div>
                  <div className="dm-period-switch">
                    {['day', 'month', 'year'].map((period) => (
                      <button
                        key={period}
                        className={`dm-period-btn ${revenuePeriod === period ? 'active' : ''}`}
                        onClick={() => setRevenuePeriod(period)}
                      >
                        {period === 'day' ? 'Day' : period === 'month' ? 'Month' : 'Year'}
                      </button>
                    ))}
                  </div>
                </div>
                {loading ? (
                  <div className="dm-loading-full"><FiRefreshCw className="spin" /></div>
                ) : revenueTrend.length === 0 ? (
                  <div className="dm-empty-state">No revenue history yet.</div>
                ) : (
                  <div className="dm-hero-line-chart">
                    {renderRevenueChart()}
                  </div>
                )}
              </div>

              <div className="dm-chart-card dm-high-cats-card">
                <div className="dm-panel-head">
                  <h3>High Performing Categories</h3>
                  <span>Top categories by recent demand</span>
                </div>
                {loading ? (
                  <div className="dm-loading-full"><FiRefreshCw className="spin" /></div>
                ) : highCategories.length === 0 ? (
                  <div className="dm-empty-state">No category analytics available yet.</div>
                ) : (
                  <div className="dm-high-cats-list">
                    {highCategories.map((c) => (
                      <div key={c.category} className="dm-high-cat-row">
                        <div>
                          <p className="dm-high-cat-name">{c.category}</p>
                          <span className="dm-muted">{c.orders} orders • {c.revenue.toFixed ? `$${c.revenue.toFixed(2)}` : ''}</span>
                        </div>
                        <div className="dm-cat-score">{c.score}%</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="dm-panel-grid">
              <div className="dm-chart-card">
                <div className="dm-panel-head">
                  <h3>Category Demand</h3>
                  <span>Units sold across categories</span>
                </div>
                <div className="dm-bar-chart-wrapper">
                  {loading ? (
                    <div className="dm-loading-full"><FiRefreshCw className="spin" /></div>
                  ) : categoryStats.length === 0 ? (
                    <div className="dm-empty-state">No category sales tracked yet.</div>
                  ) : (
                    <div className="dm-category-svg">
                      {renderCategoryChart()}
                    </div>
                  )}
                </div>
              </div>

              <div className="dm-chart-card dm-price-alerts-card">
                <div className="dm-panel-head">
                  <h3>Price Alerts</h3>
                  <span>Review items with shifting margins</span>
                </div>
                {loading ? (
                  <div className="dm-loading-full"><FiRefreshCw className="spin" /></div>
                ) : priceAlerts.length === 0 ? (
                  <div className="dm-empty-state">No price alerts detected.</div>
                ) : (
                  <div className="dm-price-alert-table">
                    <div className="dm-price-alert-row dm-price-alert-header">
                      <span>PRODUCT</span>
                      <span>OLD PRICE</span>
                      <span>NEW PRICE</span>
                      <span>%</span>
                      <span>ACTION</span>
                    </div>
                    {priceAlerts.map((item) => (
                      <div key={item.id} className="dm-price-alert-row">
                        <span>{item.name}</span>
                        <span className="dm-muted">${(item.avgBoughtPrice || item.currentPrice * 0.9).toFixed(2)}</span>
                        <span className="dm-price-cell">${item.currentPrice.toFixed(2)}</span>
                        <span className={item.priceChangePct >= 20 ? 'alert-high' : 'alert-medium'}>+{item.priceChangePct}%</span>
                        <button className="dm-review-btn">Review</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <section className="dm-stock-table-card dm-top-selling-card">
              <div className="dm-panel-head">
                <h3>High-Risk Inventory</h3>
                <span>Products with the strongest recent demand and the highest forecasted restock urgency.</span>
              </div>
              <div className="dm-stock-table">
                <div className="dm-stock-row dm-stock-header">
                  <span>Product</span>
                  <span>Category</span>
                  <span>30d Sold</span>
                  <span>Trend</span>
                  <span>Risk</span>
                </div>
                {loading ? (
                  <div className="dm-loading-full"><FiRefreshCw className="spin" /></div>
                ) : highRiskProducts.length === 0 ? (
                  <div className="dm-empty-state">No high-risk items to display yet.</div>
                ) : highRiskProducts.map((item) => (
                  <div key={item.id} className="dm-stock-row">
                    <span>{item.name}</span>
                    <span>{item.category}</span>
                    <span>{item.soldLast30Days}</span>
                    <span>{item.trend}</span>
                    <span className={`dm-rank-pill ${item.riskScore}`}>{item.riskScore.toUpperCase()}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="dm-stock-table-card">
              <div className="dm-panel-head">
                <h3>Top Selling Products</h3>
                <span>Best-selling inventory items from recent orders.</span>
              </div>
              <div className="dm-stock-table">
                <div className="dm-stock-row dm-stock-header">
                  <span>Product</span>
                  <span>Category</span>
                  <span>Price</span>
                  <span>Units Sold</span>
                  <span>Revenue</span>
                  <span>Performance</span>
                </div>
                {loading ? (
                  <div className="dm-loading-full"><FiRefreshCw className="spin" /></div>
                ) : topProducts.length === 0 ? (
                  <div className="dm-empty-state">No product sales available yet.</div>
                ) : topProducts.map((item) => (
                    <div key={item.id} className="dm-stock-row">
                    <span>{item.name}</span>
                    <span>{item.category}</span>
                    <span>${item.currentPrice.toFixed(2)}</span>
                    <span>{item.soldAllTime}</span>
                    <span>${(item.totalRevenue || 0).toFixed(2)}</span>
                    <span>
                      <div className="dm-performance-row">
                        <div className="dm-performance-bar">
                          <div className="dm-performance-fill" style={{ width: `${item.performance || 10}%` }} />
                        </div>
                        <strong>{item.performance || 10}%</strong>
                      </div>
                    </span>
                  </div>
                ))}
              </div>
            </section>

          </div>
        </main>
      </div>
    </div>
  );
}

export default AdminAIInventory;

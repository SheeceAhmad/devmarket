import React, { useState, useEffect, useRef, useContext } from 'react';
import { supabase } from '../../services/supabase';
import { analyzeIntent, generateConversationalResponse } from '../../services/ai';
import { 
  findMatchingFAQ, 
  searchProducts, 
  getProductRecommendations, 
  getOrderTracking,
  formatOrderForChat,
  formatProductForChat,
  addToCartAI,
  removeFromCartAI
} from '../../services/chatbotHelpers';
import { CartContext } from '../../context/CartContext';
import { FiMessageSquare, FiX, FiSend, FiZap } from 'react-icons/fi';
import ProductCard from '../ProductCard';
import './Chatbot.css';

const Chatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [messages, setMessages] = useState([
    { 
      role: 'bot', 
      type: 'text',
      text: 'Hi! 👋 I\'m your DevMarket AI Assistant. I can help you search for products, track orders, manage your cart, and answer FAQs. What can I do for you?',
      timestamp: new Date()
    }
  ]);
  const chatEndRef = useRef(null);
  const { addToCart } = useContext(CartContext) || {};

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMsg = input;
    const newUserMessage = { role: 'user', type: 'text', text: userMsg, timestamp: new Date() };
    setMessages(prev => [...prev, newUserMessage]);
    setInput('');
    setLoading(true);

    try {
      // Get AI analysis with context from last 5 messages
      const analysisPrompt = messages.slice(-5);
      const analysis = await analyzeIntent(userMsg, analysisPrompt);
      
      console.log('Intent Analysis:', analysis);

      let botResponse = '';
      let productsList = null;

      switch (analysis.intent) {
        case 'search':
          const searchResult = await handleProductSearch(analysis);
          if (searchResult.type === 'products') {
            setMessages(prev => [...prev, { role: 'bot', type: 'products', data: searchResult.data, timestamp: new Date() }]);
          } else {
            setMessages(prev => [...prev, { role: 'bot', type: 'text', text: searchResult.text, timestamp: new Date() }]);
          }
          break;

        case 'track_order':
          const trackResult = await handleOrderTrackingChat(analysis, userMsg);
          if (trackResult.type === 'order') {
            setMessages(prev => [...prev, { role: 'bot', type: 'order', data: trackResult.data, timestamp: new Date() }]);
          } else {
            setMessages(prev => [...prev, { role: 'bot', type: 'text', text: trackResult.text, timestamp: new Date() }]);
          }
          break;

        case 'add_to_cart':
          botResponse = await handleAddToCartChat(analysis);
          break;

        case 'remove_from_cart':
          botResponse = await handleRemoveFromCartChat(analysis);
          break;

        case 'recommend':
          const recResult = await handleRecommendations();
          if (recResult.type === 'products') {
            setMessages(prev => [...prev, { role: 'bot', type: 'products', data: recResult.data, timestamp: new Date() }]);
          } else {
            setMessages(prev => [...prev, { role: 'bot', type: 'text', text: recResult.text, timestamp: new Date() }]);
          }
          break;

        case 'faq':
          botResponse = findMatchingFAQ(userMsg);
          if (!botResponse) {
            botResponse = "I couldn't find an answer to that. Try asking about shipping, returns, payment methods, or our refund policy!";
          }
          break;

        case 'checkout':
          botResponse = "🛒 Ready to checkout? Visit your cart or say 'review my cart' for a summary!";
          break;

        case 'general':
        default:
          botResponse = await getConversationalFallback(userMsg);
      }

      if (botResponse) {
        setMessages(prev => [...prev, { role: 'bot', type: 'text', text: botResponse, timestamp: new Date() }]);
      }
    } catch (err) {
      console.error('Chat Error:', err);
      setMessages(prev => [...prev, { 
        role: 'bot', 
        type: 'text',
        text: 'Oops! Something went wrong. Please try again.',
        timestamp: new Date()
      }]);
    }

    setLoading(false);
  };

  const handleProductSearch = async (analysis) => {
    try {
      // If user just says generic words like "show me products", search all products
      const genericWords = ['show', 'find', 'me', 'products', 'items', 'things', 'stuff', 'any'];
      const finalQuery = analysis.query && !genericWords.includes(analysis.query.toLowerCase().trim()) 
        ? analysis.query 
        : null;

      const products = await searchProducts({
        query: finalQuery,
        category: analysis.category,
        minPrice: analysis.minPrice,
        maxPrice: analysis.maxPrice
      });

      if (products.length === 0) {
        const filterDesc = [];
        if (analysis.maxPrice) filterDesc.push(`under $${analysis.maxPrice}`);
        if (analysis.minPrice) filterDesc.push(`over $${analysis.minPrice}`);
        const filterText = filterDesc.length > 0 ? ` ${filterDesc.join(' and ')}` : '';
        const queryText = finalQuery ? ` for "${finalQuery}"` : '';
        
        return { type: 'text', text: `📦 No products found${queryText}${filterText}. Try adjusting your search!` };
      }

      setSelectedProducts(products);
      
      return { type: 'products', data: products };
    } catch (error) {
      console.error('Search error:', error);
      return { type: 'text', text: 'Search failed. Try again!' };
    }
  };

  const handleOrderTrackingChat = async (analysis, userMsg) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        return { type: 'text', text: '🔐 Please log in to view your orders. Use the login page to access your account.' };
      }

      let orderNumber = analysis.orderNumber;
      let showLatest = false;
      const userLower = userMsg.toLowerCase();

      if (!orderNumber) {
        const orderMatch = userLower.match(/order\s*(?:number\s*)?#?(\d+)/);
        if (orderMatch) {
          orderNumber = orderMatch[1];
        } else if (userLower.includes('last order') || userLower.includes('latest order') || userLower.includes('recent order')) {
          showLatest = true;
        }
      }

      const { orders, error } = await getOrderTracking(session.user.id, orderNumber);

      if (error) {
        return { type: 'text', text: `❌ Error: ${error}` };
      }

      if (orders.length === 0) {
        return { type: 'text', text: "📭 You haven't placed any orders yet. Start shopping to see your orders here!" };
      }

      // If a specific order was requested or the user asked for the latest order, show detailed order card
      if ((orderNumber || showLatest || orders.length === 1) && orders[0]?.order_items?.length > 0) {
        const orderCards = showLatest ? [orders[0]] : orders;
        return { type: 'order', data: orderCards };
      }

      const ordersList = orders
        .map(order => formatOrderForChat(order))
        .join('\n');

      return {
        type: 'text',
        text: `📦 Your Orders:\n\n${ordersList}\n\nSay "order <number>" or "last order" for detailed tracking!`
      };
    } catch (error) {
      console.error('Order tracking error:', error);
      return { type: 'text', text: 'Could not fetch your orders. Please try again.' };
    }
  };

  const handleAddToCartChat = async (analysis) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        return '🔐 Please log in first to add items to your cart!';
      }

      let productName = analysis.query;

      // If no query from AI, try to extract product name from user message
      if (!productName) {
        // Try patterns like "add <product>", "buy <product>"
        const patterns = [
          /add\s+(.+?)(?:\s+to\s+cart|$)/i,
          /buy\s+(.+?)(?:\s+to\s+cart|$)/i,
          /purchase\s+(.+?)(?:\s+to\s+cart|$)/i
        ];
        
        for (const pattern of patterns) {
          const match = input.match(pattern);
          if (match) {
            productName = match[1].trim();
            break;
          }
        }
      }

      // If still no product name, use last searched product
      if (!productName && selectedProducts.length > 0) {
        productName = selectedProducts[0].name;
      }

      if (!productName) {
        return '📦 What would you like to add? Say something like "add laptop to cart"!';
      }

      const result = await addToCartAI(productName, 1);
      return result.message;
    } catch (error) {
      console.error('Add to cart error:', error);
      return 'Failed to add item. Please try again.';
    }
  };

  const handleRemoveFromCartChat = async (analysis) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        return '🔐 Please log in first!';
      }

      if (!analysis.query) {
        return '❓ Which product do you want to remove? Please specify the name!';
      }

      const result = await removeFromCartAI(analysis.query);
      return result.message;
    } catch (error) {
      console.error('Remove from cart error:', error);
      return 'Failed to remove item. Try again.';
    }
  };

  const handleRecommendations = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const recommendations = await getProductRecommendations(session?.user?.id);

      if (recommendations.length === 0) {
        return { type: 'text', text: '😔 No recommendations available right now!' };
      }

      return { type: 'products', data: recommendations };
    } catch (error) {
      console.error('Recommendations error:', error);
      return { type: 'text', text: 'Could not fetch recommendations. Try again!' };
    }
  };

  const getConversationalFallback = async (userMsg) => {
    const responses = [
      "💡 Try asking me to search for products, track orders, or check our FAQs!",
      "🛍️ What can I help you find today? You can search products by name or price range.",
      "📦 Need help? Try 'show me running shoes', 'track my order', or 'what's your return policy'?",
      "🤖 I'm here to help! Ask about products, orders, or any questions!"
    ];
    
    return responses[Math.floor(Math.random() * responses.length)];
  };

  const handleQuickAction = async (action) => {
    setInput(action);
    // Trigger send after setting input
    setTimeout(() => {
      const userMsg = action;
      const newUserMessage = { role: 'user', text: userMsg, timestamp: new Date() };
      setMessages(prev => [...prev, newUserMessage]);
      
      setLoading(true);
      handleSend();
    }, 0);
  };

  return (
    <div className="dm-agent-root">
      {!isOpen && (
        <button 
          className="dm-launcher" 
          onClick={() => setIsOpen(true)}
          title="Open Chat"
        >
          <FiMessageSquare />
          <span className="online-pulse"></span>
        </button>
      )}

      {isOpen && (
        <div className="dm-agent-window">
          {/* HEADER */}
          <div className="dm-agent-header">
            <div className="agent-identity">
              <div className="zap-circle">
                <FiZap />
              </div>
              <div>
                <h4>DevMarket AI</h4>
                <span>● Online</span>
              </div>
            </div>
            <button 
              onClick={() => setIsOpen(false)} 
              className="close-btn"
              title="Close Chat"
            >
              <FiX size={20} />
            </button>
          </div>

          {/* MESSAGES */}
          <div className="dm-agent-body">
            {messages.map((m, i) => (
              <div key={i} className={`dm-chat-bubble ${m.role}`}>
                {m.type === 'text' && m.text}
                {m.type === 'products' && (
                  <div className="product-grid">
                    {m.data.map(product => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                )}
                {m.type === 'order' && (
                  <div className="order-grid">
                    {m.data.map(order => {
                      const itemCount = order.order_items ? order.order_items.reduce((sum, item) => sum + item.quantity, 0) : 0;
                      return (
                        <div key={order.id} className="order-card">
                          <div className="order-card-header">
                            <div>
                              <strong>Order #{order.id}</strong>
                              <div className="order-status">{order.status?.toUpperCase() || 'PENDING'}</div>
                            </div>
                            <div className="order-total">${Number(order.total_amount).toFixed(2)}</div>
                          </div>
                          <div className="order-meta">
                            <span>{new Date(order.created_at).toLocaleDateString()}</span>
                            <span>{itemCount ? `${itemCount} item${itemCount === 1 ? '' : 's'}` : 'No items found'}</span>
                          </div>
                          <div className="order-items-list">
                            {order.order_items?.map((item) => (
                              <div key={`${order.id}-${item.products.id}`} className="order-item-row">
                                <div className="order-item-name">{item.products.name}</div>
                                <div className="order-item-meta">{item.quantity} × ${Number(item.price_at_purchase).toFixed(2)}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="dm-chat-bubble bot typing">
                <span></span><span></span><span></span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* QUICK ACTIONS */}
          <div className="dm-agent-chips">
            <button onClick={() => handleQuickAction('Show me products')}>🔍 Browse</button>
            <button onClick={() => handleQuickAction('Track my order')}>📦 Orders</button>
            <button onClick={() => handleQuickAction('Recommend something')}>⭐ Recommend</button>
            <button onClick={() => handleQuickAction('How long is shipping?')}>🚚 Shipping</button>
          </div>

          {/* INPUT */}
          <div className="dm-agent-footer">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Type your question..."
              disabled={loading}
            />
            <button 
              onClick={handleSend} 
              disabled={loading || !input.trim()}
              className="send-btn"
              title="Send"
            >
              <FiSend size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Chatbot;
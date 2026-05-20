import { supabase } from './supabase';

// FAQ Database
const FAQ_DATA = {
  'shipping': {
    query: ['shipping', 'delivery', 'how long', 'arrive', 'when', 'dispatch'],
    response: "🚚 Standard shipping takes 3-5 business days. Express shipping (2-3 days) available for $9.99. Free shipping on orders over $50!"
  },
  'returns': {
    query: ['return', 'refund', 'exchange', 'money back', 'not satisfied'],
    response: "↩️ We offer hassle-free returns within 30 days of purchase. Items must be unused. Digital assets are non-refundable. Check our Return Policy for details."
  },
  'payment': {
    query: ['payment', 'pay', 'credit card', 'paypal', 'methods', 'accept'],
    response: "💳 We accept: Credit Cards (Visa, Mastercard), Debit Cards, PayPal, Apple Pay, and Google Pay. All transactions are secure & encrypted."
  },
  'account': {
    query: ['account', 'profile', 'password', 'reset', 'login help', 'create account'],
    response: "👤 You can manage your account in the Profile section. Need to reset your password? Use the 'Forgot Password' link on the login page."
  },
  'warranty': {
    query: ['warranty', 'guarantee', 'guarantee', 'broken', 'damaged'],
    response: "🛡️ All products come with manufacturer warranty. If damaged on arrival, contact us within 24 hours with photos for a replacement or refund."
  },
  'promo': {
    query: ['coupon', 'code', 'discount', 'sale', 'offer', 'promo'],
    response: "🎁 Subscribe to our newsletter for 15% off your first order! Use code WELCOME15. Check our sales page for current promotions."
  }
};

export const findMatchingFAQ = (userMessage) => {
  const lower = userMessage.toLowerCase();
  for (const [key, faq] of Object.entries(FAQ_DATA)) {
    const isMatch = faq.query.some(keyword => lower.includes(keyword));
    if (isMatch) return faq.response;
  }
  return null;
};

export const searchProducts = async (filters) => {
  try {
    let query = supabase
      .from('products')
      .select('id, name, price, category, rating, reviews_count, image_url, slug')
      .eq('is_deleted', false);

    // Only add name filter if query has actual product keywords (not generic words)
    if (filters.query && filters.query.trim().length > 0) {
      const queryLower = filters.query.toLowerCase();
      // Skip very generic terms
      if (!['show', 'find', 'me', 'products', 'items', 'things', 'stuff'].includes(queryLower)) {
        query = query.ilike('name', `%${filters.query}%`);
      }
    }
    
    if (filters.category) {
      query = query.ilike('category', `%${filters.category}%`);
    }
    if (filters.minPrice) {
      query = query.gte('price', filters.minPrice);
    }
    if (filters.maxPrice) {
      query = query.lte('price', filters.maxPrice);
    }

    const { data, error } = await query.limit(10);
    
    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Product search error:', error);
    return [];
  }
};

export const getProductRecommendations = async (userId = null) => {
  try {
    // Get trending products (top rated, recently added)
    const { data: trending } = await supabase
      .from('products')
      .select('id, name, price, rating, reviews_count, category, image_url')
      .eq('is_deleted', false)
      .order('rating', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(8);

    return trending || [];
  } catch (error) {
    console.error('Recommendations error:', error);
    return [];
  }
};

export const getOrderTracking = async (userId, orderNumber = null) => {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session && !userId) {
      return { error: 'Please log in to track orders' };
    }

    const finalUserId = userId || session?.user?.id;

    let query = supabase
      .from('orders')
      .select(`id, status, total_amount, created_at, first_name, last_name, email, order_items(quantity, price_at_purchase, products(id, name, price, image_url, slug))`)
      .eq('user_id', finalUserId)
      .order('created_at', { ascending: false });

    if (orderNumber) {
      const parsedOrderId = parseInt(orderNumber, 10);
      if (!Number.isNaN(parsedOrderId)) {
        query = query.eq('id', parsedOrderId);
      } else {
        query = query.ilike('id', `%${orderNumber}%`);
      }
    }

    const { data: orders, error } = await query.limit(5);

    if (error) throw error;
    
    return {
      orders: orders || [],
      error: null
    };
  } catch (error) {
    console.error('Order tracking error:', error);
    return { orders: [], error: error.message };
  }
};

export const formatOrderForChat = (order) => {
  const statusEmoji = {
    'pending': '⏳',
    'confirmed': '✅',
    'processing': '📦',
    'shipped': '🚚',
    'delivered': '✔️',
    'cancelled': '❌'
  };

  const emoji = statusEmoji[order.status?.toLowerCase()] || '📋';
  const date = new Date(order.created_at).toLocaleDateString();
  const customerName = order.first_name ? ` (${order.first_name} ${order.last_name})` : '';
  const itemCount = order.order_items ? order.order_items.reduce((sum, item) => sum + item.quantity, 0) : 0;
  const itemText = itemCount ? ` | ${itemCount} item${itemCount === 1 ? '' : 's'}` : '';
  
  return `${emoji} Order #${order.id}${itemText} | $${order.total_amount} | Status: ${(order.status || 'pending').toUpperCase()} | ${date}${customerName}`;
};

export const formatProductForChat = (product) => {
  const rating = product.rating ? `⭐ ${product.rating}/5` : 'No ratings';
  const reviews = product.reviews_count ? `(${product.reviews_count} reviews)` : '';
  return `• ${product.name} - $${product.price} | ${rating} ${reviews}`;
};

export const addToCartAI = async (productName, quantity = 1) => {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      return { success: false, message: 'Please log in to add items to cart' };
    }

    const { data: product } = await supabase
      .from('products')
      .select('id, name, price')
      .ilike('name', `%${productName}%`)
      .eq('is_deleted', false)
      .limit(1)
      .single();

    if (!product) {
      return { success: false, message: `Sorry, I couldn't find "${productName}" in our catalog.` };
    }

    // Check if item already exists in cart
    const { data: existingItem } = await supabase
      .from('cart_items')
      .select('id, quantity')
      .eq('user_id', session.user.id)
      .eq('product_id', product.id)
      .single();

    let finalQuantity = quantity;
    let operation = 'added';

    if (existingItem) {
      // Update quantity if item exists
      finalQuantity = existingItem.quantity + quantity;
      const { error } = await supabase
        .from('cart_items')
        .update({ quantity: finalQuantity })
        .eq('id', existingItem.id);

      if (error) throw error;
      operation = 'updated';
    } else {
      // Insert new item if doesn't exist
      const { error } = await supabase.from('cart_items').insert({
        user_id: session.user.id,
        product_id: product.id,
        quantity: quantity
      });

      if (error) throw error;
    }

    return {
      success: true,
      message: `✅ ${operation === 'updated' ? 'Updated' : 'Added'} ${quantity}x "${product.name}" to your cart! (Total: ${finalQuantity})`
    };
  } catch (error) {
    console.error('Add to cart error:', error);
    return { success: false, message: 'Cart update failed. Please try again.' };
  }
};

export const removeFromCartAI = async (productName) => {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      return { success: false, message: 'Please log in first' };
    }

    const { data: product } = await supabase
      .from('products')
      .select('id, name')
      .ilike('name', `%${productName}%`)
      .eq('is_deleted', false)
      .limit(1)
      .single();

    if (!product) {
      return { success: false, message: `Couldn't find "${productName}" in your cart.` };
    }

    const { error } = await supabase.from('cart_items')
      .delete()
      .eq('user_id', session.user.id)
      .eq('product_id', product.id);

    if (error) throw error;

    return {
      success: true,
      message: `🗑️ Removed "${product.name}" from your cart.`
    };
  } catch (error) {
    console.error('Remove from cart error:', error);
    return { success: false, message: 'Failed to remove item. Try again.' };
  }
};
# Chatbot Troubleshooting Guide

## 🔍 Common Issues & Solutions

### Issue 1: "API Key Error" or "Cannot initialize Gemini"

**Symptoms**: 
- Console error: `"Cannot read property 'getGenerativeModel' of undefined"`
- Chatbot responds with fallback only

**Causes**:
- Missing `.env` file
- Invalid API key
- Key not loaded correctly

**Solutions**:
```bash
# 1. Verify .env file exists in root
ls -la .env

# 2. Check it has:
REACT_APP_GEMINI_KEY=your_key_here

# 3. Restart dev server
npm start

# 4. Clear browser cache
# Ctrl+Shift+Delete → Clear All
```

**Prevention**: 
- Use `process.env.REACT_APP_GEMINI_KEY` directly (already done)
- Don't commit `.env` file
- Use `.env.example` for template

---

### Issue 2: "Cart Operations Not Working"

**Symptoms**:
- Click "Add to cart" → "Please log in first" message
- Can't add/remove items via chat

**Causes**:
- User not authenticated
- Session expired
- Supabase auth not configured

**Solutions**:
```javascript
// Check if user is logged in
const { data: { session } } = await supabase.auth.getSession();
console.log('Session:', session);

// If null, user needs to login
if (!session) {
  // Redirect to login
  window.location.href = '/Login';
}
```

**Fix**:
- User must login first via `/Login` route
- Check Supabase auth settings
- Verify redirect URLs configured

---

### Issue 3: "No Products Showing in Search"

**Symptoms**:
- "No products found" even after adding data
- Search always returns empty

**Causes**:
- Products table doesn't exist
- No products with `is_deleted = false`
- Supabase connection failed
- Wrong table structure

**Solutions**:

```sql
-- 1. Verify table exists
SELECT * FROM products LIMIT 1;

-- 2. Check data exists
SELECT COUNT(*) FROM products WHERE is_deleted = false;

-- 3. Insert sample data if needed
INSERT INTO products (name, price, category, rating, stock, image_url, is_deleted)
VALUES ('Sample Product', 99.99, 'Electronics', 4.5, 10, 'url.jpg', false);

-- 4. Verify the is_deleted column exists
SELECT column_name FROM information_schema.columns 
WHERE table_name='products';
```

**Debug in React**:
```javascript
// Add to Chatbot.js handleProductSearch
console.log('Products returned:', products);
console.log('Number of products:', products?.length);
```

---

### Issue 4: "Order Tracking Not Showing Orders"

**Symptoms**:
- "You haven't placed any orders yet" (even with existing orders)
- Order list empty

**Causes**:
- Wrong user_id in orders
- Orders table empty
- Wrong session user

**Solutions**:

```sql
-- Check orders exist
SELECT * FROM orders WHERE user_id = 'user-uuid-here';

-- Verify structure
DESC orders;
-- Should have: id, user_id, status, total_amount, created_at

-- Insert sample order
INSERT INTO orders (user_id, status, total_amount, created_at)
VALUES ('user-uuid', 'shipped', 199.99, NOW());
```

**Debug in React**:
```javascript
const { data: { session } } = await supabase.auth.getSession();
console.log('Current User ID:', session?.user?.id);

// Then check Supabase for that user_id
```

---

### Issue 5: "Typing Indicator Not Showing"

**Symptoms**:
- No animation while AI processes
- Chat seems frozen

**Causes**:
- CSS animations disabled
- Component not re-rendering
- `loading` state not updating

**Solutions**:

```css
/* Verify in Chatbot.css that this exists: */
@keyframes typingAnimation {
  0%, 60%, 100% {
    transform: translateY(0);
    opacity: 0.5;
  }
  30% {
    transform: translateY(-10px);
    opacity: 1;
  }
}

/* Enable animations in browser settings */
```

```javascript
// Verify in Chatbot.js this is present:
{loading && (
  <div className="dm-chat-bubble bot typing">
    <span></span><span></span><span></span>
  </div>
)}
```

**Fix**:
- Check browser's animation performance settings
- Disable browser extensions
- Update browser to latest

---

### Issue 6: "Chat Window Not Appearing"

**Symptoms**:
- No purple button at bottom right
- Can't open chatbot

**Causes**:
- Component not imported in Layout
- `dm-agent-root` styles missing
- z-index conflict with other elements

**Solutions**:

```javascript
// 1. Check Layout.js has:
import Chatbot from './Chatbot/Chatbot';

function Layout({ children }) {
  return (
    <div>
      {/* ... other components ... */}
      <Chatbot/>
      {/* ... footer ... */}
    </div>
  );
}

// 2. Verify z-index in CSS
.dm-agent-root {
  z-index: 9999; /* Must be high */
}
```

**Debug**:
```javascript
// In browser console:
document.querySelector('.dm-agent-root'); // Should find element
document.querySelector('.dm-launcher'); // Should find button

// Check computed styles
getComputedStyle(document.querySelector('.dm-launcher')).zIndex
```

---

### Issue 7: "Messages Not Scrolling to Bottom"

**Symptoms**:
- New messages appear but scrolled to old message
- Have to manually scroll down

**Causes**:
- `ref` not properly set
- Timing issue with DOM rendering
- Container height issues

**Solutions**:

```javascript
// Make sure Chatbot.js has:
const chatEndRef = useRef(null);

useEffect(() => {
  chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
}, [messages]); // This must be in dependencies

// And at end of messages:
<div ref={chatEndRef} />
```

**Fix**:
- Clear browser cache
- Hard refresh (Ctrl+Shift+R)
- Check console for JS errors

---

### Issue 8: "Mobile Layout Broken"

**Symptoms**:
- Chat window too wide on mobile
- Text overlapping
- Buttons cut off

**Causes**:
- Viewport meta tag missing
- CSS media queries not applied
- Window dimensions miscalculated

**Solutions**:

```html
<!-- Verify in public/index.html head: -->
<meta name="viewport" content="width=device-width, initial-scale=1.0">
```

```css
/* Check Chatbot.css has mobile breakpoints: */
@media (max-width: 480px) {
  .dm-agent-window {
    width: calc(100vw - 32px);
    height: 70vh;
  }
}
```

**Debug**:
```javascript
// In browser console:
window.innerWidth // Should show actual width
// Try in Chrome DevTools → Toggle device toolbar (Ctrl+Shift+M)
```

---

### Issue 9: "AI Responses Not Making Sense"

**Symptoms**:
- Intent detection wrong
- Responses irrelevant
- Keeps saying "I can help with..."

**Causes**:
- AI prompt too vague
- API rate limit exceeded
- Gemini model overloaded

**Solutions**:

```javascript
// 1. Check API usage
// Go to Google AI Studio → Check usage limits

// 2. Add request timeout
const result = await Promise.race([
  model.generateContent(prompt),
  new Promise((_, reject) => 
    setTimeout(() => reject(new Error('Timeout')), 10000)
  )
]);

// 3. Improve prompt clarity
// The prompt in ai.js is already optimized
// Don't modify unless you test thoroughly
```

**Debug**:
```javascript
// In Chatbot.js, add logging:
console.log('Analysis:', analysis);
console.log('Bot Response:', botResponse);
// Check if intent detection is correct
```

---

### Issue 10: "Supabase Connection Failing"

**Symptoms**:
- "Error: Failed to fetch from database"
- Can't search products or track orders
- Every DB operation fails

**Causes**:
- Wrong Supabase URL/Key
- Network blocked
- Supabase service down

**Solutions**:

```javascript
// In src/services/supabase.js, verify:
const supabaseUrl = "https://your-project.supabase.co"
const supabaseKey = "your-anon-key"

// Must match your project
// Get from: Supabase Dashboard → Settings → API

// Test connection:
import { supabase } from './services/supabase';

supabase.auth.getSession().then(({ data, error }) => {
  console.log('Auth test:', data ? 'OK' : error);
});
```

**Verify**:
```bash
# Test Supabase endpoint
curl https://your-project.supabase.co/rest/v1/products

# Should return 401 (needs key) but should connect
```

---

## 🧪 Quick Debug Checklist

```javascript
// Open browser console and run:

// 1. Check Gemini API
console.log('API Key:', process.env.REACT_APP_GEMINI_KEY?.slice(0, 10) + '...');

// 2. Check Supabase
console.log('Supabase URL:', supabase.supabaseUrl);

// 3. Check Auth
supabase.auth.getSession().then(s => console.log('Session:', s.data?.session));

// 4. Check DOM
console.log('Chatbot element:', document.querySelector('.dm-agent-root'));

// 5. Test Product Search (paste in console)
import { searchProducts } from '../services/chatbotHelpers';
searchProducts({ query: 'test' }).then(console.log);
```

---

## 🎯 Step-by-Step Debug Process

1. **Open DevTools** (F12)
2. **Check Console Tab** for red errors
3. **Check Network Tab** → Look for failed requests
4. **Check Application Tab** → Verify `.env` values
5. **Check Elements Tab** → Verify `.dm-agent-root` exists
6. **Use `console.log()`** to trace code flow
7. **Check browser cache** → Ctrl+Shift+Delete
8. **Hard refresh** → Ctrl+Shift+R
9. **Restart dev server** → Stop npm, then `npm start`
10. **Check Supabase dashboard** for table data

---

## 📞 Getting Help

If issue persists:

1. **Collect Information**:
   - Screenshot of error
   - Browser console errors
   - Network tab failures
   - Steps to reproduce

2. **Check Logs**:
   - Server logs: `npm start` output
   - Browser console: F12 → Console
   - Supabase logs: Dashboard → Logs

3. **Isolate Problem**:
   - Works in Chrome?
   - Works on desktop?
   - Works when logged in?
   - Works with sample data?

4. **Last Resort**:
   - Check [Gemini AI Docs](https://ai.google.dev)
   - Check [Supabase Docs](https://supabase.com/docs)
   - Review code comments in files
   - Clean reinstall: `rm -rf node_modules && npm install`

---

## ✅ Verification Checklist

After fixes, verify:

- [ ] No red errors in console
- [ ] Purple button appears bottom-right
- [ ] Can open/close chat window
- [ ] Quick action buttons work
- [ ] Can type and send messages
- [ ] Messages appear in chat
- [ ] Typing indicator shows
- [ ] Search returns products
- [ ] Can add to cart (if logged in)
- [ ] Mobile looks good

---

**Last Updated**: April 8, 2026  
**Version**: 1.0

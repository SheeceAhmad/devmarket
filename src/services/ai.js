import { GoogleGenerativeAI } from "@google/generative-ai";

const API_KEY = process.env.REACT_APP_GEMINI_KEY; 
const genAI = new GoogleGenerativeAI(API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

export const analyzeIntent = async (userInput, history = []) => {
  const chatContext = history.map(msg => `${msg.role}: ${msg.text}`).join('\n');

  const prompt = `
    You are the AI assistant for DevMarket e-commerce platform.
    Context of recent conversation:
    ${chatContext}

    Current User Message: "${userInput}"

    Tasks:
    1. Identify the PRIMARY intent from: "search", "track_order", "add_to_cart", "remove_from_cart", "recommend", "faq", "checkout", or "general".
    2. For SEARCH intent, extract:
       - "query": product name/keywords (e.g., "shoes", "laptop", "items"). Extract from user message.
       - "maxPrice": number from "under $X", "less than $X", "below $X", "$X and under". Return as number or null.
       - "minPrice": number from "over $X", "more than $X", "at least $X". Return as number or null.
       - "category": product category if mentioned or null
    3. For non-search intents, extract:
       - "orderNumber": order ID or number if tracking orders
    4. Confidence level (0-1) for the detected intent

    IMPORTANT: Always extract the price value from phrases like "under 50$", "under 50", "less than 50", etc.

    Return ONLY raw JSON (no formatting):
    {
      "intent": "string",
      "query": "string or null",
      "maxPrice": number or null,
      "minPrice": number or null,
      "category": "string or null",
      "orderNumber": "string or null",
      "confidence": number
    }`;

  try {
    const result = await model.generateContent(prompt);
    let text = await result.response.text();
    const cleanedJson = text.replace(/```json|```|[\n\r]/g, "").trim();
    const parsed = JSON.parse(cleanedJson);
    return {
      intent: parsed.intent || "general",
      query: parsed.query || null,
      maxPrice: parsed.maxPrice || null,
      minPrice: parsed.minPrice || null,
      category: parsed.category || null,
      orderNumber: parsed.orderNumber || null,
      confidence: parsed.confidence || 0.8
    };
  } catch (error) {
    console.error("AI Analysis Error:", error);
    const lower = userInput.toLowerCase();
    
    // Extract prices using regex for fallback
    const priceMatch = lower.match(/under\s*\$?(\d+)|less\s+than\s*\$?(\d+)|below\s*\$?(\d+)/i);
    const maxPrice = priceMatch ? parseInt(priceMatch[1] || priceMatch[2] || priceMatch[3]) : null;
    
    const minPriceMatch = lower.match(/over\s*\$?(\d+)|more\s+than\s*\$?(\d+)|at\s+least\s*\$?(\d+)/i);
    const minPrice = minPriceMatch ? parseInt(minPriceMatch[1] || minPriceMatch[2] || minPriceMatch[3]) : null;
    
    // If has price filters, it's a search intent
    if (maxPrice || minPrice) {
      return { intent: 'search', query: null, maxPrice, minPrice, category: null, orderNumber: null, confidence: 0.7 };
    }
    
    if (lower.includes('where') || lower.includes('track') || lower.includes('status') || lower.includes('order')) 
      return { intent: 'track_order', query: null, maxPrice: null, minPrice: null, orderNumber: null, confidence: 0.7 };
    if (lower.includes('recommend') || lower.includes('suggest')) 
      return { intent: 'recommend', query: null, maxPrice: null, minPrice: null, orderNumber: null, confidence: 0.7 };
    if (lower.includes('delete') || lower.includes('remove')) 
      return { intent: 'remove_from_cart', query: null, maxPrice: null, minPrice: null, orderNumber: null, confidence: 0.7 };
    if (lower.includes('add') || lower.includes('purchase') || lower.includes('buy')) 
      return { intent: 'add_to_cart', query: null, maxPrice: null, minPrice: null, orderNumber: null, confidence: 0.7 };
    if (lower.includes('checkout') || lower.includes('pay')) 
      return { intent: 'checkout', query: null, maxPrice: null, minPrice: null, orderNumber: null, confidence: 0.7 };
    if (lower.includes('faq') || lower.includes('help') || lower.includes('shipping') || lower.includes('return')) 
      return { intent: 'faq', query: null, maxPrice: null, minPrice: null, orderNumber: null, confidence: 0.7 };
    if (lower.includes('show') || lower.includes('find')) 
      return { intent: 'search', query: null, maxPrice: null, minPrice: null, category: null, orderNumber: null, confidence: 0.6 };
    
    return { intent: 'general', query: null, maxPrice: null, minPrice: null, orderNumber: null, confidence: 0.5 };
  }
};

export const generateConversationalResponse = async (intent, context, data) => {
  const prompt = `
    You are DevMarket's friendly AI assistant. Generate a natural, conversational response based on:
    Intent: ${intent}
    Context: ${JSON.stringify(context)}
    Data: ${JSON.stringify(data)}
    
    Keep response concise (1-2 sentences), friendly, and actionable.
    ${intent === 'search' ? 'Format products as: "Product Name - $price"' : ''}
    ${intent === 'faq' ? 'Provide helpful, clear answer' : ''}
  `;

  try {
    const result = await model.generateContent(prompt);
    return await result.response.text();
  } catch (error) {
    console.error("Response generation error:", error);
    return "I encountered an issue. Please try again.";
  }
};
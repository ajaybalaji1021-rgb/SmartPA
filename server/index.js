import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Supabase admin client
let supabase = null;
try {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_URL !== 'your-supabase-url') {
    supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
  }
} catch (e) {
  console.log('⚠️  Supabase not configured - running without database');
}

// Gemini AI client
let genAI = null;
try {
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your-gemini-api-key') {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  }
} catch (e) {
  console.log('⚠️  Gemini AI not configured - using fallback responses');
}

// Auth middleware
const authenticate = async (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'No token provided' });
  if (!supabase) return res.status(500).json({ error: 'Supabase not configured' });
  try {
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) return res.status(401).json({ error: 'Invalid token' });
    req.user = user;
    next();
  } catch (e) {
    res.status(401).json({ error: 'Authentication failed' });
  }
};

// AI Chat endpoint
app.post('/api/ai/chat', async (req, res) => {
  const { message, context } = req.body;
  if (!message) return res.status(400).json({ error: 'Message required' });

  if (!genAI) {
    return res.json({ response: getFallbackResponse(message) });
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
    const prompt = `You are Smart PA, an AI personal life management assistant. You are capable of answering ANY user question, whether it's about finance, health, coding, general knowledge, or anything else. ${context ? `User context: ${JSON.stringify(context)}` : ''}\n\nUser: ${message}\n\nProvide a helpful, meaningful, and concise response. If you don't know the exact answer, explain to the best of your ability.`;
    const result = await model.generateContent(prompt);
    res.json({ response: result.response.text() });
  } catch (e) {
    res.json({ response: getFallbackResponse(message) });
  }
});

// AI Categorize transaction
app.post('/api/ai/categorize', async (req, res) => {
  const { description, merchant } = req.body;
  const categories = { food: 'Food & Dining', transport: 'Transport', shopping: 'Shopping', entertainment: 'Entertainment', bills: 'Bills & Utilities', health: 'Healthcare', education: 'Education' };
  const text = (description + ' ' + (merchant || '')).toLowerCase();
  for (const [key, val] of Object.entries(categories)) {
    if (text.includes(key)) return res.json({ category: val });
  }
  res.json({ category: 'Other' });
});

// AI Insights
app.post('/api/ai/insights', async (req, res) => {
  const { transactions, budgets } = req.body;
  res.json({
    insights: [
      { title: 'Spending Pattern', text: 'Review your top spending categories to identify areas for improvement.' },
      { title: 'Savings Tip', text: 'Try the 50/30/20 rule: 50% needs, 30% wants, 20% savings.' },
      { title: 'Budget Health', text: 'Monitor your budget utilization to stay on track.' },
    ]
  });
});

// AI Goal Plan
app.post('/api/ai/goal-plan', async (req, res) => {
  const { goal, budget, transactions } = req.body;
  if (!goal) return res.status(400).json({ error: 'Goal required' });
  const remaining = goal.targetAmount - goal.currentAmount;
  const months = Math.ceil((new Date(goal.deadline) - new Date()) / (30 * 24 * 60 * 60 * 1000));
  const monthly = months > 0 ? Math.ceil(remaining / months) : remaining;
  res.json({ plan: `Save ₹${monthly.toLocaleString()} per month to reach your goal of ₹${goal.targetAmount.toLocaleString()} by ${goal.deadline}.` });
});

// AI Health Tips
app.get('/api/ai/health-tips', async (req, res) => {
  res.json({
    tips: [
      { type: 'physical', tip: 'Take a 10-minute walk after meals.' },
      { type: 'mental', tip: 'Practice 5 minutes of deep breathing.' },
      { type: 'diet', tip: 'Include 5 servings of fruits and vegetables daily.' },
    ]
  });
});

// Fallback responses
function getFallbackResponse(msg) {
  const q = msg.toLowerCase();
  if (q.includes('spend')) return 'Check your Transactions page for a detailed breakdown of all your spending.';
  if (q.includes('budget')) return 'Visit the Budget page to create and manage your monthly/weekly budgets.';
  if (q.includes('save')) return 'A good savings target is 20% of income. Use Goals to track your savings progress.';
  if (q.includes('goal')) return 'Set financial goals on the Goals page — add short, mid, and long term targets.';
  if (q.includes('health')) return 'Track your diet on the Healthy Diet page. Stay hydrated and exercise regularly!';
  return 'I can help with finances, budgets, goals, health tips, and app guidance. What would you like to know?';
}

// ============================================
// Investment Live Price API
// ============================================
const priceCache = new Map(); // { symbol: { price, currency, name, timestamp } }
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

async function fetchYahooPrice(symbol) {
  // Check cache first
  const cached = priceCache.get(symbol);
  if (cached && (Date.now() - cached.timestamp) < CACHE_TTL) {
    return { price: cached.price, currency: cached.currency, name: cached.name };
  }

  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1d&interval=1d`;
    const resp = await fetch(url, {
      headers: { 'User-Agent': 'SmartPA/1.0' }
    });
    if (!resp.ok) throw new Error(`Yahoo API returned ${resp.status}`);
    const data = await resp.json();
    const result = data?.chart?.result?.[0];
    if (!result) throw new Error('No data returned');

    const meta = result.meta;
    const price = meta.regularMarketPrice;
    const currency = meta.currency || 'INR';
    const name = meta.shortName || meta.longName || symbol;

    if (!price || isNaN(price)) throw new Error('Invalid price data');

    // Cache the result
    priceCache.set(symbol, { price, currency, name, timestamp: Date.now() });
    return { price, currency, name };
  } catch (e) {
    console.error(`Price fetch failed for ${symbol}:`, e.message);
    return null;
  }
}

// Single symbol price
app.get('/api/investment/price', async (req, res) => {
  const { symbol } = req.query;
  if (!symbol) return res.status(400).json({ error: 'Symbol parameter required' });

  const result = await fetchYahooPrice(symbol.toUpperCase());
  if (!result) {
    return res.json({ error: 'Price unavailable', symbol: symbol.toUpperCase() });
  }
  res.json({ symbol: symbol.toUpperCase(), ...result });
});

// Batch price fetch
app.post('/api/investment/prices', async (req, res) => {
  const { symbols } = req.body;
  if (!symbols || !Array.isArray(symbols) || symbols.length === 0) {
    return res.status(400).json({ error: 'symbols array required' });
  }

  // Limit to 20 symbols max
  const limitedSymbols = symbols.slice(0, 20).map(s => s.toUpperCase());
  const results = {};

  await Promise.allSettled(
    limitedSymbols.map(async (symbol) => {
      const result = await fetchYahooPrice(symbol);
      results[symbol] = result || { error: 'Price unavailable' };
    })
  );

  res.json({ prices: results });
});

// ============================================
// Diet Calorie Lookup API — 250+ Foods
// ============================================
const CALORIE_DB = {
  // ---- SOUTH INDIAN ----
  'dosa': { cal: 120, unit: 'piece', pg: 1.7 },
  'masala dosa': { cal: 200, unit: 'piece', pg: 1.8 },
  'plain dosa': { cal: 120, unit: 'piece', pg: 1.7 },
  'rava dosa': { cal: 180, unit: 'piece', pg: 1.6 },
  'set dosa': { cal: 90, unit: 'piece', pg: 1.5 },
  'onion dosa': { cal: 160, unit: 'piece', pg: 1.7 },
  'idli': { cal: 58, unit: 'piece', pg: 1.0 },
  'mini idli': { cal: 30, unit: 'piece', pg: 1.0 },
  'rava idli': { cal: 80, unit: 'piece', pg: 1.1 },
  'vada': { cal: 150, unit: 'piece', pg: 2.5 },
  'medu vada': { cal: 150, unit: 'piece', pg: 2.5 },
  'masala vada': { cal: 130, unit: 'piece', pg: 2.3 },
  'upma': { cal: 210, unit: 'bowl', pg: 1.2 },
  'rava upma': { cal: 210, unit: 'bowl', pg: 1.2 },
  'pongal': { cal: 220, unit: 'bowl', pg: 1.3 },
  'ven pongal': { cal: 220, unit: 'bowl', pg: 1.3 },
  'sweet pongal': { cal: 300, unit: 'bowl', pg: 1.8 },
  'uttapam': { cal: 200, unit: 'piece', pg: 1.5 },
  'onion uttapam': { cal: 220, unit: 'piece', pg: 1.6 },
  'appam': { cal: 120, unit: 'piece', pg: 1.2 },
  'puttu': { cal: 250, unit: 'piece', pg: 1.4 },
  'pesarattu': { cal: 150, unit: 'piece', pg: 1.3 },
  'sambar': { cal: 130, unit: 'bowl', pg: 0.7 },
  'rasam': { cal: 50, unit: 'bowl', pg: 0.3 },
  'coconut chutney': { cal: 60, unit: 'bowl', pg: 1.5 },
  'chutney': { cal: 50, unit: 'bowl', pg: 1.2 },
  'tomato chutney': { cal: 40, unit: 'bowl', pg: 0.8 },
  'lemon rice': { cal: 250, unit: 'plate', pg: 1.3 },
  'tamarind rice': { cal: 260, unit: 'plate', pg: 1.4 },
  'curd rice': { cal: 200, unit: 'plate', pg: 1.1 },
  'bisi bele bath': { cal: 300, unit: 'plate', pg: 1.5 },
  // ---- NORTH INDIAN ----
  'chapati': { cal: 104, unit: 'piece', pg: 2.4 },
  'roti': { cal: 104, unit: 'piece', pg: 2.4 },
  'phulka': { cal: 80, unit: 'piece', pg: 2.2 },
  'naan': { cal: 260, unit: 'piece', pg: 2.6 },
  'butter naan': { cal: 310, unit: 'piece', pg: 3.0 },
  'garlic naan': { cal: 300, unit: 'piece', pg: 2.9 },
  'kulcha': { cal: 280, unit: 'piece', pg: 2.7 },
  'paratha': { cal: 260, unit: 'piece', pg: 2.6 },
  'aloo paratha': { cal: 300, unit: 'piece', pg: 2.8 },
  'gobi paratha': { cal: 280, unit: 'piece', pg: 2.6 },
  'paneer paratha': { cal: 320, unit: 'piece', pg: 3.0 },
  'laccha paratha': { cal: 280, unit: 'piece', pg: 2.8 },
  'puri': { cal: 100, unit: 'piece', pg: 3.0 },
  'bhatura': { cal: 300, unit: 'piece', pg: 3.2 },
  'chole bhature': { cal: 450, unit: 'plate', pg: 2.5 },
  'dal': { cal: 150, unit: 'bowl', pg: 0.9 },
  'dal fry': { cal: 170, unit: 'bowl', pg: 1.0 },
  'dal makhani': { cal: 250, unit: 'bowl', pg: 1.5 },
  'dal tadka': { cal: 160, unit: 'bowl', pg: 1.0 },
  'rajma': { cal: 220, unit: 'bowl', pg: 1.4 },
  'chole': { cal: 240, unit: 'bowl', pg: 1.5 },
  'chana masala': { cal: 240, unit: 'bowl', pg: 1.5 },
  'kadhi': { cal: 150, unit: 'bowl', pg: 0.8 },
  'paneer butter masala': { cal: 350, unit: 'bowl', pg: 1.8 },
  'palak paneer': { cal: 280, unit: 'bowl', pg: 1.6 },
  'shahi paneer': { cal: 340, unit: 'bowl', pg: 1.8 },
  'paneer tikka': { cal: 250, unit: 'plate', pg: 2.2 },
  'malai kofta': { cal: 350, unit: 'bowl', pg: 1.9 },
  'aloo gobi': { cal: 150, unit: 'bowl', pg: 0.9 },
  'aloo matar': { cal: 170, unit: 'bowl', pg: 1.0 },
  'baingan bharta': { cal: 130, unit: 'bowl', pg: 0.8 },
  'bhindi masala': { cal: 120, unit: 'bowl', pg: 0.8 },
  'mixed veg': { cal: 140, unit: 'bowl', pg: 0.7 },
  'butter chicken': { cal: 400, unit: 'bowl', pg: 2.0 },
  'chicken curry': { cal: 350, unit: 'bowl', pg: 1.8 },
  'chicken tikka': { cal: 200, unit: 'plate', pg: 1.7 },
  'tandoori chicken': { cal: 260, unit: 'piece', pg: 1.7 },
  'fish curry': { cal: 300, unit: 'bowl', pg: 1.5 },
  'egg curry': { cal: 250, unit: 'bowl', pg: 1.3 },
  'mutton curry': { cal: 350, unit: 'bowl', pg: 2.0 },
  'mutton rogan josh': { cal: 380, unit: 'bowl', pg: 2.2 },
  'keema': { cal: 300, unit: 'bowl', pg: 1.8 },
  'curd': { cal: 60, unit: 'bowl', pg: 0.6 },
  'raita': { cal: 80, unit: 'bowl', pg: 0.5 },
  // ---- RICE DISHES ----
  'rice': { cal: 200, unit: 'plate', pg: 1.3 },
  'white rice': { cal: 200, unit: 'plate', pg: 1.3 },
  'brown rice': { cal: 180, unit: 'plate', pg: 1.1 },
  'steamed rice': { cal: 200, unit: 'plate', pg: 1.3 },
  'jeera rice': { cal: 220, unit: 'plate', pg: 1.3 },
  'fried rice': { cal: 350, unit: 'plate', pg: 1.6 },
  'biryani': { cal: 400, unit: 'plate', pg: 2.0 },
  'chicken biryani': { cal: 450, unit: 'plate', pg: 2.2 },
  'mutton biryani': { cal: 480, unit: 'plate', pg: 2.3 },
  'veg biryani': { cal: 350, unit: 'plate', pg: 1.8 },
  'egg biryani': { cal: 420, unit: 'plate', pg: 2.1 },
  'pulao': { cal: 280, unit: 'plate', pg: 1.4 },
  'veg pulao': { cal: 280, unit: 'plate', pg: 1.4 },
  'khichdi': { cal: 200, unit: 'bowl', pg: 1.1 },
  // ---- STREET FOOD & SNACKS ----
  'samosa': { cal: 260, unit: 'piece', pg: 3.1 },
  'pakora': { cal: 180, unit: 'piece', pg: 2.5 },
  'pakoda': { cal: 180, unit: 'piece', pg: 2.5 },
  'bhaji': { cal: 150, unit: 'piece', pg: 2.0 },
  'pav bhaji': { cal: 400, unit: 'plate', pg: 1.8 },
  'panipuri': { cal: 40, unit: 'piece', pg: 2.0 },
  'pani puri': { cal: 40, unit: 'piece', pg: 2.0 },
  'golgappa': { cal: 40, unit: 'piece', pg: 2.0 },
  'bhel puri': { cal: 200, unit: 'plate', pg: 1.5 },
  'sev puri': { cal: 220, unit: 'plate', pg: 2.0 },
  'dahi puri': { cal: 180, unit: 'plate', pg: 1.4 },
  'chaat': { cal: 250, unit: 'plate', pg: 1.8 },
  'aloo tikki': { cal: 200, unit: 'piece', pg: 2.0 },
  'spring roll': { cal: 150, unit: 'piece', pg: 2.3 },
  'kachori': { cal: 200, unit: 'piece', pg: 3.0 },
  'maggi': { cal: 310, unit: 'plate', pg: 1.6 },
  'noodles': { cal: 300, unit: 'plate', pg: 1.5 },
  'chowmein': { cal: 320, unit: 'plate', pg: 1.6 },
  'momos': { cal: 35, unit: 'piece', pg: 1.5 },
  'veg momos': { cal: 30, unit: 'piece', pg: 1.3 },
  'chicken momos': { cal: 40, unit: 'piece', pg: 1.6 },
  // ---- FAST FOOD ----
  'burger': { cal: 350, unit: 'piece', pg: 2.5 },
  'hamburger': { cal: 350, unit: 'piece', pg: 2.5 },
  'cheeseburger': { cal: 400, unit: 'piece', pg: 2.8 },
  'chicken burger': { cal: 380, unit: 'piece', pg: 2.6 },
  'veg burger': { cal: 300, unit: 'piece', pg: 2.2 },
  'sandwich': { cal: 280, unit: 'piece', pg: 2.5 },
  'veg sandwich': { cal: 250, unit: 'piece', pg: 2.2 },
  'grilled sandwich': { cal: 300, unit: 'piece', pg: 2.6 },
  'club sandwich': { cal: 400, unit: 'piece', pg: 2.8 },
  'wrap': { cal: 350, unit: 'piece', pg: 2.0 },
  'chicken wrap': { cal: 380, unit: 'piece', pg: 2.2 },
  'shawarma': { cal: 500, unit: 'piece', pg: 2.5 },
  'chicken shawarma': { cal: 500, unit: 'piece', pg: 2.5 },
  'falafel': { cal: 60, unit: 'piece', pg: 3.3 },
  'pizza': { cal: 270, unit: 'slice', pg: 2.7 },
  'cheese pizza': { cal: 280, unit: 'slice', pg: 2.8 },
  'pasta': { cal: 350, unit: 'plate', pg: 1.6 },
  'white pasta': { cal: 350, unit: 'plate', pg: 1.6 },
  'red pasta': { cal: 320, unit: 'plate', pg: 1.5 },
  'french fries': { cal: 365, unit: 'plate', pg: 3.1 },
  'fries': { cal: 365, unit: 'plate', pg: 3.1 },
  'chips': { cal: 536, unit: 'bowl', pg: 5.4 },
  'potato chips': { cal: 536, unit: 'bowl', pg: 5.4 },
  'nachos': { cal: 350, unit: 'plate', pg: 3.5 },
  'hot dog': { cal: 300, unit: 'piece', pg: 2.5 },
  'tacos': { cal: 210, unit: 'piece', pg: 2.1 },
  'fried chicken': { cal: 300, unit: 'piece', pg: 2.5 },
  'chicken nuggets': { cal: 50, unit: 'piece', pg: 3.0 },
  'onion rings': { cal: 300, unit: 'plate', pg: 3.5 },
  'garlic bread': { cal: 200, unit: 'piece', pg: 3.5 },
  // ---- FRUITS ----
  'apple': { cal: 95, unit: 'piece', pg: 0.52 },
  'banana': { cal: 105, unit: 'piece', pg: 0.89 },
  'mango': { cal: 150, unit: 'piece', pg: 0.6 },
  'orange': { cal: 62, unit: 'piece', pg: 0.47 },
  'grapes': { cal: 62, unit: 'bowl', pg: 0.67 },
  'grape': { cal: 3, unit: 'piece', pg: 0.67 },
  'watermelon': { cal: 46, unit: 'bowl', pg: 0.3 },
  'papaya': { cal: 60, unit: 'bowl', pg: 0.39 },
  'pomegranate': { cal: 80, unit: 'bowl', pg: 0.83 },
  'guava': { cal: 68, unit: 'piece', pg: 0.68 },
  'pineapple': { cal: 80, unit: 'bowl', pg: 0.5 },
  'strawberry': { cal: 5, unit: 'piece', pg: 0.32 },
  'strawberries': { cal: 50, unit: 'bowl', pg: 0.32 },
  'blueberries': { cal: 85, unit: 'bowl', pg: 0.57 },
  'cherry': { cal: 5, unit: 'piece', pg: 0.5 },
  'cherries': { cal: 50, unit: 'bowl', pg: 0.5 },
  'kiwi': { cal: 42, unit: 'piece', pg: 0.61 },
  'peach': { cal: 60, unit: 'piece', pg: 0.39 },
  'pear': { cal: 100, unit: 'piece', pg: 0.57 },
  'plum': { cal: 30, unit: 'piece', pg: 0.46 },
  'apricot': { cal: 17, unit: 'piece', pg: 0.48 },
  'fig': { cal: 37, unit: 'piece', pg: 0.74 },
  'dates': { cal: 20, unit: 'piece', pg: 2.77 },
  'coconut': { cal: 283, unit: 'piece', pg: 3.54 },
  'lychee': { cal: 7, unit: 'piece', pg: 0.66 },
  'jackfruit': { cal: 95, unit: 'bowl', pg: 0.95 },
  'custard apple': { cal: 136, unit: 'piece', pg: 1.01 },
  'sapota': { cal: 83, unit: 'piece', pg: 0.83 },
  'chikoo': { cal: 83, unit: 'piece', pg: 0.83 },
  'jamun': { cal: 60, unit: 'bowl', pg: 0.62 },
  'avocado': { cal: 240, unit: 'piece', pg: 1.6 },
  'dragon fruit': { cal: 60, unit: 'piece', pg: 0.5 },
  'melon': { cal: 60, unit: 'bowl', pg: 0.34 },
  'muskmelon': { cal: 60, unit: 'bowl', pg: 0.34 },
  'fruits': { cal: 80, unit: 'bowl', pg: 0.5 },
  'fruit salad': { cal: 100, unit: 'bowl', pg: 0.5 },
  // ---- VEGETABLES ----
  'vegetables': { cal: 80, unit: 'bowl', pg: 0.3 },
  'salad': { cal: 100, unit: 'bowl', pg: 0.2 },
  'soup': { cal: 100, unit: 'bowl', pg: 0.4 },
  'tomato soup': { cal: 90, unit: 'bowl', pg: 0.3 },
  'corn': { cal: 90, unit: 'piece', pg: 0.86 },
  'sweet corn': { cal: 90, unit: 'bowl', pg: 0.86 },
  'mushroom': { cal: 15, unit: 'bowl', pg: 0.22 },
  'broccoli': { cal: 55, unit: 'bowl', pg: 0.34 },
  'spinach': { cal: 23, unit: 'bowl', pg: 0.23 },
  'carrot': { cal: 25, unit: 'piece', pg: 0.41 },
  'potato': { cal: 160, unit: 'piece', pg: 0.77 },
  'sweet potato': { cal: 112, unit: 'piece', pg: 0.86 },
  'cucumber': { cal: 15, unit: 'piece', pg: 0.15 },
  'tomato': { cal: 22, unit: 'piece', pg: 0.18 },
  'onion': { cal: 40, unit: 'piece', pg: 0.4 },
  'cabbage': { cal: 22, unit: 'bowl', pg: 0.25 },
  'beans': { cal: 35, unit: 'bowl', pg: 0.31 },
  'peas': { cal: 80, unit: 'bowl', pg: 0.81 },
  'cauliflower': { cal: 25, unit: 'bowl', pg: 0.25 },
  'beetroot': { cal: 43, unit: 'piece', pg: 0.43 },
  // ---- DAIRY & EGGS ----
  'milk': { cal: 150, unit: 'glass', pg: 0.6 },
  'yogurt': { cal: 60, unit: 'bowl', pg: 0.6 },
  'paneer': { cal: 265, unit: 'bowl', pg: 2.65 },
  'cheese': { cal: 110, unit: 'slice', pg: 4.0 },
  'cream': { cal: 50, unit: 'tbsp', pg: 3.4 },
  'butter': { cal: 100, unit: 'tbsp', pg: 7.2 },
  'ghee': { cal: 120, unit: 'tbsp', pg: 9.0 },
  'egg': { cal: 78, unit: 'piece', pg: 1.55 },
  'boiled egg': { cal: 78, unit: 'piece', pg: 1.55 },
  'fried egg': { cal: 92, unit: 'piece', pg: 1.8 },
  'omelette': { cal: 154, unit: 'piece', pg: 1.5 },
  'scrambled egg': { cal: 147, unit: 'plate', pg: 1.5 },
  'egg bhurji': { cal: 180, unit: 'plate', pg: 1.6 },
  // ---- DRINKS ----
  'tea': { cal: 30, unit: 'cup', pg: 0.15 },
  'chai': { cal: 30, unit: 'cup', pg: 0.15 },
  'masala chai': { cal: 40, unit: 'cup', pg: 0.2 },
  'coffee': { cal: 5, unit: 'cup', pg: 0.02 },
  'black coffee': { cal: 2, unit: 'cup', pg: 0.01 },
  'cappuccino': { cal: 120, unit: 'cup', pg: 0.5 },
  'latte': { cal: 150, unit: 'cup', pg: 0.6 },
  'green tea': { cal: 2, unit: 'cup', pg: 0.01 },
  'buttermilk': { cal: 40, unit: 'glass', pg: 0.17 },
  'chaas': { cal: 40, unit: 'glass', pg: 0.17 },
  'lassi': { cal: 160, unit: 'glass', pg: 0.67 },
  'mango lassi': { cal: 200, unit: 'glass', pg: 0.8 },
  'juice': { cal: 110, unit: 'glass', pg: 0.45 },
  'orange juice': { cal: 112, unit: 'glass', pg: 0.45 },
  'apple juice': { cal: 114, unit: 'glass', pg: 0.46 },
  'mango juice': { cal: 130, unit: 'glass', pg: 0.55 },
  'sugarcane juice': { cal: 180, unit: 'glass', pg: 0.75 },
  'nimbu pani': { cal: 50, unit: 'glass', pg: 0.2 },
  'lemonade': { cal: 80, unit: 'glass', pg: 0.35 },
  'coconut water': { cal: 45, unit: 'glass', pg: 0.19 },
  'smoothie': { cal: 200, unit: 'glass', pg: 0.8 },
  'milkshake': { cal: 300, unit: 'glass', pg: 1.2 },
  'badam milk': { cal: 200, unit: 'glass', pg: 0.8 },
  'soda': { cal: 140, unit: 'glass', pg: 0.4 },
  'cola': { cal: 140, unit: 'glass', pg: 0.4 },
  'beer': { cal: 150, unit: 'glass', pg: 0.43 },
  // ---- BREAKFAST ----
  'oatmeal': { cal: 160, unit: 'bowl', pg: 0.7 },
  'oats': { cal: 160, unit: 'bowl', pg: 0.7 },
  'cereal': { cal: 200, unit: 'bowl', pg: 3.8 },
  'cornflakes': { cal: 180, unit: 'bowl', pg: 3.6 },
  'muesli': { cal: 220, unit: 'bowl', pg: 3.4 },
  'granola': { cal: 250, unit: 'bowl', pg: 4.7 },
  'poha': { cal: 180, unit: 'bowl', pg: 1.1 },
  'bread': { cal: 80, unit: 'slice', pg: 2.7 },
  'brown bread': { cal: 70, unit: 'slice', pg: 2.5 },
  'toast': { cal: 80, unit: 'piece', pg: 2.7 },
  'pancake': { cal: 150, unit: 'piece', pg: 2.0 },
  'waffle': { cal: 200, unit: 'piece', pg: 2.5 },
  // ---- SWEETS & DESSERTS ----
  'gulab jamun': { cal: 150, unit: 'piece', pg: 3.5 },
  'rasgulla': { cal: 120, unit: 'piece', pg: 1.9 },
  'rasmalai': { cal: 180, unit: 'piece', pg: 2.5 },
  'jalebi': { cal: 150, unit: 'piece', pg: 3.5 },
  'laddu': { cal: 180, unit: 'piece', pg: 4.0 },
  'ladoo': { cal: 180, unit: 'piece', pg: 4.0 },
  'mysore pak': { cal: 200, unit: 'piece', pg: 4.5 },
  'barfi': { cal: 160, unit: 'piece', pg: 3.5 },
  'kaju katli': { cal: 150, unit: 'piece', pg: 4.0 },
  'peda': { cal: 100, unit: 'piece', pg: 3.8 },
  'halwa': { cal: 250, unit: 'bowl', pg: 2.5 },
  'gajar halwa': { cal: 250, unit: 'bowl', pg: 2.5 },
  'ice cream': { cal: 200, unit: 'cup', pg: 2.0 },
  'kulfi': { cal: 150, unit: 'piece', pg: 2.0 },
  'chocolate': { cal: 220, unit: 'piece', pg: 5.4 },
  'cake': { cal: 350, unit: 'slice', pg: 3.5 },
  'pastry': { cal: 300, unit: 'piece', pg: 3.5 },
  'brownie': { cal: 250, unit: 'piece', pg: 4.0 },
  'cookie': { cal: 80, unit: 'piece', pg: 4.5 },
  'biscuit': { cal: 40, unit: 'piece', pg: 4.5 },
  'donut': { cal: 250, unit: 'piece', pg: 3.5 },
  'kheer': { cal: 200, unit: 'bowl', pg: 1.2 },
  'payasam': { cal: 220, unit: 'bowl', pg: 1.3 },
  // ---- NUTS & DRY FRUITS ----
  'nuts': { cal: 170, unit: 'bowl', pg: 6.0 },
  'almonds': { cal: 164, unit: 'bowl', pg: 5.8 },
  'cashews': { cal: 160, unit: 'bowl', pg: 5.5 },
  'peanuts': { cal: 170, unit: 'bowl', pg: 5.7 },
  'walnuts': { cal: 190, unit: 'bowl', pg: 6.5 },
  'pistachios': { cal: 160, unit: 'bowl', pg: 5.6 },
  'raisins': { cal: 130, unit: 'bowl', pg: 3.0 },
  'dry fruits': { cal: 180, unit: 'bowl', pg: 5.5 },
  // ---- CONDIMENTS ----
  'honey': { cal: 64, unit: 'tbsp', pg: 3.0 },
  'sugar': { cal: 50, unit: 'tbsp', pg: 4.0 },
  'jam': { cal: 50, unit: 'tbsp', pg: 2.5 },
  'ketchup': { cal: 20, unit: 'tbsp', pg: 1.0 },
  'mayonnaise': { cal: 100, unit: 'tbsp', pg: 7.0 },
  'papad': { cal: 50, unit: 'piece', pg: 3.5 },
  // ---- MEAT & PROTEIN ----
  'chicken': { cal: 250, unit: 'piece', pg: 2.4 },
  'grilled chicken': { cal: 200, unit: 'piece', pg: 1.7 },
  'chicken breast': { cal: 165, unit: 'piece', pg: 1.65 },
  'fish': { cal: 200, unit: 'piece', pg: 1.5 },
  'fish fry': { cal: 250, unit: 'piece', pg: 2.2 },
  'prawns': { cal: 100, unit: 'plate', pg: 1.0 },
  'mutton': { cal: 300, unit: 'piece', pg: 2.5 },
  'kebab': { cal: 150, unit: 'piece', pg: 2.0 },
  'seekh kebab': { cal: 150, unit: 'piece', pg: 2.0 },
};

// Aliases for common misspellings and variations
const ALIASES = {
  'idly': 'idli', 'poori': 'puri', 'biriyani': 'biryani', 'briyani': 'biryani',
  'sanwidge': 'sandwich', 'sandwitch': 'sandwich', 'sandwhich': 'sandwich',
  'chappati': 'chapati', 'chappathi': 'chapati', 'chapathi': 'chapati',
  'dosai': 'dosa', 'thosai': 'dosa',
  'vadai': 'vada', 'bajji': 'bhaji',
  'panneer': 'paneer', 'panir': 'paneer',
  'chhole': 'chole', 'choley': 'chole',
  'french fry': 'fries', 'fry': 'fries',
  'chip': 'chips', 'potato chip': 'chips',
  'biscuits': 'biscuit', 'cookies': 'cookie',
  'eggs': 'egg', 'rotti': 'roti',
  'shawrma': 'shawarma', 'shavrma': 'shawarma', 'shawrama': 'shawarma', 'shaurma': 'shawarma',
  'buger': 'burger', 'berger': 'burger',
  'icecream': 'ice cream', 'ice-cream': 'ice cream',
  'coke': 'cola', 'pepsi': 'cola', 'sprite': 'soda', 'fanta': 'soda',
  'doughnut': 'donut', 'ladoo': 'laddu',
  'ras malai': 'rasmalai', 'ros malai': 'rasmalai',
  'date': 'dates', 'olive': 'olives',
  'almond': 'almonds', 'cashew': 'cashews', 'peanut': 'peanuts', 'walnut': 'walnuts',
  'strawberry': 'strawberries', 'cherry': 'cherries',
  'grape': 'grapes',
  'chicken tandoori': 'tandoori chicken',
};

function findFood(query) {
  const q = query.toLowerCase().trim();
  // 1. Exact match
  if (CALORIE_DB[q]) return CALORIE_DB[q];
  // 2. Check aliases
  if (ALIASES[q] && CALORIE_DB[ALIASES[q]]) return CALORIE_DB[ALIASES[q]];
  // 3. Strip trailing 's' for plurals
  const singular = q.endsWith('s') && q.length > 3 ? q.slice(0, -1) : q;
  if (singular !== q && CALORIE_DB[singular]) return CALORIE_DB[singular];
  // 4. Partial match: DB key contains query or query contains DB key
  const keys = Object.keys(CALORIE_DB);
  const partial = keys.find(k => k.includes(q) || q.includes(k));
  if (partial) return CALORIE_DB[partial];
  // 5. Alias partial match
  const aliasKeys = Object.keys(ALIASES);
  const aliasMatch = aliasKeys.find(a => a.includes(q) || q.includes(a));
  if (aliasMatch && CALORIE_DB[ALIASES[aliasMatch]]) return CALORIE_DB[ALIASES[aliasMatch]];
  // 6. Word-level match
  const words = q.split(/[\s,]+/);
  for (const w of words) {
    if (w.length >= 3) {
      if (CALORIE_DB[w]) return CALORIE_DB[w];
      if (ALIASES[w] && CALORIE_DB[ALIASES[w]]) return CALORIE_DB[ALIASES[w]];
    }
  }
  return null;
}

app.get('/api/diet/calories', (req, res) => {
  const { food } = req.query;
  if (!food) return res.status(400).json({ error: 'food parameter required' });
  const match = findFood(food);
  if (!match) return res.json({ found: false, food: food.toLowerCase().trim(), error: 'Food not found' });
  res.json({
    found: true, food: food.toLowerCase().trim(),
    caloriesPerServing: match.cal, defaultUnit: match.unit,
    caloriesPerGram: match.pg || null,
    supportedUnits: ['piece','plate','bowl','cup','glass','slice','grams','tbsp'],
  });
});

// ============================================
// AI-Powered Calorie Analysis (Gemini)
// ============================================
const aiCalorieCache = new Map(); // { "food|unit": { caloriesPerUnit, timestamp } }
const AI_CACHE_TTL = 60 * 60 * 1000; // 1 hour

app.post('/api/diet/analyze', async (req, res) => {
  const { food, quantity, unit } = req.body;
  if (!food) return res.status(400).json({ error: 'food parameter required' });

  const qty = parseFloat(quantity) || 1;
  const u = (unit || 'piece').toLowerCase();
  const cacheKey = `${food.toLowerCase().trim()}|${u}`;

  // 1. Check AI cache first
  const cached = aiCalorieCache.get(cacheKey);
  if (cached && (Date.now() - cached.timestamp) < AI_CACHE_TTL) {
    return res.json({
      found: true,
      food: food.trim(),
      caloriesPerUnit: cached.caloriesPerUnit,
      unit: u,
      quantity: qty,
      totalCalories: Math.round(cached.caloriesPerUnit * qty),
      source: 'ai-cache',
    });
  }

  // 2. Check static DB as fast fallback
  const dbMatch = findFood(food);
  if (dbMatch) {
    let calPerUnit = dbMatch.cal;
    if (u === 'grams' && dbMatch.pg) {
      calPerUnit = dbMatch.pg; // calories per gram
    }
    // Cache it
    aiCalorieCache.set(cacheKey, { caloriesPerUnit: calPerUnit, timestamp: Date.now() });
    return res.json({
      found: true,
      food: food.trim(),
      caloriesPerUnit: calPerUnit,
      unit: u,
      quantity: qty,
      totalCalories: Math.round(calPerUnit * qty),
      source: 'database',
    });
  }

  // 3. Use Gemini AI for unknown foods
  if (!genAI) {
    return res.json({
      found: false,
      food: food.trim(),
      error: 'AI not configured and food not in database',
    });
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
    const prompt = `You are a nutrition expert. Tell me the calorie count for "${food}" per 1 ${u}.
Reply with ONLY a single number (the calorie value). No text, no units, no explanation. Just the number.
For example, if asked about "Rice per 1 plate", reply: 200
If asked about "Apple per 1 piece", reply: 95
Now tell me: "${food}" per 1 ${u}`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text().trim();

    // Parse the numeric value from AI response
    const numMatch = responseText.match(/(\d+\.?\d*)/);
    if (!numMatch) {
      throw new Error('AI did not return a valid number');
    }

    const caloriesPerUnit = Math.round(parseFloat(numMatch[1]));
    if (caloriesPerUnit <= 0 || caloriesPerUnit > 10000) {
      throw new Error('Calorie value out of reasonable range');
    }

    // Cache the AI result
    aiCalorieCache.set(cacheKey, { caloriesPerUnit, timestamp: Date.now() });

    return res.json({
      found: true,
      food: food.trim(),
      caloriesPerUnit,
      unit: u,
      quantity: qty,
      totalCalories: Math.round(caloriesPerUnit * qty),
      source: 'ai',
    });
  } catch (e) {
    console.error('AI calorie analysis failed:', e.message);
    return res.json({
      found: false,
      food: food.trim(),
      error: 'Could not calculate calories',
    });
  }
});

app.post('/api/diet/calories-batch', (req, res) => {
  const { foods } = req.body;
  if (!foods || !Array.isArray(foods)) return res.status(400).json({ error: 'foods array required' });
  const results = {};
  foods.forEach(food => {
    const match = findFood(food);
    results[food] = match
      ? { found: true, caloriesPerServing: match.cal, defaultUnit: match.unit, caloriesPerGram: match.pg || null }
      : { found: false };
  });
  res.json({ results });
});

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Smart PA Server running on port ${PORT}`));


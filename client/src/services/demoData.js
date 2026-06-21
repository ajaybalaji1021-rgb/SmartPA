// Demo data for Smart PA — works without backend/database
const today = new Date();
const fmt = (d) => d.toISOString().split('T')[0];
const daysAgo = (n) => { const d = new Date(today); d.setDate(d.getDate() - n); return fmt(d); };
const daysFromNow = (n) => { const d = new Date(today); d.setDate(d.getDate() + n); return fmt(d); };

export const demoUser = {
  id: 'demo-user-001',
  email: 'demo@smartpa.app',
  name: 'Alex Johnson',
  avatar: null,
  theme: 'dark',
  wallpaper: 'default'
};

export const demoTransactions = [
  { id: 1, date: daysAgo(0), type: 'expense', amount: 450, category: 'Food & Dining', description: 'Swiggy order', merchant: 'Swiggy', paymentMethod: 'UPI' },
  { id: 2, date: daysAgo(0), type: 'expense', amount: 120, category: 'Transport', description: 'Uber ride', merchant: 'Uber', paymentMethod: 'UPI' },
  { id: 3, date: daysAgo(1), type: 'income', amount: 45000, category: 'Income', description: 'Monthly salary', merchant: 'Employer', paymentMethod: 'Bank Transfer' },
  { id: 4, date: daysAgo(1), type: 'expense', amount: 2500, category: 'Shopping', description: 'Amazon purchase', merchant: 'Amazon', paymentMethod: 'Credit Card' },
  { id: 5, date: daysAgo(2), type: 'expense', amount: 1500, category: 'Bills & Utilities', description: 'Electricity bill', merchant: 'EB', paymentMethod: 'Net Banking' },
  { id: 6, date: daysAgo(3), type: 'expense', amount: 600, category: 'Entertainment', description: 'Netflix subscription', merchant: 'Netflix', paymentMethod: 'Credit Card' },
  { id: 7, date: daysAgo(3), type: 'expense', amount: 350, category: 'Food & Dining', description: 'Zomato order', merchant: 'Zomato', paymentMethod: 'UPI' },
  { id: 8, date: daysAgo(4), type: 'expense', amount: 800, category: 'Healthcare', description: 'Pharmacy medicines', merchant: 'Apollo', paymentMethod: 'UPI' },
  { id: 9, date: daysAgo(5), type: 'income', amount: 15000, category: 'Income', description: 'Freelance project payment', merchant: 'Client', paymentMethod: 'Bank Transfer' },
  { id: 10, date: daysAgo(6), type: 'expense', amount: 5000, category: 'Education', description: 'Udemy courses', merchant: 'Udemy', paymentMethod: 'Credit Card' },
  { id: 11, date: daysAgo(7), type: 'expense', amount: 200, category: 'Transport', description: 'Metro card recharge', merchant: 'Metro', paymentMethod: 'UPI' },
  { id: 12, date: daysAgo(8), type: 'expense', amount: 1200, category: 'Food & Dining', description: 'Restaurant dinner', merchant: 'Restaurant', paymentMethod: 'Credit Card' },
  { id: 13, date: daysAgo(10), type: 'expense', amount: 3000, category: 'Shopping', description: 'Clothes purchase', merchant: 'Myntra', paymentMethod: 'UPI' },
  { id: 14, date: daysAgo(12), type: 'income', amount: 5000, category: 'Income', description: 'Cashback rewards', merchant: 'Bank', paymentMethod: 'Bank Transfer' },
  { id: 15, date: daysAgo(15), type: 'expense', amount: 15000, category: 'Bills & Utilities', description: 'Rent payment', merchant: 'Landlord', paymentMethod: 'Bank Transfer' },
];

export const demoBudgets = {
  monthly: {
    total: 40000,
    spent: 30720,
    period: 'monthly',
    month: today.getMonth() + 1,
    year: today.getFullYear(),
    categories: [
      { name: 'Food & Dining', budget: 8000, spent: 2600 },
      { name: 'Transport', budget: 3000, spent: 1320 },
      { name: 'Shopping', budget: 5000, spent: 5500 },
      { name: 'Entertainment', budget: 2000, spent: 600 },
      { name: 'Bills & Utilities', budget: 18000, spent: 16500 },
      { name: 'Healthcare', budget: 2000, spent: 800 },
      { name: 'Education', budget: 5000, spent: 5000 },
    ]
  },
  weekly: {
    total: 10000,
    spent: 5920,
    period: 'weekly',
    categories: [
      { name: 'Food & Dining', budget: 2000, spent: 920 },
      { name: 'Transport', budget: 1000, spent: 320 },
      { name: 'Shopping', budget: 2000, spent: 2500 },
      { name: 'Entertainment', budget: 500, spent: 0 },
      { name: 'Others', budget: 4500, spent: 2180 },
    ]
  }
};

export const demoBills = [
  { id: 1, name: 'Electricity Bill', amount: 1500, dueDate: daysFromNow(3), alarmTime: '09:00', recurring: 'monthly', paid: false, autoBudget: true },
  { id: 2, name: 'Internet Bill', amount: 999, dueDate: daysFromNow(5), alarmTime: '10:00', recurring: 'monthly', paid: false, autoBudget: true },
  { id: 3, name: 'Rent', amount: 15000, dueDate: daysFromNow(1), alarmTime: '08:00', recurring: 'monthly', paid: false, autoBudget: true },
  { id: 4, name: 'Netflix Subscription', amount: 649, dueDate: daysFromNow(10), alarmTime: '12:00', recurring: 'monthly', paid: false, autoBudget: false },
  { id: 5, name: 'Mobile Recharge', amount: 599, dueDate: daysFromNow(15), alarmTime: '11:00', recurring: 'monthly', paid: true, autoBudget: false },
  { id: 6, name: 'Gym Membership', amount: 2000, dueDate: daysFromNow(20), alarmTime: '07:00', recurring: 'monthly', paid: false, autoBudget: true },
];

export const demoGoals = [
  { id: 1, name: 'Buy Wireless Headphones', targetAmount: 5000, currentAmount: 3200, deadline: daysFromNow(30), type: 'short', aiPlan: 'Save ₹900/week from dining out budget.' },
  { id: 2, name: 'Buy a Laptop', targetAmount: 80000, currentAmount: 25000, deadline: daysFromNow(365), type: 'mid', aiPlan: 'Save ₹5,000/month from salary. Reduce entertainment by 30%.' },
  { id: 3, name: 'Buy a Bike', targetAmount: 150000, currentAmount: 40000, deadline: daysFromNow(1095), type: 'long', aiPlan: 'Save ₹3,500/month. Consider a recurring deposit for better returns.' },
  { id: 4, name: 'Emergency Fund', targetAmount: 100000, currentAmount: 60000, deadline: daysFromNow(180), type: 'mid', aiPlan: 'Save ₹7,000/month. Already 60% complete — on track!' },
];

export const demoTasks = [
  { id: 1, title: 'Track today\'s expenses', completed: false, date: fmt(today), timerMinutes: 0 },
  { id: 2, title: 'Avoid unnecessary spending', completed: false, date: fmt(today), timerMinutes: 0 },
  { id: 3, title: 'Exercise for 30 minutes', completed: true, date: fmt(today), timerMinutes: 30 },
  { id: 4, title: 'Read for 20 minutes', completed: false, date: fmt(today), timerMinutes: 20 },
  { id: 5, title: 'Review monthly budget', completed: false, date: fmt(today), timerMinutes: 15 },
  { id: 6, title: 'Drink 8 glasses of water', completed: false, date: fmt(today), timerMinutes: 0 },
];

export const demoSchedule = {
  wakeTime: '06:00',
  activities: [
    { time: '06:00', activity: 'Wake up & Morning routine', duration: 30 },
    { time: '06:30', activity: 'Exercise / Workout', duration: 45 },
    { time: '07:15', activity: 'Breakfast', duration: 30 },
    { time: '07:45', activity: 'Get ready for work', duration: 30 },
    { time: '08:15', activity: 'Commute', duration: 30 },
    { time: '08:45', activity: 'Work — Morning session', duration: 210 },
    { time: '12:15', activity: 'Lunch break', duration: 60 },
    { time: '13:15', activity: 'Work — Afternoon session', duration: 240 },
    { time: '17:15', activity: 'Commute home', duration: 30 },
    { time: '17:45', activity: 'Snack & Rest', duration: 30 },
    { time: '18:15', activity: 'Personal study / Side projects', duration: 90 },
    { time: '19:45', activity: 'Dinner', duration: 30 },
    { time: '20:15', activity: 'Family / Leisure time', duration: 60 },
    { time: '21:15', activity: 'Reading / Skill development', duration: 45 },
    { time: '22:00', activity: 'Wind down & Sleep', duration: 30 },
  ]
};

export const demoHealthLogs = {
  date: fmt(today),
  meals: [
    { type: 'Breakfast', items: 'Oatmeal with fruits, Green tea', calories: 350, time: '07:30' },
    { type: 'Lunch', items: 'Rice, Dal, Vegetables, Curd', calories: 600, time: '12:30' },
    { type: 'Snack', items: 'Nuts and banana', calories: 200, time: '16:00' },
    { type: 'Dinner', items: 'Chapati, Paneer curry, Salad', calories: 500, time: '20:00' },
  ],
  waterGlasses: 5,
  waterGoal: 8,
  calorieGoal: 2000,
  notes: 'Feeling energetic today!'
};

export const demoInsights = [
  { icon: '📊', title: 'Spending Pattern', text: 'Your food spending is 33% of total expenses. Consider cooking at home more often to save ₹3,000/month.' },
  { icon: '⚠️', title: 'Budget Alert', text: 'Shopping budget exceeded by ₹500 this month. Try to limit impulse purchases.' },
  { icon: '🎯', title: 'Goal Progress', text: 'Great progress on your headphones goal! You\'re 64% there with 30 days remaining.' },
  { icon: '💡', title: 'Savings Tip', text: 'Setting up automatic transfers to savings on payday can boost your savings rate by 20%.' },
];

export const demoChartData = {
  monthlyTrend: [
    { month: 'Aug', income: 55000, expenses: 38000 },
    { month: 'Sep', income: 52000, expenses: 35000 },
    { month: 'Oct', income: 60000, expenses: 42000 },
    { month: 'Nov', income: 58000, expenses: 36000 },
    { month: 'Dec', income: 62000, expenses: 40000 },
    { month: 'Jan', income: 65000, expenses: 30720 },
  ],
  categoryBreakdown: [
    { name: 'Food & Dining', value: 2600, color: '#FF6384' },
    { name: 'Transport', value: 1320, color: '#36A2EB' },
    { name: 'Shopping', value: 5500, color: '#FFCE56' },
    { name: 'Entertainment', value: 600, color: '#4BC0C0' },
    { name: 'Bills', value: 16500, color: '#9966FF' },
    { name: 'Healthcare', value: 800, color: '#FF9F40' },
    { name: 'Education', value: 5000, color: '#00E676' },
  ],
  weeklySpending: [
    { day: 'Mon', amount: 1200 },
    { day: 'Tue', amount: 800 },
    { day: 'Wed', amount: 2500 },
    { day: 'Thu', amount: 450 },
    { day: 'Fri', amount: 1800 },
    { day: 'Sat', amount: 3200 },
    { day: 'Sun', amount: 650 },
  ]
};

export const healthTips = [
  { type: 'physical', tip: '🏃 Take a 10-minute walk after meals to aid digestion and maintain blood sugar levels.' },
  { type: 'physical', tip: '💪 Aim for at least 30 minutes of moderate exercise daily. Even a brisk walk counts!' },
  { type: 'mental', tip: '🧘 Practice 5 minutes of deep breathing when feeling stressed. Try the 4-7-8 technique.' },
  { type: 'mental', tip: '📵 Take a 30-minute digital detox before bedtime for better sleep quality.' },
  { type: 'diet', tip: '🥗 Include at least 5 servings of fruits and vegetables daily for essential nutrients.' },
  { type: 'diet', tip: '🥤 Start your day with a glass of warm lemon water to boost metabolism.' },
  { type: 'physical', tip: '🛌 Aim for 7-8 hours of quality sleep. Maintain a consistent sleep schedule.' },
  { type: 'mental', tip: '📝 Write 3 things you\'re grateful for each night. Gratitude journaling reduces anxiety.' },
];

export const appGuide = [
  { title: 'Dashboard', icon: '📊', description: 'Your financial overview — see income, expenses, balance, budget status, upcoming bills, and AI insights at a glance.' },
  { title: 'Transactions', icon: '💳', description: 'Record and track all income and expenses. Import bank statements (CSV), detect bank notifications, and export reports.' },
  { title: 'Budget', icon: '📋', description: 'Create weekly or monthly budgets by category. Get alerts when spending exceeds limits.' },
  { title: 'Bills', icon: '🔔', description: 'Track recurring bills with due date reminders and alarms. Optionally auto-record bills to your budget.' },
  { title: 'Goals', icon: '🎯', description: 'Set financial goals (short/mid/long term), manage daily tasks with timers, and plan your daily schedule.' },
  { title: 'Reports', icon: '📈', description: 'View detailed analytics with charts and graphs. Export reports as PDF or Excel.' },
  { title: 'Healthy Diet', icon: '🥗', description: 'Log meals, track calories, monitor water intake with reminders, and get AI health tips.' },
  { title: 'AI Assistant', icon: '🤖', description: 'Chat with the AI for financial advice, budget planning, health tips, and app guidance.' },
  { title: 'Profile', icon: '👤', description: 'Manage your profile, change themes, set wallpapers, and view report history.' },
];

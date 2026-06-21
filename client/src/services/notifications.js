// Notification & Alarm Service for Smart PA

export const requestNotificationPermission = async () => {
  if (!('Notification' in window)) {
    console.warn('Notifications not supported');
    return false;
  }
  const permission = await Notification.requestPermission();
  return permission === 'granted';
};

export const sendNotification = (title, body, options = {}) => {
  if (Notification.permission === 'granted') {
    const notification = new Notification(title, {
      body,
      icon: '/vite.svg',
      badge: '/vite.svg',
      ...options
    });
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
    return notification;
  }
};

// Parse bank SMS/notification text
export const parseBankNotification = (text) => {
  if (!text) return null;
  const lower = text.toLowerCase();

  // Check if it's a bank transaction
  const keywords = ['debited', 'credited', 'upi', 'transaction', 'payment', 'withdrawn', 'deposited', 'transferred'];
  const isTransaction = keywords.some(k => lower.includes(k));
  if (!isTransaction) return null;

  // Extract amount
  const amountMatch = text.match(/(?:rs\.?|inr|₹)\s*([\d,]+\.?\d*)/i) || text.match(/([\d,]+\.?\d*)\s*(?:rs|inr|₹)/i);
  const amount = amountMatch ? parseFloat(amountMatch[1].replace(/,/g, '')) : 0;

  // Determine type
  const isCredit = lower.includes('credited') || lower.includes('received') || lower.includes('deposited');
  const type = isCredit ? 'income' : 'expense';

  // Extract merchant  
  const merchantMatch = text.match(/(?:to|from|at|via)\s+([A-Za-z0-9\s]+?)(?:\.|,|$)/i);
  const merchant = merchantMatch ? merchantMatch[1].trim() : 'Unknown';

  // Auto-categorize
  const category = autoDetectCategory(merchant, lower);

  return { amount, type, merchant, category, originalText: text, date: new Date().toISOString().split('T')[0] };
};

const autoDetectCategory = (merchant, text) => {
  const m = (merchant + ' ' + text).toLowerCase();
  if (/swiggy|zomato|food|restaurant|cafe|pizza|burger/i.test(m)) return 'Food & Dining';
  if (/uber|ola|rapido|metro|bus|train|fuel|petrol/i.test(m)) return 'Transport';
  if (/amazon|flipkart|shop|mall|store|purchase/i.test(m)) return 'Shopping';
  if (/netflix|spotify|hotstar|prime|subscription/i.test(m)) return 'Entertainment';
  if (/hospital|medical|pharmacy|doctor|health/i.test(m)) return 'Healthcare';
  if (/electricity|water|gas|internet|wifi|rent|bill/i.test(m)) return 'Bills & Utilities';
  if (/school|college|course|udemy|book/i.test(m)) return 'Education';
  if (/salary|income|freelance|payment received/i.test(m)) return 'Income';
  return 'Other';
};

// Water reminder interval
let waterInterval = null;

export const startWaterReminder = (intervalMinutes = 60) => {
  stopWaterReminder();
  waterInterval = setInterval(() => {
    sendNotification('💧 Water Reminder', 'Time to drink water! Stay hydrated.');
  }, intervalMinutes * 60 * 1000);
};

export const stopWaterReminder = () => {
  if (waterInterval) {
    clearInterval(waterInterval);
    waterInterval = null;
  }
};

// Bill alarm
export const playAlarm = (customAudioBase64 = null) => {
  try {
    if (customAudioBase64) {
      const audio = new Audio(customAudioBase64);
      audio.play().catch(e => console.warn('Audio play failed:', e));
      return;
    }

    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    oscillator.frequency.value = 800;
    oscillator.type = 'sine';
    gainNode.gain.value = 0.3;
    oscillator.start();
    setTimeout(() => { oscillator.stop(); audioCtx.close(); }, 2000);
  } catch (e) {
    console.warn('Audio alarm failed:', e);
  }
};

// Task timer
export const createTaskTimer = (minutes, onComplete) => {
  const ms = minutes * 60 * 1000;
  const timerId = setTimeout(() => {
    sendNotification('⏰ Task Timer', 'Your task timer has ended!');
    onComplete?.();
  }, ms);
  return timerId;
};

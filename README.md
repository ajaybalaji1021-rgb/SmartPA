# Smart PA - AI-Powered Personal Life Assistant

A full-stack AI-powered personal planning and finance management web application.

## 📁 Project Structure

```
Smart PA- 0.1/
├── client/                 ← Frontend (React + Vite)
│   ├── src/
│   │   ├── components/     ← Reusable UI components
│   │   │   ├── Sidebar.jsx
│   │   │   ├── Confetti.jsx
│   │   │   └── ThemeToggle.jsx
│   │   ├── contexts/       ← React context providers
│   │   │   └── AuthContext.jsx
│   │   ├── hooks/          ← Custom React hooks
│   │   │   └── useTheme.js
│   │   ├── pages/          ← Application pages
│   │   │   ├── Login.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Transactions.jsx
│   │   │   ├── Budget.jsx
│   │   │   ├── Bills.jsx
│   │   │   ├── Goals.jsx
│   │   │   ├── Reports.jsx
│   │   │   ├── HealthyDiet.jsx
│   │   │   ├── AIAssistant.jsx
│   │   │   └── Profile.jsx
│   │   ├── services/       ← Business logic & API services
│   │   │   ├── supabase.js
│   │   │   ├── notifications.js
│   │   │   ├── exportService.js
│   │   │   └── demoData.js
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   ├── .env                ← Frontend env vars (VITE_SUPABASE_*)
│   └── .env.example
│
├── server/                 ← Backend (Node.js + Express)
│   ├── index.js            ← API server with Gemini AI
│   ├── vercel.json         ← Vercel deployment config
│   ├── package.json
│   ├── .env                ← Backend env vars (SUPABASE_*, GEMINI_*)
│   └── .env.example
│
├── package.json            ← Root scripts (dev, build, deploy)
├── .gitignore
└── README.md
```

## 🚀 Quick Start

```bash
# Install all dependencies (client + server)
npm run install:all

# Start both client and server together
npm run dev

# Or start them separately:
npm run start:client    # Frontend at http://localhost:5173
npm run start:server    # Backend at http://localhost:5000
```

Open http://localhost:5173 and click **"Try Demo Mode"** to explore.

## 🔧 Environment Variables

### Frontend (`client/.env`)
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### Backend (`server/.env`)
```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your-service-role-key
GEMINI_API_KEY=your-gemini-api-key
PORT=5000
```

## 📦 Deployment

```bash
# Deploy frontend to Netlify
npm run deploy:frontend

# Deploy backend to Vercel
npm run deploy:backend
```

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React + Vite + Recharts |
| Backend | Node.js + Express.js |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth (Google OAuth) |
| AI | Google Gemini API |
| Deploy | Netlify (frontend) + Vercel (backend) |

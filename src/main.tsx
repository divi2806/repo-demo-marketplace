import './buffer-polyfill';
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { Toaster } from 'sonner'
import { initializeLeaderboardService } from './services/leaderboardService.ts'

// Initialize services
initializeLeaderboardService();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Toaster richColors position="top-center" />
    <App />
  </React.StrictMode>,
)

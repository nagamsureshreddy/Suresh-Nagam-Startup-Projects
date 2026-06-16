import React from 'react';
import ReactDOM from 'react-dom/client';
import axios from 'axios';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { OwnerOrderAlertsProvider } from './context/OwnerOrderAlertsContext.jsx';

import './styles.css';

/**
 * In dev, leave baseURL empty so requests go to the Vite dev server (localhost:3000) and
 * /api is proxied to Express — avoids direct browser → 127.0.0.1:5000 issues on some Windows setups.
 * For a hosted API, set VITE_API_URL (e.g. https://api.example.com).
 */
const apiBase = import.meta.env.VITE_API_URL?.trim().replace(/\/$/, '') || '';
if (apiBase) {
  axios.defaults.baseURL = apiBase;
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <OwnerOrderAlertsProvider>
          <App />
        </OwnerOrderAlertsProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);

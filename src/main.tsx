import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { preloadCriticalImages } from './lib/images';
import './index.css';

// Immediately start decoding critical hero images and clear outdated browser caches once
preloadCriticalImages();

const CACHE_VERSION_KEY = 'mboko_asset_cache_version';
const CURRENT_CACHE_VERSION = 'v4-supabase-push';
if (typeof window !== 'undefined') {
  try {
    if (localStorage.getItem(CACHE_VERSION_KEY) !== CURRENT_CACHE_VERSION) {
      localStorage.setItem(CACHE_VERSION_KEY, CURRENT_CACHE_VERSION);
      if ('caches' in window) {
        caches.keys().then((keys) => {
          keys.forEach((key) => {
            if (!key.includes('v4')) {
              caches.delete(key).catch(() => {});
            }
          });
        }).catch(() => {});
      }
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations().then((regs) => {
          regs.forEach((reg) => reg.update().catch(() => {}));
        }).catch(() => {});
      }
    }
  } catch {
    // Ignore restricted storage contexts
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>
);



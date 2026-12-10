import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { SessionProvider } from 'next-auth/react';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <SessionProvider basePath="/api/auth">
      <App />
    </SessionProvider>
  </StrictMode>
);
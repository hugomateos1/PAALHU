// Entry point of the React app: the router, who is logged in, the set menu, then the pages.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './auth/AuthContext.jsx';
import { SetMenuProvider } from './SetMenuContext.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <SetMenuProvider>
          <App />
        </SetMenuProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ApiError } from './api/client';
import { refreshSession } from './api/session';
import App from './App';
import '@fontsource-variable/fraunces';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Un 4xx (clip que no existe, sin permiso...) no se arregla reintentando: el error sale ya.
      retry: (failures, error) =>
        !(error instanceof ApiError && error.status < 500) && failures < 3,
    },
  },
});

// Recupera la sesión si el navegador tiene la cookie del refresh token (p. ej. tras recargar).
refreshSession();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);

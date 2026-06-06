import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import App from './App';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

ReactDOM.createRoot(document.getElementById('app')).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
      <Toaster 
        position="top-right"
        toastOptions={{
          className: 'dark:bg-surface-900 dark:text-white border dark:border-surface-800 text-sm font-semibold rounded-xl px-4 py-3 shadow-xl',
          duration: 3500,
        }}
      />
    </QueryClientProvider>
  </React.StrictMode>
);

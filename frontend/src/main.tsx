import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { ErrorBoundary } from '@/pages/FEED/FeedComponents/ErrorBoundary'

const queryCleint = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 min , 

      retry: 1,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
    mutations: {
      retry: 0
    }
  }
})

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={queryCleint}>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
    <Toaster position="top-right" richColors />
  </QueryClientProvider>
)

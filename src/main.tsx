import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { queryClient } from './api/queryClient'
import { App } from './App'
import { AuthProvider } from './auth/AuthProvider'
import './index.css'

/**
 * 앱 진입점. Provider 순서가 의미를 가진다:
 * QueryClient(서버 상태) > Auth(세션 복원) > Router(라우팅 가드가 인증 상태를 읽는다).
 */
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
)

import { Navigate, Outlet } from 'react-router-dom'
import { useAuthState } from './useAuthState'

/** 로그인한 사용자만 통과시키고, 아니면 로그인 화면으로 보낸다. */
export function RequireAuth() {
  // 1) 접근 판정: 로그인했으면 하위 라우트를 보여주고, 아니면 로그인 화면으로 보낸다(뒤로 가기 기록은 남기지 않는다).
  return useAuthState().status === 'authenticated' ? <Outlet /> : <Navigate to="/login" replace />
}

/** 로그인하지 않은 사용자만 통과시키고, 이미 로그인했으면 홈으로 보낸다. */
export function GuestOnly() {
  // 1) 접근 판정: 이미 로그인했으면 홈으로 보내고, 아니면 로그인·가입 화면을 보여준다.
  return useAuthState().status === 'authenticated' ? <Navigate to="/" replace /> : <Outlet />
}

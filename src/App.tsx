import { Navigate, Route, Routes } from 'react-router-dom'
import { GuestOnly, RequireAuth } from './auth/guards'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { SignupPage } from './pages/SignupPage'

/** 라우트 정의. 비로그인 전용(로그인·가입)과 로그인 필수(홈) 구역을 가드로 나눈다. */
export function App() {
  return (
    <Routes>
      {/* 1) 비로그인 전용: 이미 로그인했으면 홈으로 보낸다. */}
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
      </Route>
      {/* 2) 로그인 필수: 로그인하지 않았으면 로그인 화면으로 보낸다. */}
      <Route element={<RequireAuth />}>
        <Route path="/" element={<HomePage />} />
      </Route>
      {/* 3) 그 밖의 주소: 홈으로 돌려보낸다(뒤로 가기 기록은 남기지 않는다). */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

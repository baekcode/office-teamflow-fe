import { useQueryClient } from '@tanstack/react-query'
import { useEffect, type ReactNode } from 'react'
import { restoreSession } from '../api/session'
import { useAuthState } from './useAuthState'

/**
 * 앱을 열 때 세션을 복원하고, 복원이 끝날 때까지 자식을 그리지 않는다.
 * 복원 전에 그리면 로그인 상태인데도 로그인 화면으로 잠깐 튕기기 때문이다.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  // 1) 상태 구독: 인증 상태와 서버 데이터 캐시를 읽는다.
  const { status } = useAuthState()
  const queryClient = useQueryClient()

  // 2) 세션 복원: 앱을 열 때 한 번 refresh 쿠키로 로그인 상태를 되살린다.
  useEffect(() => {
    void restoreSession()
  }, [])

  // 3) 캐시 정리: 로그아웃되면 이전 사용자의 서버 데이터가 다음 로그인에 보이지 않게 비운다.
  useEffect(() => {
    if (status === 'anonymous') queryClient.removeQueries()
  }, [status, queryClient])

  // 4) 복원 대기: 복원이 끝나기 전에는 자식을 그리지 않는다.
  if (status === 'restoring') {
    return (
      <p role="status" className="p-8 text-center text-gray-500">
        불러오는 중…
      </p>
    )
  }

  // 5) 본 화면: 복원이 끝났으면 자식을 그린다.
  return children
}

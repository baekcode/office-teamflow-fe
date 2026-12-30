import { useMutation, useQuery } from '@tanstack/react-query'
import { logout } from '../api/session'
import { getMe } from '../api/users'
import { useAuthState } from '../auth/useAuthState'
import { errorMessage } from '../components/errorMessage'
import { StompProvider } from '../realtime/StompProvider'
import { ConnectionCheck } from './ConnectionCheck'

/** 로그인 후 첫 화면. 사용자 이름과 로그아웃, 연결 확인을 보여준다. */
export function HomePage() {
  // 1) 데이터·동작 준비: 내 정보 조회(없으면 로그인 응답의 이름을 대신 씀)와 로그아웃 요청을 준비한다.
  //    로그인 상태가 아니면 그리지 않는다(가드가 곧 이동시킨다).
  const auth = useAuthState()
  const me = useQuery({ queryKey: ['me'], queryFn: getMe })
  const signOut = useMutation({ mutationFn: logout })
  if (auth.status !== 'authenticated') return null

  return (
    <main className="mx-auto w-full max-w-2xl space-y-6 p-4 sm:p-8">
      {/* 2) 헤더: 사용자 이름(길면 말줄임)과 로그아웃 버튼 */}
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">TeamFlow</h1>
        <div className="flex min-w-0 items-center gap-3">
          <span className="truncate">{me.data?.name ?? auth.user.name}</span>
          <button
            type="button"
            onClick={() => signOut.mutate()}
            disabled={signOut.isPending}
            className="min-h-11 shrink-0 rounded border border-gray-300 px-3 text-sm hover:bg-gray-100 disabled:opacity-50"
          >
            로그아웃
          </button>
        </div>
      </header>

      {/* 3) 로그아웃 실패 안내: 실패하면 로그인 상태를 유지하고 이유를 보여준다. */}
      {signOut.error && (
        <p role="alert" className="text-sm text-red-600">
          로그아웃하지 못했습니다. {errorMessage(signOut.error)}
        </p>
      )}

      {/* 4) 실시간 연결: 로그인한 화면에서만 STOMP를 연결하고, 로그아웃으로 이 화면이 사라지면 연결도 끊긴다. */}
      <StompProvider>
        <ConnectionCheck />
      </StompProvider>
    </main>
  )
}

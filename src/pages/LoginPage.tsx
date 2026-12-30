import { useMutation } from '@tanstack/react-query'
import { Link, useLocation } from 'react-router-dom'
import { login } from '../api/session'
import { AuthForm, type AuthField } from '../components/AuthForm'

const FIELDS: readonly AuthField<'email' | 'password'>[] = [
  { name: 'email', label: '이메일', type: 'email', autoComplete: 'email' },
  { name: 'password', label: '비밀번호', type: 'password', autoComplete: 'current-password' },
]

/** 로그인 화면. 가입 직후 넘어온 경우 안내 문구를 보여준다. */
export function LoginPage() {
  // 1) 로그인 요청: 성공하면 인증 상태가 바뀌어 가드가 홈으로 보낸다.
  const signIn = useMutation({ mutationFn: login })
  const { state } = useLocation()

  // 2) 가입 직후 여부: 회원가입 화면이 넘긴 이동 상태가 있으면 안내 문구를 보여준다.
  const signedUp = typeof state === 'object' && state !== null && 'signedUp' in state


  // 3) 화면: 공통 폼에 로그인 필드와 가입 화면 링크를 넘긴다.
  return (
    <AuthForm
      title="TeamFlow 로그인"
      submitLabel="로그인"
      fields={FIELDS}
      pending={signIn.isPending}
      error={signIn.error}
      onSubmit={(values) => signIn.mutate(values)}
      notice={signedUp ? '가입되었습니다. 로그인하세요.' : undefined}
    >
      <Link to="/signup" className="inline-flex min-h-11 min-w-11 items-center text-sm text-blue-600 underline">
        계정 만들기
      </Link>
    </AuthForm>
  )
}

import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { signup } from '../api/users'
import { AuthForm, type AuthField } from '../components/AuthForm'

const FIELDS: readonly AuthField<'email' | 'password' | 'name'>[] = [
  { name: 'email', label: '이메일', type: 'email', autoComplete: 'email' },
  { name: 'password', label: '비밀번호', type: 'password', autoComplete: 'new-password' },
  { name: 'name', label: '이름', type: 'text', autoComplete: 'name' },
]

/** 회원가입 화면. 가입에 성공하면 자동 로그인하지 않고 로그인 화면으로 보낸다. */
export function SignupPage() {
  // 1) 가입 요청: 성공해도 자동 로그인하지 않고 로그인 화면으로 보내며, 안내 문구용 상태를 함께 넘긴다.
  const navigate = useNavigate()
  const register = useMutation({
    mutationFn: signup,
    onSuccess: () => navigate('/login', { state: { signedUp: true } }),
  })


  // 2) 화면: 공통 폼에 가입 필드와 로그인 화면 링크를 넘긴다.
  return (
    <AuthForm
      title="TeamFlow 회원가입"
      submitLabel="회원가입"
      fields={FIELDS}
      pending={register.isPending}
      error={register.error}
      onSubmit={(values) => register.mutate(values)}
    >
      <Link to="/login" className="inline-flex min-h-11 min-w-11 items-center text-sm text-blue-600 underline">
        로그인하러 가기
      </Link>
    </AuthForm>
  )
}

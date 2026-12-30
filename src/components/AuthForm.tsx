import { useId, type FormEvent, type ReactNode } from 'react'
import { ApiError } from '../api/http'
import { errorMessage } from './errorMessage'

/** 폼 입력란 하나의 정의 */
export interface AuthField<TName extends string> {
  name: TName
  label: string
  type: 'email' | 'password' | 'text'
  autoComplete: string
}

/** `AuthForm`의 속성 */
interface AuthFormProps<TName extends string> {
  title: string
  submitLabel: string
  fields: readonly AuthField<TName>[]
  /** 제출 중이면 true. 중복 제출을 막는다. */
  pending: boolean
  error: Error | null
  onSubmit: (values: Record<TName, string>) => void
  /** 폼 위에 보여줄 안내 문구 */
  notice?: string
  children?: ReactNode
}

/**
 * 로그인·회원가입이 함께 쓰는 폼. 필드 정의만 바꿔 재사용한다.
 * 모바일은 화면 전체 폭, sm 이상부터 카드 형태로 가운데에 둔다.
 * 서버가 준 `fieldErrors`를 해당 입력란 아래에 보여주고, 접근성 속성으로 입력란과 연결한다.
 */
export function AuthForm<TName extends string>({
  title,
  submitLabel,
  fields,
  pending,
  error,
  onSubmit,
  notice,
  children,
}: AuthFormProps<TName>) {
  // 1) 폼 준비: 입력란·오류 문구를 서로 연결할 고유 id와, 서버가 준 필드별 오류를 준비한다.
  const id = useId()
  const fieldErrors = error instanceof ApiError ? error.fieldErrors : []

  /** 입력값을 모아 `onSubmit`에 넘긴다. 페이지 이동 없이 처리한다. */
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // 1) 기본 동작 차단: 브라우저의 페이지 이동 제출을 막고 직접 처리한다.
    event.preventDefault()

    // 2) 값 수집: 정의된 필드만 문자열로 모아 부모에 넘긴다.
    const data = new FormData(event.currentTarget)
    const values = {} as Record<TName, string>
    for (const { name } of fields) values[name] = String(data.get(name) ?? '')
    onSubmit(values)
  }

  return (
    <main className="mx-auto w-full p-4 sm:max-w-sm sm:pt-16">
      <div className="space-y-4 sm:rounded-lg sm:border sm:border-gray-200 sm:p-6 sm:shadow-sm">
        <h1 className="text-2xl font-semibold">{title}</h1>

        {/* 2) 안내와 오류: 가입 직후 안내 문구와 요청 전체의 오류 메시지를 폼 위에 보여준다. */}
        {notice && (
          <p role="status" className="rounded bg-green-100 p-3 text-sm text-green-800">
            {notice}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {errorMessage(error)}
          </p>
        )}

        {/* 3) 입력 폼: 검증 기준은 서버이므로 브라우저 검증은 끈다. 입력란은 터치 영역 44px 이상,
            글자 16px 이상(iOS가 16px 미만 입력란을 확대하는 것을 막는다)으로 한다. */}
        <form noValidate onSubmit={handleSubmit} className="space-y-3">
          {fields.map(({ name, label, type, autoComplete }) => {
            const messages = fieldErrors.filter((fieldError) => fieldError.field === name)
            const errorId = `${id}-${name}-error`
            return (
              <div key={name} className="space-y-1">
                <label htmlFor={`${id}-${name}`} className="block text-sm">
                  {label}
                </label>
                <input
                  id={`${id}-${name}`}
                  name={name}
                  type={type}
                  autoComplete={autoComplete}
                  aria-invalid={messages.length > 0}
                  aria-describedby={messages.length > 0 ? errorId : undefined}
                  className="min-h-11 w-full rounded border border-gray-300 px-3 py-2 text-base aria-invalid:border-red-500"
                />
                {messages.length > 0 && (
                  <p id={errorId} className="text-sm text-red-600">
                    {messages.map((fieldError) => fieldError.message).join(' ')}
                  </p>
                )}
              </div>
            )
          })}
          <button
            type="submit"
            disabled={pending}
            className="min-h-11 w-full rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {submitLabel}
          </button>
        </form>

        {/* 4) 보조 링크: 로그인↔회원가입 이동 등 페이지가 넘긴 내용 */}
        {children}
      </div>
    </main>
  )
}

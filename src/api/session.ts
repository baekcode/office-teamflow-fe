// access 토큰은 이 모듈의 메모리에만 둔다. localStorage/sessionStorage에 저장하지 않는다.
import type { LoginRequest, TokenResponse, UserResponse } from '../types/api'
import { ApiError, sendRequest } from './http'
import { parseTokenResponse } from './parse'

/**
 * 인증 상태.
 * `restoring`은 앱을 연 직후 refresh로 세션을 복원하는 중이라, 로그인 여부를 아직 모르는 상태다.
 */
export type AuthState =
  | { status: 'restoring' }
  | { status: 'anonymous' }
  | { status: 'authenticated'; accessToken: string; user: UserResponse }

/** 상태 변경을 구독하는 React 훅(`useSyncExternalStore`)과 공유하는 모듈 상태 */
let state: AuthState = { status: 'restoring' }
const listeners = new Set<() => void>()

/** 상태를 바꾸고 구독자에게 알린다. */
function setState(next: AuthState) {
  // 1) 상태 교체와 알림: 값을 바꾼 뒤 구독자(React 훅)에게 알려 화면이 다시 그려지게 한다.
  state = next
  listeners.forEach((listener) => listener())
}

/** 토큰 응답으로 로그인 상태를 만든다. */
function authenticate({ accessToken, user }: TokenResponse) {
  setState({ status: 'authenticated', accessToken, user })
}

/** 현재 인증 상태를 돌려준다. */
export function getAuthState(): AuthState {
  return state
}

/** 인증 상태 변경을 구독하고, 구독 해제 함수를 돌려준다. */
export function subscribeAuthState(listener: () => void) {
  // 1) 구독 등록: 해제 함수를 돌려줘 컴포넌트가 사라질 때 구독이 남지 않게 한다.
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** 현재 access 토큰. 로그인 상태가 아니면 null */
export function getAccessToken(): string | null {
  return state.status === 'authenticated' ? state.accessToken : null
}

// login, refresh, logout은 모두 refresh 쿠키를 바꾼다. 응답 순서가 뒤섞이면
// 로그아웃한 세션이 되살아나거나 폐기된 토큰이 다시 쓰이므로 한 번에 하나씩 보낸다.
/** 앞선 작업이 실패해도 다음 작업은 이어서 실행되도록 항상 성공 상태로 유지하는 직렬화 큐 */
let queue: Promise<unknown> = Promise.resolve()

/** 작업을 큐에 넣어 앞선 작업이 끝난 뒤 실행한다. */
function exclusive<T>(operation: () => Promise<T>): Promise<T> {
  // 1) 직렬 실행: 앞선 작업이 끝난 뒤에 이 작업을 시작한다.
  const result = queue.then(operation)

  // 2) 큐 이어가기: 이 작업이 실패해도 다음 작업은 계속 실행되도록 큐에는 성공으로 남긴다.
  queue = result.catch(() => undefined)
  return result
}

/** 진행 중인 refresh 요청. 있으면 새로 보내지 않고 이것을 공유한다(single-flight). */
let pendingRefresh: Promise<string | null> | null = null

/** refresh 요청을 실제로 보내고 결과를 상태에 반영한다. 세션이 거부되면 null */
async function rotate(): Promise<string | null> {
  // 1) 갱신 요청: refresh 쿠키로 새 access 토큰을 받아 인증 상태에 반영한다.
  try {
    const token = parseTokenResponse(
      await sendRequest({ method: 'POST', path: '/api/auth/refresh' }),
    )
    authenticate(token)
    return token.accessToken
  } catch (error) {
    // 2) 실패 분류: 401/403만 서버가 세션을 거부한 것으로 보고 로그아웃 상태로 만든다.
    //    네트워크 오류나 5xx는 세션이 끝난 것이 아니므로 상태를 바꾸지 않고 던진다.
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
      setState({ status: 'anonymous' })
      return null
    }
    throw error
  }
}

/**
 * single-flight: refresh 토큰은 한 번만 쓸 수 있어서, 동시에 부르면 새 요청을 보내지 않고
 * 진행 중인 하나를 함께 기다린다. 실제 요청은 `exclusive`로 login·logout과 순서를 맞춘다.
 * 새 access 토큰을 돌려주고, 서버가 세션을 거부하면 로그아웃 상태로 만들고 null을 돌려준다.
 */
export function refreshSession(): Promise<string | null> {
  // 1) single-flight: 진행 중인 refresh가 없을 때만 새로 보내고, 끝나면 비워 다음 갱신을 허용한다.
  pendingRefresh ??= exclusive(rotate).finally(() => {
    pendingRefresh = null
  })
  return pendingRefresh
}

/** 진행 중인 갱신이 있으면 끝날 때까지 기다린다. 실패는 갱신을 시작한 쪽이 처리한다. */
export async function waitForRefresh(): Promise<void> {
  // 1) 갱신 대기: 갱신의 성공·실패는 시작한 쪽이 처리하므로 여기서는 끝나기만 기다린다.
  await pendingRefresh?.catch(() => undefined)
}

/** refresh가 503일 때 최대로 다시 시도하는 횟수 */
const MAX_RESTORE_RETRIES = 3
/** `Retry-After`가 없거나 이상할 때 기다리는 초 */
const DEFAULT_RETRY_AFTER_SECONDS = 1
/** `Retry-After`가 커도 기다리는 시간은 이 초로 자른다. */
const MAX_RETRY_AFTER_SECONDS = 5

/**
 * 앱을 열 때 refresh 쿠키로 세션을 되살린다.
 * 서버가 잠금 대기로 503을 주면 쿠키와 토큰은 그대로이므로, `Retry-After`만큼 기다렸다가 다시 시도한다.
 */
export async function restoreSession(): Promise<void> {
  for (let attempt = 0; ; attempt += 1) {
    // 1) 복원 시도: 매번 refreshSession()을 새로 불러 single-flight와 exclusive 큐를 그대로 거친다.
    //    성공하거나 서버가 세션을 거부(null)하면 상태가 이미 정해졌으므로 끝낸다.
    try {
      await refreshSession()
      return
    } catch (error) {
      // 2) 재시도 판정: 503이고 횟수가 남았을 때만 기다렸다 다시 시도한다. 기다리는 동안은 상태를
      //    바꾸지 않아 복원 중(로딩) 화면이 유지된다. 그 밖의 오류(네트워크·다른 5xx)나 횟수 소진은 로그인 화면으로 보낸다.
      if (error instanceof ApiError && error.status === 503 && attempt < MAX_RESTORE_RETRIES) {
        const seconds = Math.min(
          error.retryAfterSeconds ?? DEFAULT_RETRY_AFTER_SECONDS,
          MAX_RETRY_AFTER_SECONDS,
        )
        await new Promise((resolve) => setTimeout(resolve, seconds * 1000))
        continue
      }
      setState({ status: 'anonymous' })
      return
    }
  }
}

/** 로그인하고 access 토큰을 메모리에 둔다. refresh 쿠키는 서버가 설정한다. */
export function login(request: LoginRequest): Promise<void> {
  // 1) 직렬 로그인: refresh·logout과 순서를 맞춘 뒤, 응답을 검증해 access 토큰을 메모리에 둔다.
  return exclusive(async () => {
    authenticate(
      parseTokenResponse(
        await sendRequest({ method: 'POST', path: '/api/auth/login', body: request }),
      ),
    )
  })
}

/** 서버가 쿠키를 지운 뒤에만 로그아웃 상태로 바꾼다. 실패하면 새로고침 때 세션이 남기 때문이다. */
export function logout(): Promise<void> {
  // 1) 직렬 로그아웃: 서버가 쿠키를 지운 뒤에만 상태를 바꾼다. 실패하면 로그인 상태를 유지한다.
  return exclusive(async () => {
    await sendRequest({ method: 'POST', path: '/api/auth/logout' })
    setState({ status: 'anonymous' })
  })
}

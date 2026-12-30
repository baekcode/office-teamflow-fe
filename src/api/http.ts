import { config } from '../config'
import type { FieldError } from '../types/api'
import { isErrorResponse } from './parse'

/** 응답이 없을 때 화면이 무한정 기다리지 않도록 하는 요청 제한 시간 */
const REQUEST_TIMEOUT_MS = 10_000

/** 서버가 오류 응답을 준 경우의 예외. 분기는 메시지가 아니라 `code`로 한다. */
export class ApiError extends Error {
  /** HTTP 상태 코드 */
  readonly status: number
  /** 서버가 정한 오류 코드 (응답 형식을 알 수 없으면 `UNKNOWN`) */
  readonly code: string
  /** 필드별 검증 오류. 없으면 빈 배열 */
  readonly fieldErrors: FieldError[]
  /** `Retry-After` 헤더의 초 값. 헤더가 없거나 숫자가 아니면 null */
  readonly retryAfterSeconds: number | null

  constructor(
    status: number,
    code: string,
    message: string,
    fieldErrors: FieldError[],
    retryAfterSeconds: number | null = null,
  ) {
    // 1) 오류 정보 보관: 분기용 status·code, 필드별 오류, 서버가 알려준 재시도 대기 시간을 그대로 담는다.
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fieldErrors = fieldErrors
    this.retryAfterSeconds = retryAfterSeconds
  }
}

/**
 * `Retry-After` 헤더를 초 단위 숫자로 읽는다. 날짜 형식이거나 이상한 값이면 null.
 * 다른 origin 응답에서는 서버가 노출(Access-Control-Expose-Headers)하지 않으면 헤더가 보이지 않는다.
 */
function parseRetryAfter(header: string | null): number | null {
  // 1) 숫자 판정: 0 이상의 정수 초만 인정한다. 그 밖은 호출한 쪽이 기본값을 쓴다.
  if (header === null || !/^\d+$/.test(header.trim())) return null
  return Number(header.trim())
}

/** `sendRequest`에 넘기는 요청 정보 */
export interface HttpRequest {
  method: 'GET' | 'POST'
  path: string
  body?: object
  /** 있으면 `Authorization: Bearer` 헤더로 보낸다. */
  accessToken?: string
}

/** 요청을 한 번 보낸다. 재시도와 토큰 갱신은 `client.ts`가 맡는다. */
export async function sendRequest({ method, path, body, accessToken }: HttpRequest) {
  // 1) 헤더 구성: 본문이 있으면 JSON, 토큰이 있으면 Bearer를 붙인다.
  const headers = new Headers()
  if (body) headers.set('Content-Type', 'application/json')
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)

  // 2) 전송: 응답이 없으면 제한 시간 뒤 중단한다. credentials include는 다른 origin의 백엔드가
  //    내려준 refresh 쿠키를 주고받기 위해 필요하다.
  const response = await fetch(`${config.apiBaseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'include',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })

  // 3) 응답 해석: 204는 본문 없음, 성공은 본문 반환, 실패는 ApiError로 던진다(형식을 모르면 UNKNOWN).
  if (response.status === 204) return undefined
  const payload: unknown = await response.json().catch(() => undefined)
  if (response.ok) return payload

  const retryAfterSeconds = parseRetryAfter(response.headers.get('Retry-After'))
  if (isErrorResponse(payload)) {
    throw new ApiError(
      response.status,
      payload.code,
      payload.message,
      payload.fieldErrors ?? [],
      retryAfterSeconds,
    )
  }
  throw new ApiError(
    response.status,
    'UNKNOWN',
    `요청에 실패했습니다. (${response.status})`,
    [],
    retryAfterSeconds,
  )
}

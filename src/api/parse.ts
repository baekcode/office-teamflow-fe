// 서버 응답은 여기서 검사한 뒤에만 타입이 붙는다.
import type { ErrorResponse, FieldError, TokenResponse, UserResponse } from '../types/api'

/** 객체인지 확인한다. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/** `UserResponse` 형식인지 확인한다. */
function isUserResponse(value: unknown): value is UserResponse {
  // 1) 필드 검사: id는 숫자, email·name은 문자열이어야 한다.
  return (
    isRecord(value) &&
    typeof value.id === 'number' &&
    typeof value.email === 'string' &&
    typeof value.name === 'string'
  )
}

/** `TokenResponse` 형식인지 확인한다. */
function isTokenResponse(value: unknown): value is TokenResponse {
  // 1) 필드 검사: Bearer 토큰 문자열, 만료 초, 중첩된 사용자 정보까지 확인한다.
  return (
    isRecord(value) &&
    typeof value.accessToken === 'string' &&
    value.tokenType === 'Bearer' &&
    typeof value.expiresIn === 'number' &&
    isUserResponse(value.user)
  )
}

/** `FieldError` 형식인지 확인한다. */
function isFieldError(value: unknown): value is FieldError {
  return isRecord(value) && typeof value.field === 'string' && typeof value.message === 'string'
}

/**
 * 서버 오류 응답(`ErrorResponse`) 형식인지 확인한다. 아니면 호출부가 `UNKNOWN` 오류로 처리한다.
 * 서버가 null 필드(`fieldErrors`)를 생략해도 받아들인다.
 */
export function isErrorResponse(value: unknown): value is ErrorResponse {
  // 1) 형태 확인: 객체가 아니면 서버 오류 응답이 아니다.
  if (!isRecord(value)) return false

  // 2) 필드 검사: code·message는 문자열, fieldErrors는 없거나 FieldError 배열이어야 한다.
  const { code, message, fieldErrors } = value
  return (
    typeof code === 'string' &&
    typeof message === 'string' &&
    (fieldErrors === null ||
      fieldErrors === undefined ||
      (Array.isArray(fieldErrors) && fieldErrors.every(isFieldError)))
  )
}

/** 응답을 `UserResponse`로 검증한다. 계약과 다르면 예외를 던진다. */
export function parseUserResponse(value: unknown): UserResponse {
  // 1) 검증: 계약과 다르면 잘못된 데이터가 화면으로 흘러가지 않게 여기서 멈춘다.
  if (!isUserResponse(value)) throw new Error('UserResponse 형식이 계약과 다릅니다.')
  return value
}

/** 응답을 `TokenResponse`로 검증한다. 계약과 다르면 예외를 던진다. */
export function parseTokenResponse(value: unknown): TokenResponse {
  // 1) 검증: 계약과 다르면 잘못된 토큰이 인증 상태에 들어가지 않게 여기서 멈춘다.
  if (!isTokenResponse(value)) throw new Error('TokenResponse 형식이 계약과 다릅니다.')
  return value
}

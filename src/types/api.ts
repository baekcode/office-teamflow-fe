// docs/design.md "1단계 계약"의 REST 페이로드 표와 1:1로 맞춘다.

/** `POST /api/auth/signup` 요청 */
export interface SignupRequest {
  /** 이메일 형식, 최대 255자 */
  email: string
  /** 8~64자 */
  password: string
  /** 공백 제거 후 1~50자 */
  name: string
}

/** `POST /api/auth/login` 요청 */
export interface LoginRequest {
  email: string
  password: string
}

/** 사용자 정보 응답 (`/api/users/me`, 가입 응답, 토큰 응답에 포함) */
export interface UserResponse {
  id: number
  email: string
  name: string
}

/** 로그인·refresh 응답. refresh 토큰은 본문이 아니라 HttpOnly 쿠키로 내려온다. */
export interface TokenResponse {
  accessToken: string
  tokenType: 'Bearer'
  /** access 토큰 남은 초 */
  expiresIn: number
  user: UserResponse
}

/** 입력 검증 실패 시 필드별 오류 한 건 */
export interface FieldError {
  /** 요청 필드 이름 */
  field: string
  message: string
}

/** 모든 REST 오류의 공통 응답 형식 */
export interface ErrorResponse {
  /** 분기는 `message`가 아니라 `code`로 한다 */
  code: string
  message: string
  /** `VALIDATION_FAILED`일 때만 값이 있다 */
  fieldErrors: FieldError[] | null
}

import { ApiError } from '../api/http'

/** 사용자에게 보여줄 오류 문구. 서버 응답이 없는 경우(네트워크 오류 등)는 연결 불가로 안내한다. */
export function errorMessage(error: Error): string {
  // 1) 문구 선택: 서버가 준 메시지가 있으면 그대로, 응답 자체가 없으면(네트워크 오류 등) 연결 불가로 안내한다.
  return error instanceof ApiError ? error.message : '서버에 연결할 수 없습니다.'
}

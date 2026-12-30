import type { SignupRequest } from '../types/api'
import { authorizedRequest } from './client'
import { sendRequest } from './http'
import { parseUserResponse } from './parse'

/** 회원가입. 가입만 하고 로그인 상태는 만들지 않는다. */
export async function signup(request: SignupRequest) {
  // 1) 가입 요청: 인증 없이 보내고 응답을 UserResponse로 검증한다.
  return parseUserResponse(
    await sendRequest({ method: 'POST', path: '/api/auth/signup', body: request }),
  )
}

/** 로그인한 사용자 정보를 조회한다. */
export async function getMe() {
  // 1) 내 정보 조회: 401이면 토큰을 갱신해 한 번 다시 보내는 인증 요청을 쓴다.
  return parseUserResponse(await authorizedRequest({ method: 'GET', path: '/api/users/me' }))
}

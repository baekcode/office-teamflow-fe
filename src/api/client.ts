import { ApiError, sendRequest, type HttpRequest } from './http'
import { getAccessToken, refreshSession } from './session'

/**
 * 인증이 필요한 API 호출. access 토큰이 만료돼 401이 오면 토큰을 갱신해 정확히 한 번만 다시 보낸다.
 * 재시도를 한 번으로 제한해 갱신 후에도 401인 경우 무한 루프에 빠지지 않는다.
 */
export async function authorizedRequest(request: Omit<HttpRequest, 'accessToken'>) {
  // 1) 첫 시도: 지금 토큰으로 보낸다. 401이 아닌 오류는 그대로 던진다.
  const sentToken = getAccessToken()
  try {
    return await sendRequest({ ...request, accessToken: sentToken ?? undefined })
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 401)) throw error

    // 2) 토큰 확보: 보낸 뒤 로그아웃돼 토큰이 없으면 갱신하지 않는다. 기다리는 사이 다른 요청이
    //    이미 갱신했다면 그 토큰을 써서 refresh가 중복으로 나가지 않게 한다.
    const currentToken = getAccessToken()
    if (currentToken === null) throw error
    const nextToken = currentToken !== sentToken ? currentToken : await refreshSession()

    // 3) 재시도: 새 토큰으로 정확히 한 번만 다시 보낸다. 갱신이 거부됐으면(null) 원래 401을 던진다.
    if (nextToken === null) throw error
    return sendRequest({ ...request, accessToken: nextToken })
  }
}

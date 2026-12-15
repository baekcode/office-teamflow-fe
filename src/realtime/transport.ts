export type Transport = 'websocket' | 'sockjs'
/** `auto`는 네이티브 WebSocket으로 시작해, WebSocket이 막힌 환경이면 SockJS로 바꾼다. */
export type TransportMode = 'auto' | Transport

/**
 * 자동 모드에서 네이티브로 한 번도 연결된 적 없이 CONNECTED를 받지 못한 시도가
 * 이만큼 연속되면 SockJS로 바꾼다.
 */
export const MAX_NATIVE_FAILURES = 2

// 아래 값들은 페이지 세션 동안 유지한다(모듈 상태). 새로고침하면 다시 WebSocket부터 시도한다.
let failureCount = 0
/** 한 번이라도 성공했다면 WebSocket은 막혀 있지 않으므로, 이후의 실패는 서버 다운으로 본다. */
let nativeWorked = false
let fellBack = false

export const autoTransport = {
  current: (): Transport => (fellBack ? 'sockjs' : 'websocket'),
  recordConnected(transport: Transport) {
    if (transport === 'websocket') nativeWorked = true
  },
  recordFailure() {
    if (nativeWorked) return
    failureCount += 1
    if (failureCount >= MAX_NATIVE_FAILURES) fellBack = true
  },
}

export function resolveTransport(mode: TransportMode): Transport {
  return mode === 'auto' ? autoTransport.current() : mode
}

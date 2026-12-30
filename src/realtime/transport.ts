/** 실제 연결에 쓰는 전송 방식 */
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

/** 자동 모드의 전송 방식 선택 상태. 연결 결과를 기록해 SockJS 전환 여부를 정한다. */
export const autoTransport = {
  /** 지금 시도에 쓸 방식 */
  current: (): Transport => (fellBack ? 'sockjs' : 'websocket'),
  /** 연결 성공을 기록한다. 네이티브가 한 번이라도 성공하면 이후 SockJS로 바꾸지 않는다. */
  recordConnected(transport: Transport) {
    // 1) 성공 기록: 네이티브로 한 번이라도 연결됐다면 WebSocket은 막힌 환경이 아니다.
    if (transport === 'websocket') nativeWorked = true
  },
  /** 서버 응답 없이 끊긴 시도를 기록한다. 연속 실패가 한도에 이르면 SockJS로 바꾼다. */
  recordFailure() {
    // 1) 무시 조건: 네이티브가 한 번이라도 성공했다면 이후 실패는 서버 다운으로 보고 세지 않는다.
    if (nativeWorked) return

    // 2) 실패 누적과 전환: 연속 실패가 한도에 이르면 이후 연결은 SockJS를 쓴다.
    failureCount += 1
    if (failureCount >= MAX_NATIVE_FAILURES) fellBack = true
  },
}

/** 선택 모드를 실제 전송 방식으로 바꾼다. 수동 모드는 그대로, 자동 모드는 현재 상태를 따른다. */
export function resolveTransport(mode: TransportMode): Transport {
  // 1) 방식 결정: 수동 모드는 선택한 방식 그대로, 자동 모드는 현재 전환 상태를 따른다.
  return mode === 'auto' ? autoTransport.current() : mode
}

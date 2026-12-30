import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'
import { getAccessToken, refreshSession, waitForRefresh } from '../api/session'
import { config } from '../config'
import { autoTransport, resolveTransport, type TransportMode } from './transport'

/** 연결 수명주기 이벤트를 훅에 알리는 콜백 */
interface StompClientHandlers {
  onConnect: () => void
  onStompError: () => void
  onClose: () => void
}

/**
 * STOMP 클라이언트를 만든다. 재연결·하트비트는 stompjs에 맡기고, 여기서는
 * 시도마다 전송 방식(WebSocket/SockJS)을 고르고 최신 access 토큰을 CONNECT 헤더에 싣는다.
 */
export function createStompClient(mode: TransportMode, handlers: StompClientHandlers): Client {
  /** 이번 시도에서 서버의 STOMP 응답(CONNECTED 또는 ERROR)을 받았는지 */
  // 1) 시도 상태: 서버가 STOMP로 응답했는지 기억해, 소켓이 닫혔을 때 전송 경로 실패와 구분한다.
  let serverReplied = false

  const client = new Client({
    // 2) 전송 방식: 시도할 때마다 호출되므로 SockJS 자동 전환은 다음 재연결부터 적용된다.
    webSocketFactory: () =>
      resolveTransport(mode) === 'websocket'
        ? new WebSocket(config.wsUrl)
        : new SockJS(config.sockJsUrl),

    // 3) 재연결·하트비트: 끊기면 3초 뒤 재연결하고, 5초 안에 연결되지 않으면 그 시도를 실패로 본다.
    //    하트비트 10초로 조용히 끊긴 연결을 감지한다.
    reconnectDelay: 3000,
    connectionTimeout: 5000,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,

    // 4) 토큰 주입: 재연결 때마다 호출된다. refresh가 진행 중이면 끝난 뒤의 새 토큰을 CONNECT 헤더에 싣는다.
    beforeConnect: async () => {
      serverReplied = false
      await waitForRefresh()
      const token = getAccessToken()
      client.connectHeaders = token ? { Authorization: `Bearer ${token}` } : {}
    },

    // 5) 연결 성공: 서버가 응답했으니 실패로 세지 않고, 자동 모드는 어느 방식으로 성공했는지 기록한다.
    onConnect: () => {
      serverReplied = true
      autoTransport.recordConnected(resolveTransport(mode))
      handlers.onConnect()
    },

    // 6) STOMP 오류: UNAUTHORIZED면 토큰을 갱신한다. 다음 재연결이 새 토큰을 쓰고, 갱신도 거부되면
    //    로그아웃된다. 네트워크 오류로 갱신하지 못하면 다음 ERROR 때 다시 시도한다.
    onStompError: (frame) => {
      serverReplied = true
      if (frame.headers.message === 'UNAUTHORIZED') void refreshSession().catch(() => undefined)
      handlers.onStompError()
    },

    // 7) 소켓 닫힘: 우리가 deactivate()해서 닫힌 것은 실패로 세지 않는다. 서버가 STOMP로 응답했다면
    //    (연결됨, 인증 거부) 전송 경로가 막힌 것이 아니므로 SockJS 전환용 실패에서도 뺀다.
    onWebSocketClose: () => {
      if (mode === 'auto' && !serverReplied && client.active) autoTransport.recordFailure()
      handlers.onClose()
    },
  })

  // 8) 반환: 호출한 쪽이 activate()/deactivate()로 수명을 관리한다.
  return client
}

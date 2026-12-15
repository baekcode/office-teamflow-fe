import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'
import { config } from '../config'
import { autoTransport, resolveTransport, type TransportMode } from './transport'

interface StompClientHandlers {
  onConnect: () => void
  onStompError: () => void
  onClose: () => void
}

export function createStompClient(mode: TransportMode, handlers: StompClientHandlers): Client {
  /** 이번 시도에서 CONNECTED를 받았는지 */
  let connected = false

  const client = new Client({
    // 시도할 때마다 호출되므로, 자동 전환은 다음 재연결부터 적용된다.
    webSocketFactory: () =>
      resolveTransport(mode) === 'websocket'
        ? new WebSocket(config.wsUrl)
        : new SockJS(config.sockJsUrl),
    reconnectDelay: 3000,
    connectionTimeout: 5000,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,
    // 재연결 때마다 호출된다. 1단계에서 갱신한 토큰으로 `Authorization` 헤더를 넣는다.
    beforeConnect: () => {
      connected = false
      client.connectHeaders = {}
    },
    onConnect: () => {
      connected = true
      autoTransport.recordConnected(resolveTransport(mode))
      handlers.onConnect()
    },
    onStompError: handlers.onStompError,
    onWebSocketClose: () => {
      // 우리가 deactivate()해서 닫힌 것은 실패로 세지 않는다.
      // 연결됐다가 끊긴 것 자체도 세지 않는다.
      if (mode === 'auto' && !connected && client.active) autoTransport.recordFailure()
      handlers.onClose()
    },
  })
  return client
}

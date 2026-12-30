import type { Client } from '@stomp/stompjs'
import { useCallback, useEffect, useState } from 'react'
import type { ErrorMessage, PingRequest, PongResponse } from '../types/events'

/** 화면에 남겨 두는 ping 결과 개수 */
const MAX_RESULTS = 10

/** ping 한 건의 결과 */
export interface PingResult {
  nonce: string
  /** 응답이 오기 전에는 null */
  roundTripMs: number | null
  serverTime: number | null
}

/** pong·오류 큐를 구독하고, ping을 보내 nonce로 응답을 맞춰 왕복 시간을 계산한다. */
export function usePingPong(client: Client | null) {
  // 1) 상태: 최근 ping 결과와 서버 오류 메시지
  const [results, setResults] = useState<PingResult[]>([])
  const [error, setError] = useState<string | null>(null)

  // 2) 구독: pong은 nonce로 요청과 짝을 맞춰 왕복 시간을 채운다(순서가 뒤바뀌어도 올바른 줄이 갱신된다).
  //    정리할 때 이미 끊긴 소켓에는 UNSUBSCRIBE를 보낼 수 없으므로 연결된 경우에만 보낸다.
  useEffect(() => {
    // 1) 구독 조건: 연결된 client가 있을 때만 구독한다.
    if (!client) return

    // 2) pong 구독: nonce가 같은 줄에 왕복 시간과 서버 시각을 채운다.
    const pong = client.subscribe('/user/queue/pong', (message) => {
      const response = JSON.parse(message.body) as PongResponse
      const roundTripMs = Date.now() - response.clientTime
      setResults((previous) =>
        previous.map((result) =>
          result.nonce === response.nonce
            ? { ...result, roundTripMs, serverTime: response.serverTime }
            : result,
        ),
      )
    })

    // 3) 오류 구독: 서버가 보낸 오류를 화면에 보여줄 문구로 바꾼다.
    const errors = client.subscribe('/user/queue/errors', (message) => {
      const { code, message: text } = JSON.parse(message.body) as ErrorMessage
      setError(`${code}: ${text}`)
    })

    // 4) 구독 해제: 연결이 끊긴 소켓에는 UNSUBSCRIBE를 보낼 수 없으므로 연결된 경우에만 보낸다.
    return () => {
      if (!client.connected) return
      pong.unsubscribe()
      errors.unsubscribe()
    }
  }, [client])

  // 3) 전송: nonce를 새로 만들어 대기 줄을 먼저 추가하고 ping을 보낸다.
  const sendPing = useCallback(() => {
    // 1) 전송 조건: 연결되지 않았으면 보내지 않는다.
    if (!client?.connected) return

    // 2) 요청 생성과 대기 줄: nonce로 응답과 짝을 맞출 수 있게 먼저 목록에 추가하고, 최근 N건만 남긴다.
    const request: PingRequest = { nonce: crypto.randomUUID(), clientTime: Date.now() }
    setError(null)
    setResults((previous) =>
      [{ nonce: request.nonce, roundTripMs: null, serverTime: null }, ...previous].slice(
        0,
        MAX_RESULTS,
      ),
    )

    // 3) 발행: 서버의 ping 목적지로 요청을 보낸다.
    client.publish({ destination: '/app/ping', body: JSON.stringify(request) })
  }, [client])

  return { results, error, sendPing }
}

import type { Client } from '@stomp/stompjs'
import { useCallback, useEffect, useState } from 'react'
import type { ErrorMessage, PingRequest, PongResponse } from '../types/events'

const MAX_RESULTS = 10

export interface PingResult {
  nonce: string
  /** 응답이 오기 전에는 null */
  roundTripMs: number | null
  serverTime: number | null
}

export function usePingPong(client: Client | null) {
  const [results, setResults] = useState<PingResult[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!client) return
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
    const errors = client.subscribe('/user/queue/errors', (message) => {
      const { code, message: text } = JSON.parse(message.body) as ErrorMessage
      setError(`${code}: ${text}`)
    })
    return () => {
      // 이미 끊긴 소켓에는 UNSUBSCRIBE를 보낼 수 없다.
      if (!client.connected) return
      pong.unsubscribe()
      errors.unsubscribe()
    }
  }, [client])

  const sendPing = useCallback(() => {
    if (!client?.connected) return
    const request: PingRequest = { nonce: crypto.randomUUID(), clientTime: Date.now() }
    setError(null)
    setResults((previous) =>
      [{ nonce: request.nonce, roundTripMs: null, serverTime: null }, ...previous].slice(
        0,
        MAX_RESULTS,
      ),
    )
    client.publish({ destination: '/app/ping', body: JSON.stringify(request) })
  }, [client])

  return { results, error, sendPing }
}

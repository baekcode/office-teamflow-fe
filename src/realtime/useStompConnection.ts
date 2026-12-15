import type { Client } from '@stomp/stompjs'
import { useEffect, useState } from 'react'
import { createStompClient } from './stompClient'
import { resolveTransport, type Transport, type TransportMode } from './transport'

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error'

interface ConnectionState {
  mode: TransportMode
  status: ConnectionStatus
  /** 지금 쓰고 있는(끊긴 동안에는 다음에 시도할) 전송 방식 */
  transport: Transport
  /** 연결된 동안에만 값이 있다. 구독은 이 값을 의존성으로 둔 effect에서 건다. */
  client: Client | null
}

function initialState(mode: TransportMode): ConnectionState {
  return { mode, status: 'connecting', transport: resolveTransport(mode), client: null }
}

export function useStompConnection(mode: TransportMode) {
  const [state, setState] = useState(() => initialState(mode))

  useEffect(() => {
    let disposed = false
    let stompError = false
    const update = (status: ConnectionStatus) => {
      if (disposed) return
      setState({
        mode,
        status,
        transport: resolveTransport(mode),
        client: status === 'connected' ? client : null,
      })
    }

    const client: Client = createStompClient(mode, {
      onConnect: () => {
        stompError = false
        update('connected')
      },
      onStompError: () => {
        stompError = true
        update('error')
      },
      onClose: () => update(stompError ? 'error' : 'disconnected'),
    })
    client.activate()

    return () => {
      disposed = true
      void client.deactivate()
    }
  }, [mode])

  // 방식을 막 바꾼 렌더에서는 이전 연결의 상태를 보여주지 않는다.
  return state.mode === mode ? state : initialState(mode)
}

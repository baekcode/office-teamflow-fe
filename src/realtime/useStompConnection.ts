import type { Client } from '@stomp/stompjs'
import { useEffect, useState } from 'react'
import { createStompClient } from './stompClient'
import { resolveTransport, type Transport, type TransportMode } from './transport'

/** 화면에 보여주는 연결 상태 */
export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error'

/** 훅이 돌려주는 연결 상태 묶음 */
interface ConnectionState {
  mode: TransportMode
  status: ConnectionStatus
  /** 지금 쓰고 있는(끊긴 동안에는 다음에 시도할) 전송 방식 */
  transport: Transport
  /** 연결된 동안에만 값이 있다. 구독은 이 값을 의존성으로 둔 effect에서 건다. */
  client: Client | null
}

/** 연결을 시작하기 전(또는 방식을 막 바꾼 직후)의 상태 */
function initialState(mode: TransportMode): ConnectionState {
  // 1) 초기값: 아직 연결 전이므로 connecting, client는 없다.
  return { mode, status: 'connecting', transport: resolveTransport(mode), client: null }
}

/**
 * 지정한 전송 방식으로 STOMP 연결을 열고 상태를 추적한다.
 * 컴포넌트가 사라지거나 방식이 바뀌면 이전 연결을 정리한다.
 */
export function useStompConnection(mode: TransportMode) {
  // 1) 상태: 연결 상태 묶음
  const [state, setState] = useState(() => initialState(mode))

  // 2) 연결 수명주기: 방식이 바뀌거나 컴포넌트가 사라지면 이전 연결을 끊는다. disposed로 정리된 뒤
  //    도착하는 늦은 콜백이 상태를 덮어쓰지 않게 하고, client는 연결된 동안에만 노출한다.
  useEffect(() => {
    // 1) 상태 갱신: 정리된 뒤의 늦은 콜백은 무시하고, client는 연결된 동안에만 노출한다.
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


    // 2) 연결 시작: 콜백으로 연결·STOMP 오류·소켓 닫힘을 상태에 반영한다. ERROR 뒤 닫힘은 error로 유지한다.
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


    // 3) 정리: 방식이 바뀌거나 사라지면 늦은 콜백을 막고 연결을 끊는다.
    return () => {
      disposed = true
      void client.deactivate()
    }
  }, [mode])

  // 3) 반환: 방식을 막 바꾼 렌더에서는 이전 연결의 상태를 보여주지 않는다.
  return state.mode === mode ? state : initialState(mode)
}

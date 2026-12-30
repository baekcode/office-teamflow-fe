import { createContext, useContext } from 'react'
import type { TransportMode } from './transport'
import type { useStompConnection } from './useStompConnection'

/** 연결 상태와 전송 방식 변경 함수를 함께 담은 컨텍스트 값 */
export type StompContextValue = ReturnType<typeof useStompConnection> & {
  setMode: (mode: TransportMode) => void
}

/** 하위 화면이 하나의 STOMP 연결을 공유하기 위한 컨텍스트 */
export const StompContext = createContext<StompContextValue | null>(null)

/** 공유 STOMP 연결을 읽는다. `StompProvider` 밖에서 쓰면 예외를 던진다. */
export function useStomp(): StompContextValue {
  // 1) 컨텍스트 읽기: Provider 밖이면 연결이 없는 채로 조용히 동작하지 않게 바로 예외를 던진다.
  const value = useContext(StompContext)
  if (!value) throw new Error('useStomp는 StompProvider 안에서만 쓸 수 있습니다.')
  return value
}

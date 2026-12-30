import { useState, type ReactNode } from 'react'
import { StompContext } from './StompContext'
import type { TransportMode } from './transport'
import { useStompConnection } from './useStompConnection'

/** 로그인한 화면이 함께 쓰는 STOMP 연결 하나. 이 컴포넌트가 사라지면(로그아웃) 연결을 끊는다. */
export function StompProvider({ children }: { children: ReactNode }) {
  // 1) 전송 방식 상태: 기본은 자동. 이 값이 바뀌면 연결을 새로 연다.
  const [mode, setMode] = useState<TransportMode>('auto')
  const connection = useStompConnection(mode)


  // 2) 공유: 하위 화면이 같은 연결과 방식 변경 함수를 쓰게 한다.
  return <StompContext value={{ ...connection, setMode }}>{children}</StompContext>
}
